import { expect, it } from 'vitest';
import { freshRpg, allocate, creditSet } from '../../lib/legacies/progression';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { MemoryAuthority } from '../liveSettlement/authority';
import { incExtension } from '../incrementalV02/extension';
import { stageSetup } from './careerSetup';
import { effectiveAxes, type DeltaState } from '../w19/deltaEngine';
import { physicalBuildV1 } from './physicalV1';
import { ownWarmup, ownWarmupEnabled } from './ownWarmup';
import { PracticePoint, RACKET_CONVERGENCE_V1 } from './simulation';

const rpg = allocate(creditSet(freshRpg(),{id:'fixture',won:false}),'power');
async function middle() {
  const career = new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2));
  const {save:{delta}} = await career.open(1796800400000);
  // Model-only isolated later state, not a qualification or authentic receipt fixture.
  return {...delta,cleared:1,matchSeq:1,preparedAxis:'agility',archive:{...delta.archive!,
    owned:['1:racket:rare','1:shoes:common'],equipped:{racket:'1:racket:rare',shoes:'1:shoes:common'}}} satisfies DeltaState;
}

it('is a deliberate ordinary online opt-in, and rejects duplicate/debug/pinned entry', () => {
  expect(ownWarmupEnabled('?ownWarmup1=1')).toBe(true);
  for (const search of ['','?ownWarmup1=1&ownWarmup1=1','?ownWarmup1=1&proof=1','?ownWarmup1=1&offline=1','?ownWarmup1=1&localoffline=1','?ownWarmup1=1&rehearsal=glass']) {
    expect(ownWarmupEnabled(search)).toBe(false);
  }
});

it('transfers exact permanent physical axes and owned kit to an actual separate ordinary high-feed contact', async () => {
  const s = await middle(), before = structuredClone(s);
  const loaded = ownWarmup(s,rpg,'Lina & Hugo');
  expect(loaded).toBeDefined();
  if (!loaded) return;
  expect(loaded.source).toBe('intermediate');
  const axes = effectiveAxes({...s,preparedAxis:undefined});
  expect(loaded.builds.alex).toEqual(physicalBuildV1({...axes,power:axes.power+1}));
  expect(loaded.equipment?.rawNative?.racket).toBe('1:racket:rare');
  expect(loaded.equipment?.rawNative?.shoes).toBe('1:shoes:common');
  const stock = stageSetup('intermediate').setup;
  expect(loaded.setup).toEqual(stock);
  const point = new PracticePoint('prep_attack',undefined,stock.styles,loaded.builds,'near',undefined,RACKET_CONVERGENCE_V1);
  while (!point.result && point.tick < 1200) point.step(null);
  expect(point.events.find(e=>e.kind==='stroke' && e.actor==='alex')).toMatchObject({action:'smash'});
  expect(s).toEqual(before);
});

it('fails closed for identity, unowned/wrong-slot gear, active development or Arena', async () => {
  const s = await middle();
  expect(ownWarmup(s,rpg,'Mia & Leo')).toBeUndefined();
  expect(ownWarmup({...s,archive:{...s.archive,owned:[]}},rpg,'Lina & Hugo')).toBeUndefined();
  expect(ownWarmup({...s,archive:{...s.archive,equipped:{racket:'1:shoes:common'}}} as unknown as DeltaState,rpg,'Lina & Hugo')).toBeUndefined();
  expect(ownWarmup({...s,matchSeq:2},rpg,'Lina & Hugo')).toBeUndefined();
  expect(ownWarmup({...s,cleared:3},rpg,'Lina & Hugo')).toBeUndefined();
});

