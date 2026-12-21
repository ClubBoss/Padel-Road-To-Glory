import { expect, it } from 'vitest';
import { ARCHIVE_GRADES, archivePurchaseAllowed, buyArchiveCase, type ArchiveTier, validArchive } from '../bplus/archive';
import { ALPHA_OUTFIT_SLOTS } from '../bplus/alphaOutfits';
import { outfitPacingEnabled } from '../bplus/equipmentMastery';
import { incExtension } from '../incrementalV02/extension';
import { creditSet } from '../../lib/legacies/progression';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate, encodeCandidate } from './candidateSave';

const ext=incExtension('phase2-200',2);
const seedBase=1796800400000;
const game=(pacing:boolean)=>new CandidateCareer(new MemoryAuthority(),true,true,ext,true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:pacing,
});
const gradeKey=Object.fromEntries(ARCHIVE_GRADES.map(grade=>[grade,null])) as Record<typeof ARCHIVE_GRADES[number], number|null>;

async function run(pacing:boolean, seed:number, horizon:number, targetTier:ArchiveTier = 1) {
  const initial=(await game(pacing).open(seed)).save;
  let {delta,rpg=initial.rpg!}=initial;
  const first={...gradeKey};
  for(let i=0;i<horizon;i++) {
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,canPlayChampion(delta),'balanced'),'balanced'),'balanced');
    expect(next.matchSeq).toBe(delta.matchSeq+1);
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>delta.wins});
    delta=next;
    if(archivePurchaseAllowed(delta,targetTier,{kind:'sport'},delta.archive!.revision)) delta=buyArchiveCase(delta,targetTier,{kind:'sport'},delta.archive!.revision);
    const owned=delta.archive!.owned;
    for(const grade of ARCHIVE_GRADES) {
      if(first[grade]===null && ALPHA_OUTFIT_SLOTS.every(slot=>owned.includes(`${targetTier}:${slot}:${grade}`))) first[grade]=delta.matchSeq;
    }
  }
  return { first, save:ext.reconcile({...initial,delta,rpg,result:{source:'canonical'}}) };
}

it('protects only the separate loopback pilot and verifies its settled case replay',async()=>{
  const flags='closedAlpha1=1&world7=1&career8=1&equipment-mastery=1&outfitStyles1=1&outfitPacing2=1';
  expect(outfitPacingEnabled('/playtest','localhost',new URLSearchParams(flags))).toBe(true);
  expect(outfitPacingEnabled('/playtest','localhost',new URLSearchParams(flags+'&outfitPacing2=1'))).toBe(false);
  expect(outfitPacingEnabled('/playtest','example.com',new URLSearchParams(flags))).toBe(false);
  const [normal, pilot] = await Promise.all([run(false,seedBase,300),run(true,seedBase,300)]);
  for(const [state,isPacing] of [[normal.save,false],[pilot.save,true]] as const) {
    expect(validArchive(state.delta)).toBe(true);
    expect(state.delta.archive!.cases.every(c=>c.masteryChest && c.draws.length===1 && c.cashCents===25*c.tier)).toBe(true);
    expect(decodeCandidate(encodeCandidate(state),true,true,false,false,true,true,isPacing)).not.toBeNull();
    expect(decodeCandidate(encodeCandidate(state),true,true,false,false,true,true,!isPacing)).toBeNull();
  }
  const cases=pilot.save.delta.archive!.cases;
  const baseline=normal.save.delta.archive!.cases;
  expect(cases.map(c=>[c.kind,c.tier,c.ppHalf,c.cashCents])).toEqual(baseline.map(c=>[c.kind,c.tier,c.ppHalf,c.cashCents]));
  const changed = cases.map(c => ({...c, draws:c.draws.map(d=>d.protection==='apparel'?{...d,protection:'dry' as const}:d)}));
  const stale = {...pilot.save,delta:{...pilot.save.delta,archive:{...pilot.save.delta.archive!,cases:changed}}};
  expect(decodeCandidate(encodeCandidate(stale),true,true,false,false,true,true,true)).toBeNull();

  expect(cases.some(c=>c.draws[0]?.protection==='apparel')).toBe(true);
  expect(cases.some(c=>c.draws[0]?.protection!=='apparel' &&
    (c.tier!==1 || c.draws[0]?.id.includes(':racket:') || c.draws[0]?.id.includes(':overgrip:')))).toBe(true);
  expect(cases.filter(c=>c.draws[0]?.protection==='apparel').every(c=>{
    const draw=c.draws[0]!;
    return !draw.duplicate && !draw.id.endsWith(':legendary') && ALPHA_OUTFIT_SLOTS.some(slot=>draw.id.includes(':'+slot+':'));
  })).toBe(true);
},15000);

it.skipIf(!process.env.PADEL_OUTFIT_PACING_COMPARE)('reports paired, censored real-reducer completion and reward distributions',async()=>{
  const horizon=300, seeds=Array.from({length:12},(_,i)=>seedBase+i);
  for(const tier of [1] as const) {
    for(const pacing of [false,true]) {
      const rows: {first:typeof gradeKey;paid:number;dup:number;racketGrip:number}[] = [];
      for(const seed of seeds) {
        const r=await run(pacing,seed,horizon,tier);
        const draws=r.save.delta.archive!.cases.flatMap(c=>c.draws);
        rows.push({first:r.first,paid:r.save.delta.archive!.cases.filter(c=>c.kind==='sport').length,
          dup:draws.filter(d=>d.duplicate).length,racketGrip:draws.filter(d=>d.id.includes(':racket:')||d.id.includes(':overgrip:')).length});
      }
      const stats=Object.fromEntries(ARCHIVE_GRADES.map(g=>{
        const completed=rows.flatMap(r=>r.first[g]===null?[]:[r.first[g]]).sort((a,b)=>a-b);
        const q=(fraction:number)=>completed[Math.ceil(rows.length*fraction)-1]??'>300';
        return [g,{n:completed.length,p25:q(.25),median:q(.5),p75:q(.75),min:completed[0]??null,max:completed.at(-1)??null}];
      }));
      console.info('OUTFIT_PACE',JSON.stringify({tier,pacing,horizon,n:rows.length,stats,rows}));
    }
  }
},90000);
