import type { ShotDrill } from '../livePractice/ShotDrillResult';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxes } from '../../core/types';
import type { RpgState } from '../../lib/legacies/progression';
import { LAW_STYLES, planFit, type PlanFit } from '../livePractice/courtLaw';
import { dressedCourt, rivalKit } from '../livePractice/kitLaw';
import { TOUR_GAP, tourRating, type TourKind } from '../livePractice/depthLaw';
import { ratingOf, strengthOfCourt } from '../livePractice/playerFormula';
import { PARTNER_TYPE } from '../livePractice/playerTypes';
import { axis, type Style } from '../livePractice/simulation';
import { CALL_FAR } from '../longTerm/callPair';
import type { NpcStyle } from '../longTerm/npcWorld';
import type { DeltaState } from '../w19/deltaEngine';
import { ordinaryAthlete } from './courtNumbers';
import type { RivalMemory } from './model';
import { CALL_HABITS, HABITS } from './scouting';
import type { SeasonEventId } from './season';
import { WORLD_PLAN } from './planNames';

export interface RivalTendency {
  readonly label: string;
  readonly stats: string;
  readonly style?: Style;
}

/** Rehearse a real existing stroke used by the suggested counter-plan, not a guaranteed win. */
export function counterPracticeFor(tendency?: RivalTendency): ShotDrill | undefined {
  return tendency?.style === 'attacking' ? 'lob' : tendency?.style === 'defensive' ? 'volley' : undefined;
}

export interface MatchupRead {
  readonly tendency?: RivalTendency;
  readonly fit: PlanFit;
  readonly fitNote: string;
  readonly historyNote?: string;
}

const PLAN_STYLE: Readonly<Record<MatchPlan, Style>> = {
  balanced: 'balanced',
  net_pressure: 'attacking',
  patient_defense: 'defensive',
};

const STYLE_LABEL: Readonly<Record<Style, string>> = {
  attacking: 'Net rushers',
  defensive: 'Deep lobbers',
  balanced: 'All-round pair',
};

/**
 * Authentic, read-only rival tendency read from measured court habits (`HABITS`), `LAW_STYLES`,
 * or an explicit world-pair style (`CALL_FAR` / `CALL_HABITS`). Never fabricates opponent traits.
 */
export function rivalTendency(rival: string, worldStyle?: NpcStyle): RivalTendency | undefined {
  const style = Object.hasOwn(LAW_STYLES, rival) ? LAW_STYLES[rival] : worldStyle ? CALL_FAR[worldStyle] : undefined;
  const habits = Object.hasOwn(HABITS, rival) ? HABITS[rival] : worldStyle ? CALL_HABITS[worldStyle] : undefined;
  if (!style && !habits) return undefined;
  const label = style ? STYLE_LABEL[style] : habits![0] >= 48 ? 'Net rushers' : habits![1] >= 20 ? 'Deep lobbers' : 'All-round pair';
  const stats = habits
    ? habits[0] >= 48
      ? `${habits[0]}% at net · ${habits[2]}% smashes`
      : habits[1] >= 20
        ? `${habits[1]}% lobs · ${habits[0]}% net`
        : `${habits[0]}% net · ${habits[2]}% smashes`
    : '';
  return { label, stats, ...(style ? { style } : {}) };
}

/**
 * Truthful tactical matchup summary for Matchday and ranked events, combining real `courtLaw.planFit`
 * with the player's actual persisted plan record against this exact rival.
 */
export function planMatchupRead(
  rival: string,
  plan: MatchPlan,
  memory?: RivalMemory,
  worldStyle?: NpcStyle,
): MatchupRead | undefined {
  const tendency = rivalTendency(rival, worldStyle);
  const style = tendency?.style;
  const fit: PlanFit = style ? planFit(PLAN_STYLE[plan], style) : 0;
  const planName = WORLD_PLAN[plan][0];

  const fitNote = !style
    ? ''
    : fit > 0
      ? `${planName} answers ${tendency!.label.toLowerCase()}`
      : fit < 0
        ? `${tendency!.label} pressure ${planName.toLowerCase()}`
        : `Even style match on ${planName.toLowerCase()}`;

  let historyNote: string | undefined;
  if (memory) {
    const rec = memory.plans[plan];
    if (rec && (rec[0] > 0 || rec[1] > 0)) {
      historyNote = `${planName}: ${rec[0]}–${rec[1]}`;
    } else if (memory.run <= -1) {
      const lostCount = Math.abs(memory.run);
      // The by-plan totals omit mixed-plan sets and cannot describe the latest streak by plan.
      historyNote = `Untried plan · ${lostCount} straight loss${lostCount === 1 ? '' : 'es'} vs them`;
    }
  }

  if (!tendency && !historyNote) return undefined;
  return { ...(tendency ? { tendency } : {}), fit, fitNote, ...(historyNote ? { historyNote } : {}) };
}

