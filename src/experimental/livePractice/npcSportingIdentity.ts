import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { PartnerProfileDef, PrimaryAxes } from '../../core/types';
import { FRONTIERS, type FrontierDef } from '../w181/idleBattlerEngine';
import { d23RivalProfilePair } from './d23RivalAdapter';
import { readOpponentPolicyV1, type OpponentProfileId } from './opponentPolicyV1';
import type { SportingSetup } from './sportingSetup';

type Seat = 'rival_a' | 'rival_b';
type PairRole = 'ordinary' | 'champion';
const axesCopy = (axes: Readonly<PrimaryAxes>): Readonly<PrimaryAxes> => Object.freeze({ ...axes });
const seats = ['rival_a', 'rival_b'] as const;

export interface AuthoredRivalIdentity {
  readonly id: string;
  readonly name: string;
  readonly pairId: string;
  readonly pairName: string;
  readonly clubId: FrontierDef['id'];
  readonly seat: Seat;
  readonly role: PairRole;
  readonly profile: OpponentProfileId;
  /** Catalog pair benchmark, not an individual's permanent ranks or current playing strength. */
  readonly pairBaselineAxes: Readonly<PrimaryAxes>;
}

export interface AuthoredPartnerIdentity {
  readonly id: string;
  readonly name: string;
  readonly archetype: PartnerProfileDef['archetype'];
  readonly preferredSide: PartnerProfileDef['preferredSide'];
  readonly baseAxes: Readonly<PrimaryAxes>;
}

/** IDs use the original, unlocalized club/pair/seat keys. No rank, date, result, or player level participates. */
export function authoredRivalPair(pairName: string): readonly [AuthoredRivalIdentity, AuthoredRivalIdentity] | undefined {
  const profiles = d23RivalProfilePair(pairName);
  if (!profiles) return undefined;
  for (const club of FRONTIERS) {
    for (const role of ['ordinary', 'champion'] as const) {
      const pair = (role === 'ordinary' ? club.ordinaryRivals : [club.champion]).find(p => p.name === pairName);
      if (!pair) continue;
      const names = pair.name.split(' & ');
      if (names.length !== 2 || !names[0] || !names[1]) return undefined;
      const pairId = 'club:' + club.id + ':pair:' + pair.name.toLowerCase().replace(' & ', '-');
      const pairBaselineAxes = axesCopy(pair.axes);
      const identity = (i: 0 | 1): AuthoredRivalIdentity => Object.freeze({
        id: pairId + ':' + seats[i], name: names[i]!, pairId, pairName: pair.name, clubId: club.id,
        seat: seats[i], role, profile: profiles[i], pairBaselineAxes,
      });
      return Object.freeze([identity(0), identity(1)] as const);
    }
  }
  return undefined;
}

/** Existing named club field only. Does not create or simulate a population. */
export function authoredClubRivals(): readonly AuthoredRivalIdentity[] {
  return Object.freeze(FRONTIERS.flatMap(club =>
    [...club.ordinaryRivals, club.champion].flatMap(pair => authoredRivalPair(pair.name) ?? [])));
}

/** Existing partner catalog. Their archetypes are not D23 far-side shot policies. */
export function authoredPartner(id: string): AuthoredPartnerIdentity | undefined {
  if (!Object.hasOwn(PARTNERS_CATALOG, id)) return undefined;
  const p = PARTNERS_CATALOG[id]!;
  return Object.freeze({ id: p.id, name: p.name, archetype: p.archetype, preferredSide: p.preferredSide,
    baseAxes: axesCopy(p.axes) });
}

export interface FrozenRivalSportingIdentity {
  readonly authored: AuthoredRivalIdentity;
  readonly permanent: Readonly<PrimaryAxes>;
  readonly effective: Readonly<PrimaryAxes>;
  /** Present only if the admitted/frozen ordinary Live setup actually carries this policy. */
  readonly activePolicy?: OpponentProfileId;
}

/**
 * Read-only bridge from a *previously admitted* frozen setup, not a new source
 * of save/replay authority. Actual individual axes come solely from seats in
 * that setup. They may be equal, calibrated differently from the catalog,
 * or later be derived from a separately authorized world progression model.
 * Ranking does not grant or modify any axis here.
 */
export function frozenRivalIdentities(setup: SportingSetup): readonly [FrozenRivalSportingIdentity, FrozenRivalSportingIdentity] | undefined {
  const pair = authoredRivalPair(setup.rivalName);
  if (!pair) return undefined;
  const [a, b] = setup.athletes.slice(2);
  const policy = readOpponentPolicyV1(setup.opponentPolicyV1);
  if (!a || !b || a.id !== 'rival_a' || b.id !== 'rival_b' ||
      (Object.hasOwn(setup, 'opponentPolicyV1') && !policy) ||
      (policy && (policy.far[0] !== pair[0].profile || policy.far[1] !== pair[1].profile))) return undefined;
  const one = (i: 0 | 1, actor: typeof a): FrozenRivalSportingIdentity => Object.freeze({
    authored: pair[i], permanent: axesCopy(actor.permanent), effective: axesCopy(actor.effective),
    ...(policy ? { activePolicy: policy.far[i] } : {}),
  });
  return Object.freeze([one(0, a), one(1, b)] as const);
}