it('uses both complementary actual return/cover roles against the stock practice server', async()=>{
  const {partnerWarmup,partnerWarmupReturn,partnerWarmupServe}=await import('./partnerWarmup');
  const s=await middle(), before=structuredClone(s);
  const loaded=partnerWarmup(s,rpg,'Lina & Hugo')!;
  expect(loaded).toBeDefined();
  const receivers = [];
  for (const role of ['return','cover'] as const) {
    const p=new PracticePoint('serve',16,loaded.setup.styles,loaded.builds,'near',partnerWarmupServe(role),RACKET_CONVERGENCE_V1);
    const other=role==='return'?p.athletes[1]!:p.athletes[0]!;
    const oldX=other.x,oldZ=other.z;
    expect(oldZ).toBeCloseTo(2.6);
    // Use normal touch input only as the covering athlete in the second run;
    // the responding Mateo remains an ordinary team-mate, not a scripted hit.
    while (!p.result && p.tick<1200) p.step(role==='cover' && p.tick>80 && p.tick<100?{x:0,z:.6}:null);
    receivers.push(partnerWarmupReturn(p.events));
    if (role==='cover') expect(p.events.some(e=>e.kind==='authority' && e.authority==='manual')).toBe(true);
    expect(Math.hypot(other.x-oldX,other.z-oldZ)).toBeGreaterThan(.1);
  }
  expect(receivers).toEqual(['alex','mateo']);
  expect(partnerWarmup({...s,trialPartner:'partner_sofia'},rpg,'Lina & Hugo')).toBeUndefined();
  expect(partnerWarmup({...s,athlete:{...s.athlete,selectedPartnerId:'partner_sofia'}},rpg,'Lina & Hugo')).toBeUndefined();
  expect(s).toEqual(before);
});

it('uses an already signed partner’s real build in the same no-stakes feed without expanding the warmup gate',async()=>{
  const {partnerWarmup,partnerWarmupReturn,partnerWarmupServe,partnerWarmupName}=await import('./partnerWarmup');
  const {getPartnerGrowth}=await import('../../core/progression/partnerGrowth');
  const mateo=await middle();
  const selectedSofia={...mateo,athlete:{...mateo.athlete,selectedPartnerId:'partner_sofia'}};
  expect(partnerWarmup(selectedSofia,rpg,'Lina & Hugo')).toBeUndefined();
  const sofia={...selectedSofia,athlete:{...selectedSofia.athlete,story:{...selectedSofia.athlete.story,
    pairHistory:{partner_sofia:{played:1,wins:0,sessions:0}}}}};
  const cached=JSON.stringify(sofia);
  const a=partnerWarmup(mateo,rpg,'Lina & Hugo')!;
  const b=partnerWarmup(sofia,rpg,'Lina & Hugo')!;
  expect(b.setup.partnerId).toBe('partner_sofia');
  expect(b.setup.athletes[1].name).toBe('Sofia Navarro');
  expect(partnerWarmupName(b.setup.partnerId,true)).toBe('София');
  const growth=getPartnerGrowth(sofia.athlete,b.setup.partnerId);
  expect(b.builds.mateo).toEqual(physicalBuildV1(growth.effectiveAxes,growth.chemistry));
  expect(b.builds.alex).toEqual(a.builds.alex);
  expect(b.builds.mia).toEqual(a.builds.mia);
  expect(b.builds.leo).toEqual(a.builds.leo);
  expect(b.equipment).toEqual(a.equipment);
  expect(b.setup.styles).toEqual(a.setup.styles);
  const run=(fixture:typeof b,role:'return'|'cover')=>{
    const point=new PracticePoint('serve',16,fixture.setup.styles,fixture.builds,'near',
      partnerWarmupServe(role),RACKET_CONVERGENCE_V1);
    while (!point.result && point.tick<1200) point.step(null);
    return {returned:partnerWarmupReturn(point.events),
      contact:point.events.find(e=>e.kind==='stroke' && e.actor==='mateo')};
  };
  expect(run(b,'return').returned).toBe('alex');
  const aCover=run(a,'cover'), bCover=run(b,'cover');
  expect(aCover.returned).toBe('mateo');
  expect(bCover.returned).toBe('mateo');
  const c=aCover.contact, d=bCover.contact;
  if (c?.kind!=='stroke' || d?.kind!=='stroke') throw new Error('Missing matched legal return');
  expect(c.tick).toBe(d.tick);
  expect(c.action).toBe(d.action);
  expect(Math.abs(c.reach-d.reach)).toBeGreaterThan(.1);
  expect(partnerWarmup({...sofia,cleared:3},rpg,'Lina & Hugo')).toBeUndefined();
  expect(partnerWarmup({...sofia,trialPartner:'partner_mateo'},rpg,'Lina & Hugo')).toBeUndefined();
  expect(JSON.stringify(sofia)).toBe(cached);
});