/**
 * Total recorded sets won/lost against a rival across all plans from persisted `RivalMemory`.
 */
export function rivalRecordSummary(memory?: RivalMemory): { readonly won: number; readonly lost: number } | undefined {
  if (!memory) return undefined;
  let won = 0;
  let lost = 0;
  for (const pair of Object.values(memory.plans)) {
    if (!pair) continue;
    won += pair[0];
    lost += pair[1];
  }
  return won + lost > 0 ? { won, lost } : undefined;
}

/**
 * Honest, read-only doubles fit note from existing `PARTNER_TYPE` and the athlete's real attributes.
 * Never invents hidden bonuses or changes partner math.
 */
export function partnerFitNote(partnerId: string, ownAxes: PrimaryAxes): string | undefined {
  const type = PARTNER_TYPE[partnerId];
  if (!type) return undefined;
  const axes = ['power', 'agility', 'control'] as const;
  const top = axes.find(a => axes.every(b => a === b || ownAxes[a] > ownAxes[b]));
  if (type === 'hammer') {
    return top === 'control'
      ? 'Complements your Control — finishes openings you build'
      : 'Aggressive net finisher — looks for overhead winners';
  }
  if (type === 'wall') {
    return top === 'power'
      ? 'Complements your Power — extends rallies off the glass'
      : 'Defensive anchor — steady glass recovery and deep lobs';
  }
  if (type === 'maestro') {
    return top === 'agility'
      ? 'Complements your Agility — places lobs and opens angles'
      : 'Tactical playmaker — balanced pace and placement';
  }
  return undefined;
}

export interface EventReadiness {
  readonly band: 'edge' | 'even' | 'uphill';
  readonly label: string;
  readonly detail: string;
  readonly gap: number;
}

const ZERO_KIT: PrimaryAxes = { power: 0, agility: 0, control: 0 };
const EVENT_TOUR_KIND = (id: SeasonEventId, division?: 1 | 2 | 3): TourKind =>
  id === 'league'
    ? division === 1 ? 'league1' : division === 2 ? 'league2' : 'league3'
    : id === 'national' || id === 'world'
      ? 'world'
      : 'cup';

/**
 * Distinguishes being eligible from being competitively ready for a ranked Cup or World League,
 * using a neutral fresh court-law reference against the tour benchmark
 * (`tourRating(seq) + TOUR_GAP[kind]`). Never predicts guaranteed outcomes or scales opponents.
 */
export function seasonEventReadiness(
  state: DeltaState,
  rpg: RpgState | undefined,
  eventId: SeasonEventId,
  division?: 1 | 2 | 3,
): EventReadiness {
  const me = ordinaryAthlete(state, rpg);
  const raw = dressedCourt(me.axes, me.gear ?? ZERO_KIT), worn = rivalKit(state.cleared, false);
  const reference = (a: keyof PrimaryAxes) => axis(raw[a] + (me.lean?.[a] ?? 0) - worn) * 5 + 5;
  const myRating = ratingOf(strengthOfCourt({ power:reference('power'),agility:reference('agility'),control:reference('control') }));
  const fieldRating = tourRating(state.matchSeq) + TOUR_GAP[EVENT_TOUR_KIND(eventId, division)];
  const gap = Math.round(myRating - fieldRating);
  if (gap >= 55) {
    return {
      band: 'edge',
      label: 'Build above tour benchmark',
      detail: 'Reference build only — specific rivals, teammate, tactics and stamina still matter.',
      gap,
    };
  }
  if (gap <= -55) {
    return {
      band: 'uphill',
      label: 'Build below tour benchmark',
      detail: 'Reference build only — optionally compare kit or train. Not a prediction of the result.',
      gap,
    };
  }
  return {
    band: 'even',
    label: 'Build near tour benchmark',
    detail: 'Reference build only — individual rivals, teammate and execution still matter.',
    gap,
  };
}
