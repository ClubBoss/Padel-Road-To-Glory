// Local reproducibility proof, not a signature, a save backup, or release permission.
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { assessJourneys } from './qa/journey-evidence.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

export const isLocalCandidateLaunchOption = option => /^(--port=\d{4,5}|--lang=(en|ru)|--a633-career|--closed-alpha|--flat-drive|--technique-mastery|--athlete-development|--long-athlete|--unified-closed-alpha|--unified-a633|--unified-a633-v2-test|--unified-veteran-club-test|--unified-club-revisit-test|--unified-premium-journey-test|--unified-specialization-rebuild-test|--unified-equipment-journey-test|--unified-premium-mastery-journey-test|--unified-premium-control-test|--unified-vision-journey-test|--unified-vision-control-test|--unified-vision-long-term-test|--unified-vision-prime-test|--unified-vision-prime-physical-test|--unified-vision-prime-endurance-test|--unified-vision-ranked-world-test|--unified-vision-ranked-cup-test|--unified-vision-ranked-pro-test|--unified-vision-premium4-test|--unified-premium-collection-b-test|--unified-racket-roles-test|--rarity-overlap-test-v1|--world-draw-test-v1|--unified-premium-test-v1|--unified-premium-changeover-test-v1|--unified-premium-career-world-v1|--sporting-choice-test-v1|--manual-service-career-v1|--service-fence-career-v2|--service-rules-career-v3|--manual-glass-career-v1|--manual-techniques-career-v1|--career-reputation-v1|--regional-rotation-test-v1|--authored-kit-motion-v1|--visual-pilot-v1|--unified-premium-sporting-control-test|--unified-premium-sporting-journey-test|--unified-premium-economy-test|--unified-premium-economy-challenger|--unified-rpg-incremental3|--unified-assisted-manual-test|--unified-duplicate-focus-test|--unified-cash-commission-test)$/.test(option);

function readTree(dir, prefix='') {
  const files=[];
  for(const name of readdirSync(dir).sort()) {
    const path=prefix+name;
    const full=join(dir,name), entry=lstatSync(full);
    if(entry.isDirectory()) files.push(...readTree(full,path+'/'));
    else if(entry.isFile()) files.push({path,sha256:digest(readFileSync(full))});
    else throw Error('Not a regular build file: '+path);
  }
  return files;
}
export function makeCandidateSeal(dir,{commit,tree}) {
  if(!/^[0-9a-f]{40}$/.test(commit??'') || !/^[0-9a-f]{40}$/.test(tree??''))throw Error('Expected exact Git checkpoint');
  const files=readTree(dir);
  for(const path of ['index.html','third-party-licenses.md']) {
    if(!files.some(file=>file.path===path))throw Error('Missing required build file: '+path);
  }
  return {version:1,commit,tree,files};
}
export function verifyCandidateSeal(dir,seal,identity) {
  if(seal?.version!==1 || !Array.isArray(seal.files) ||
      seal.commit!==identity.commit || seal.tree!==identity.tree)throw Error('Candidate checkpoint does not match the checked-out source.');
  const actual=makeCandidateSeal(dir,identity).files;
  const byPath=new Map(actual.map(file=>[file.path,file.sha256]));
  for(const {path,sha256} of seal.files) {
    if(typeof path!=='string' || !/^[0-9a-f]{64}$/.test(sha256??'') || byPath.get(path)!==sha256)throw Error('Missing or changed build file: '+path);
    byPath.delete(path);
  }
  if(byPath.size)throw Error('Unsealed build file: '+byPath.keys().next().value);
  return {count:actual.length,htmlHash:actual.find(file=>file.path==='index.html').sha256};
}

const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
function source() {
  if(git('status','--porcelain','--untracked-files=normal','--','.',':(exclude)node_modules'))throw Error('Resolve uncommitted source changes before sealing or launching.');
  return {commit:git('rev-parse','HEAD'),tree:git('rev-parse','HEAD^{tree}')};
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [mode,manifestArg,...options]=process.argv.slice(2);
    if(!['seal','verify','launch','journeys'].includes(mode) || !manifestArg || manifestArg.startsWith('-') ||
        (mode==='journeys' ? options.length!==1 || options[0].startsWith('-') : mode!=='launch' && options.length)) {
      throw Error('Usage: node scripts/local-candidate-seal.mjs seal|verify|launch /path/to/candidate.json [--port=5197] [--lang=en|ru] [--a633-career|--closed-alpha [--flat-drive]]; or journeys /path/to/candidate.json /path/to/journeys.json');
    }
    const manifest=resolve(manifestArg),dist=join(root,'dist');
    if(manifest===dist || manifest.startsWith(dist+sep))throw Error('Keep the seal outside dist so it is never served.');
    const identity=source();
    if(mode==='seal') {
      execFileSync('npm',['run','build'],{cwd:root,stdio:'inherit'});
      const after=source();
      if(identity.commit!==after.commit || identity.tree!==after.tree)throw Error('Checkout moved during build; do not seal.');
      const seal=makeCandidateSeal(dist,identity);
      writeFileSync(manifest,JSON.stringify(seal,null,2)+'\n',{flag:'wx',mode:0o600});
      console.log(`Sealed ${seal.files.length} files for ${identity.commit}.`);
    } else if(mode==='journeys') {
      // Dist stays read-only. No launcher, browser, or player state can be reached here.
      let result;
      try {
        const seal=JSON.parse(readFileSync(manifest,'utf8'));
        const {htmlHash}=verifyCandidateSeal(dist,seal,identity);
        const html=readFileSync(join(dist,'index.html'),'utf8');
        const [entry]=html.match(/<script\b[^>]*\bsrc=["']\/assets\/index-[a-zA-Z0-9_.-]+\.js["'][^>]*>/g) ?? [];
        const entryPath=entry?.match(/["']\/(assets\/index-[a-zA-Z0-9_.-]+\.js)["']/)?.[1];
        const entryHash=entryPath && seal.files.find(file=>file.path===entryPath)?.sha256;
        const journeyPath=resolve(options[0]);
        const journey=JSON.parse(readFileSync(journeyPath,'utf8'));
        result=assessJourneys(dirname(journeyPath),journey,identity,{htmlHash,entryHash});
      } catch {
        result={ok:false, scope:'local evidence only', candidate:identity, reason:'seal-or-journey-manifest-unavailable'};
      }
      console.log(JSON.stringify(result,null,2));
      if(!result.ok)process.exitCode=1;
    } else {
      const {count,htmlHash}=verifyCandidateSeal(dist,JSON.parse(readFileSync(manifest,'utf8')),identity);
      console.log(`Verified ${count} build files for ${identity.commit}.`);
      if(mode==='launch') {
        if(options.some(x=>!isLocalCandidateLaunchOption(x)))throw Error('Only local port, language and explicit local A633 or Closed Alpha pilots are selectable.');
        const child=spawn(process.execPath,[join(root,'scripts/local-career-profile.mjs'),'--profile=full',
          '--stamina-career','--career-mastery','--preview','--html-sha256='+htmlHash,...options],{cwd:root,stdio:'inherit'});
        child.on('error',error=>{console.error(error.message);process.exitCode=1;});
        child.on('exit',code=>{process.exitCode=code??1;});
      }
    }
  } catch(error) {
    console.error(error.message);
    process.exitCode=1;
  }
}
