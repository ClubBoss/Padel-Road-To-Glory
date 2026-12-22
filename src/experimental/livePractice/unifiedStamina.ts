import type { ActorId } from './simulation';
export type StaminaV1 = Readonly<Record<ActorId, number>>;
export const fullStamina = (): StaminaV1 => ({alex:1,mateo:1,mia:1,leo:1});
const unit = (x: number) => Math.max(0, Math.min(1, x));
export const advanceStamina = (value: number, endurance: number, cost: number) =>
  unit(value - cost * (1 - .38 * unit(endurance / 4)));
export const recoverStamina = (value: number, sec: number, recoveryPermille=1000) =>
  unit(value + (1-value) * Math.min(1, .032 * sec * (recoveryPermille/1000)));
export const staminaFatigueV2 = (value: number) => unit((.78 - value) / .60);
export const staminaFatigue = (value: number) => unit((.78 - value) / .78);
export function unifiedStaminaQuery(url: URL, key: 'unifiedStamina' | 'unifiedStamina2' = 'unifiedStamina') {
  return (url.hostname === '127.0.0.1' || url.hostname === 'localhost') &&
    url.pathname === '/practice/live' && url.searchParams.getAll(key).length === 1 &&
    ['control','0','4'].includes(url.searchParams.get(key) ?? '') &&
    [...url.searchParams.keys()].every(k=>[key,'proof','lang'].includes(k))
      ? url.searchParams.get(key) as 'control' | '0' | '4' : undefined;
}

/** The setup/draft marker contains no mutable stamina state. */
export const hasStaminaCareerMark = (value: unknown): boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value, 'staminaCareerV1'));
export const staminaCareerEnabled = (pathname: string, hostname: string, query: URLSearchParams): boolean =>
  pathname === '/playtest' && (hostname === '127.0.0.1' || hostname === 'localhost') &&
  ['staminaCareer1', 'rpgLive1', 'rpgDepth1'].every(key => query.getAll(key).length === 1 && query.get(key) === '1');
export const staminaAfterAttempt = (athletes: readonly { id: ActorId; staminaV1?: number }[], scored: boolean,recovery:Readonly<Partial<Record<ActorId,number>>>={}): StaminaV1 => {
  if (athletes.some(a => !Number.isFinite(a.staminaV1))) throw new Error('Missing derived stamina');
  return Object.freeze(Object.fromEntries(athletes.map(a => [a.id, recoverStamina(a.staminaV1!, scored ? 10 : 4,recovery[a.id])]))) as StaminaV1;
};
