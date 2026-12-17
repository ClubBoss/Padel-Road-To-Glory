import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { matchIntent } from './waveX2Model';
import { currentSchoolSetupVisit, schoolSetupVisitStillMatches } from './schoolSetupVisit';
import { readFileSync } from 'node:fs';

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
