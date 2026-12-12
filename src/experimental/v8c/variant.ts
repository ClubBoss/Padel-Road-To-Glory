import { DELTA_SAVE_KEY } from '../w19/deltaStorage';
import { V8A_SAVE_KEY } from '../v8a/progression';
import { lootMode, lootSaveKey, type LootMode } from '../v8b/earnedLoot';
import type { ArchiveMode } from '../bplus/archive';

export const REFINED_EXPERIENCE_KEY = 'padel_road_to_glory_experiment_player_experience_v1';
export const CONSOLIDATED_EXPERIENCE_KEY = 'padel_road_to_glory_experiment_consolidated_experience_v1';
export const INTEGRATED_RPG_KEY = 'padel_road_to_glory_experiment_integrated_rpg_v1';
export const NET_INITIATIVE_KEY = 'padel_road_to_glory_experiment_net_initiative_v1';
export const CALIBRATED_SPORT_KEY = 'padel_road_to_glory_experiment_causal_calibration_v1';
export const CAUSAL_SPORT_KEY = 'padel_road_to_glory_experiment_causal_sport_v1';
export const ATHLETE_KIT_KEY = 'padel_road_to_glory_experiment_athlete_kit_v1';
export const SPORT_REWARDS_KEY = 'padel_road_to_glory_experiment_sport_rewards_v1';
export const SPORT_FIRST_KEY = 'padel_road_to_glory_experiment_sport_first_v1';
export const PR44_KEY = 'padel_road_to_glory_experiment_v10e_v1';
export const PR43_KEY = 'padel_road_to_glory_experiment_v10d_v1';
export const PR42_KEY = 'padel_road_to_glory_experiment_v10c_v1';
export const PR41_KEY = 'padel_road_to_glory_experiment_v10b_v1';
export const PR40_KEY = 'padel_road_to_glory_experiment_living_home_v1_guided_queue_bag_choice';

export function isIntegratedMatchRoute(search: string): boolean {
  const route = new URLSearchParams(search).get('sportfirst');
  return route === 'bplus-sport-hybrid-art' || route === 'bplus-sport-integrated-match';
}

