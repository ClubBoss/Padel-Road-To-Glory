import type { ActorId } from './simulation';
export type StaminaV1 = Readonly<Record<ActorId, number>>;
export const fullStamina = (): StaminaV1 => ({alex:1,mateo:1,mia:1,leo:1});
const unit = (x: number) => Math.max(0, Math.min(1, x));
export const advanceStamina = (value: number, endurance: number, cost: number) =>
  unit(value - cost * (1 - .38 * unit(endurance / 4)));
export const recoverStamina = (value: number, sec: number) =>
  unit(value + (1-value) * Math.min(1, .032 * sec));
export const staminaFatigueV2 = (value: number) => unit((.78 - value) / .60);
export const staminaFatigue = (value: number) => unit((.78 - value) / .78);
export function unifiedStaminaQuery(url: URL, key: 'unifiedStamina' | 'unifiedStamina2' = 'unifiedStamina') {
  return (url.hostname === '127.0.0.1' || url.hostname === 'localhost') &&
    url.pathname === '/practice/live' && url.searchParams.getAll(key).length === 1 &&
    ['control','0','4'].includes(url.searchParams.get(key) ?? '') &&
    [...url.searchParams.keys()].every(k=>[key,'proof','lang'].includes(k))
      ? url.searchParams.get(key) as 'control' | '0' | '4' : undefined;
}
