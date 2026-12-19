import type { MatchPlan } from '../../core/match/rallyTrace';
import { schoolLivePreparation } from '../livingUniverse/universeSport';
import type { DeltaState } from '../w19/deltaEngine';
import { matchIntent, type NextMatch } from './waveX2Model';

export type SchoolSetupVisit = Readonly<{
  school: string;
  career: number;
  seq: number;
  frontier: number;
  rival: string;
  champion: boolean;
}>;

export function currentSchoolSetupVisit(
  state: DeltaState, school: string | undefined, currentSchool: string | undefined,
  intent: NextMatch | null | undefined, sideEnabled: boolean,
): SchoolSetupVisit | undefined {
  if (!school || school !== currentSchool || !intent || state.draft || state.tour?.active ||
      !schoolLivePreparation(school, intent, sideEnabled)) return;
  const actual = matchIntent(state, intent.champion ? {kind:'title'}
    : intent.ordinaryName ? {kind:'ordinary', name:intent.ordinaryName} : undefined);
  if (!actual?.live || actual.rivalName !== intent.rivalName || actual.champion !== intent.champion) return;
  return {school, career:state.athlete.createdAtMs, seq:state.matchSeq, frontier:state.cleared,
    rival:actual.rivalName, champion:actual.champion};
}

export const mentorOpeningPlan = (school: string): MatchPlan | undefined =>
  school === 'kiln' ? 'net_pressure' : school === 'bedrock' ? 'patient_defense' : undefined;

/** An explicit, optional choice on the current school's existing field
 * note. A previous preparation, trial or title keeps the neutral route. */
export function earnedSchoolTactic(
  state: DeltaState, school: string, currentSchool: string | undefined,
  intent: NextMatch | null | undefined, sideEnabled: boolean, remembered: boolean,
): Readonly<{plan: MatchPlan; visit: SchoolSetupVisit}> | undefined {
  const plan = mentorOpeningPlan(school);
  if (!plan || remembered || state.trialPartner || state.titles === 0 || state.titles !== state.cleared ||
      !intent?.ordinaryName || intent.ordinaryName !== intent.rivalName || intent.champion) return;
  const visit = currentSchoolSetupVisit(state, school, currentSchool, intent, sideEnabled);
  return visit ? {plan, visit} : undefined;
}

export function schoolSetupVisitStillMatches(
  visit: SchoolSetupVisit | undefined, state: DeltaState, currentSchool: string | undefined,
  intent: NextMatch | null | undefined, sideEnabled: boolean,
): boolean {
  if (!visit) return false;
  const current = currentSchoolSetupVisit(state, visit.school, currentSchool, intent, sideEnabled);
  return Boolean(current && current.career === visit.career && current.seq === visit.seq && current.frontier === visit.frontier &&
    current.rival === visit.rival && current.champion === visit.champion);
}
