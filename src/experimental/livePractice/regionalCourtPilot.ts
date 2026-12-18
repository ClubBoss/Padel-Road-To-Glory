import type { RegionalIdentityId } from '../integratedMatch/regionalSprites';
import type { PadelSpritePack } from '../integratedMatch/spriteAtlas';
import type { CourtVenueSpec } from '../integratedMatch/venueAtmosphere';
import type { SportingSetup } from './sportingSetup';

const exactPairs: Readonly<Record<string,readonly [RegionalIdentityId,RegionalIdentityId]>> = {
  'Lina & Hugo':['lina','hugo'],
  'Rafa & Bea':['rafa','bea'],
};

/** The current ordinary venue guard is a prerequisite, never widened by this visual pilot. */
export function regionalCourtPair(path:string, host:string, params:URLSearchParams,
  venue:CourtVenueSpec | undefined, setup:SportingSetup | undefined, ordinaryRecorded:boolean) {
  if (!ordinaryRecorded || path !== '/playtest' || !['127.0.0.1','localhost','[::1]'].includes(host) ||
      params.getAll('regionalCourt1').join() !== '1' ||
      ['offline','localoffline','seed','proof','savekey','mode','entry'].some(key=>params.has(key)) ||
      venue?.frontierIndex !== 1 || !setup || setup.frontierIndex !== 1 || setup.champion || setup.bo3Leg) return;
  const name=setup.rivalName;
  return Object.hasOwn(exactPairs,name) && setup.athletes[2]?.id === 'rival_a' && setup.athletes[3]?.id === 'rival_b' &&
    setup.athletes[2].name === name && setup.athletes[3].name === name ? exactPairs[name] : undefined;
}

/** Never replace an in-flight pose, or mutate a pack shared by another surface. */
export function attachRegionalCourtBanks(pack:PadelSpritePack, candidate:PadelSpritePack['regional'],
  pair:readonly [RegionalIdentityId,RegionalIdentityId] | undefined, phase:string, tick:number, aborted:boolean) {
  if (aborted || pack.regional || !candidate || !pair || phase !== 'ready' || tick !== 0) return pack;
  const [a,b]=pair;
  return candidate[a] && candidate[b] ? {...pack,regional:{[a]:candidate[a],[b]:candidate[b]}} : pack;
}
