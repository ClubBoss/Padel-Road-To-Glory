import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide } from '../../core/types';
import type { RpgState } from '../../lib/legacies/progression';
import { stageSetup, type LoadedSetup } from '../livePractice/careerSetup';
import type { PartnerWarmupRole } from '../livePractice/partnerWarmup';
import { physicalBuildsV1 } from '../livePractice/physicalV1';
import { sportingWarmup, type SportingWarmupFeed } from '../livePractice/sportingWarmup';
import { styleForPlan } from '../livePractice/sportingSetup';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { matchIntent, type NextMatch } from '../waveX2/waveX2Model';
import { worldBook, type SchoolId } from './worldModel';

type DrillMode = { contactDrill: 'glass'; partnerRole?: never } | { contactDrill?: never; partnerRole?: PartnerWarmupRole };
const lessons = {
  tide: { feed:'glass', mode:{contactDrill:'glass'}, plan:'balanced', en:'Place a return off the glass', ru:'Точный возврат от стекла' },
  slipstream: { feed:'chase', role:'cover', mode:{partnerRole:'cover'}, plan:'balanced', en:'Move and cover for your partner', ru:'Движение и подстраховка напарника' },
  kiln: { feed:'coverage', mode:{}, plan:'net_pressure', en:'Prepare a high-ball attack', ru:'Подготовка атаки высокого мяча' },
  bedrock: { feed:'reach', role:'return', mode:{partnerRole:'return'}, plan:'patient_defense', en:'Recover into defensive position', ru:'Возвращение в защитную позицию' },
} as const satisfies Record<SchoolId,{feed:SportingWarmupFeed;role?:PartnerWarmupRole;mode:DrillMode;plan:MatchPlan;en:string;ru:string}>;

export type SchoolDrillOffer=Readonly<{school:SchoolId;key:string;rival:string;plan:MatchPlan;
  actualBuild:boolean;loaded:LoadedSetup;mode:DrillMode;label:Readonly<{en:string;ru:string}>}>;

/** Reuse established courts only. The standard session does not falsely call a
 * generic practice athlete the player's real equipped build. A633 uses the
 * existing exact current ordinary adapter only when explicitly requested. */
export function schoolDrillOffer(state:DeltaState,rpg:RpgState,school:SchoolId,intent:NextMatch|null|undefined,
  matchPlan:MatchPlan,side:CourtSide|undefined,a633:boolean|2,combinedA633:boolean|3=false):SchoolDrillOffer|undefined {
  if (!Object.hasOwn(lessons,school) || !Number.isInteger(state.cleared) || state.cleared<0 || state.cleared>FRONTIERS.length ||
      (!Number.isSafeInteger(state.titles)||state.titles<state.cleared||state.cleared===FRONTIERS.length&&state.titles>state.wins||
        state.cleared<FRONTIERS.length&&state.titles!==state.cleared) || rpg.athleteDevelopmentV1!==3 || rpg.sets!==state.matchSeq ||
      !state.world?.functional || state.archive?.mode!=='sport-stable' || state.archive.equipmentMastery!==1 ||
      state.archive.outfitStyles!==1 || state.archive.outfitPacing!==2 || !state.development ||
      state.draft || state.training || state.development.home || state.development.coach || state.tour?.active || state.trialPartner ||
      state.sportResearch || !intent?.ordinaryName || intent.ordinaryName!==intent.rivalName || intent.champion || intent.elite || intent.arenaEvent) return;
  const club=worldBook(state,false).find(entry=>entry.school.id===school && entry.status!=='locked');
  const legal=matchIntent(state,{kind:'ordinary',name:intent.rivalName},Boolean(intent.postCrownOrdinaryLive));
  if(!club || !legal || legal.rivalName!==intent.rivalName || (!legal.live && !legal.postCrownOrdinaryLive)) return;

  const lesson=lessons[school];
  let loaded:LoadedSetup,mode:DrillMode;
  if (a633) {
    const owned=sportingWarmup(state,rpg,legal,lesson.plan,side,a633===2?'a633-v2':'a633',combinedA633);
    if (!owned) return;
    loaded={...owned,sportingWarmupInitialFeed:lesson.feed,
      ...('role' in lesson?{sportingWarmupRole:lesson.role}:{})};
    mode={};
  } else {
    // Historical fixed fixture already used by Result's voluntary practice.
    // Do not pass A633 marks, use hypothetical equipped stats or change the
    // standard recorded kernel. Slipstream's return requires an actual partner
    // position and Bedrock's return chooses existing defensive positioning.
    const base=stageSetup('intermediate');
    const setup={...base.setup,styles:{...base.setup.styles,near:styleForPlan(lesson.plan)}};
    loaded={...base,setup,builds:physicalBuildsV1(setup)};
    mode=lesson.mode;
  }
  const key=JSON.stringify([state.athlete.createdAtMs,state.matchSeq,state.cleared,school,legal.rivalName,matchPlan,side,a633,loaded,mode]);
  return {school,key,rival:legal.rivalName,plan:lesson.plan,actualBuild:Boolean(a633),loaded,mode,label:{en:lesson.en,ru:lesson.ru}};
}
