import {THREE_PAIR_CARDS,markedThirdPair,threePairCard} from '../liveSettlement/threePairRoster';
import { roadFoeOf } from '../longTerm/preCrownRoad';
import { admittedClubOrdinaryPair } from '../road8/clubRevisit';
import { callPolicy, hasCallMark, readCallPair, type CallMark } from '../longTerm/callPair';
import { readOpponentPolicyV1, type OpponentPolicyV1, type OpponentProfileId } from './opponentPolicyV1';
import type { ActorId } from './simulation';
import type { SportingSetup } from './sportingSetup';

/** Antigravity ff680fa's named pairs, ordered as the existing far roster. */
const roster: Readonly<Partial<Record<string, OpponentPolicyV1['far']>>> = {
  'Mia & Leo': ['all_rounder', 'all_rounder'],
  'Nora & Sam': ['defensive_retriever', 'lob_specialist'],
  'Lina & Hugo': ['net_attacker', 'power_finisher'],
  'Rafa & Bea': ['lob_specialist', 'control_player'],
  'Marcos & Elena': ['all_rounder', 'net_attacker'],
  'Nadia & Victor': ['defensive_retriever', 'control_player'],
  'Bruno & Alba': ['power_finisher', 'net_attacker'],
  'Santi & Clara': ['control_player', 'power_finisher'],
};

/** Named Club Champions mapped to the same reusable 6 D23 profiles (read-only metadata & future title kernel). */
const championRoster: Readonly<Partial<Record<string, OpponentPolicyV1['far']>>> = {
  'Inez & Dani': ['power_finisher', 'control_player'],
  'Camila & Diego': ['net_attacker', 'control_player'],
  'Valeria & Tomas': ['defensive_retriever', 'lob_specialist'],
  'Helena & Marco': ['net_attacker', 'power_finisher'],
};

type T = (en: string, ru: string) => string;

/** Read-only lookup of the ordered D23 profile pair for any named club pair (ordinary or champion). */
export function d23RivalProfilePair(rivalName: string): OpponentPolicyV1['far'] | undefined {
  const third=THREE_PAIR_CARDS.find(c=>c.name===rivalName);if(third)return third.far;
  if (Object.hasOwn(roster, rivalName)) return roster[rivalName];
  if (Object.hasOwn(championRoster, rivalName)) return championRoster[rivalName];
  return undefined;
}

function profileTrait(profile: OpponentProfileId, t: T): string {
  switch (profile) {
    case 'net_attacker': return t('attacks short front-corner volleys', 'атакует короткими ударами с лёта в передние углы');
    case 'defensive_retriever': return t('digs balls deep off the glass and lobs under pressure', 'глубоко возвращает от стекла и поднимает свечу под давлением');
    case 'lob_specialist': return t('lobs deep over net rushers', 'перебрасывает глубокой свечой при выходе к сетке');
    case 'power_finisher': return t('drives deep volleys and finishes overheads with smashes', 'бьёт глубоко с лёта и завершает высокие мячи смэшем');
    case 'control_player': return t('places deep bandejas and patient corners', 'контролирует высокие мячи бандехой и бьёт в глубокие углы');
    case 'all_rounder': return t('plays balanced all-court rallies', 'играет ровно по всему корту');
  }
}

/** Concise 1-line sporting identity for named pairs with distinct D23 profiles (returns undefined for Mia & Leo all-rounders). */
export function d23RivalProfileBrief(rivalName: string, t: T): string | undefined {
  return d23ProfilePairBrief(rivalName,d23RivalProfilePair(rivalName),t);
}
/** Frozen generated or authored D23 policy presentation, not a prediction or new sporting rule. */
export function d23ProfilePairBrief(rivalName:string,pair:OpponentPolicyV1['far']|undefined,t:T):string|undefined{
  if (!pair || (pair[0] === 'all_rounder' && pair[1] === 'all_rounder')) return undefined;
  const parts = rivalName.split(' & ');
  if (parts.length !== 2) return undefined;
  const [first, second] = parts;
  if (pair[0] === 'all_rounder') return `${second} ${profileTrait(pair[1], t)}.`;
  if (pair[1] === 'all_rounder') return `${first} ${profileTrait(pair[0], t)}.`;
  return `${first} ${profileTrait(pair[0], t)}; ${second} ${profileTrait(pair[1], t)}.`;
}

