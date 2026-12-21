import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide } from '../../core/types';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import { developmentPreparationTarget, preparationChoice, sameOrdinaryLivePreparation, type PreparationTarget } from '../waveX2/rematchPreparation';
import { mentorOpeningPlan } from '../waveX2/schoolSetupVisit';
import { matchIntent, type NextMatch } from '../waveX2/waveX2Model';
import { recordedSets, worldBook } from './worldModel';

export type CrownMentorVisit = Readonly<{
  school: 'kiln'|'bedrock'; club: number; anchor: string;
  target: PreparationTarget & Readonly<{plan:MatchPlan}>;
}>;

const hasPlayedHere=(s:DeltaState,rival:string)=> {
  const row=recordedSets(s,rival);
  return row && s.world && row.played<=s.matchSeq-s.world.importedSets ? row : undefined;
};

/** Transfer a previous earned lesson, not the previous court or opponent.
 * The displayed opponent is still admitted by ordinary Live in the active career. */
export function crownMentorPreparation(state:DeltaState,school:string,intent:NextMatch|null|undefined,side?:CourtSide,
  remembered?:PreparationTarget):CrownMentorVisit|undefined {
  if ((school!=='kiln' && school!=='bedrock') || state.cleared!==FRONTIERS.length || state.titles!==state.cleared ||
      state.draft || state.tour?.active || state.trialPartner ||
      !intent?.postCrownOrdinaryLive || intent.champion || intent.arenaEvent || intent.elite ||
      !intent.ordinaryName || intent.ordinaryName!==intent.rivalName ||
      !postCrownOrdinaryLivePair(state,intent.rivalName) || !hasPlayedHere(state,intent.rivalName)) return;
  if (remembered && preparationChoice(state,remembered,true,true) &&
      (remembered.development!=='live' || remembered.rival!==intent.rivalName)) return;
  const actual=matchIntent(state,{kind:'ordinary',name:intent.rivalName},true);
  const source=worldBook(state,false).find(c=>c.school.id===school && c.status==='won');
  const anchor=source && FRONTIERS[source.index]?.champion.name;
  const plan=mentorOpeningPlan(school);
  if (!actual?.postCrownOrdinaryLive || !source || !anchor || !hasPlayedHere(state,anchor)?.won || !plan) return;
  const target=developmentPreparationTarget(state,actual,'live',plan,side,true);
  if (target) return {school,club:source.index,anchor,target:{...target,plan}};
}

/** Keep the active ordinary setup first. Offer a second route only through
 * the same earned mentor authority; previewing another pair admits nothing. */
export function crownMentorVisits(state:DeltaState,school:string,intent:NextMatch|null|undefined,side?:CourtSide,
  remembered?:PreparationTarget,allowUnselected=false):CrownMentorVisit[] {
  const active=crownMentorPreparation(state,school,intent,side,remembered);
  if (!active && (!allowUnselected || remembered)) return [];
  const options:CrownMentorVisit[]=active ? [active] : [];
  for (const pair of FRONTIERS.at(-1)?.ordinaryRivals ?? []) {
    if (pair.name===active?.target.rival) continue;
    const next=matchIntent(state,{kind:'ordinary',name:pair.name},true);
    const alternate=crownMentorPreparation(state,school,next,side,remembered);
    if (alternate) options.push(alternate);
  }
  return options;
}

/** Return to the previous school only if the exact Live detour is still current.
 * A different plan, side, selected pair or reservation invalidates the shortcut. */
export function crownMentorReturn(state:DeltaState,visit:CrownMentorVisit,intent:NextMatch|null|undefined,
  selected:PreparationTarget|undefined,plan:MatchPlan,side?:CourtSide) {
  const current=crownMentorPreparation(state,visit.school,intent,side,selected);
  if (current?.anchor===visit.anchor && plan===visit.target.plan &&
      sameOrdinaryLivePreparation(visit.target,current.target) &&
      sameOrdinaryLivePreparation(visit.target,selected)) return visit.anchor;
}
