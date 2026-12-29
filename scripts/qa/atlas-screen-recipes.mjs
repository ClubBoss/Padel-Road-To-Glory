/** Capture recipes are not the Atlas register or UX ratings. IDs are a subset
 * of the owner-provided live register; absent routes deliberately stay UNKNOWN. */
const v=(id,sample,steps,anchor,scope='FULL')=>({id,sample,steps,anchor,scope});
const A='wx-tab-athlete', M='wx-tab-matchday', H='wx-tab-home', C='wx-tab-career';
export const recipes = {
  'UX-S03': {family:'home',coverage:'Fresh ordinary Home first view',variants:[v('fresh','fresh',[H],'wx-home-play')]},
  'UX-S04': {family:'home',coverage:'Early #3 only; no #30 carrier yet',variants:[v('early','early3',[H],'wx-home-play','PARTIAL')]},
  'UX-S16': {family:'match',coverage:'Ordinary and title Matchday; Crown not covered',variants:[v('ordinary','early3',[M],'wx-vs-stage','PARTIAL'),v('title','early13',[M],'wx-vs-stage','PARTIAL')]},
  'UX-S17': {family:'match',coverage:'Actual rival scout sheet; other comparison variants not covered',variants:[v('scout','early3',[M,'cw-rival-open'],'cw-rival-sheet','PARTIAL')]},
  'UX-S18': {family:'match',coverage:'Actual Match preparation sheet; no opponent/kit changes',variants:[v('prepare','early3',[M,'cw-prepare-open'],'pv-match-prepare','PARTIAL')]},
  'UX-S27': {family:'athlete',coverage:'Ordinary six-slot Gear first view',variants:[v('gear','early3',[A,'wx-subtab-equipment'],'wx-slot-racket')]},
  'UX-S37': {family:'athlete',coverage:'Ordinary Training first view',variants:[v('training','early3',[A,'wx-subtab-training'],'wx-training-panel')]},
  'UX-S39': {family:'match',coverage:'Actual earned-point Attributes sheet; no allocation',variants:[v('attributes','early3',[M,'cn-match-skill-points'],'convergence-athlete')]},
  'UX-S43': {family:'athlete',coverage:'Ordinary Techniques first view',variants:[v('techniques','early13',[A,'wx-subtab-talents'],'cn-talent-status-bar')]},
  'UX-S47': {family:'athlete',coverage:'Actual partner panel reached; later trial/switch/side choices not all traversed',variants:[v('partner','early13',[A,'wx-subtab-partner'],'wx-partner-panel','PARTIAL')]},
  'UX-S49': {family:'career',coverage:'Current ordinary club draw/road',variants:[v('road','early3',[C],'cw-club-draw')]},
  'UX-S63': {family:'settings',coverage:'Settings first view; no settings changed',variants:[v('settings','early3',['cw-settings-open'],'cw-comfort')]},
};

/** Intentionally narrow: only the genuinely isolated Court Noir Matchday CSS
 * has been audited as a safe exclusion. Its selectors target Matchday;
 * broad host/logic/assets and all other uncertain paths refresh all mapped
 * routes. New/removed/typechanged paths also refuse narrowing. */
export function changeImpact(changes) {
  const families=new Set(), unknown=[];
  for (const {status,path} of changes) {
    if (status==='M' && path==='src/experimental/careerWorld/courtNoirMatch.css') families.add('match');
    else if (/^(docs\/|scripts\/qa\/|\.github\/)/.test(path) || /(?:\.test\.[cm]?[jt]sx?|\.spec\.[cm]?[jt]sx?)$/.test(path)) {
      // QA/docs/test paths only. A changed runner fingerprint independently invalidates reuse.
      continue;
    } else unknown.push({status,path});
  }
  return {all:unknown.length>0,families:[...families],unknown};
}
export const affected=(family,impact)=>impact.all||impact.families.includes(family);
export function reuseEligible({prior,route,viewport,fixtureSha,recipeSha,impact,family}) {
  return Boolean(prior && prior.authenticated===true && prior.image?.sha256 && prior.image?.path &&
    prior.route===route && prior.viewport===viewport && prior.fixtureSha===fixtureSha &&
    prior.recipeSha===recipeSha && !affected(family,impact));
}
