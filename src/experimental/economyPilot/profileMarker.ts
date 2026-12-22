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
/** RPG & Incremental 3.0 TEST: the conservative challenger's economy plus Peak Mastery (Home drills keep
 * counting after the stat cap, into recognition only) as its own isolated, versioned career. */
export const INCREMENTAL3_FLAG = 'rpgIncremental3';
export const INCREMENTAL3_DB_SUFFIX = '_rpg_incremental3_test_v1';
export const INCREMENTAL3_CONFIG_ID = 'phase2-200-rpg-incremental3-v1';
/** false = ordinary, true = Premium Economy pilot, 'challenger' = conservative challenger, 'rpg3' = 3.0 TEST. */
export type EconomyProfile = boolean | 'challenger' | 'rpg3';
export const hasEconomyChallengerMark = (value:unknown):boolean =>
  !!value && typeof value==='object' && Object.hasOwn(value,'economyChallengerV1');
export const hasIncremental3Mark = (value:unknown):boolean =>
  !!value && typeof value==='object' && Object.hasOwn(value,'incremental3V1');
/** An archive binds the challenger or 3.0 only with the pilot marker and the exact value 1; never both. */
export function archiveEconomyProfile(archive:unknown):EconomyProfile {
  if (!hasEconomyPilotMark(archive) || (archive as {economyPilotV1?:unknown}).economyPilotV1!==1) return false;
  if (hasIncremental3Mark(archive)) return hasEconomyChallengerMark(archive) ? false : 'rpg3';
  return hasEconomyChallengerMark(archive) ? 'challenger' : true;
}
export function bindsEconomyChallenger(archive:unknown,profile:EconomyProfile):boolean {
  if (profile==='challenger') return (archive as {economyChallengerV1?:unknown}).economyChallengerV1===1 && archiveEconomyProfile(archive)==='challenger';
  if (profile==='rpg3') return (archive as {incremental3V1?:unknown}).incremental3V1===1 && archiveEconomyProfile(archive)==='rpg3';
  return !hasEconomyChallengerMark(archive) && !hasIncremental3Mark(archive);
}
/** Profiles that keep the original passive-income policy (no achievement sponsor supplement). */
export const originalPassiveIncome = (archive:unknown):boolean => hasEconomyChallengerMark(archive) || hasIncremental3Mark(archive);
/** 3.0 TEST only: Home drills stay available after the development cap and feed Peak Mastery. */
export const peakDrillsAllowed = (archive:unknown):boolean => archiveEconomyProfile(archive)==='rpg3';
export function hasEconomyPilotMark(value:unknown):boolean {
  return !!value && typeof value==='object' && Object.hasOwn(value,'economyPilotV1');
}
export function bindsEconomyPilotMark(value:unknown,pilot:boolean):boolean {
  return pilot ? hasEconomyPilotMark(value) && (value as {economyPilotV1?:unknown}).economyPilotV1===1 : !hasEconomyPilotMark(value);
}
export function matchesEconomyPilotMark(a:unknown,b:unknown):boolean {
  return bindsEconomyPilotMark(a,false) ? bindsEconomyPilotMark(b,false) : bindsEconomyPilotMark(a,true) && bindsEconomyPilotMark(b,true);
}
