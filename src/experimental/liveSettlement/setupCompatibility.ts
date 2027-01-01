import { kitPoints } from '../bplus/kitPoints';
import { historicalSmoothPointValues } from '../bplus/smoothKitCompatibility';
import { validKitLaw } from '../livePractice/kitLaw';
import { CONVERGENCE_SCALE, type ScaleId, type SportingSetup } from '../livePractice/sportingSetup';
import { setupDigestOf } from './record';

/** A legacy checkpoint contains the exact setup digest rather than its setup.
 * Only the three derived smooth V6/V7 equipment points can differ by one ULP.
 * Reconstruct the historically signed setup by requiring the full original
 * digest to match, preserving every integer, identity, rule and other field.
 * Exact match is the fast path; fallback tests at most 27 combinations. */
export function setupForHistoricalDigest(setup:SportingSetup,scale:ScaleId,digest:string):SportingSetup|null {
  if(setupDigestOf(setup,scale)===digest)return setup;
  if(scale!==CONVERGENCE_SCALE||setup.gearEnduranceV2===undefined||!validKitLaw(setup.kitLawV1)||!Array.isArray(setup.unifiedKitV1))return null;
  const {kitLawV1:kit}=setup,{power,agility,control}=kitPoints(setup.unifiedKitV1.map(item=>({...item,...(setup.equipmentBalanceV1===1?{balanceV1:1 as const}:{}),...(setup.highCourtV1===1?{integerV7:1 as const}:{integerV6:1 as const})})));
  for(const p of historicalSmoothPointValues(power))for(const a of historicalSmoothPointValues(agility))for(const c of historicalSmoothPointValues(control)){
    const candidate:SportingSetup={...setup,kitLawV1:{...kit,points:{power:p,agility:a,control:c}}};
    if(setupDigestOf(candidate,scale)===digest)return candidate;
  }
  return null;
}
