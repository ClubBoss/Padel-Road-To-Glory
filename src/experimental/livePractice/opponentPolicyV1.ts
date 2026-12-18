/** Ordered, frozen opponent policy for a versioned ordinary Live kernel. */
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


export function clubhouseLiveRivalPlacementEnabled(path: string, host: string, query: URLSearchParams): boolean {
  return path === '/playtest' && (host === 'localhost' || host === '127.0.0.1') &&
    query.getAll('rivalPlacement1').length === 1 && query.get('rivalPlacement1') === '1';
}

export function matchesOpponentPolicyMark(
  left: { readonly opponentPolicyV1?: OpponentPolicyV1 },
  right: { readonly opponentPolicyV1?: OpponentPolicyV1 },
): boolean {
  if (!hasOpponentPolicyMark(left)) return !hasOpponentPolicyMark(right);
  if (!hasOpponentPolicyMark(right)) return false;
  const a = readOpponentPolicyV1(left.opponentPolicyV1), b = readOpponentPolicyV1(right.opponentPolicyV1);
  return Boolean(a && b && a.far[0] === b.far[0] && a.far[1] === b.far[1]);
}
