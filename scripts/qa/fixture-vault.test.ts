import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';

const hash = (contents: string) => createHash('sha256').update(contents).digest('hex');
const origin = {commit:'a'.repeat(40),tree:'b'.repeat(40)};
const work: string[] = [];
afterEach(() => { for (const dir of work.splice(0)) rmSync(dir,{recursive:true,force:true}); });
function files() {
  const root = mkdtempSync(join(tmpdir(),'padel-vault-'));
  work.push(root); mkdirSync(join(root,'qa'));
  const put = (path:string, data:unknown) => {
    const bytes = JSON.stringify(data);
    writeFileSync(join(root,path),bytes);
    return {path,sha256:hash(bytes)};
  };
  return {root,put};
}
const entry=(key:string, manifest:ReturnType<ReturnType<typeof files>['put']>) =>
  ({key, kind:'h68', sample:'detached-disposable-qa', source:origin, manifest});
const archivePin={file:'record.json',sha256:hash('{"row":{"payload":"private-save-ids"}}'),
  matchId:'private-match',rivalName:'private-rival',scenarios:['deuce-receive']};

it('accepts only explicit bounded disposable provenance entries and fails closed on duplicates', async () => {
  const { parseVault } = await import('./fixture-vault');
  const record = entry('court-check',{path:'qa/input.json',sha256:'a'.repeat(64)});
  expect(parseVault({version:1,entries:[record]})).toHaveLength(1);
  expect(() => parseVault({version:1,entries:[record,{...record}]})).toThrow('duplicate-entry');
  expect(() => parseVault({version:1,entries:[{...record,sample:'personal'}]})).toThrow('unreviewed-entry');
  expect(() => parseVault({version:1,entries:[{...record,source:{...origin,tree:'unverified'}}]})).toThrow('invalid-source');
});
it('pins originals and refuses an attached save passed as an ordinary detached H68 record, without printing IDs', async () => {
  const { checkVault } = await import('./fixture-vault');
  const { root, put } = files();
  const ref = put('qa/input.json',{archives:[archivePin]});
  const artifact = entry('court-check',ref);
  put('qa/record.json',{row:{payload:'private-save-ids'}});
  let r = checkVault(root,{version:1,entries:[artifact]},()=>true);
  expect(r.entries).toEqual([{key:'court-check',kind:'h68',status:'BLOCKED',reason:'archive-not-verifiable'}]);
  expect(JSON.stringify(r)).not.toMatch(/private-|qa\/record|qa\/input/);
  put('qa/record.json',{different:'bytes'});
  r = checkVault(root,{version:1,entries:[artifact]},()=>true);
  expect(r.entries[0]).toMatchObject({reason:'digest-mismatch'});
  expect(checkVault(root,{version:1,entries:[artifact]},()=>false).entries[0]).toMatchObject({reason:'source-unverified'});
});
it('does not follow file aliases or read outside the private vault', async () => {
  const { checkVault } = await import('./fixture-vault');
  const { root, put } = files();
  const file = put('qa/input.json',{archives:[{...archivePin,file:'ref.json'}]});
  symlinkSync(join(root,'qa','input.json'),join(root,'qa','ref.json'));
  expect(checkVault(root,{version:1,entries:[entry('court-check',file)]},()=>true).entries[0]).toMatchObject({reason:'artifact-outside-vault'});
  const path = {...file,path:'../not-here.json'};
  expect(checkVault(root,{version:1,entries:[entry('court-check',path)]},()=>true).entries[0]).toMatchObject({reason:'artifact-outside-vault'});
});
it('delegates partial journey coverage to the existing verdict and never calls it accepted', async () => {
  const { checkVault } = await import('./fixture-vault');
  const { root, put } = files();
  const seal = put('qa/seal.json',{version:1,...origin});
  const manifest = put('qa/journeys.json',{version:1,candidate:origin,profile:'career-mastery',cases:{}});
  const vault = {version:1,entries:[{...entry('late-check',manifest),kind:'journeys',seal}]};
  const actual = checkVault(root,vault,()=>true,()=>({htmlHash:'a'.repeat(64),entryHash:'b'.repeat(64)}));
  expect(actual.entries[0]).toMatchObject({key:'late-check',status:'BLOCKED',coverage:[
    {id:'fresh-to-match',status:'BLOCKED',reason:'case-missing'},
    {id:'resume-one-payout',status:'BLOCKED',reason:'case-missing'},
    {id:'late-next-step',status:'BLOCKED',reason:'case-missing'},
  ]});
});
