import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxes } from '../../core/types';
import { LAW_STYLES, planFit, type PlanFit } from '../livePractice/courtLaw';
import { PARTNER_TYPE } from '../livePractice/playerTypes';
import type { Style } from '../livePractice/simulation';
import type { RivalMemory } from './model';
import { HABITS } from './scouting';
import { WORLD_PLAN } from './planNames';

export interface RivalTendency {
  readonly label: string;
  readonly stats: string;
  readonly style?: Style;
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
 * Authentic, read-only rival tendency read from measured court habits (`HABITS`) and `LAW_STYLES`.
 * Never fabricates opponent traits or artificial counters.
 */
export function rivalTendency(rival: string): RivalTendency | undefined {
  const style = Object.hasOwn(LAW_STYLES, rival) ? LAW_STYLES[rival] : undefined;
  const habits = Object.hasOwn(HABITS, rival) ? HABITS[rival] : undefined;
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
 * Truthful tactical matchup summary for Matchday, combining real `courtLaw.planFit` with
 * the player's actual persisted plan record against this exact rival.
 */
export function planMatchupRead(
  rival: string,
  plan: MatchPlan,
  memory?: RivalMemory,
): MatchupRead | undefined {
  const tendency = rivalTendency(rival);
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
      const lastTried = (Object.entries(memory.plans) as [MatchPlan, readonly [number, number]][])
        .filter(([, [, l]]) => l > 0)
        .sort((a, b) => b[1][1] - a[1][1])[0]?.[0];
      historyNote = lastTried && lastTried !== plan
        ? `Fresh plan after ${lostCount} loss${lostCount === 1 ? '' : 'es'} on ${WORLD_PLAN[lastTried][0]}`
        : `${lostCount} straight loss${lostCount === 1 ? '' : 'es'} vs them`;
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
  const top = (['power', 'agility', 'control'] as const).reduce((a, b) => (ownAxes[b] > ownAxes[a] ? b : a));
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
