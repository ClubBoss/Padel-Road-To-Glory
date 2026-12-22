/** Identifies the explicitly isolated, reversible economy profile without changing historical record digests. */
export const LEGACY_ECONOMY_PILOT_FLAG = 'economyPilot1';
export const ECONOMY_PILOT_FLAG = 'premiumEconomyTest1';
export const ECONOMY_PILOT_DB_SUFFIX = '_premium_economy_test_v1';
export const ECONOMY_PILOT_CONFIG_ID = 'phase2-200-economy-pilot-v1';
export function hasEconomyPilotMark(value:unknown):boolean {
  return !!value && typeof value==='object' && Object.hasOwn(value,'economyPilotV1');
}
export function bindsEconomyPilotMark(value:unknown,pilot:boolean):boolean {
  return pilot ? hasEconomyPilotMark(value) && (value as {economyPilotV1?:unknown}).economyPilotV1===1 : !hasEconomyPilotMark(value);
}
export function matchesEconomyPilotMark(a:unknown,b:unknown):boolean {
  return bindsEconomyPilotMark(a,false) ? bindsEconomyPilotMark(b,false) : bindsEconomyPilotMark(a,true) && bindsEconomyPilotMark(b,true);
}
