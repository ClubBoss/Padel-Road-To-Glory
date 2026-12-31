/** Capture recipes are not the Atlas register or UX ratings. IDs are a subset
 * of the owner-provided live register; absent routes deliberately stay UNKNOWN. */
const v=(id,sample,steps,anchor,scope='FULL',primary=null,scroll=false)=>({id,sample,steps,anchor,scope,primary,scroll});
const receipt=(id,sample,steps,anchor,primary=null)=>({...v(id,sample,steps,anchor,'PARTIAL',primary),mode:'receipt-readback'});
const flow=(id,steps,anchor,order,casePage,primary=null,reload=false)=>({...v(id,'first1',steps,anchor,'PARTIAL',primary),mode:'case-flow',order,casePage,reload});
const living=(id,stage,anchor,mode,order,scope='PARTIAL',primary=null)=>({...v(id,'livingFresh',[],anchor,scope,primary),mode,order,livingStage:stage});
const A='wx-tab-athlete', M='wx-tab-matchday', H='wx-tab-home', C='wx-tab-career';
export const recipes = {
  'UX-S03': {family:'home',coverage:'Fresh ordinary Home first view',variants:[v('fresh','fresh',[H],'wx-home-play','FULL','wx-home-play')]},
  'UX-S04': {family:'home',coverage:'Early #3 only; no #30 carrier yet',variants:[v('early','early3',[H],'wx-home-play','PARTIAL','wx-home-play')]},
  'UX-S16': {family:'match',coverage:'Ordinary and title Matchday; Crown not covered',variants:[v('ordinary','early3',[M],'wx-vs-stage','PARTIAL','wx-play-now'),v('title','early13',[M],'wx-vs-stage','PARTIAL','wx-play-now')]},
  'UX-S17': {family:'match',coverage:'Actual rival scout sheet; other comparison variants not covered',variants:[v('scout','early3',[M,'cw-rival-open'],'cw-rival-sheet','PARTIAL')]},
  'UX-S18': {family:'match',coverage:'Actual Match preparation sheet; no opponent/kit changes',variants:[v('prepare','early3',[M,'cw-prepare-open'],'pv-match-prepare','PARTIAL')]},
  'UX-S27': {family:'athlete',coverage:'Ordinary six-slot Gear first view',variants:[v('gear','early3',[A,'wx-subtab-equipment'],'wx-slot-racket')]},
  'UX-S37': {family:'athlete',coverage:'Ordinary Training first view',variants:[v('training','early3',[A,'wx-subtab-training'],'wx-training-panel','FULL','wx-train-power')]},
  'UX-S39': {family:'match',coverage:'Actual earned-point Attributes sheet; no allocation',variants:[v('attributes','early3',[M,'cn-match-skill-points'],'convergence-athlete')]},
  'UX-S43': {family:'athlete',coverage:'Ordinary Techniques first view',variants:[v('techniques','early13',[A,'wx-subtab-talents'],'cn-talent-status-bar')]},
  'UX-S47': {family:'athlete',coverage:'Actual partner panel reached; later trial/switch/side choices not all traversed',variants:[v('partner','early13',[A,'wx-subtab-partner'],'wx-partner-panel','PARTIAL')]},
  'UX-S49': {family:'career',coverage:'Current ordinary club draw/road',variants:[v('road','early3',[C],'cw-club-draw')]},
  'UX-S01': {family:'home',coverage:'Existing athlete edit only; initial creation not captured',variants:[v('edit','early13',[H,'hero-edit'],'hero-intro','PARTIAL','hero-intro-go')]},
  'UX-S08': {family:'home',coverage:'Ordinary drill selector; no start',variants:[v('drill','early13',[H,'cn-home-actions','cw-room-train'],'hd-sheet','FULL','hd-start')]},
  'UX-S09': {family:'home',coverage:'Invest sheet first view and real available funds',variants:[v('invest','early13',[H,'cn-home-actions','cn-home-improve'],'cw-spend')]},
  'UX-S10': {family:'home',coverage:'Authentic next-home funding preview; no move or collection',variants:[v('funding','early13',[H,'cw-saving'],'cw-next-home','PARTIAL','cw-next-home-fund')]},
  'UX-S11': {family:'home',coverage:'Decor shop first view; no purchase',variants:[v('decor','early13',[H,'cn-home-actions','cw-room-shop'],'cw-shop','FULL','cw-shop-do')]},
  'UX-S12': {family:'home',coverage:'Earned titles cabinet on #13',variants:[v('cabinet','early13',[H,'cn-home-actions','cw-room-trophies'],'cw-titles')]},
  'UX-S13': {family:'home',coverage:'Home goals & reputation choices; no aspiration change',variants:[v('goals','early13',[H,'cn-home-actions','cn-home-clubhouse','cn-club-open-goals'],'career-horizon')]},
  'UX-S14': {family:'home',coverage:'Ordinary sponsor offers only; no Living/active contract',variants:[v('offers','early13',[H,'cn-home-actions','cn-home-clubhouse','cn-first-sponsors'],'cw-deals','PARTIAL')]},
  'UX-S15': {family:'home',coverage:'Home More on second club; later progression not represented',variants:[v('more','early13',[H,'cn-home-actions','cn-home-clubhouse','cn-club-open-more'],'cw-home-deck-sheet','PARTIAL')]},
  'UX-S23': {family:'result',coverage:'Historical actual title-loss receipt re-opened through app-authorized applied-claim marker; not a freshly settled match',variants:[receipt('title-loss-receipt','early13',[],'unified-result','wx-reward-rematch')]},
  'UX-S25': {family:'result',coverage:'Details of actual signed ordinary title win/loss receipts, not newly settled match',variants:[receipt('title-win-details','early3',['cw-result-more'],'cw-result-details'),receipt('title-loss-details','early13',['cw-result-more'],'cw-result-details')]},
  'UX-S29': {family:'athlete',coverage:'Genuine current case store; no acquisition',variants:[v('case-store','early13',[A,'wx-subtab-equipment','cw-tool-cases'],'wx-cases','FULL','wx-buy-case')]},
  'UX-S30': {family:'athlete',coverage:'Catalogue by slot first view',variants:[v('slot-catalogue','early13',[A,'wx-subtab-equipment','wx-collection-shortcut','wx-col-view-slot'],'wx-col-slot-coverage')]},
  'UX-S31': {family:'athlete',coverage:'Current collection by set first view',variants:[v('set-catalogue','early13',[A,'wx-subtab-equipment','wx-collection-shortcut','wx-col-view-set'],'cn-earned-set')]},
  'UX-S34': {family:'athlete',coverage:'Actual item-level/copy workshop; no upgrade',variants:[v('copies','early13',[A,'wx-subtab-equipment','cw-tool-upgrade','cw-tool-item-levels'],'cw-tool-item-levels','PARTIAL',null,true)]},
  'UX-S35': {family:'athlete',coverage:'Fit whole kit review, no confirm',variants:[v('fit','early13',[A,'wx-subtab-equipment','cw-tool-upgrade','cw-tool-fit'],'wx-kit-fitting','PARTIAL',null,true)]},
  'UX-S36': {family:'athlete',coverage:'Court stats detail sheet; no kit change',variants:[v('stats','early13',[A,'wx-subtab-equipment','cw-tool-upgrade','cw-tool-stats'],'cw-kit-effect','FULL',null,true)]},
  'UX-S40': {family:'athlete',coverage:'Training goals and plans first view',variants:[v('plans','early13',[A,'wx-subtab-training','cw-tool-goals'],'cw-tool-goals-sheet')]},
  'UX-S42': {family:'athlete',coverage:'Athlete profile first view, no build or identity change',variants:[v('profile','early13',[A,'wx-subtab-training','cw-tool-profile'],'cn-profile-poster')]},
  'UX-S44': {family:'athlete',coverage:'Equipped techniques view, no equip/learn',variants:[v('equipped','early13',[A,'wx-subtab-talents','cw-tool-loadout'],'am9-loadout-dock')]},
  'UX-S45': {family:'athlete',coverage:'All-techniques library first view',variants:[v('library','early13',[A,'wx-subtab-talents','cw-tool-all'],'ad-talent-all-list')]},
  'UX-S46': {family:'athlete',coverage:'Technique guide first view',variants:[v('guide','early13',[A,'wx-subtab-talents','cw-tool-how'],'cw-tool-how-sheet')]},
  'UX-S48': {family:'athlete',coverage:'Authentic later partners preview from second club',variants:[v('later-partners','early13',[A,'wx-subtab-partner','cw-tool-later'],'cw-tool-later-sheet')]},
  'UX-S50': {family:'career',coverage:'Personal aspiration choices without choosing',variants:[v('goal-picker','early13',[C,'cw-ambition-open'],'cn-personal-goals')]},
  'UX-S52': {family:'career',coverage:'Chapter gallery at second club',variants:[v('chapters','early13',[C,'cw-career-deck-story','cw-board-chapters'],'cn-chapter-hero')]},
  'UX-S53': {family:'career',coverage:'People list with actual unlocked relationships; no scene action',variants:[v('people','early13',[C,'cw-career-deck-story','cw-board-people'],'cw-story-shelf','PARTIAL')]},
  'UX-S54': {family:'career',coverage:'Rivals book with actual career history',variants:[v('rivals','early13',[C,'cw-career-deck-story','cw-board-rivals'],'cw-rival-book')]},
  'UX-S55': {family:'career',coverage:'Earned awards and next milestone first view',variants:[v('awards','early13',[C,'cw-career-deck-story','cw-board-feats'],'cn-awards-total')]},
  'UX-S56': {family:'career',coverage:'Mentor choices, no lesson selection',variants:[v('mentors','early13',[C,'cw-career-deck-mentors'],'cw-mentors','PARTIAL')]},
  'UX-S57': {family:'career',coverage:'Earned career album',variants:[v('album','early13',[C,'cw-career-deck-album'],'cw-chronicle')]},
  'UX-S58': {family:'career',coverage:'Career stats actual progress',variants:[v('numbers','early13',[C,'cw-career-deck-stats'],'cn-stats-summary')]},
  'UX-S59': {family:'career',coverage:'Pairs/current club circuit entry; no opponent choice',variants:[v('pairs','early13',[C,'cw-career-deck-pairs'],'cn-circuit-prepare-title','PARTIAL')]},
  'UX-S60': {family:'career',coverage:'Post-Crown Pairs from a signed world progression carrier; Mastery and a new set are outside this capture',variants:[v('post-crown-pairs','world55',[C,'cw-career-deck-pairs'],'cn-circuit-crown','PARTIAL','cn-circuit-matchday')]},
  'UX-S62': {family:'career',coverage:'Records archive entry; no deep backup or later competition history',variants:[v('records','early13',[C,'cw-career-deck-archive'],'cm-career-disclosure-last-set','PARTIAL')]},
  'UX-AG02': {family:'athlete',coverage:'Fresh ordinary Living Home Athlete Training with zero sets; Gear gated until first win',variants:[v('fresh-athlete','fresh',[A],'cn-lh-selected','FULL','cn-lh-action')]},
  'UX-AG04': {family:'home',coverage:'Name/look editor actual existing athlete; no changes',variants:[v('name-look','early13',[H,'hero-edit'],'hero-intro','FULL','hero-intro-go')]},
  'UX-S02': {family:'career',coverage:'Opened actual reached chapter illustration readback; no scene acknowledgement',variants:[{...v('chapter-scene','early13',[C,'cw-career-deck-story','cw-board-chapters','cw-chapter-2'],'cw-scene','PARTIAL','cw-scene-next'),mode:'scene-view'}]},
  'UX-S05': {family:'home',coverage:'Authentic ordinary 60-set career, settled with all claims',variants:[v('late-ordinary','later60',[H],'wx-home-play','FULL','wx-home-play')]},
  'UX-S24': {family:'result',coverage:'Actual signed first-win receipt readback with app-generated pending case note; not new settlement',variants:[{...receipt('first-win','first1',[],'cw-case-open','cw-case-open'),mode:'receipt-case-readback'}]},
  'UX-S28': {family:'athlete',coverage:'Actual 60-set signed owned Racket alternative; unforced Compare entry, no equip or scroll-to-anchor',variants:[v('racket-compare-entry','later60',[A,'wx-subtab-equipment','wx-slot-racket','cn-compare-owned'],'cn-compare-verdict','PARTIAL','cw-gear-keep')]},

  'UX-U12': {family:'career',coverage:'Reached later chapter gallery at 60 real simulated sets; not all future scenes',variants:[v('later-chapters','later60',[C,'cw-career-deck-story','cw-board-chapters'],'cn-chapter-hero','PARTIAL')]},
  'UX-S64': {family:'result',coverage:'Actual already-earned first-win case with empty-career native reveal note, anticipation before reveal; not a new payout',variants:[flow('opening',[H,'cw-case-open'],'cw-case',1,'opening','cw-case-reveal')]},
  'UX-S65': {family:'result',coverage:'First-win earned item reveal, exact signed archive receipt, not new grant',variants:[flow('item',[],'cw-case-item',2,'item','cw-case-advance')]},
  'UX-S66': {family:'result',coverage:'Actual separate cash and PP reveal pages from same earned receipt',variants:[flow('cash',['cw-case-advance'],'cw-case-cash',3,'cash','cw-case-advance'),flow('pp',['cw-case-advance'],'cw-case-pp',4,'pp','cw-case-advance')]},
  'UX-S67': {family:'result',coverage:'Actual earned receipt summary, no Wear action',variants:[flow('summary',['cw-case-advance'],'cw-case-done',5,'summary','cw-case-done')]},
  'UX-S26': {family:'result',coverage:'Aggregate receipt view within the same genuine reveal flow; separate stage evidence S64–S67',variants:[flow('aggregate',[],'cw-case',6,'summary','cw-case-done')]},
  'UX-U13': {family:'result',coverage:'From genuine banked case Home through reveal to Keep current kit, then reload; no new payout and no kit change; readback not freshly earned browser match',variants:[flow('keep-reload',['cw-case-done'],'wx-home-play',7,null,'wx-home-play',true)]},
  'UX-U11': {family:'match',coverage:'Actual interrupted signed two-point checkpoint, Home and actual review-resume entry for genuine interrupted checkpoint; actual resumed court evidence S19/S21/AG03',variants:[v('interrupted-home','interrupted8',[H],'wx-home-play','PARTIAL','wx-home-play'),v('interrupted-review','interrupted8',[H,'wx-home-play'],'wx-play-live','PARTIAL','wx-play-live')]},
  'UX-S32': {family:'athlete',coverage:'Older-series case quote against genuinely earned PP; no purchase',variants:[v('older-quote','later30',[A,'wx-subtab-equipment','wx-collection-shortcut','wx-col-pools','wx-col-tier-1','wx-col-view-slot','wx-col-slot-wristband','wx-col-model-1:wristband:common','wx-col-review-past-case'],'wx-past-series-quote','PARTIAL','wx-past-series-buy',true)]},
  'UX-S41': {family:'athlete',coverage:'Mastery/element training review from actual 60-set carrier; no enrollment',variants:[v('mastery','later60',[A,'wx-subtab-training','cw-tool-elements'],'cw-tool-elements-sheet','PARTIAL')]},
  'UX-S19': {family:'match',coverage:'Real resumed two-point interrupted title court (Assisted Auto); exact applied claims/score preserved, no full new set',variants:[{...v('actual-court','interrupted8',[],'live-practice-court','PARTIAL','match-speed'),mode:'court-readback',order:1,courtStage:'live'}]},
  'UX-S21': {family:'match',coverage:'Actual resumed title court paused at same score; no settlement or control change',variants:[{...v('pause','interrupted8',[],'pause-matchup-cast','PARTIAL'),mode:'court-readback',order:2,courtStage:'pause'}]},
  'UX-AG03': {family:'match',coverage:'Genuine in-court settings of same paused title set; opens menu, no toggle',variants:[{...v('court-settings','interrupted8',[],'cw-control-assisted','FULL'),mode:'court-readback',order:3,courtStage:'menu'}]},
  'UX-S51': {family:'home',coverage:'Actual Home activities → Recent activity → reached chapter card, no scene action',variants:[v('home-chapter','early13',[H,'cn-home-actions',{selector:'.cn-home-recent>summary'},'cw-story-row'],'cw-quests','FULL','cw-story-open')]},
  'UX-S06': {family:'living',coverage:'Actual isolated Living Home fresh room and active Push-ups indicator; not ordinary career',variants:[living('living-room','fresh','wx-living-room','living-stop',1,'FULL','wx-home-play'),living('living-room-active','active','lh-badge','living-stop',4,'FULL','lh-badge')]},
  'UX-S07': {family:'living',coverage:'Actual isolated push-ups active room, persisted five-minute controlled-clock continuation, native stop and effort saved; not physical device',variants:[living('exercise-active','active','lh-exercise','living-stop',5,'PARTIAL','lh-badge'),living('stop-ready','stop-preview','lh-train','living-stop',7,'PARTIAL','cn-lh-action'),living('stopped-receipt','stopped','lh-last','living-stop',8,'PARTIAL','cn-lh-action')]},
  'UX-S38': {family:'living',coverage:'Living Training selector at fresh home with actual energy and exercise choices',variants:[living('living-chooser','chooser','lh-train','living-stop',3,'FULL','cn-lh-action')]},
  'UX-U05': {family:'living',coverage:'Real isolated push-ups exhausted by authorized controlled 2h clock; actual tired Home and waking after 30s, never auto restarts',variants:[living('sleep-home','rest-home','lh-badge','living-rest',1,'PARTIAL','lh-badge'),living('wake-home','wake-home','wx-living-room','living-rest',3,'PARTIAL','wx-home-play')]},
  'UX-AG05': {family:'living',coverage:'Fresh zero-set Living Home plus actual persisted Push-ups active drill; overlaps S06/S07 by declared register scope',variants:[living('fresh-living','fresh','wx-living-room','living-stop',2,'FULL','wx-home-play'),living('active-living','active','lh-badge','living-stop',6,'FULL','lh-badge')]},
  'UX-S68': {family:'living',coverage:'Actual bed/rest timer after controlled 2h exhaustion and ready status following 30-second waking; no new match, no automatic restart',variants:[living('rest-timer','rest-sheet','cn-lh-status','living-rest',2,'PARTIAL'),living('awake-chooser','wake-sheet','cn-lh-status','living-rest',4,'PARTIAL','cn-lh-action')]},
  'UX-U15': {family:'match',coverage:'Actual voluntary general Practice from authentic signed prior title-loss Matchday, real 30-second free play, return to same eligible unstarted title; no score/reward',variants:[{...v('practice-live','early13',[],'cw-practice-hint','PARTIAL'),mode:'practice-return',order:1,practiceStage:'active'},{...v('practice-return','early13',[],'wx-play-now','PARTIAL','wx-play-now'),mode:'practice-return',order:3,practiceStage:'returned'}]},
  'UX-S69': {family:'match',coverage:'Real Practice completion then exact same title setup, no score/reward/claims changes',variants:[{...v('practice-complete','early13',[],'cw-practice-end','PARTIAL','cw-practice-back'),mode:'practice-return',order:2,practiceStage:'complete'},{...v('return-title','early13',[],'wx-play-now','PARTIAL','wx-play-now'),mode:'practice-return',order:4,practiceStage:'returned'}]},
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


/** Exact missing witness, not a substitute screenshot. */
const missing = {
 'UX-S02':'Needs real initial/earned illustrated scene before viewing; scene acknowledgement not part of read-only route yet.',
 'UX-S05':'Needs current compatible signed ordinary late-career carrier.',
 'UX-S06':'Needs isolated Living Home profile and signed support verified against exact build.',
 'UX-S07':'Needs actual persisted Living exercise, elapsed state and safe stop boundary.',
 'UX-S19':'Needs authentic in-progress Auto rally carrier and runtime re-entry.',
 'UX-S20':'Needs actual assisted/manual rally and real input witness.',
 'UX-S21':'Needs authentic active court/pause route and no settlement.',
 'UX-S22':'Needs actual terminal result pending acknowledgement carrier.',
 'UX-S23':'Needs authentic defeat pending acknowledgement carrier.',
 'UX-S24':'Needs authentic first-win result with sealed earned case pending acknowledgement.',
 'UX-S25':'Needs actual result details route from pending authentic result.',
 'UX-S26':'Needs authorized disposable earned-case reveal traversal with ledger invariants, not a read-only screen.',
 'UX-S28':'Needs actual owned compare alternative and non-equipping route.',
 'UX-S32':'Needs actual eligible older-series offer and quote route.',
 'UX-S33':'Needs genuine older-series paid receipt carrier; no case purchase in read-only runner.',
 'UX-S38':'Needs isolated Living Home profile and actual selectable training list.',
 'UX-S41':'Needs unlocked specialized training/mastery route with verified signed carrier.',
 'UX-S51':'Actual Home Recent activity story row clicked on 6ed, but nested cw-story-sheet/quests did not become visible; requires native route fix/proof, not substitute Career gallery.',
 'UX-S60':'Needs compatible genuine post-Crown carrier/pairs route.',
 'UX-S61':'Needs compatible genuine post-Crown season/standings entry.',
 'UX-U01':'Needs authentic active ranked competition carrier and actual ranked route.',
 'UX-U02':'Needs real settled cup trophy ceremony.',
 'UX-U03':'Needs authentic recorded rally/replay interaction, not a still image guess.',
 'UX-U04':'Needs a complete real manual-only set; screenshot alone cannot establish this.',
 'UX-U05':'Needs actual elapsed rest/sleep in isolated Living Home.',
 'UX-U06':'Needs signed actual homes 5–8 and completed legal move.',
 'UX-U07':'Needs actual successful Merge in disposable profile and protected transaction proof.',
 'UX-U08':'Needs real technique learn/equip with protected claim/points proof.',
 'UX-U09':'Requires physical iPhone/VoiceOver; desktop emulation cannot satisfy.',
 'UX-U10':'Needs authentic backup/import and older record fixtures/test flow.',
 'UX-U11':'Needs actual interrupted match and legal resume.',
 'UX-U12':'Needs genuine unlocked later story chapters and read-mark-safe route.',
 'UX-U13':'Needs genuine banked earned case, authorized disposable reveal and receipt flow.',
 'UX-U14':'Needs real absence/return trigger ≥4h; fixed fixture time cannot demonstrate it.',
 'UX-U15':'Needs authentic loss/match preparation, actual Practice and return to eligible match.',
 'UX-AG01':'Needs current compatible genuine Crown/late 110–200 set carrier.',
 'UX-AG03':'Needs actual current active court and settings route.',
 'UX-AG05':'Needs isolated Living Home fresh plus actual active workout state.',
 'UX-AG06':'Needs valid Living Home 30-set carrier, Matchday and Athlete route.',
 'UX-S64':'Needs authentic pending banked-case reveal before opening, no reward transaction in runner.',
 'UX-S65':'Needs actual item reveal from authorized disposable earned case.',
 'UX-S66':'Needs actual separate cash and PP pages from lawful reveal.',
 'UX-S67':'Needs actual case summary/receipt and persisted continuation.',
 'UX-S68':'Needs actual elapsed bed/rest timer and awakening in Living Home.',
 'UX-S69':'Needs genuine completed practice and lawful returned title setup.',
};
export const missingReason=id=>missing[id]??'No deterministic native route mapped; do not infer real evidence.';