it('uses the selected receiving half when rehearsing both roles with a regular signed partner',async()=>{
  const {partnerWarmup,partnerWarmupReturn,partnerWarmupServe}=await import('./partnerWarmup');
  const career=await middle();
  const selected={...career,athlete:{...career.athlete,selectedPartnerId:'partner_sofia',story:{...career.athlete.story,
    pairHistory:{partner_sofia:{played:1,wins:0,sessions:0}}}}};
  const before=JSON.stringify(selected);
  for (const side of ['left','right'] as const) {
    const loaded=partnerWarmup(selected,rpg,'Lina & Hugo',side)!;
    expect(loaded.setup.courtSideV1).toBe(side);
    expect(loaded.builds.alex?.courtSideV1).toBe(side);
    const lane=side==='left'?-1:1;
    for (const role of ['return','cover'] as const) {
      const p=new PracticePoint('serve',16,loaded.setup.styles,loaded.builds,'near',
        partnerWarmupServe(role,loaded.setup.courtSideV1),RACKET_CONVERGENCE_V1);
      const [alex,sofia]=p.athletes;
      expect(Math.sign(alex!.x)).toBe(lane);
      expect(Math.sign(sofia!.x)).toBe(-lane);
      expect([alex!.z,sofia!.z]).toEqual(role==='return'?[8,2.6]:[2.6,8]);
      while (!p.result && p.tick<1200) p.step(null);
      expect(p.events.some(e=>e.kind==='surface' && e.surface==='floor' && e.team==='near')).toBe(true);
      expect(partnerWarmupReturn(p.events)).toBe(role==='return'?'alex':'mateo');
    }
  }
  expect(JSON.stringify(selected)).toBe(before);
});

it('plays the selected pair plan on the same fixture and leaves all partner, gear and side inputs alone',async()=>{
  const {partnerWarmup,partnerWarmupServe}=await import('./partnerWarmup');
  const career=await middle();
  const selected={...career,athlete:{...career.athlete,selectedPartnerId:'partner_sofia',story:{...career.athlete.story,
    pairHistory:{partner_sofia:{played:1,wins:0,sessions:0}}}}};
  const snapshot=JSON.stringify(selected);
  const attack=partnerWarmup(selected,rpg,'Lina & Hugo','left','net_pressure')!;
  const defend=partnerWarmup(selected,rpg,'Lina & Hugo','left','patient_defense')!;
  expect(attack.setup.styles.near).toBe('attacking');
  expect(defend.setup.styles.near).toBe('defensive');
  expect(attack).toEqual({...defend,setup:{...defend.setup,styles:{...defend.setup.styles,near:'attacking'}}});
  const run=(loaded:typeof attack)=>{
    const p=new PracticePoint('serve',16,loaded.setup.styles,loaded.builds,'near',
      partnerWarmupServe('return','left'),RACKET_CONVERGENCE_V1);
    while(!p.result && p.tick<180) p.step(null);
    const stroke=p.events.find(e=>e.kind==='stroke' && (e.actor==='alex' || e.actor==='mateo'));
    return {p,stroke};
  };
  const a=run(attack), d=run(defend);
  expect(a.stroke?.kind).toBe('stroke');
  expect(d.stroke?.kind).toBe('stroke');
  expect(a.stroke).toMatchObject({actor:'alex',action:'forehand'});
  expect(d.stroke).toMatchObject({actor:'alex',action:'lob'});
  expect(a.stroke?.tick).toBe(d.stroke?.tick);
  expect(JSON.stringify(selected)).toBe(snapshot);
});
