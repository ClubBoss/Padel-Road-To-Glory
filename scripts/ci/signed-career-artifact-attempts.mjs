// Resolve immutable artifacts from the actual latest execution of each phase of this run.
// A failed/missing latest phase is not replaced by an older successful report.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const phases = ['history', 'cross-write'];
const phaseJob = phase => 'signed-careers phase ('+phase+')';
const artifact = (phase, attempt) => 'signed-careers-phase-'+phase+'-attempt-'+attempt;
const natural = n => Number.isSafeInteger(n) && n > 0;

export function latestPhaseExecutions(attempts, currentAttempt, runId) {
  assert(natural(currentAttempt) && natural(runId), 'invalid run ID or attempt');
  assert.equal(attempts.length, currentAttempt, 'incomplete attempt metadata');
  const latest = new Map(), seen = new Map();
  for (let i=0; i<attempts.length; i++) {
    const {attempt, jobs} = attempts[i];
    assert.equal(attempt, i+1, 'missing or reordered attempt metadata');
    assert(Array.isArray(jobs), 'missing attempt job list');
    const found = new Set();
    for (const job of jobs) {
      const phase = phases.find(p => job.name === phaseJob(p));
      if (!phase) {
        assert(!String(job.name).startsWith('signed-careers phase ('), 'unexpected phase job');
        continue;
      }
      assert(!found.has(phase), 'duplicate phase execution in attempt');
      found.add(phase);
      assert(natural(job.id) && job.run_id === runId, 'wrong phase job identity');
      if (seen.has(job.id)) {
        // An unchanged completed job can appear in a subsequent attempt's metadata.
        // Keep the original execution attempt; reject conflicting metadata.
        const prior = seen.get(job.id);
        assert.equal(prior.phase, phase, 'conflicting repeated job ID');
        assert.equal(prior.status, job.status, 'conflicting repeated job status');
        assert.equal(prior.conclusion, job.conclusion, 'conflicting repeated job conclusion');
        continue;
      }
      const execution = {phase, attempt, jobId:job.id, status:job.status, conclusion:job.conclusion};
      seen.set(job.id, execution);
      latest.set(phase, execution);
    }
  }
  return phases.map(phase=>{
    const execution = latest.get(phase);
    assert(execution, 'missing phase metadata: '+phase);
    assert(execution.status==='completed' && execution.conclusion==='success', 'latest phase did not succeed: '+phase);
    return execution;
  });
}

export function choosePhaseArtifacts(names, executions, currentAttempt) {
  assert(natural(currentAttempt), 'invalid current attempt');
  assert.equal(executions.length, phases.length, 'missing phase execution');
  const expected = new Map(executions.map(r=>[r.phase,r]));
  assert.equal(expected.size, phases.length, 'duplicate expected phase');
  for (const phase of phases) {
    const job = expected.get(phase);
    assert(job && natural(job.attempt) && job.attempt<=currentAttempt && job.status==='completed' && job.conclusion==='success',
      'invalid expected phase: '+phase);
  }
  const seen = new Set();
  for (const name of names) {
    const match = /^signed-careers-phase-(history|cross-write)-attempt-([1-9][0-9]*)$/.exec(name);
    assert(match, 'unexpected phase artifact: '+name);
    assert(!seen.has(name), 'duplicate artifact: '+name);
    seen.add(name);
    const attempt = Number(match[2]);
    assert(natural(attempt) && attempt<=currentAttempt, 'impossible artifact attempt');
    assert(attempt<=expected.get(match[1]).attempt, 'artifact newer than latest job');
  }
  return phases.map(phase=>{
    const execution=expected.get(phase);
    const name=artifact(phase,execution.attempt);
    assert(seen.has(name), 'missing latest phase artifact: '+name);
    return {...execution,name};
  });
}

async function readAttemptJobs({api, repo, runId, attempt, token}) {
  const jobs=[];
  let total;
  for (let page=1;;page++) {
    const url = api+'/repos/'+repo+'/actions/runs/'+runId+'/attempts/'+attempt+'/jobs?per_page=100&page='+page;
    const response = await fetch(url, {redirect:'error',headers:{
      Accept:'application/vnd.github+json', Authorization:'Bearer '+token, 'X-GitHub-Api-Version':'2022-11-28'
    }});
    assert(response.ok, 'current-run attempt metadata HTTP '+response.status);
    const data = await response.json();
    assert(Number.isSafeInteger(data.total_count) && data.total_count>=0 && Array.isArray(data.jobs), 'invalid job page');
    total ??= data.total_count;
    assert.equal(data.total_count,total,'inconsistent job pagination');
    jobs.push(...data.jobs);
    assert(jobs.length<=total, 'invalid job count');
    if(jobs.length===total) break;
    assert(data.jobs.length>0, 'missing job page');
  }
  assert.equal(new Set(jobs.map(job=>job.id)).size,jobs.length,'duplicate paginated job ID');
  return {attempt,jobs};
}

async function main() {
  const [downloadDir,outDir]=process.argv.slice(2);
  assert(downloadDir && outDir,'need downloaded artifact directory and destination');
  const currentAttempt=Number(process.env.GITHUB_RUN_ATTEMPT), runId=Number(process.env.GITHUB_RUN_ID);
  const api=process.env.GITHUB_API_URL, repo=process.env.GITHUB_REPOSITORY, token=process.env.GITHUB_TOKEN;
  assert(natural(currentAttempt) && natural(runId),'invalid GitHub run identity');
  assert(api && new URL(api).protocol==='https:' && /^[\w.-]+\/[\w.-]+$/.test(repo??'') && token,'missing GitHub current-run read credentials');
  const attempts=[];
  for(let attempt=1;attempt<=currentAttempt;attempt++) attempts.push(await readAttemptJobs({api,repo,runId,attempt,token}));
  const expected=latestPhaseExecutions(attempts,currentAttempt,runId);
  const directories=readdirSync(downloadDir,{withFileTypes:true});
  assert(directories.every(entry=>entry.isDirectory()),'non-directory phase artifact');
  const selected=choosePhaseArtifacts(directories.map(entry=>entry.name),expected,currentAttempt);
  console.log('Selected signed-career phase executions:',JSON.stringify(selected));
  // Existing candidate SHA, release-index, browser versions, 90+36 exact keys,
  // verdicts, claims evidence and image validation are the only passage gate.
  // Do not fall back on failure. Do not pass read credentials to the merger.
  const {GITHUB_TOKEN:_token,...mergeEnv}=process.env;
  execFileSync(process.execPath,[fileURLToPath(new URL('./merge-signed-career-reports.mjs',import.meta.url)),
    ...selected.map(item=>join(downloadDir,item.name)),outDir],{stdio:'inherit',env:mergeEnv});
  const report=JSON.parse(readFileSync(join(outDir,'report.json'),'utf8'));
  assert.equal(report.candidateSha,process.env.CANDIDATE_SHA);
  writeFileSync(join(outDir,'phase-attempts.json'),JSON.stringify({runId,currentAttempt,candidateSha:report.candidateSha,selected},null,2));
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) await main();
