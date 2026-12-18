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
