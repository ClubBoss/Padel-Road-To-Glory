/** Wire contract only. No D23 kernel is registered until the real selector can replay it. */
export const OPPONENT_POLICY_FIELD = 'opponentPolicyV1' as const;
export const OPPONENT_PROFILE_IDS = [
  'net_attacker', 'defensive_retriever', 'lob_specialist', 'power_finisher', 'control_player', 'all_rounder',
] as const;
export type OpponentProfileId = typeof OPPONENT_PROFILE_IDS[number];

export interface OpponentPolicyV1 {
  readonly version: 1;
  /** Ordered far-side roster seats (rival_a / rival_b), not localized display names. */
  readonly far: readonly [OpponentProfileId, OpponentProfileId];
}

const data = (value: unknown) => value !== null && typeof value === 'object'
  ? value as Record<string, unknown> : undefined;
const profileId = (value: unknown): value is OpponentProfileId =>
  typeof value === 'string' && OPPONENT_PROFILE_IDS.some(id => id === value);

export function readOpponentPolicyV1(raw: unknown): OpponentPolicyV1 | undefined {
  const record = data(raw);
  if (!record || record.version !== 1 || Object.keys(record).length !== 2 ||
      !Object.hasOwn(record, 'version') || !Object.hasOwn(record, 'far') ||
      !Array.isArray(record.far) || record.far.length !== 2) return;
  const [a, b] = record.far;
  if (!profileId(a) || !profileId(b)) return;
  return Object.freeze({ version: 1, far: Object.freeze([a, b] as const) });
}

/** Presence is checked independently from format so unknown marks fail closed as well. */
export const hasOpponentPolicyMark = (value: unknown): boolean =>
  Boolean(data(value) && Object.hasOwn(value as object, OPPONENT_POLICY_FIELD));
