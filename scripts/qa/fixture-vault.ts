// Read-only index of already reviewed, detached disposable QA evidence. Never import a real career/save.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inspectArchivedScenarios, parseScenarioManifest } from './archived-live-receive';
import { assessJourneys } from './journey-evidence.mjs';
import { verifyCandidateSeal } from '../local-candidate-seal.mjs';

type Source = {commit:string;tree:string};
type Ref = {path:string;sha256:string};
type Base = {key:string;source:Source;manifest:Ref};
type Entry = (Base & {kind:'h68'}) | (Base & {kind:'journeys';seal:Ref});
type PackageHashes = {htmlHash:string;entryHash:string};
type Seal = Source & {version:number;files:{path:string;sha256:string}[]};
type PackageReader = (seal:Seal,source:Source)=>PackageHashes;
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const isHex=(v:unknown,n:40|64):v is string=>typeof v==='string' && v.length===n && /^[a-f0-9]+$/.test(v);
const object=(x:unknown):x is Record<string,unknown>=>!!x && typeof x==='object' && !Array.isArray(x);
const deny=(reason:string):never=>{throw new VaultError(reason);};
class VaultError extends Error {}

function ref(x:unknown):Ref {
  if (!object(x) || typeof x.path!=='string' || !isHex(x.sha256,64)) throw new VaultError('unbound-artifact');
  return {path:x.path,sha256:x.sha256};
}
export function parseVault(x:unknown):Entry[] {
  if (!object(x) || x.version!==1 || !Array.isArray(x.entries) || x.entries.length<1 || x.entries.length>12)
    return deny('invalid-vault');
  const keys=new Set<string>();
  return x.entries.map(e=>{
    if (!object(e) || e.sample!=='detached-disposable-qa' || (e.kind!=='h68' && e.kind!=='journeys'))
      return deny('unreviewed-entry');
    if (typeof e.key!=='string' || !/^[a-z][a-z0-9]{0,15}(?:-[a-z0-9]{1,15}){1,2}$/.test(e.key)) return deny('invalid-label');
    if (keys.has(e.key)) return deny('duplicate-entry');
    keys.add(e.key);
    if (!object(e.source) || !isHex(e.source.commit,40) || !isHex(e.source.tree,40)) return deny('invalid-source');
    const base={key:e.key,source:{commit:e.source.commit,tree:e.source.tree},manifest:ref(e.manifest)};
    return e.kind==='h68' ? {...base,kind:e.kind} : {...base,kind:e.kind,seal:ref(e.seal)};
  });
}

function readPinned(root:string, pin:Ref, limit:number, relativeTo=root) {
  // Existing H68 manifests may refer to a sibling folder. Resolve first, then fence to the private root.
  if (!pin.path || pin.path.startsWith('/') || /[\\\x00-\x1f]/.test(pin.path)) return deny('artifact-outside-vault');
  const file=resolve(relativeTo,pin.path);
  if (!file.startsWith(root+sep)) return deny('artifact-outside-vault');
  let stat;
  try {
    stat=lstatSync(file);
    if (realpathSync(file)!==file) return deny('artifact-outside-vault');
  } catch(e) { if(e instanceof VaultError)throw e; return deny('artifact-unavailable'); }
  if (!stat.isFile() || stat.size>limit) return deny('artifact-unavailable');
  const bytes=readFileSync(file);
  if (digest(bytes)!==pin.sha256) return deny('digest-mismatch');
  try {return {file,raw:JSON.parse(bytes.toString('utf8')) as unknown};}
  catch{return deny('invalid-artifact');}
}

export function checkVault(home:string, raw:unknown, sourceKnown:(s:Source)=>boolean, packageReader?:PackageReader) {
  const root=realpathSync(home);
  const entries=parseVault(raw).map(e=>{
    const base={key:e.key,kind:e.kind};
    try{
      if (!sourceKnown(e.source)) return deny('source-unverified');
      const manifest=readPinned(root,e.manifest,128_000);
      if (e.kind==='h68') {
        const coverage=parseScenarioManifest(manifest.raw).map((row,i)=>{
          const {archive,raw:record}=readH68Row(root,manifest.file,row,i);
          // The library owns ordinary Stamina/replay validation; never emit its original report or thrown text.
          try {
            const results=inspectArchivedScenarios(record,{matchId:row.matchId,rivalName:row.rivalName},row.scenarios);
            return {archive,scenarios:results.map(({scenario,status})=>({id:scenario,status:status==='verified'?'REUSABLE':'BLOCKED'}))};
          } catch {return deny('archive-not-verifiable');}
        });
        const ok=coverage.every(a=>a.scenarios.every(s=>s.status==='REUSABLE'));
        return {...base,status:ok?'REUSABLE':'BLOCKED',coverage};
      }
      if (!packageReader) return deny('sealed-package-required');
      const seal=readPinned(root,e.seal,512_000).raw as Seal;
      if (seal?.commit!==e.source.commit || seal.tree!==e.source.tree) return deny('seal-source-mismatch');
      const verdict=assessJourneys(dirname(manifest.file),manifest.raw,e.source,packageReader(seal,e.source));
      return {...base,status:verdict.ok?'REUSABLE':'BLOCKED',coverage:'cases' in verdict?verdict.cases:[],
        ...('reason' in verdict?{reason:verdict.reason}:{})};
    }catch(e){return {...base,status:'BLOCKED',reason:e instanceof VaultError?e.message:'validation-unavailable'};}
  });
  return {scope:'local technical evidence only',ok:entries.every(e=>e.status==='REUSABLE'),entries};
}

