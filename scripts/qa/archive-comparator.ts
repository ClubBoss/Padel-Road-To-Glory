// Read-only triage for bounded A2/C2 comparisons. No replay or career access.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { checkRecordShape, D23_STAMINA_CAREER_KERNEL, type LiveMatchRecord } from '../../src/experimental/liveSettlement/record';
import { readPinnedH68Candidates } from './fixture-vault';

export interface ArchiveMetadata {
  law: unknown; stage: unknown; context: unknown; treatment: unknown; fixed: unknown;
  attempt: unknown; inputs: unknown;
  fingerprint: string;
}

export function compareArchiveMetadata(a:ArchiveMetadata,b:ArchiveMetadata) {
  const reasons:string[]=[];
  if(a.fingerprint===b.fingerprint) reasons.push('same-record');
  if(!equal(a.law,b.law)) reasons.push('different-law-or-profile');
  if(!equal(a.stage,b.stage)) reasons.push('different-stage');
  if(!equal(a.context,b.context) || !equal(a.attempt,b.attempt)) reasons.push('different-context');
  if(!equal(a.fixed,b.fixed)) reasons.push('uncontrolled-build-change');
  if(!equal(a.inputs,b.inputs)) reasons.push('different-recorded-input');
  if(equal(a.treatment,b.treatment)) reasons.push('no-treatment-change');
  if(reasons.length) return {status:'rejected',reasons};
  return {status:'comparable-incomplete',
    reasons:['earned-budget-unverified','equip-or-learning-authority-unverified','actual-contact-unverified']};
}

type Lane = 'A2'|'C2';
function metadata(record:LiveMatchRecord,lane:Lane,attemptNumber:number):ArchiveMetadata|undefined {
  const attempt=record.attempts[attemptNumber-1];
  if (!attempt) return undefined;
  const s=record.setup;
  const {angle,mastery,tendency,...otherProgression}=s.progression ?? {};
  return {
    law:[record.kernelVersion,record.scale,record.rulesVersion,record.setupVersion,s.heroMasteryV1,s.staminaCareerV1],
    stage:[s.frontierIndex,s.seq],
    context:[s.seed,s.rivalName,s.rivalStyleKind,s.partnerId,s.chemistry,s.styles,s.courtSideV1,s.playerSide,
      s.opponentPolicyV1,s.athletes.slice(1),record.changeover],
    treatment:lane==='C2' ? s.racketVariantV1 : [angle,mastery,tendency,s.talents.active],
    fixed:lane==='C2' ? [s.athletes[0].permanent,s.progression,s.talents]
      : [s.athletes[0],s.racketVariantV1,otherProgression,s.talents.eligible],
    attempt:attempt.spec,
    inputs:attempt.inputs,
    fingerprint:record.matchId,
  };
}

export function triage(index:string,key:string,lane:Lane,attempt:number) {
  const available:{label:{key:string;archive:number}; meta:ArchiveMetadata}[]=[];
  const unavailable:{key:string;archive:number;reason:string}[]=[];
  for (const item of readPinnedH68Candidates(index,key)) {
    const {key,archive}=item, label={key,archive};
    if ('unavailable' in item) {unavailable.push({...label,reason:item.unavailable ?? 'validation-unavailable'});continue;}
    let reason='ordinary-stamina-record-required';
    try {
      const r=checkRecordShape(item.raw);
      if ('matchId' in r && r.setup.champion===false && r.setup.bo3Leg===undefined && r.setup.staminaCareerV1===1 &&
          r.setup.a633CareerV1===undefined && r.kernelVersion===D23_STAMINA_CAREER_KERNEL) {
        reason='archive-identity-mismatch';
        if (r.matchId===item.row.matchId && r.setup.rivalName===item.row.rivalName) {
          reason='attempt-unavailable';
          const meta=metadata(r,lane,attempt);
          if (meta) {available.push({label,meta});continue;}
        }
      }
    } catch {reason='archive-not-verifiable';}
    unavailable.push({...label,reason});
  }
  const pairs=available.flatMap((a,i)=>available.slice(i+1).map(b=>({left:a.label,right:b.label,...compareArchiveMetadata(a.meta,b.meta)})));
  return {scope:'metadata triage only; not matched contact or an outcome',lane,attempt,
    status:pairs.some(p=>p.status==='comparable-incomplete')?'comparable-incomplete':'unavailable',pairs,unavailable};
}

if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try {
    const [path,key,lane,at,...extra]=process.argv.slice(2), attempt=Number(at);
    if(!path || !key || !/^[a-z][a-z0-9]{0,15}(?:-[a-z0-9]{1,15}){1,2}$/.test(key) || (lane!=='A2' && lane!=='C2') || !/^[1-9][0-9]{0,2}$/.test(at ?? '') ||
       attempt>400 || extra.length) throw new Error('invalid-arguments');
    console.log(JSON.stringify(triage(path,key,lane,attempt),null,2));
  } catch {
    console.log(JSON.stringify({status:'unavailable',reason:'invalid-or-unavailable-private-index-or-arguments'}));
    process.exitCode=1;
  }
}
