import { describe, expect, it } from 'vitest';
import { initializeCareerWorld, careerPartnerEligible, ELITE_CASE_CAP } from './career';
import { initializeDevelopment, startHomeProgram } from '../v10c/development';
import { initializeEquipment, openEquipmentCase, equipFrame, validEquipment } from '../v10b/rewards';
import { careerVariant, PR42_KEY } from '../v8c/variant';
import { advanceDelta, buyHomeTrainingEquipment, canPlayChampion, createDelta, deltaRival, deltaTourAllowedPlans, improveDeltaAxis, inviteDeltaTrial, lockDeltaTactic, playDeltaMatch, prepareDeltaMatch, settleDeltaMatch, startDeltaTour, switchDeltaPartner, type DeltaState, type DeltaArenaEvent } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { getRivalProfile } from '../../core/match/rivalProfiles';

const now=1796600000000;
const base=(seed=now)=>initializeDevelopment(initializeEquipment(createDelta(seed)));
const fresh=(seed=now)=>initializeCareerWorld(base(seed));
function load(s:DeltaState):DeltaState {const next=deserializeDelta(serializeDelta(s));expect(next).not.toBeNull();return next!;}
function improve(s:DeltaState):DeltaState {
  const axis=(['power','agility','control'] as const).reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);
  s=buyHomeTrainingEquipment(s,axis);
  s=advanceDelta(startHomeProgram(s,axis,true),s.clockMs+1800000);
  s=improveDeltaAxis(s,axis);
  for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
  const frame=s.equipment!.owned.find(id=>id==='kingfisher'||id==='overhead'||id==='placement'||id==='club-drive');
  return frame?equipFrame(s,frame):s;
}
function play(s:DeltaState, champion=canPlayChampion(s), event?:DeltaArenaEvent, elite=false, captureTour=false):DeltaState {
  const r=deltaRival(s,champion,'club',event,elite);
  const plan=getRivalProfile(r.name,r.axes).recommendedPlan;
  const draft=prepareDeltaMatch(s,champion,plan,event,elite);
  expect(draft.draft).not.toBeNull();
  const tactic=event&&s.tour?.active?.format==='styles'?(deltaTourAllowedPlans(s.tour,event)[0]??plan):plan;
  const locked=load(lockDeltaTactic(draft,tactic));
  const after=load(settleDeltaMatch(locked,tactic,captureTour));
  expect(after.matchSeq).toBe(s.matchSeq+1);
  expect(after.athlete.economy.cashCents-s.athlete.economy.cashCents).toBe(after.last!.cashCents);
  expect(after.xp-s.xp).toBe(after.last!.xp);
  expect(settleDeltaMatch(after,tactic)).toBe(after);
  return after;
}
describe('V10.D career proof',()=>{
  it('isolates namespace, preserves a progressed comparator and matches the first set',()=>{
    const original=base();
    const a=prepareDeltaMatch(original,false,'balanced');
    const b=prepareDeltaMatch(fresh(),false,'balanced');
    expect(b.draft).toEqual(a.draft);
    const old=settleDeltaMatch(a,'balanced');
    const candidate=settleDeltaMatch(b,'balanced');
    expect(candidate.last).toEqual(old.last);
    expect(candidate.equipment).toEqual(old.equipment);
    const imported=load(initializeCareerWorld(old));
    const {world,...rest}=imported;
    expect(rest).toEqual(old);
    expect(world!.importedSets).toBe(old.matchSeq);
    expect(careerVariant('?v10d=1&import=pr42').key).not.toBe(PR42_KEY);
    expect(careerVariant('?v10d=1&import=pr42').languageHref(false)).toContain('v10d=1&import=pr42&lang=ru');
  });
  it('settles real title sets, requires two wins, retains qualification after defeats, and preserves rewards',()=>{
    let s=fresh();
    let firstWon=false, loss=false, seriesLost=false;
    for(let i=0;i<100&&s.cleared===0;i++){
      const before=s;
      s=play(s);
      if(before.localWins>=2){
        const last=s.world!.lastSeries!;
        if(last.won===1&&last.lost<2){firstWon=true;expect(s.cleared).toBe(0);expect(s.localWins).toBeGreaterThanOrEqual(2);expect(s.equipment!.cases.some(c=>c.id==='milestone:title:1')).toBe(false);}
        if(s.last!.match.winner==='opponent_pair'){loss=true;expect(s.localWins).toBeGreaterThanOrEqual(2);}
        if(last.lost===2){seriesLost=true;expect(s.world!.series).toEqual({won:0,lost:0});}
      }
      if(i>=12)s=improve(s);
    }
    expect(firstWon&&loss&&seriesLost).toBe(true);
    expect(s.cleared).toBe(1);
    expect(s.world!.lastSeries!.won).toBe(2);
    expect(s.equipment!.cases.filter(c=>c.id==='milestone:title:1')).toHaveLength(1);
    expect(s.equipment!.cases.filter(c=>c.id==='win:0:2')).toHaveLength(1);
    expect(s.world!.rivals['Inez & Dani']!.played).toBeGreaterThan(2);
  });
  it('earns introductions, trials and switching without deleting pair history',()=>{
    let s=fresh(now+13);
    expect(careerPartnerEligible(s,'partner_lucas')).toBe(s.athlete.selectedPartnerId==='partner_lucas');
    for(let i=0;i<100&&s.cleared===0;i++)s=improve(play(s));
    expect(s.cleared).toBe(1);
    const old=s.athlete.selectedPartnerId;
    const candidate=old==='partner_sofia'?'partner_mateo':'partner_sofia';
    const before=s;
    s=inviteDeltaTrial(s,candidate);
    expect(s.trialPartner).toBe(candidate);
    s=play(s,false);
    expect(s.last!.match.partnerName).not.toBe(before.last!.match.partnerName);
    expect(s.athlete.story.pairHistory?.[candidate]?.played).toBe(1);
    s=load(switchDeltaPartner(s,candidate));
    expect(s.athlete.selectedPartnerId).toBe(candidate);
    expect(s.athlete.story.pairHistory?.[old]).toEqual(before.athlete.story.pairHistory?.[old]);
    s=load(switchDeltaPartner(s,old));
    expect(s.athlete.selectedPartnerId).toBe(old);
  });
  it('plays through the championship, distinct cups and elite tour using real earned settlements',()=>{
    let s=fresh(now+5);
    for(let i=0;i<180&&s.cleared<4;i++)s=improve(play(s));
    expect(s.cleared).toBe(4);
    expect(s.titles).toBe(4);
    const events=['glass','overhead','precision'] as const;
    for(const event of events)for(let i=0;i<70&&!s.arenaMedals?.includes(event);i++){
      s=improve(play(s,canPlayChampion(s),canPlayChampion(s)?event:undefined));
    }
    expect(s.arenaMedals).toHaveLength(3);
    let sawNonCountingRound = false;
    for(const elite of [false,true]){
      s=load(startDeltaTour(s,'styles',elite));
      expect(s.tour?.active).toBeDefined();
      for(let i=0;i<160&&s.tour?.active;i++){
        const event=events.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e))!;
        const before=s;
        s=improve(play(s,canPlayChampion(s),canPlayChampion(s)?event:undefined,elite&&canPlayChampion(s),true));
        if (s.tour?.active) {
          expect(s.tour.latest).toEqual(before.tour?.latest);
          if (s.last?.match.winner==='opponent_pair') {
            expect(s.tour.active.rounds).toEqual(before.tour?.active?.rounds);
            sawNonCountingRound=true;
          }
        }
      }
      expect(s.tour?.active).toBeUndefined();
      const edition=elite?'elite':'regular';
      const receipt=s.tour?.latest?.[edition]?.styles;
      expect(receipt).toMatchObject({ordinal:1});
      expect(receipt?.rounds.at(-1)?.seq).toBe(s.matchSeq);
      expect(new Set(receipt?.rounds.map(r=>r.event))).toEqual(new Set(events));
      expect(new Set(receipt?.rounds.map(r=>r.tactic)).size).toBe(events.length);
      expect(load(s).tour?.latest?.[edition]?.styles).toEqual(receipt);
      expect(settleDeltaMatch(s,'balanced')).toBe(s);
    }
    expect(sawNonCountingRound).toBe(true);
    expect(s.tour?.eliteCompleted?.styles).toBe(1);
    expect(s.equipment!.cases.filter(c=>c.id.startsWith('milestone:elite:')).map(c=>c.id)).toEqual(['milestone:elite:styles:1']);
    expect(validEquipment(s)).toBe(true);
    for(let completed=1;completed<=ELITE_CASE_CAP;completed++){
      s=startDeltaTour(s,'styles',true);
      for(let i=0;i<200&&s.tour?.active;i++){
        const event=events.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e))!;
        s=improve(play(s,canPlayChampion(s),canPlayChampion(s)?event:undefined,canPlayChampion(s),completed !== ELITE_CASE_CAP));
      }
      expect(s.tour?.active).toBeUndefined();
      expect(s.equipment!.cases.filter(c=>c.id.startsWith('milestone:elite:'))).toHaveLength(Math.min(ELITE_CASE_CAP,completed+1));
    }
    expect(s.tour?.eliteCompleted?.styles).toBe(ELITE_CASE_CAP+1);
    expect(s.tour?.latest?.elite?.styles?.ordinal).toBe(ELITE_CASE_CAP);
    expect(s.tour?.latest?.regular?.styles?.ordinal).toBe(1);
    expect(validEquipment(s)).toBe(true);
    expect(s.development!.equipment).toHaveLength(3);
    expect(s.athlete.axes.power).toBeGreaterThan(10);
  },30000);
  it('honors an imported in-flight PR42 title without retroactively changing the stakes',()=>{
    let old=base(now+2);
    for(let i=0;i<100&&!canPlayChampion(old);i++)old=improve(play(old,false));
    expect(canPlayChampion(old)).toBe(true);
    old=prepareDeltaMatch(old,true,'balanced');
    const imported=load(initializeCareerWorld(old));
    expect(imported.world!.legacyTitleSeq).toBe(old.draft!.seq);
    const a=settleDeltaMatch(old,'balanced'), b=load(settleDeltaMatch(imported,'balanced'));
    const {world,...preserved}=b;
    expect(preserved).toEqual(a);
    expect(world!.legacyTitleSeq).toBeUndefined();
  });
  it('rejects inconsistent saved rival and series history',()=>{
    const s=playDeltaMatch(fresh(),false,'balanced');
    expect(deserializeDelta(serializeDelta({...s,world:{...s.world!,rivals:{}}}))).toBeNull();
    expect(deserializeDelta(serializeDelta({...s,world:{...s.world!,series:{won:2,lost:0}}}))).toBeNull();
  });
});
