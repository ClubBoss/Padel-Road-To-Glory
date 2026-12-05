/**
 * Pure presentation derivations for career stages (Home & Athlete evolution)
 * and calm human-readable athlete readiness states.
 * Zero save-schema impact; strictly derived from real AthleteState.
 */

import { competitionProgress } from '../match/competitionLadder';
import { getReadinessStatus } from '../needs/needs';
import type { AthleteState, ReadinessState } from '../types';

export type CareerStageId =
  | 'unknown_amateur'
  | 'local_contender'
  | 'regional_competitor'
  | 'established_pro'
  | 'tour_champion';

export interface CareerStageSummary {
  readonly id: CareerStageId;
  readonly index: 1 | 2 | 3 | 4 | 5;
  readonly label: string;
  readonly subtitle: string;
  readonly nextMilestone: string;
  readonly accent: string;
}

export type HumanReadinessLevel = 'Fresh' | 'Steady' | 'Tired' | 'Needs Recovery';

export interface HumanReadinessSummary {
  readonly level: HumanReadinessLevel;
  readonly shortLabel: 'Fresh' | 'Steady' | 'Tired' | 'Recover';
  readonly headline: string;
  readonly detail: string;
  readonly tone: 'emerald' | 'amber' | 'coral';
  readonly needsMatchRecovery: boolean;
}

export function getCareerStage(state: AthleteState): CareerStageSummary {
  const { tier } = competitionProgress(state);
  const wins = state.league.totalWins;
  const played = state.league.totalPlayed;
  const seasons = Math.floor(played / 3);
  const cupTitles = state.story.cup?.titles ?? 0;
  const eliteTitles = state.story.cup?.eliteTitles ?? 0;

  if (eliteTitles > 0 || (tier.id === 'champion' && wins >= 12)) {
    return {
      id: 'tour_champion',
      index: 5,
      label: 'Tour Champion',
      subtitle: `${wins} career wins · ${cupTitles} cup ${cupTitles === 1 ? 'title' : 'titles'}`,
      nextMilestone: 'Defend your Champions Arena reputation and chase more silverware.',
      accent: '#F7D496',
    };
  }

  if (tier.id === 'champion' || cupTitles > 0 || state.careerLevel >= 7) {
    return {
      id: 'established_pro',
      index: 4,
      label: 'Established Pro',
      subtitle: `${tier.name} · ${wins} ${wins === 1 ? 'win' : 'wins'}`,
      nextMilestone:
        eliteTitles === 0
          ? 'Win an Elite Champions Cup or reach 12 Champions-tier wins to become Tour Champion.'
          : 'Keep climbing the Champions Arena rankings.',
      accent: '#E8A449',
    };
  }

  if (tier.id === 'regional' || seasons >= 2) {
    return {
      id: 'regional_competitor',
      index: 3,
      label: 'Regional Competitor',
      subtitle: `${tier.name} · Season ${seasons + 1}`,
      nextMilestone: 'Win a Regional Cup or reach Champions Circuit to establish pro status.',
      accent: '#7AB8EC',
    };
  }

  if (played > 0 || state.story.completedTrainingSessions > 0) {
    return {
      id: 'local_contender',
      index: 2,
      label: 'Local Contender',
      subtitle:
        played > 0
          ? `Season ${seasons + 1} · ${wins} ${wins === 1 ? 'win' : 'wins'}`
          : 'Club courts unlocked',
      nextMilestone:
        played === 0
          ? 'Play your first Municipal Club fixture against Mia & Leo.'
          : `Complete ${Math.max(0, 2 - seasons)} more ${2 - seasons === 1 ? 'season' : 'seasons'} and build rating to reach Regional Circuit.`,
      accent: '#62BF94',
    };
  }

  return {
    id: 'unknown_amateur',
    index: 1,
    label: 'Unknown Amateur',
    subtitle: 'Day one · Neighborhood courts',
    nextMilestone: 'Run a quick free drill or cafe shift to unlock Municipal Court 2.',
    accent: '#C6BCB0',
  };
}

export function getHumanReadinessSummary(readiness: ReadinessState): HumanReadinessSummary {
  const base = getReadinessStatus(readiness);
  const blocked =
    readiness.energy < 25 || readiness.nutrition < 20 || readiness.fatigue > 70;

  if (blocked) {
    const reasons: string[] = [];
    if (readiness.energy < 25) reasons.push('low energy');
    if (readiness.nutrition < 20) reasons.push('empty stomach');
    if (readiness.fatigue > 70) reasons.push('heavy soreness');
    return {
      level: 'Needs Recovery',
      shortLabel: 'Recover',
      headline: 'Take a quick free break before matchday',
      detail: `Recovering from ${reasons.join(' & ')} gets you right back on court.`,
      tone: 'coral',
      needsMatchRecovery: true,
    };
  }

  if (base === 'strained' || readiness.energy < 40 || readiness.fatigue >= 55) {
    return {
      level: 'Tired',
      shortLabel: 'Tired',
      headline: 'Eligible to play, slightly worn down',
      detail: 'You can still compete now, or tap Freshen Up for crisper late-set shots.',
      tone: 'coral',
      needsMatchRecovery: false,
    };
  }

  if (base === 'ready' && readiness.fatigue < 42 && readiness.nutrition >= 45) {
    return {
      level: 'Fresh',
      shortLabel: 'Fresh',
      headline: 'Sharp legs and clear head',
      detail: 'Great form for matches, tough rivals, and high-tempo drills.',
      tone: 'emerald',
      needsMatchRecovery: false,
    };
  }

  return {
    level: 'Steady',
    shortLabel: 'Steady',
    headline: 'Good rhythm for training or matchday',
    detail: 'Balanced stamina — free rest and meals are always available whenever you want them.',
    tone: 'amber',
    needsMatchRecovery: false,
  };
}
