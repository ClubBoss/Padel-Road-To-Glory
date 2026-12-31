import { expect,it } from 'vitest';
import type { LiveMatchRecord,RecorderCheckpoint } from './record';
import { setupDigestOf,verifyLiveRecord } from './record';
import { digestOf } from './digest';
import { setupForHistoricalDigest } from './setupCompatibility';
import { restoreCheckpoint } from './isolation';
import { checkpointScale } from './finishCareer';
import { stableSmoothKitUnits,historicalSmoothPointValues,compatibleSmoothKitPoints } from '../bplus/smoothKitCompatibility';
import { smoothGearUnitsV6 } from '../bplus/integerRarityPoolV6';
import { validStaminaCareerSetup } from '../livePractice/sportingSetup';
import data from './smooth-kit-cross-engine.fixture.json';

// Genuine same-carrier, same-owned-equipment, same 5:3 ordinary Live set
// recorded independently before the fix under Node V8 24.24 and Chromium
// 158.0.8127.0. Both exact original record digests and prefixes are retained.
const node=data.node.record as unknown as LiveMatchRecord,chrome=data.chromium.record as unknown as LiveMatchRecord;
const nodeCp=data.node.checkpoint as unknown as RecorderCheckpoint,chromeCp=data.chromium.checkpoint as unknown as RecorderCheckpoint;
const reseal=(r:LiveMatchRecord):LiveMatchRecord=>{
  const setupDigest=setupDigestOf(r.setup,r.scale);
  return {...r,setupDigest,outcomeDigest:digestOf(r.outcome),matchId:digestOf({setupDigest,attempts:r.attempts,outcome:r.outcome,...(r.changeover?{changeover:r.changeover}:{})})};
};
it('preserves exact binary64 table values within one historical ULP and fixes the intended integer gear admission boundary',()=>{
 for(let n=0;n<=192;n++){
  const fixed=stableSmoothKitUnits(n),historical=smoothGearUnitsV6(n);
  expect(Number.isFinite(fixed)).toBe(true);
  // Gear law's signed bound is 20; raw values above it cannot appear as a
  // single valid PAC axis. Their table entries are still within float precision.
  if(fixed<=20)expect(historicalSmoothPointValues(fixed)).toContain(historical);
  else expect(Math.abs(fixed-historical)).toBeLessThanOrEqual(4e-15);
 }
 expect(stableSmoothKitUnits(3)).toBe(1.5);
 expect(Math.floor(stableSmoothKitUnits(0)+stableSmoothKitUnits(3)+stableSmoothKitUnits(3))).toBe(3);
 expect(Math.floor(0+1.4999999999999998+1.4999999999999998)).toBe(2);
 expect(historicalSmoothPointValues(0)).toEqual([0]);
 expect(compatibleSmoothKitPoints({power:Number.MIN_VALUE,agility:0,control:0},{power:0,agility:0,control:0})).toBe(false);
});
it('both real historical records verify exactly, preserve signed setup and checkpoint attempts, without changing any other field',()=>{
 expect(node.setup.kitLawV1!.points.control).toBe(1.5);
 expect(chrome.setup.kitLawV1!.points.control).toBe(1.4999999999999998);
 expect(node.outcome).toEqual(chrome.outcome);
 for(const r of [node,chrome]){
  expect(setupDigestOf(r.setup,r.scale)).toBe(r.setupDigest);
  expect(verifyLiveRecord(r)).toMatchObject({ok:true,outcome:r.outcome});
  expect(setupForHistoricalDigest(node.setup,r.scale,r.setupDigest)).toEqual(r.setup);
 }
 for(const cp of [nodeCp,chromeCp]){
   expect(checkpointScale(node.setup,cp)).toBe(node.scale);
   expect(restoreCheckpoint(cp,node.setup,node.scale)?.checkpoint()).toEqual(cp);
 }
});
it('the fallback changes only one adjacent derived value and cannot match a changed raw kit, identity, athlete axes, integer or unknown digest',()=>{
 const setup=node.setup,kit=setup.kitLawV1!,n=historicalSmoothPointValues(1.5)[2]!,tooFar=historicalSmoothPointValues(n)[2]!;
 const bad=reseal({...node,setup:{...setup,kitLawV1:{...kit,points:{...kit.points,control:tooFar}}}});
 expect(validStaminaCareerSetup(bad.setup,bad.scale)).toBe(false);
 expect(verifyLiveRecord(bad).ok).toBe(false);
 expect(setupForHistoricalDigest(setup,bad.scale,bad.setupDigest)).toBeNull();
 const forged=[
  {...setup,seed:setup.seed+'x'},
  {...setup,partnerId:'partner_ines'},
  {...setup,kitLawV1:{...kit,bare:{...kit.bare,power:kit.bare.power+1}}},
  {...setup,unifiedKitV1:setup.unifiedKitV1!.map((item,i)=>i===0?{...item,level:2 as const}:item)},
  {...setup,gearEnduranceV2:setup.gearEnduranceV2!+1},
  {...setup,kitLawV1:{...kit,points:{...kit.points,control:NaN}}},
 ] as const;
 for(const f of forged)expect(setupForHistoricalDigest(setup,node.scale,setupDigestOf(f,node.scale))).toBeNull();
 expect(verifyLiveRecord({...chrome,setupDigest:node.setupDigest}).ok).toBe(false);
 expect(verifyLiveRecord({...chrome,matchId:node.matchId}).ok).toBe(false);
 expect(restoreCheckpoint({...chromeCp,setupDigest:'unknown'},setup,node.scale)).toBeNull();
 // Prior profiles cannot use a smooth-point fallback just by having a kit field.
 const {gearEnduranceV2:_,...old}=setup;
 expect(setupForHistoricalDigest(old,node.scale,setupDigestOf({...old,kitLawV1:chrome.setup.kitLawV1},node.scale))).toBeNull();
});