export function careerVariant(search: string) {
  const p = new URLSearchParams(search);
  const route = p.get('sportfirst');
  const integratedMatch = route === 'bplus-sport-integrated-match';
  const hybridArt=integratedMatch||route==='bplus-sport-hybrid-art';
  const athleteIdentity=hybridArt||route==='bplus-sport-athlete-identity';
  const representativeKit=athleteIdentity||route==='bplus-sport-representative-kit';
  const shoesArt=representativeKit||route==='bplus-sport-shoes-art';
  const collectionIdentity=shoesArt||route==='bplus-sport-collection-identity';
  const premiumRacket=collectionIdentity||route==='bplus-sport-premium-racket';
  const premiumEquipment=premiumRacket||route==='bplus-sport-premium-equipment';
  const canonicalHome=premiumEquipment||route==='bplus-sport-canonical-home';
  const premiumDiorama=canonicalHome||route==='bplus-sport-premium-diorama';
  const livingWorld=premiumDiorama||route==='bplus-sport-living-world';
  const artAcceptance=livingWorld||route==='bplus-sport-art-acceptance';
  const verticalSlice=artAcceptance||route==='bplus-sport-vertical-slice';
  const formativeVfx=route==='bplus-sport-formative-vfx';
  const motionRig = verticalSlice||formativeVfx||route==='bplus-sport-motion-rig';
  const artDirection = (motionRig || route==='bplus-sport-art-quality') ? 'raster' as const : route==='bplus-sport-art-slice' ? (p.get('art')==='sport'?'sport':'cinematic') as 'sport'|'cinematic' : undefined;
  const finalUx = Boolean(artDirection) || route === 'bplus-sport-final-ux';
  const collectionAccessibility = finalUx || route === 'bplus-sport-collection-accessibility';
  const archiveCareer = route === 'bplus-sport-career-consolidation' || collectionAccessibility;
  const archiveRefinement = route === 'bplus-sport-refinement' || archiveCareer;
  const archiveMode: ArchiveMode | undefined = route === 'bplus-sport' ? 'sport' : route === 'bplus-focus' ? 'focus' : (route === 'bplus-sport-stable' || archiveRefinement) ? 'sport-stable' : undefined;
  const refinement=Boolean(archiveMode)||route==='9';
  const consolidation=refinement||p.get('sportfirst')==='8';
  const rpg=consolidation||p.get('sportfirst')==='7';
  const net=rpg||p.get('sportfirst')==='6';
  const calibrated=net||p.get('sportfirst')==='5';
  const causal=calibrated||p.get('sportfirst')==='4';
  const athleteKit=causal||p.get('sportfirst')==='3';
  const sportRewards = athleteKit || p.get('sportfirst') === '2';
  const sportFirst = sportRewards || p.get('sportfirst') === '1';
  const functional = sportFirst || p.get('v10f') === '1';
  const importPR44 = !sportFirst && functional && p.get('import') === 'pr44';
  const product = functional || p.get('v10e') === '1';
  const importPR43 = !functional && product && p.get('import') === 'pr43';
  const world = product || p.get('v10d') === '1';
  const importPR42 = !product && world && p.get('import') === 'pr42';
  const development = world || p.get('v10c') === '1';
  const importPR41 = !world && development && p.get('import') === 'pr41';
  const equipment = development || p.get('v10b') === '1';
  const importFoundation = !development && equipment && p.get('import') === 'pr40';
  const challenger = equipment || p.get('v10a2') === '1';
  const homeproof = equipment || (challenger && p.get('homeproof') === '1');
  const visual = challenger || p.get('v10a') === '1';
  const v9a = visual || p.get('v9a') === '1';
  const candidate = p.get('v8d') === '1';
  const preparation = equipment || (v9a && p.get('prep') === 'auto');
  const earned = !equipment && v9a && p.get('gear') === 'earned';
  const reveal: 'direct' | 'bag' = earned && p.get('reveal') === 'bag' ? 'bag' : 'direct';
  const integrated = v9a || candidate || p.get('v8c') === '1';
  const guided = integrated ? p.get('guided') !== '0' : p.get('v8a') === '1' && !lootMode(search);
  const requested = p.get('reward');
  const mode: LootMode | undefined = equipment ? undefined : earned ? (requested === 'cash' ? undefined : 'choice') : integrated ? requested === 'cash' ? undefined : requested === 'direct' || requested === 'bag' ? requested : 'choice' : lootMode(search);
  const key = integratedMatch ? 'padel_road_to_glory_experiment_bplus_integrated_match_v1' : hybridArt ? 'padel_road_to_glory_experiment_bplus_hybrid_art_v1' : athleteIdentity ? 'padel_road_to_glory_experiment_bplus_athlete_identity_v1' : representativeKit ? 'padel_road_to_glory_experiment_bplus_representative_kit_v1' : shoesArt ? 'padel_road_to_glory_experiment_bplus_shoes_art_v1' : collectionIdentity ? 'padel_road_to_glory_experiment_bplus_collection_identity_v1' : premiumRacket ? 'padel_road_to_glory_experiment_bplus_premium_racket_v1' : premiumEquipment ? 'padel_road_to_glory_experiment_bplus_premium_equipment_v1' : canonicalHome ? 'padel_road_to_glory_experiment_bplus_canonical_home_v1' : premiumDiorama ? 'padel_road_to_glory_experiment_bplus_premium_diorama_v1' : livingWorld ? 'padel_road_to_glory_experiment_bplus_living_world_v1' : artAcceptance ? 'padel_road_to_glory_experiment_bplus_art_acceptance_v1' : verticalSlice ? 'padel_road_to_glory_experiment_bplus_vertical_slice_v1' : formativeVfx ? 'padel_road_to_glory_experiment_bplus_formative_vfx_v1' : motionRig ? 'padel_road_to_glory_experiment_bplus_motion_rig_v1' : artDirection==='raster' ? 'padel_road_to_glory_experiment_bplus_art_quality_v1' : artDirection ? 'padel_road_to_glory_experiment_bplus_art_slice_v1' : finalUx ? 'padel_road_to_glory_experiment_bplus_final_ux_v1' : collectionAccessibility ? 'padel_road_to_glory_experiment_bplus_collection_accessibility_v1' : archiveCareer ? 'padel_road_to_glory_experiment_bplus_sport_career_consolidation_v1' : archiveRefinement ? 'padel_road_to_glory_experiment_bplus_sport_refinement_v1' : archiveMode ? 'padel_road_to_glory_experiment_bplus_archive_v1_' + archiveMode : refinement ? REFINED_EXPERIENCE_KEY : consolidation ? CONSOLIDATED_EXPERIENCE_KEY : rpg ? INTEGRATED_RPG_KEY : net ? NET_INITIATIVE_KEY : calibrated ? CALIBRATED_SPORT_KEY : causal ? CAUSAL_SPORT_KEY : athleteKit ? ATHLETE_KIT_KEY : sportRewards ? SPORT_REWARDS_KEY : sportFirst ? SPORT_FIRST_KEY : functional ? 'padel_road_to_glory_experiment_v10f_v1' : product ? PR44_KEY : world ? PR43_KEY : development ? PR42_KEY : equipment ? PR41_KEY : v9a
    ? [homeproof ? 'padel_road_to_glory_experiment_living_home_v1' : challenger ? 'padel_road_to_glory_experiment_v10a2_v1' : visual ? 'padel_road_to_glory_experiment_v10a_v1' : 'padel_road_to_glory_experiment_v9a_v1', guided ? 'guided' : 'manual', preparation ? 'queue' : 'single',
      earned ? reveal : 'existing', mode ?? 'cash'].join('_')
    : integrated ? 'padel_road_to_glory_experiment_' + (candidate ? 'v8d' : 'v8c') + '_v1_' + (guided?'guided':'manual') + '_' + (mode ?? 'cash') : guided ? V8A_SAVE_KEY : mode ? lootSaveKey(mode) : DELTA_SAVE_KEY;
  const languageHref = (russian: boolean) => {
    const q = new URLSearchParams();
    if(integratedMatch){q.set('sportfirst','bplus-sport-integrated-match');if(p.get('framing'))q.set('framing',p.get('framing')!);if(p.get('renderer')==='legacy')q.set('renderer','legacy');if(p.get('matchDebug')==='1')q.set('matchDebug','1');}
    else if(hybridArt){q.set('sportfirst','bplus-sport-hybrid-art');if(p.get('court')==='C')q.set('court','C');if(p.get('framing'))q.set('framing',p.get('framing')!);if(p.get('renderer')==='legacy')q.set('renderer','legacy');if(p.get('matchDebug')==='1')q.set('matchDebug','1');}
    else if(athleteIdentity)q.set('sportfirst','bplus-sport-athlete-identity');
    else if(representativeKit)q.set('sportfirst','bplus-sport-representative-kit');
    else if(shoesArt)q.set('sportfirst','bplus-sport-shoes-art');
    else if(collectionIdentity)q.set('sportfirst','bplus-sport-collection-identity');
    else if(premiumRacket)q.set('sportfirst','bplus-sport-premium-racket');
    else if(premiumEquipment)q.set('sportfirst','bplus-sport-premium-equipment');
    else if(canonicalHome)q.set('sportfirst','bplus-sport-canonical-home');
    else if(premiumDiorama){q.set('sportfirst','bplus-sport-premium-diorama');if(p.has('room'))q.set('room',p.get('room')!);}
    else if(livingWorld)q.set('sportfirst','bplus-sport-living-world');
    else if(artAcceptance)q.set('sportfirst','bplus-sport-art-acceptance');
    else if(verticalSlice)q.set('sportfirst','bplus-sport-vertical-slice');
    else if(formativeVfx){q.set('sportfirst','bplus-sport-formative-vfx');q.set('vfx',p.get('vfx')??'A');}
    else if (motionRig)q.set('sportfirst','bplus-sport-motion-rig');
    else if (artDirection==='raster')q.set('sportfirst','bplus-sport-art-quality');
    else if (artDirection) {q.set('sportfirst','bplus-sport-art-slice');if(artDirection==='sport')q.set('art','sport');}
    else if (finalUx) q.set('sportfirst', 'bplus-sport-final-ux');
    else if (collectionAccessibility) q.set('sportfirst', 'bplus-sport-collection-accessibility');
    else if (archiveCareer) q.set('sportfirst', 'bplus-sport-career-consolidation');
    else if (archiveRefinement) q.set('sportfirst', 'bplus-sport-refinement');
    else if (archiveMode) q.set('sportfirst', 'bplus-' + archiveMode);
    else if (equipment) {
      q.set(sportFirst ? 'sportfirst' : functional ? 'v10f' : product ? 'v10e' : world ? 'v10d' : development ? 'v10c' : 'v10b',refinement?'9':consolidation?'8':rpg?'7':net?'6':calibrated?'5':causal?'4':athleteKit?'3':sportRewards?'2':'1');
      if (importPR44) q.set('import','pr44');
      if (importPR43) q.set('import','pr43');
      if (importPR42) q.set('import','pr42');
      if (importPR41) q.set('import','pr41');
      if (importFoundation) q.set('import','pr40');
    } else if (v9a) {
      q.set(challenger ? 'v10a2' : visual ? 'v10a' : 'v9a','1');
      if (homeproof) q.set('homeproof','1');
      if (preparation) q.set('prep','auto');
      if (earned) q.set('gear','earned');
      if (reveal === 'bag') q.set('reveal','bag');
      if (!guided) q.set('guided','0');
      if (mode !== 'choice') q.set('reward', mode ?? 'cash');
    } else if (integrated) { q.set(candidate ? 'v8d' : 'v8c','1'); if (!guided) q.set('guided','0'); if (mode !== 'choice') q.set('reward', mode ?? 'cash'); }
    else if (guided) q.set('v8a','1');
    else if (mode) q.set('loot', mode);
    const premium = p.get('premium');
    if (premium === '1' || premium === '0') q.set('premium', premium);
    if (hybridArt && p.get('runtimeSprites') === '1') q.set('runtimeSprites', '1');
    if (!russian) q.set('lang','ru');
    return '/delta' + (q.size ? '?' + q.toString() : '');
  };
  return { integrated, guided, mode, key, languageHref, v9a, visual, preparation, earned, reveal, challenger, homeproof, equipment, importFoundation, development, importPR41, world, importPR42, product, importPR43, functional, importPR44, sportFirst, sportRewards, athleteKit, causal, calibrated, net, rpg, consolidation, refinement, archiveMode, archiveRefinement, archiveCareer, collectionAccessibility, finalUx, artDirection };
}
