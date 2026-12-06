import { DELTA_AXES, axisCost, improveDeltaAxis, housingCost, type DeltaState } from '../w19/deltaEngine';

export const V8A_SAVE_KEY = 'padel_road_to_glory_experiment_v8a_v1';
export const V8A_FOCUS_KEY = V8A_SAVE_KEY + '_focus';
export const FOCUSES = ['balanced', ...DELTA_AXES] as const;
export type Focus = typeof FOCUSES[number];

export function parseFocus(value: string | null): Focus {
  return FOCUSES.find(f => f === value) ?? 'balanced';
}

// Stable tie-break order; balanced advances the weakest base attribute.
// Specialized focus never silently switches to another attribute.
export function recommendedAxis(s: DeltaState, focus: Focus) {
  if (focus !== 'balanced') return s.athlete.axes[focus] < 30 ? focus : undefined;
  return [...DELTA_AXES].filter(a => s.athlete.axes[a] < 30)
    .sort((a,b) => s.athlete.axes[a] - s.athlete.axes[b])[0];
}

export function guidedQuote(s: DeltaState, focus: Focus) {
  const axis = recommendedAxis(s, focus);
  if (!axis) return null;
  const cost = axisCost(s, axis);
  return { axis, cost, current: s.athlete.axes[axis], next: s.athlete.axes[axis] + 1,
    available: !s.draft && s.xp >= cost };
}

export function applyGuided(s: DeltaState, focus: Focus) {
  const quote = guidedQuote(s, focus);
  return quote?.available ? improveDeltaAxis(s, quote.axis) : s;
}

export function homeQuote(s: DeltaState) {
  const cost = housingCost(s);
  const current = 12 + 4 * s.housing + 4 * s.cleared;
  return { cost, current, next: cost ? current + 4 : current,
    durationSeconds: 30 + 30 * s.cleared, available: cost > 0 && s.athlete.economy.cashCents >= cost };
}
