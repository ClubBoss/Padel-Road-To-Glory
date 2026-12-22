import { ARCHIVE_MODELS, archiveTier } from '../bplus/archive';
import { describeAlphaRarityOutfits } from '../bplus/alphaOutfits';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { matchIntent, type MatchChoice } from './waveX2Model';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { pairRecord } from '../../core/world/pairHistory';
import { configOf, type IncState } from '../incrementalV02/state';
import {
  athleteLevel, hasLongAthlete, LONG_ATHLETE_THRESHOLDS, remainingSp, thresholds, type RpgState,
} from '../../lib/legacies/progression';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, DELTA_TOUR_FORMATS, deltaEliteUnlocked, deltaFrontier, deltaTourUnlocked, type DeltaState } from '../w19/deltaEngine';

/**
 * Career legacy: phases, athlete ranks and legacy records for long careers (200–1000 sets).
 * Everything is read from records the career already keeps: titles, Arena medals and mastery, tours,
 * rival and partner records, the archive, the home and Athlete XP. Nothing here grants, prices, unlocks or
 * schedules anything; ranks and records are recognition only. Athlete XP stays the single progression
 * authority: ranks are names for Long Athlete level bands, not a second XP track.
 */
export type CareerPhase = 'early' | 'intermediate' | 'champion' | 'legendary';
type Pair = readonly [en: string, ru: string];

/** Recognition names for Long Athlete level bands. No band changes play or economy. */
export const ATHLETE_RANKS: readonly Readonly<{ level: number; name: Pair }>[] = [
  { level: 1, name: ['Club newcomer', 'Новичок клуба'] },
  { level: 8, name: ['Club regular', 'Завсегдатай клуба'] },
  { level: 12, name: ['Circuit contender', 'Претендент круга'] },
  { level: 25, name: ['Tour professional', 'Профессионал тура'] },
  { level: 45, name: ['Established champion', 'Признанный чемпион'] },
  { level: 60, name: ['Veteran star', 'Звезда-ветеран'] },
  { level: 75, name: ['Elite athlete', 'Элитный атлет'] },
  { level: 90, name: ['Hall of Fame candidate', 'Кандидат в Зал славы'] },
  { level: 100, name: ['Padel legend', 'Легенда падела'] },
];

export function athleteRank(rpg: RpgState | undefined) {
  const level = rpg ? athleteLevel(rpg) : 0;
  const ranks = rpg && hasLongAthlete(rpg) ? ATHLETE_RANKS : ATHLETE_RANKS.filter(rank => rank.level <= thresholds.length);
  const current = [...ranks].reverse().find(rank => rank.level <= level);
  const next = ranks.find(rank => rank.level > level);
  const table = rpg && hasLongAthlete(rpg) ? LONG_ATHLETE_THRESHOLDS : thresholds;
  return { level, current, next, nextXp: next ? table[next.level - 1] : undefined };
}

/** Distinct career phases from persisted records. Legendary needs the Crown, every Arena medal and every development point. */
export function careerPhase(state: DeltaState, rpg: RpgState | undefined): CareerPhase {
  if (state.cleared === 0) return 'early';
  if (state.cleared < FRONTIERS.length) return 'intermediate';
  const medals = DELTA_ARENA_EVENTS.every(event => state.arenaMedals?.includes(event));
  return medals && rpg && hasLongAthlete(rpg) && remainingSp(rpg) === 0 ? 'legendary' : 'champion';
}

export const PHASE_COPY: Record<CareerPhase, Readonly<{ name: Pair; line: Pair }>> = {
  early: { name: ['Early career', 'Начало карьеры'], line: ['Win sets, learn your partner, take a first club title.', 'Выигрывайте сеты, сыграйтесь с партнёром, возьмите первый титул.'] },
  intermediate: { name: ['Rising on the circuit', 'Подъём по кругу'], line: ['Each club title opens a harder club and a bigger sponsor.', 'Каждый титул открывает более сильный клуб и крупного спонсора.'] },
  champion: { name: ['Crown champion', 'Чемпион Короны'], line: ['The Arena, the rivalries and the collection are where a champion is measured now.', 'Теперь чемпиона меряют Арена, соперничества и коллекция.'] },
  legendary: { name: ['Legendary career', 'Легендарная карьера'], line: ['Every point earned. What is left is the record you leave behind.', 'Все очки получены. Остаётся след, который вы оставите.'] },
};

export type LegacyFamily = 'rank' | 'rivals' | 'tours' | 'collection' | 'partners' | 'home';
export type LegacyRecord = Readonly<{
  id: string; family: LegacyFamily; have: number; need: number; title: Pair;
  route: 'career' | 'athlete' | 'gear' | 'home' | 'match';
  /** The exact Matchday choice for a selectable sporting goal; opening it never starts a match. */
  choice?: MatchChoice;
  brings?: Pair;
}>;

/** Next step of a ladder: the first value above `have`, or undefined once the ladder is complete. */
const ladder = (have: number, steps: readonly number[]) => steps.find(step => step > have);
const XP_PER_SET = 11;