/** The pairs of the three Arena cups, by the style their card names. */
const arenaRoster: Readonly<Record<string, OpponentPolicyV1['far']>> = {
  'Yara & Noa': ['defensive_retriever', 'all_rounder'], 'Jules & Ren': ['net_attacker', 'power_finisher'], 'Aya & Emil': ['control_player', 'lob_specialist'],
};
/** Title finals and cups on the whole court. */
export function rivalPolicyForChampion(rivalName: string): OpponentPolicyV1 | undefined {
  const far = Object.hasOwn(championRoster, rivalName) ? championRoster[rivalName] : Object.hasOwn(arenaRoster, rivalName) ? arenaRoster[rivalName] : undefined;
  return far && readOpponentPolicyV1({ version: 1, far });
}

type RivalSetup = Pick<SportingSetup, 'champion' | 'bo3Leg' | 'frontierIndex' | 'rivalName' | 'clubRevisitV1' | 'thirdPairV1'> & CallMark;

/** Only the caller can affirm existing ordinary Live admission at new match preparation.
 * Never consult the roster again while replaying a frozen policy. */
export function d23RivalPolicyForOrdinaryLive(
  setup: RivalSetup | undefined, admittedOrdinaryLive: boolean,
): OpponentPolicyV1 | undefined {
  if(admittedOrdinaryLive===true&&setup&&markedThirdPair(setup)&&admittedClubOrdinaryPair(setup))return readOpponentPolicyV1({version:1,far:threePairCard(setup.frontierIndex,setup.rivalName)!.far});
  const foe = setup && roadFoeOf(setup);
  if (admittedOrdinaryLive === true && setup && foe) return admittedClubOrdinaryPair(setup) ? (foe.id === 'champion' ? rivalPolicyForChampion(foe.name) : callPolicy(foe.style)) : undefined;
  if (admittedOrdinaryLive === true && setup && hasCallMark(setup)) return admittedClubOrdinaryPair(setup) ? callPolicy(readCallPair(setup.callV1)!.style) : undefined;
  if (admittedOrdinaryLive !== true || !setup || setup.champion !== false || setup.bo3Leg !== undefined ||
      !Number.isSafeInteger(setup.frontierIndex) || !Object.hasOwn(roster, setup.rivalName)) return;
  if (!admittedClubOrdinaryPair(setup)) return;
  return readOpponentPolicyV1({ version: 1, far: roster[setup.rivalName] });
}

export type D23RivalIntent = 'ordinary' | 'front_corner' | 'deep_corner' | 'pressure_lob' | 'smash' | 'bandeja';

export interface D23RivalContact {
  readonly actor: ActorId;
  /** The contact family already established by the ordinary kernel. */
  readonly family: 'ground' | 'volley' | 'overhead' | 'glass' | 'serve';
  readonly underPressure: boolean;
  readonly rivalsAtNet: boolean;
  readonly ordinaryIntent: D23RivalIntent;
}

export interface D23RivalAlternative<T> {
  readonly intent: D23RivalIntent;
  /** Determined by the existing impact/trajectory legality checks, never by the profile. */
  readonly legal: boolean;
  readonly shot: T;
}

