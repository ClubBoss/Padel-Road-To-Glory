/** Identifies the explicitly isolated, reversible economy profile without changing historical record digests. */
export const LEGACY_ECONOMY_PILOT_FLAG = 'economyPilot1';
export const ECONOMY_PILOT_FLAG = 'premiumEconomyTest1';
export const ECONOMY_PILOT_DB_SUFFIX = '_premium_economy_test_v1';
export const ECONOMY_PILOT_CONFIG_ID = 'phase2-200-economy-pilot-v1';
/** Conservative challenger: the same isolated pilot career and earned PP ledger, with the original
 * passive-income policy (no achievement sponsor supplement) and tapered trainer yield. */
export const ECONOMY_CHALLENGER_FLAG = 'premiumEconomyChallenger1';
export const ECONOMY_CHALLENGER_DB_SUFFIX = '_premium_economy_challenger_v1';
export const ECONOMY_CHALLENGER_CONFIG_ID = 'phase2-200-economy-challenger-v1';
/** false = ordinary, true = Premium Economy pilot, 'challenger' = conservative challenger. */
export type EconomyProfile = boolean | 'challenger';
export const hasEconomyChallengerMark = (value:unknown):boolean =>
  !!value && typeof value==='object' && Object.hasOwn(value,'economyChallengerV1');
/** An archive binds the challenger only with the pilot marker and the exact value 1. */
export function archiveEconomyProfile(archive:unknown):EconomyProfile {
  if (!hasEconomyPilotMark(archive) || (archive as {economyPilotV1?:unknown}).economyPilotV1!==1) return false;
  return hasEconomyChallengerMark(archive) ? 'challenger' : true;
}
export function bindsEconomyChallenger(archive:unknown,profile:EconomyProfile):boolean {
  return profile==='challenger' ? (archive as {economyChallengerV1?:unknown}).economyChallengerV1===1 && archiveEconomyProfile(archive)==='challenger'
    : !hasEconomyChallengerMark(archive);
}
export function hasEconomyPilotMark(value:unknown):boolean {
  return !!value && typeof value==='object' && Object.hasOwn(value,'economyPilotV1');
}
export function bindsEconomyPilotMark(value:unknown,pilot:boolean):boolean {
  return pilot ? hasEconomyPilotMark(value) && (value as {economyPilotV1?:unknown}).economyPilotV1===1 : !hasEconomyPilotMark(value);
}
export function matchesEconomyPilotMark(a:unknown,b:unknown):boolean {
  return bindsEconomyPilotMark(a,false) ? bindsEconomyPilotMark(b,false) : bindsEconomyPilotMark(a,true) && bindsEconomyPilotMark(b,true);
}
