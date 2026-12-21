import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compareArchiveMetadata, triage, type ArchiveMetadata } from './archive-comparator';

// Metadata-only unit fixtures; no match, earned inventory or contact is asserted.
const fixture: ArchiveMetadata = {
  law: ['kernel', 1], stage: [2], context: ['opaque'],
  treatment: 'control', fixed: [1], inputs: [{tick: 1, move: null}], attempt: ['alex', 1, false],
  fingerprint: 'opaque-a',
};
const other = { ...fixture, treatment: 'drive', fingerprint: 'opaque-b' };
describe('detached ordinary Live comparison triage', () => {
  it('shortlists only for further evidence collection, not for acceptance', () => {
    expect(compareArchiveMetadata(fixture, other)).toEqual({
      status: 'comparable-incomplete',
      reasons: ['earned-budget-unverified', 'equip-or-learning-authority-unverified', 'actual-contact-unverified'],
    });
  });
  it('rejects incompatible law, stage, setup, effort and uncontrolled changes', () => {
    expect(compareArchiveMetadata(fixture, {
      ...other, law: ['other'], stage: [3], context: ['other'], fixed: [2], inputs: [],
    })).toEqual({
      status: 'rejected',
      reasons: ['different-law-or-profile', 'different-stage', 'different-context', 'uncontrolled-build-change', 'different-recorded-input'],
    });
  });
  it('rejects copies and absent treatment changes', () => {
    expect(compareArchiveMetadata(fixture, fixture).reasons).toEqual(['same-record', 'no-treatment-change']);
  });
});

it('checks private pinned inputs and rejects a non-record without printing identifiers', () => {
  const root=realpathSync(mkdtempSync(join(tmpdir(),'padel-comparison-test-')));
  const put=(path:string,data:unknown)=>{
    const bytes=JSON.stringify(data);
    writeFileSync(join(root,path),bytes);
    return {path,sha256:createHash('sha256').update(bytes).digest('hex')};
  };
  const git=(ref:string)=>execFileSync('git',['rev-parse',ref],{encoding:'utf8'}).trim();
  try{
    const record=put('example.json',{row:{payload:'opaque-example-only'}});
    const manifest=put('archives.json',{archives:[{
      file:record.path,sha256:record.sha256,matchId:'opaque-match',rivalName:'opaque-rival',scenarios:['post-glass'],
    }]});
    const index=put('index.json',{version:1,entries:[{
      key:'court-check',kind:'h68',sample:'detached-disposable-qa',source:{commit:git('HEAD'),tree:git('HEAD^{tree}')},manifest,
    }]});
    const report=()=>triage(join(root,index.path),'court-check','C2',1);
    const first=report();
    expect(first.status).toBe('unavailable');
    expect(first.unavailable[0]).toMatchObject({archive:1,reason:'ordinary-stamina-record-required'});
    expect(JSON.stringify(first)).not.toMatch(/opaque-|archives.json|example.json/);
    put('example.json',{different:true});
    expect(report().unavailable[0]).toMatchObject({archive:1,reason:'digest-mismatch'});
  } finally {rmSync(root,{recursive:true,force:true});}
});