/**
 * Legacy records: one open step per family, each ending when its records end. Completing a step shows
 * the next one in the same family, so an achievement always points to another sporting objective.
 */
export function legacyRecords(state: DeltaState, rpg: RpgState | undefined, inc: IncState | undefined): LegacyRecord[] {
  const list: LegacyRecord[] = [];
  const rank = athleteRank(rpg);
  if (rank.next && rank.nextXp !== undefined && rpg) {
    const sets = Math.max(1, Math.ceil((rank.nextXp - rpg.xp) / XP_PER_SET));
    list.push({ id: `rank-${rank.next.level}`, family: 'rank', have: rpg.xp, need: rank.nextXp, route: 'athlete',
      title: [`Rank: ${rank.next.name[0]} at Lv ${rank.next.level} (about ${sets} sets)`, `Ранг: ${rank.next.name[1]} на ур. ${rank.next.level} (около ${sets} сетов)`] });
  }
  const rivals = state.world?.rivals ?? {};
  // Rival goals name one selectable pair of the current ordinary Matchday roster; past clubs and title pairs
  // remain in careerStory. Each carries the exact Matchday choice the existing selector accepts.
  const reachable = state.world?.functional && !state.draft && !state.tour?.active
    ? deltaFrontier(state).ordinaryRivals.map(rival => rival.name).filter(name => selectable(state, { kind: 'ordinary', name })) : [];
  const unbeaten = reachable.filter(name => (rivals[name]?.won ?? 0) === 0);
  if (unbeaten.length) {
    const name = unbeaten[0]!, r = rivals[name];
    list.push({ id: `beat-${name}`, family: 'rivals', have: 0, need: 1, route: 'match', choice: { kind: 'ordinary', name },
      title: r?.played ? [`Beat ${name} for the first time (0–${r.played} so far)`, `Впервые обыграть ${name} (пока 0–${r.played})`]
        : [`Beat ${name}: first meeting`, `Обыграть ${name}: первая встреча`] });
  }
  const losing = reachable.filter(name => (rivals[name]?.played ?? 0) > 0 && rivals[name]!.won * 2 < rivals[name]!.played);
  if (!unbeaten.length && losing.length) {
    const worst = [...losing].sort((a, b) => (rivals[a]!.won - rivals[a]!.played / 2) - (rivals[b]!.won - rivals[b]!.played / 2))[0]!;
    const r = rivals[worst]!;
    const losses = r.played - r.won;
    list.push({ id: 'turn-rivalry', family: 'rivals', have: r.won, need: losses + 1, route: 'match', choice: { kind: 'ordinary', name: worst },
      title: [`Turn the ${worst} rivalry around: ${r.won}–${losses} now`, `Переломить соперничество с ${worst}: сейчас ${r.won}–${losses}`] });
  }
  if (deltaTourUnlocked(state)) {
    // Each tour format, then its elite version, is one named accomplishment; only after all four do counts follow.
    const named = DELTA_TOUR_FORMATS.flatMap(format => [
      { id: `tour-${format}`, done: (state.tour?.completed[format] ?? 0) > 0, elite: false, format },
      { id: `elite-${format}`, done: (state.tour?.eliteCompleted?.[format] ?? 0) > 0, elite: true, format },
    ]).filter(step => !step.elite || deltaEliteUnlocked(state));
    const open = named.find(step => !step.done);
    const FORMAT = { styles: ['Styles', 'стилей'], mastery: ['Mastery', 'мастерства'] } as const;
    if (open) list.push({ id: open.id, family: 'tours', have: named.filter(step => step.done).length, need: named.length, route: 'career',
      title: open.elite ? [`Win an elite ${FORMAT[open.format][0]} tour`, `Выиграть элитный тур ${FORMAT[open.format][1]}`]
        : [`Complete a ${FORMAT[open.format][0]} tour`, `Пройти тур ${FORMAT[open.format][1]}`] });
    else {
      const done = DELTA_TOUR_FORMATS.reduce((n, format) => n + (state.tour?.eliteCompleted?.[format] ?? 0), 0);
      const step = ladder(done, [3, 10, 25, 50]);
      if (step) list.push({ id: `elite-${step}`, family: 'tours', have: done, need: step, route: 'career',
        title: [`Win ${step} elite tours (${done}/${step})`, `Выиграть элитных туров: ${step} (${done}/${step})`] });
    }
  }
  const aim = gearAspiration(state);
  if (aim) list.push({ id: `gear-${aim.id}`, family: 'collection', have: 0, need: 1, route: 'gear',
    title: [`Collection aim: ${GRADE_NAME[aim.grade][0]} ${SLOT_NAME[aim.slot][0]}, tier ${aim.tier}`, `Цель коллекции: ${SLOT_NAME[aim.slot][1]} (${GRADE_NAME[aim.grade][1]}), уровень ${aim.tier}`],
    brings: ['Collect the item; no need to replace your current equipment. Compare Merge levels and outfit fit before equipping.',
      'Пополните коллекцию, не меняя текущую экипировку. Перед заменой сравните уровни слияния и комплект.'] });
  const partnerId = state.athlete.selectedPartnerId;
  const growth = PARTNERS_CATALOG[partnerId] ? getPartnerGrowth(state.athlete, partnerId) : undefined;
  if (growth?.nextMilestone) {
    const m = growth.nextMilestone, name = PARTNERS_CATALOG[partnerId]!.name.split(' ')[0]!;
    const parts: [string[], string[]] = [[], []];
    if (growth.chemistry < m.chemistry) { parts[0].push(`chemistry ${growth.chemistry}/${m.chemistry}`); parts[1].push(`химия ${growth.chemistry}/${m.chemistry}`); }
    if (growth.played < m.played) { parts[0].push(`sets ${growth.played}/${m.played}`); parts[1].push(`сеты ${growth.played}/${m.played}`); }
    if (growth.wins < m.wins) { parts[0].push(`wins ${growth.wins}/${m.wins}`); parts[1].push(`победы ${growth.wins}/${m.wins}`); }
    const next = PARTNER_RANKS[growth.rank + 1]!;
    const need = m.wins || m.played, have = m.wins ? growth.wins : growth.played;
    list.push({ id: `partner-rank-${growth.rank + 1}`, family: 'partners', have: Math.min(have, need - 1), need, route: 'match',
      title: [`${name}: become a ${next[0]} (${parts[0].join(', ')})`, `${name}: стать «${next[1]}» (${parts[1].join(', ')})`],
      brings: [`${name} plays stronger in every set together`, `${name} сильнее в каждом совместном сете`] });
  }
  if (inc) {
    const homes = configOf(inc).maxTiers;
    if (inc.tier + 1 < homes && state.cleared >= FRONTIERS.length) list.push({ id: 'all-homes', family: 'home', have: inc.tier + 1, need: homes, route: 'home',
      title: [`Live in every home (${inc.tier + 1}/${homes})`, `Пожить в каждом доме (${inc.tier + 1}/${homes})`] });
  }
  return list;
}

