import { THREE_PAIR_CARDS } from '../liveSettlement/threePairRoster';

/**
 * Stable rival identity, isolated TEST (docs/rival-identity-test.md).
 *
 * The career keeps what it knows about a pair under the pair's name. The third pair of a club can share its name with a pair of the
 * generated world, and the two are different people: a set won against one must say nothing about the other. In a TEST career the
 * generated pair of such a name is kept under its name and world id. Every other pair, and every ordinary career, keeps the plain name.
 */
export const RIVAL_IDENTITY_MARK = 'rivalIdentityTest';
export const RIVAL_IDENTITY_DB_SUFFIX = '_rival_identity_test_v1';
export function rivalIdentityTest(query?: URLSearchParams): boolean {
  try { const q = query ?? new URLSearchParams(location.search); return q.getAll(RIVAL_IDENTITY_MARK).length === 1 && q.get(RIVAL_IDENTITY_MARK) === '1'; } catch { return false; }
}

/** Written on the save when a TEST career is created, and never added later. */
export type RivalIdentityMark = { readonly rivalIdentityV1?: 1 };
type WorldSet = Readonly<{ callV1?: Readonly<{ id: string }>; worldCourtV1?: Readonly<{ pairId: string }> }>;
/** The world id a set on court carries, if it was against a pair of the world. */
export const worldIdOf = (set: WorldSet | null | undefined): string | undefined => set?.callV1?.id ?? set?.worldCourtV1?.pairId;

/** Names that belong to a club pair as well as to a generated one. The world never repeats a name of the frontier or Arena pairs. */
const SHARED: ReadonlySet<string> = new Set(THREE_PAIR_CARDS.map(card => card.name));
const GENERATED = /^n\d{1,3}$/;
export const isGeneratedRivalId = (id: string | undefined): boolean => id !== undefined && GENERATED.test(id);
/** The key of a pair in the career's memory. */
export const rivalKey = (career: RivalIdentityMark, name: string, worldId?: string): string =>
  career.rivalIdentityV1 === 1 && worldId !== undefined && isGeneratedRivalId(worldId) && SHARED.has(name) ? `${name}#${worldId}` : name;
/** The name a key is shown under. */
export const rivalShown = (key: string): string => key.replace(/#n\d{1,3}$/, '');

/** For reading about one opponent, never for saving: the records of exactly that pair under its shown name. */
export function seenWorld<W extends { readonly rivals: Readonly<Record<string, unknown>> }>(world: W, name: string, key: string): W {
  if (key === name) return world;
  const { [name]: _namesake, [key]: own, ...rest } = world.rivals;
  return { ...world, rivals: own === undefined ? rest : { ...rest, [name]: own } };
}
/** The same for the head-to-head kept with the career itself. */
export function seenState<S extends { readonly world?: { readonly rivals: Readonly<Record<string, unknown>> } }>(state: S, name: string, key: string): S {
  return key === name || !state.world ? state : { ...state, world: seenWorld(state.world, name, key) };
}