function preferred(profile: OpponentProfileId, c: D23RivalContact): D23RivalIntent | undefined {
  switch (profile) {
    case 'net_attacker':
      if (c.family === 'volley' && !c.underPressure) return 'front_corner';
      break;
    case 'defensive_retriever':
      if (c.family === 'glass') return 'deep_corner';
      if (c.family === 'ground' && c.underPressure) return 'pressure_lob';
      break;
    case 'lob_specialist':
      if (c.family === 'ground' && c.rivalsAtNet) return 'pressure_lob';
      break;
    case 'power_finisher':
      if (c.underPressure) break;
      if (c.family === 'overhead') return 'smash';
      if (c.family === 'volley') return 'deep_corner';
      break;
    case 'control_player':
      if (c.family === 'overhead') return 'bandeja';
      if (c.family === 'glass' || (c.family === 'volley' && c.underPressure)) return 'deep_corner';
      break;
    case 'all_rounder':
      break;
  }
}

/** Integrated RPG v1 hero specializations: the same ordinary-first preferences as two existing profiles. */
export const HERO_TENDENCIES = ['net_attacker'] as const;
export type HeroTendency = typeof HERO_TENDENCIES[number];
export const isHeroTendency = (value: unknown): value is HeroTendency => HERO_TENDENCIES.some(id => id === value);

/** Integrated RPG v3 only: the tier earned from the permanent axis rank of the technique's element.
 * Tier 1 is exactly the v1/v2 preference. Higher tiers widen where the same preference may be tried;
 * the kernel still offers only legal alternatives that the ordinary court probe finds harder to return. */
export type HeroMasteryTier = 1 | 2 | 3;
function preferredMastered(tendency: HeroTendency, c: D23RivalContact, tier: HeroMasteryTier): D23RivalIntent | undefined {
  if (tendency === 'net_attacker') {
    // Tier 2 (Air rank 3): also the short corner from a ball off the back glass, only while both
    // opponents stay back (a drop against a pair already at the net is not offered).
    if (c.family === 'glass' && tier >= 2 && !c.rivalsAtNet) return 'front_corner';
    // Tier 3 (Air rank 5): also a stretched volley.
    if (c.family === 'volley' && (!c.underPressure || tier >= 3)) return 'front_corner';
    return;
  }
  return preferred(tendency, c);
}

/** Hero side of the same contract: the learned tendency names the profile, the kernel offers
 * only exact legal alternatives, and undefined keeps the ordinary pipeline unchanged. */
export function selectD23HeroTendency<T>(
  tendency: HeroTendency, contact: D23RivalContact,
  alternatives: (wanted: D23RivalIntent) => readonly D23RivalAlternative<T>[],
  mastery?: HeroMasteryTier,
): D23RivalAlternative<T> | undefined {
  if (contact.actor !== 'alex' || !isHeroTendency(tendency) || contact.family === 'serve' ||
      typeof contact.underPressure !== 'boolean' || typeof contact.rivalsAtNet !== 'boolean') return;
  const intent = mastery === undefined ? preferred(tendency, contact) : preferredMastered(tendency, contact, mastery);
  if (!intent || intent === contact.ordinaryIntent) return;
  return alternatives(intent).find(candidate => candidate.intent === intent && candidate.legal === true);
}

/** At an already lawful, reachable far-side Auto impact, accept only an exact, existing legal
 * alternate in the kernel's deterministic preference order. Undefined preserves the entire
 * ordinary pipeline (action, scatter draws, movement, stats and execution). No physics here. */
export function selectD23RivalAlternative<T>(
  rawPolicy: unknown, contact: D23RivalContact,
  alternatives: readonly D23RivalAlternative<T>[] | ((wanted: D23RivalIntent) => readonly D23RivalAlternative<T>[]),
): D23RivalAlternative<T> | undefined {
  const slot = contact.actor === 'mia' ? 0 : contact.actor === 'leo' ? 1 : undefined;
  if (slot === undefined || contact.family === 'serve' ||
      typeof contact.underPressure !== 'boolean' || typeof contact.rivalsAtNet !== 'boolean') return;
  const policy = readOpponentPolicyV1(rawPolicy);
  if (!policy) return;
  const intent = preferred(policy.far[slot], contact);
  if (!intent || intent === contact.ordinaryIntent) return;
  const offered = typeof alternatives === 'function' ? alternatives(intent) : alternatives;
  return offered.find(candidate => candidate.intent === intent && candidate.legal === true);
}