const git=(cwd:string,...args:string[])=>execFileSync('git',['-C',cwd,...args],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
function known(root:string,s:Source) {
  try { return git(root,'rev-parse',s.commit+'^{commit}')===s.commit && git(root,'rev-parse',s.commit+'^{tree}')===s.tree; }
  catch{return false;}
}
function packageCheck(work:string,seal:Seal,s:Source) {
  try {
    if (git(work,'rev-parse','HEAD')!==s.commit || git(work,'rev-parse','HEAD^{tree}')!==s.tree ||
        git(work,'status','--porcelain','--untracked-files=normal','--','.',':(exclude)node_modules')) return deny('package-checkout-mismatch');
    const dist=join(work,'dist');
    const {htmlHash}=verifyCandidateSeal(dist,seal,s);
    const entries=[...readFileSync(join(dist,'index.html'),'utf8').matchAll(/<script\b[^>]*\bsrc=["']\/(assets\/index-[a-zA-Z0-9_.-]+\.js)["'][^>]*>/g)];
    const entryHash=entries.length===1 && seal.files.find(x=>x.path===entries[0]![1])?.sha256;
    if (!entryHash) return deny('package-entry-unbound');
    return {htmlHash,entryHash};
  } catch(e){if(e instanceof VaultError)throw e;return deny('sealed-package-invalid');}
}

export function readPrivateVaultIndex(index:string) {
  const file=realpathSync(index), home=dirname(file);
  let insideGit=false;
  try{insideGit=git(home,'rev-parse','--is-inside-work-tree')==='true';}catch{/* external evidence directory */}
  if (insideGit || /(?:^|\/)dist(?:\/|$)/.test(home) || file!==resolve(index)) deny('private-index-must-be-outside-repository');
  const stat=lstatSync(file);
  if (!stat.isFile() || stat.size>64_000) deny('invalid-vault');
  const repository=fileURLToPath(new URL('../../',import.meta.url));
  return {home,raw:JSON.parse(readFileSync(file,'utf8')) as unknown,sourceKnown:(s:Source)=>known(repository,s)};
}

// Shared read-only pinning step. Consumers still enforce their own validation level.
function readH68Row(home:string, manifestFile:string, row:ReturnType<typeof parseScenarioManifest>[number], i:number) {
  const {raw}=readPinned(home,{path:row.file,sha256:row.sha256},4_000_000,dirname(manifestFile));
  return {archive:i+1,row,raw};
}

export function readPinnedH68Candidates(index:string,key:string) {
  const {home,raw,sourceKnown}=readPrivateVaultIndex(index);
  const e=parseVault(raw).find(entry=>entry.kind==='h68' && entry.key===key);
  if (!e) return [{key,archive:0,unavailable:'h68-entry-unavailable'}];
  try{
    if (!sourceKnown(e.source)) return deny('source-unverified');
    const manifest=readPinned(home,e.manifest,128_000);
    // The existing manifest caps this pool at eight records. Bad rows don't hide good ones.
    return parseScenarioManifest(manifest.raw).map((row,i)=>{
      try {return {...readH68Row(home,manifest.file,row,i),key};}
      catch(error){return {key,archive:i+1,unavailable:error instanceof VaultError?error.message:'validation-unavailable'};}
    });
  }catch(error){return [{key,archive:0,unavailable:error instanceof VaultError?error.message:'validation-unavailable'}];}
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try {
    const [index,checkout,...extra]=process.argv.slice(2);
    if (!index || extra.length) deny('usage: fixture-vault.ts <private-index.json> [sealed-checkout]');
    const {home,raw,sourceKnown}=readPrivateVaultIndex(index);
    const result=checkVault(home,raw,sourceKnown,
      checkout?(seal,s)=>packageCheck(realpathSync(checkout),seal,s):undefined);
    console.log(JSON.stringify(result,null,2));
    if (!result.ok) process.exitCode=1;
  }catch(e){
    console.log(JSON.stringify({ok:false,scope:'local technical evidence only',reason:e instanceof VaultError?e.message:'vault-unavailable'}));
    process.exitCode=1;
  }
}
