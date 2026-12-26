/** Versioned, ordinary-only experimental catalogue. Historical profiles never
 * read this catalogue. Keep shape/order stable within each shipped replay law. */
export const TECHNIQUE_PROFILE_V1 = 'ordinary-techniques-v1' as const;
/** Career World TEST catalogue: v1 plus the two defensive techniques. A frozen loadout names it, so a v1 record keeps v1 law. */
export const TECHNIQUE_PROFILE_V2 = 'ordinary-techniques-v2' as const;
export const TECHNIQUE_IDS_V1 = ['flat_drive', 'glass_counter', 'net_rush', 'overhead_finish', 'patient_bandeja', 'reset_lob', 'soft_angle'] as const;
export type TechniqueIdV1 = typeof TECHNIQUE_IDS_V1[number];
export type TechniqueRankAxisV1 = 'power' | 'agility' | 'control' | 'endurance';
export type TechniqueTierV1 = 1 | 2 | 3;
export type TechniqueLoadoutV1 = Readonly<{
  profile: typeof TECHNIQUE_PROFILE_V1 | typeof TECHNIQUE_PROFILE_V2;
  active: readonly Readonly<{id: TechniqueIdV1; tier: TechniqueTierV1}>[];
}>;
export const TECHNIQUE_ACTIVE_CAP_V1 = 3;
// Candidates whose controlled legal contacts made the reply materially easier
// remain design entries only. They may not be learned, equipped, or replayed.
export const TECHNIQUE_ADMITTED_IDS_V1 = ['flat_drive','glass_counter','net_rush','overhead_finish','soft_angle'] as const satisfies readonly TechniqueIdV1[];
export const TECHNIQUE_REQUIREMENTS_V1 = {
  flat_drive: {power:2}, glass_counter: {agility:2,endurance:2},
  net_rush: {agility:1}, overhead_finish: {power:2,agility:2},
  patient_bandeja: {control:2,endurance:2}, reset_lob: {endurance:2}, soft_angle: {control:1},
} as const satisfies Readonly<Record<TechniqueIdV1,Readonly<Partial<Record<TechniqueRankAxisV1,number>>>>>;

/** Set on an athlete of Career World TEST when they first learn a technique of the second catalogue. */
export type TechniqueCatalogue = Readonly<{ techniqueCatalogueV2?: 1 }>;
export const techniqueCatalogue = (athlete?: TechniqueCatalogue): readonly TechniqueIdV1[] =>
  athlete?.techniqueCatalogueV2===1 ? TECHNIQUE_IDS_V1 : TECHNIQUE_ADMITTED_IDS_V1;
export const isSecondCatalogue = (id: TechniqueIdV1): boolean => !(TECHNIQUE_ADMITTED_IDS_V1 as readonly string[]).includes(id);
export function techniqueAdmittedV1(id: unknown, athlete?: TechniqueCatalogue): id is TechniqueIdV1 {
  return typeof id==='string' && (techniqueCatalogue(athlete) as readonly string[]).includes(id);
}

/** No bonuses, item rarity, match mode or UI values may qualify a permanent rank. */
export const techniqueAxes=(id:TechniqueIdV1)=>Object.keys(TECHNIQUE_REQUIREMENTS_V1[id]) as TechniqueRankAxisV1[];
export function techniqueTierV1(id: TechniqueIdV1, rankLookup:(axis:TechniqueRankAxisV1)=>number): TechniqueTierV1|undefined {
  const requirements=Object.entries(TECHNIQUE_REQUIREMENTS_V1[id]) as [TechniqueRankAxisV1,number][];
  const ranks=requirements.map(([axis])=>rankLookup(axis));
  if(ranks.some((rank,i)=>!Number.isFinite(rank)||rank<requirements[i]![1]))return;
  const effective=Math.min(...ranks);
  return effective>=(requirements.length>1?4:5)?3:effective>=3?2:1;
}

const exact=(value:unknown, fields:readonly string[]): value is Record<string,unknown> =>
  typeof value==='object' && value!==null && !Array.isArray(value) &&
  Object.keys(value).length===fields.length && fields.every(f=>Object.hasOwn(value,f));

/** Require canonical persisted order; read paths do not sort, normalize or
 * repair a replay's historical loadout. Empty is still a new-profile marker. */
export function validTechniqueLoadoutV1(value:unknown): value is TechniqueLoadoutV1 {
  if(!exact(value,['profile','active'])||(value.profile!==TECHNIQUE_PROFILE_V1&&value.profile!==TECHNIQUE_PROFILE_V2)||
    !Array.isArray(value.active)||value.active.length>TECHNIQUE_ACTIVE_CAP_V1)return false;
  let previous='';
  for(const entry of value.active as unknown[]) {
    if(!exact(entry,['id','tier'])||!(value.profile===TECHNIQUE_PROFILE_V2?TECHNIQUE_IDS_V1.includes(entry.id as TechniqueIdV1):techniqueAdmittedV1(entry.id))||(entry.id as string)<=previous||
      (entry.tier!==1&&entry.tier!==2&&entry.tier!==3))return false;
    previous=entry.id as string;
  }
  return true;
}
