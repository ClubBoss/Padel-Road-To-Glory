import type { MatchPlan } from '../../core/match/rallyTrace';
import type { Style } from '../livePractice/simulation';
import { careerWorldPage } from './flag';

/** Career World says how a pair behaves, not where it stands. Every other profile keeps its own words. */
export const WORLD_PLAN: Readonly<Record<MatchPlan, readonly [en: string, ru: string]>> = {
  balanced: ['Standard', 'Стандарт'], net_pressure: ['Aggression', 'Агрессия'], patient_defense: ['Defence', 'Защита'],
};
export const STYLE_PLAN: Record<Style, MatchPlan> = { balanced: 'balanced', attacking: 'net_pressure', defensive: 'patient_defense' };
type T = (en: string, ru: string) => string;
/** The plan's name on a shared screen: the Career World word there, `other` everywhere else. */
export function planWord(plan: MatchPlan | Style, t: T, other: string): string {
  if (!careerWorldPage()) return other;
  const name = WORLD_PLAN[plan in WORLD_PLAN ? plan as MatchPlan : STYLE_PLAN[plan as Style]];
  return t(name[0], name[1]);
}
/** What a plan does and what it is made for, one line above the button. It does not say which one the next rivals need. */
export const WORLD_PLAN_HINT: Record<'en' | 'ru', Record<MatchPlan, string>> = {
  en: { balanced: 'Hold the middle. For an even rally.', net_pressure: 'Forward early. For rivals who sit deep.', patient_defense: 'Deeper, more lobs. For net rushers.' },
  ru: { balanced: 'Держим середину. Для ровной игры.', net_pressure: 'Рано вперёд. Против сидящих сзади.', patient_defense: 'Глубже, больше свечей. Против сетки.' },
};