/** Grounded story lines from real records: partner, toughest and best rivalry. */
export function careerStory(state: DeltaState) {
  const partnerId = state.athlete.selectedPartnerId;
  const partner = pairRecord(state.athlete, partnerId);
  const rivals = Object.entries(state.world?.rivals ?? {}).filter(([, r]) => r.played >= 3);
  const toughest = [...rivals].sort((a, b) => a[1].won / a[1].played - b[1].won / b[1].played || b[1].played - a[1].played)[0];
  const best = [...rivals].sort((a, b) => b[1].won / b[1].played - a[1].won / a[1].played || b[1].played - a[1].played)[0];
  return {
    partner: partner.played > 0 ? { name: PARTNERS_CATALOG[partnerId]?.name.split(' ')[0] ?? partnerId, ...partner } : undefined,
    toughest: toughest && toughest[1].won * 2 < toughest[1].played ? { name: toughest[0], ...toughest[1] } : undefined,
    best: best && best[1].won * 2 > best[1].played && best[0] !== toughest?.[0] ? { name: best[0], ...best[1] } : undefined,
  };
}


/** A Matchday choice the existing selector accepts right now. */
export function selectable(state: DeltaState, choice: MatchChoice): boolean {
  return !state.draft && !state.tour?.active && matchIntent(state, choice) !== null;
}

const GRADE_NAME = { common: ['Common', 'обычная'], rare: ['Rare', 'редкая'], epic: ['Epic', 'эпическая'], legendary: ['Legendary', 'легендарная'] } as const;
const SLOT_NAME = { racket: ['racket', 'Ракетка'], shoes: ['shoes', 'Кроссовки'], jersey: ['jersey', 'Футболка'], shorts: ['shorts', 'Шорты'],
  overgrip: ['overgrip', 'Обмотка'], wristband: ['wristband', 'Напульсник'] } as const;
const PARTNER_RANKS = [['New Duo', 'Новый дуэт'], ['Synced Pair', 'Сыгранная пара'], ['Trusted Duo', 'Надёжный дуэт'],
  ['Circuit Tandem', 'Тандем круга'], ['Championship Pair', 'Чемпионская пара']] as const;
/** One concrete missing collection item in a currently eligible case tier.
 * Prefer a nearby same-rarity outfit collection, then a missing item from the
 * highest eligible series. Never rank the item against worn base stats or
 * suggest a swap: actual Merge, equipped-set fit and specialization can all
 * change its sporting value. Items arrive only through existing cases. */
export function gearAspiration(state: DeltaState) {
  const archive = state.archive;
  if (!archive) return;
  const owned = new Set(archive.owned), tier = archiveTier(state.cleared);
  const available=ARCHIVE_MODELS.filter(model=>model.tier<=tier && !owned.has(model.id));
  const nearestOutfit=archive.outfitStyles===1 ? describeAlphaRarityOutfits(archive)
    .filter(outfit=>outfit.tier<=tier && outfit.ownedCount>0 && !outfit.collected)
    .sort((a,b)=>b.ownedCount-a.ownedCount || b.tier-a.tier)[0] : undefined;
  const missing=nearestOutfit?.pieces.find(piece=>!piece.owned);
  return missing ? available.find(model=>model.id===missing.id)
    : available.sort((a,b)=>b.tier-a.tier)[0];
}
