import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { matchIntent } from './waveX2Model';
import { currentSchoolSetupVisit, earnedSchoolTactic, schoolSetupVisitStillMatches } from './schoolSetupVisit';
import { readFileSync } from 'node:fs';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { styleForPlan } from '../livePractice/sportingSetup';
import { canPlayChampion, prepareDeltaMatch } from '../w19/deltaEngine';

it('can return only the same reached school from the same actual ordinary Live prep visit', () => {
  const state = {...createArchiveCareer(1000,'sport-stable'),cleared:2,matchSeq:10};
  const next = matchIntent(state,{kind:'ordinary',name:'Marcos & Elena'})!;
  const visit = currentSchoolSetupVisit(state,'kiln','kiln',next,true);
  expect(visit).toMatchObject({school:'kiln',seq:10,frontier:2,rival:'Marcos & Elena'});
  expect(schoolSetupVisitStillMatches(visit,state,'kiln',next,true)).toBe(true);
  for (const [saved, current, school, intent] of [
    [undefined,state,'kiln',next],
    [visit,{...state,matchSeq:11},'kiln',next],
    [visit,{...state,athlete:{...state.athlete,createdAtMs:9999}},'kiln',next],
    [visit,{...state,cleared:3},'kiln',next],
    [visit,{...state,draft:{rivalName:next.rivalName} as NonNullable<typeof state.draft>},'kiln',next],
    [visit,state,'bedrock',next],
    [visit,state,'kiln',matchIntent(state,{kind:'ordinary',name:'Nadia & Victor'})],
    [visit,state,'kiln',{...next,live:false}],
    [visit,state,'kiln',{...next,champion:true}],
  ] as const) expect(schoolSetupVisitStillMatches(saved,current,school,intent,true)).toBe(false);
  expect(currentSchoolSetupVisit(state,'bedrock','kiln',next,true)).toBeUndefined();
  expect(currentSchoolSetupVisit(state,'slipstream','slipstream',next,false)).toBeUndefined();
});

it('returns to the school focus request, not Journal, a new matchup or a start', () => {
  const src=readFileSync(new URL('./WaveX2CareerView.tsx',import.meta.url),'utf8');
  expect(src).toMatch(/data-testid="wx-return-to-current-school"[\s\S]*?go\('career'\);\s*requestJournalSchool\(request => request \+ 1\);/);
});


it.each([
  [2, 'kiln', 'net_pressure', 'attacking'],
  [3, 'bedrock', 'patient_defense', 'defensive'],
] as const)('brings the earned %s school lesson to the exact named ordinary setup', (stage, school, plan, style) => {
  const state = {...createArchiveCareer(1000,'sport-stable'),cleared:stage,titles:stage,matchSeq:10};
  const rival = FRONTIERS[stage]!.ordinaryRivals[1]!.name;
  const next = matchIntent(state,{kind:'ordinary',name:rival})!;
  const tact = earnedSchoolTactic(state,school,school,next,true,false);
  expect(tact).toMatchObject({plan,visit:{school,frontier:stage,rival,champion:false}});
  expect(styleForPlan(tact!.plan)).toBe(style);
  const drafted = prepareDeltaMatch(state,false,tact!.plan,undefined,false,rival);
  expect(drafted.draft).toMatchObject({plan,rivalName:rival,champion:false});
  expect(state.draft).toBeNull();
});

it('never offers a school tactic against a title, blocked or other rival, or over saved preparation', () => {
  const base=createArchiveCareer(1000,'sport-stable');
  const state = {...base,cleared:2,titles:2,matchSeq:10,localWins:2};
  expect(canPlayChampion(state)).toBe(true);
  const ordinary = matchIntent(state,{kind:'ordinary',name:'Marcos & Elena'})!;
  const title = matchIntent(state,{kind:'title'})!;
  const offer=(snapshot=state,intent=ordinary,school='kiln',current='kiln',remembered=false)=>
    earnedSchoolTactic(snapshot,school,current,intent,true,remembered);
  expect(offer()).toBeTruthy();
  expect(offer(state,ordinary,'kiln','kiln',true)).toBeUndefined();
  expect(offer(state,title)).toBeUndefined();
  expect(offer(state,{...ordinary,arenaEvent:'glass'})).toBeUndefined();
  expect(offer(state,{...ordinary,rivalName:'Nadia & Victor'})).toBeUndefined();
  expect(offer(state,{...ordinary,live:false})).toBeUndefined();
  expect(offer(state,ordinary,'bedrock','kiln')).toBeUndefined();
  expect(offer({...state,titles:1})).toBeUndefined();
  expect(offer({...state,trialPartner:'partner_sofia'})).toBeUndefined();
  expect(offer({...state,tour:{active:{}} as NonNullable<typeof state.tour>})).toBeUndefined();
  expect(offer(prepareDeltaMatch(state,false,'balanced',undefined,false,'Marcos & Elena'))).toBeUndefined();
});
