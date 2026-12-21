import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ci = { id:'standard-ci', workflow:'.github/workflows/ci.yml',
  checks:['frozen dependency install','typecheck','lint','full unit suite','balance/progression simulation','production build','distribution assets and notices'] };
const fast = { id:'fast', workflow:'.github/workflows/root-browser-smoke.yml', entry:'scripts/qa/root-browser-smoke.mjs' };
const deep = { id:'deep', workflow:'.github/workflows/unified-candidate-deep.yml', entry:'scripts/qa/deep.sh',
  includes:['FAST','DEEP','authority race','exact candidate verdict'] };
const manual = { id:'existing-product-gates',
  checks:['Use the existing exact-candidate, version, evidence and independent acceptance contracts.',
    'Human/device, rights and release gates are separate. This plan neither runs nor waives them.'] };

const unit = (id, tests) => ({
  id, tests, command:`npm test -- ${tests.join(' ')}`,
});
const world = 'src/experimental/livingWorld7';
const career = 'src/experimental/waveX2';
const definitions = [
  { id:'career-world',
    paths:[`${world}/LivingWorld.tsx`,`${world}/livingWorld.css`,`${world}/careerChronicle.ts`,
      `${world}/nextObjective.ts`,`${career}/WaveX2Career.tsx`],
    checks:[unit('career-world-tests',[`${world}/livingWorld.test.tsx`,`${world}/livingWorld2.test.tsx`,
      `${world}/livingWorld3.test.tsx`,`${world}/livingWorld5.test.tsx`,`${world}/careerChronicle.test.tsx`,
      `${world}/mentorReturn.test.tsx`,`${world}/nextObjective.test.ts`,`${world}/CrownClubSeries.test.tsx`,
      `${world}/postCrownSeries.test.ts`,`${world}/crownPreparationPreference.test.ts`,`${career}/clubhouseCareer.test.tsx`]),
      fast,{id:'career-browser-route', entry:'scripts/qa/unified-career-browser.mjs',
        scope:'Run the existing relevant isolated route only if its profile and fixture match the changed behavior.'}],
  },
  { id:'archived-contact',paths:['scripts/qa/archived-live-receive.ts','scripts/qa/archived-live-receive.md'],
    checks:[unit('archived-contact-tests',['scripts/qa/archived-live-receive.test.ts'])],
  },
  { id:'journey-evidence', paths:['scripts/qa/journey-evidence.mjs','scripts/qa/journey-evidence.md'],
    checks:[unit('journey-evidence-tests',['scripts/qa/journey-evidence.test.mjs'])],
  },
  { id:'rival-authoring', paths:['scripts/qa/rival-challenge-authoring.ts','scripts/qa/rival-challenge-authoring.md'],
    checks:[unit('rival-authoring-tests',['scripts/qa/rival-challenge-authoring.test.ts'])],
  },
  { id:'fixture-vault', paths:['scripts/qa/fixture-vault.ts','scripts/qa/fixture-vault.md'],
    checks:[unit('fixture-vault-tests',['scripts/qa/fixture-vault.test.ts'])],
  },
  { id:'archive-comparator', paths:['scripts/qa/archive-comparator.ts','scripts/qa/archive-comparator.md'],
    checks:[unit('archive-comparator-tests',['scripts/qa/archive-comparator.test.ts'])],
  },
  { id:'diff-planner',paths:['scripts/qa/affected-checks.mjs','scripts/qa/affected-checks.md'],
    checks:[{id:'diff-planner-tests',tests:['scripts/qa/affected-checks.test.mjs'],command:'node --test scripts/qa/affected-checks.test.mjs'}],
  },
];
const scoped = new Map(definitions.flatMap(d=>[...d.paths,...d.checks.flatMap(c=>c.tests ?? [])].map(path=>[path,d.id])));

/** Read the exact committed diff; rename detection is disabled, so a move is a removal plus addition. */
export function parseGitChanges(out) {
  if (!out) return [];
  const fields = out.split('\0');
  if (fields.pop() !== '' || fields.length % 2 !== 0 || fields.some(value=>!value)) throw Error('Malformed git change list');
  const changes = [];
  for (let i=0; i<fields.length; i+=2) changes.push({status:fields[i],path:fields[i+1]});
  return changes;
}

export function planAffectedChecks(changes, {availablePaths}={}) {
  const found = new Set();
  const fallback = [];
  for (const {status,path} of changes) {
    const domain = scoped.get(path);
    if (status !== 'A' && status !== 'M') fallback.push({path,reason:'change-kind-needs-review'});
    else if (!domain) fallback.push({path,reason:'unmapped-or-shared'});
    else found.add(domain);
  }
  // The vault and draft validator reuse the actual readers, not copied schemas.
  if (found.has('archived-contact')) {
    found.add('rival-authoring');
    found.add('fixture-vault');
  }
  if (found.has('journey-evidence')) found.add('fixture-vault');
  if (found.has('fixture-vault')) found.add('archive-comparator');
  const groups = definitions.filter(d=>found.has(d.id));
  const candidates = new Map(groups.flatMap(d=>d.checks.map(check=>[check.id,check])));
  if (availablePaths) for (const check of candidates.values()) {
    for (const path of [...(check.tests ?? []), check.entry, check.workflow].filter(Boolean)) {
      if (!availablePaths.has(path)) fallback.push({path,reason:'recommended-check-absent-at-head'});
    }
  }
  const mode = fallback.length ? 'full-manual' : changes.length ? 'targeted' : 'no-committed-changes';
  return {
    mode, domains:groups.map(d=>d.id), fallback,
    recommendations:mode==='full-manual' ? [ci,fast,deep,manual] : [...candidates.values()],
    mandatory:[ci,fast,deep,manual],
  };
}

function main(args) {
  if (!args.length || args.includes('--help')) {
    console.log('Usage: node scripts/qa/affected-checks.mjs <base-commit> [head-commit=HEAD]');
    return;
  }
  if (args.length > 2 || args.some(ref=>!ref || ref.startsWith('-'))) throw Error('Expected one base and at most one head commit');
  const cwd = fileURLToPath(new URL('../..',import.meta.url));
  // Only these fixed Git reads execute. Recommendations are static and never executed.
  const git = (...args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});
  const commit = ref=>{
    const value=git('rev-parse','--verify','--end-of-options',`${ref}^{commit}`).trim();
    if (!/^[a-f0-9]{40}$|^[a-f0-9]{64}$/.test(value)) throw Error('Invalid commit identifier');
    return value;
  };
  const base=commit(args[0]),head=commit(args[1] ?? 'HEAD');
  const changes=parseGitChanges(git('diff','--no-ext-diff','--no-renames','--name-status','-z',base,head,'--'));
  const availablePaths=new Set(git('ls-tree','-r','-z','--name-only',head).split('\0'));
  const plan=planAffectedChecks(changes,{availablePaths});
  console.log(JSON.stringify({base,head,scope:'Committed tree diff only; uncommitted work and acceptance are not evaluated.',
    changes,...plan},null,2));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { main(process.argv.slice(2)); }
  catch { console.error('Could not plan checks. Use exact existing commit refs and a readable Git checkout.'); process.exitCode=1; }
}
