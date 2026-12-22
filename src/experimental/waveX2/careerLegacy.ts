import { ARCHIVE_MODELS, ARCHIVE_TIERS } from '../bplus/archive';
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

export type LegacyFamily = 'rank' | 'rivals' | 'arena' | 'tours' | 'collection' | 'partners' | 'home' | 'defences';
export type LegacyRecord = Readonly<{
  id: string; family: LegacyFamily; have: number; need: number; title: Pair;
  route: 'career' | 'athlete' | 'gear' | 'home' | 'match';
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
  // Historical rivals remain in careerStory, but goals must be selectable from
  // the current ordinary Matchday roster. Past clubs and title pairs are not replayable ordinary opponents.
  const reachable = state.world?.functional && !state.draft && !state.tour?.active
    ? deltaFrontier(state).ordinaryRivals.map(rival => rival.name) : [];
  const beaten = reachable.filter(name => (rivals[name]?.won ?? 0) > 0);
  if (beaten.length < reachable.length) list.push({ id: 'beat-every-pair', family: 'rivals', have: beaten.length, need: reachable.length, route: 'match',
    title: [`Beat each current club pair (${beaten.length}/${reachable.length})`, `Обыграть каждую пару текущего клуба (${beaten.length}/${reachable.length})`] });
  const losing = reachable.filter(name => (rivals[name]?.played ?? 0) > 0 && rivals[name]!.won * 2 < rivals[name]!.played);
  if (beaten.length === reachable.length && losing.length) {
    const worst = [...losing].sort((a, b) => (rivals[a]!.won - rivals[a]!.played / 2) - (rivals[b]!.won - rivals[b]!.played / 2))[0]!;
    const r = rivals[worst]!;
    const losses = r.played - r.won;
    list.push({ id: 'turn-rivalry', family: 'rivals', have: r.won, need: losses + 1, route: 'match',
      title: [`Turn the ${worst} rivalry around: ${r.won}–${losses} now`, `Переломить соперничество с ${worst}: сейчас ${r.won}–${losses}`] });
  }
  if (state.cleared >= FRONTIERS.length) {
    const medals = state.arenaMedals?.length ?? 0, mastery = state.arenaMastery?.length ?? 0;
    if (mastery < DELTA_ARENA_EVENTS.length && medals >= DELTA_ARENA_EVENTS.length) list.push({ id: 'cup-mastery', family: 'arena', have: mastery, need: DELTA_ARENA_EVENTS.length, route: 'career',
      title: [`Master every Arena cup (${mastery}/3)`, `Мастерство каждого кубка Арены (${mastery}/3)`] });
    if (deltaTourUnlocked(state)) {
      const done = DELTA_TOUR_FORMATS.reduce((n, format) => n + (state.tour?.completed[format] ?? 0), 0);
      const step = ladder(done, [1, 3, 10, 25, 50]);
      if (step) list.push({ id: `tours-${step}`, family: 'tours', have: done, need: step, route: 'career',
        title: [`Complete ${step} Arena tour${step === 1 ? '' : 's'} (${done}/${step})`, `Пройти туров Арены: ${step} (${done}/${step})`] });
      if (deltaEliteUnlocked(state)) {
        const elite = DELTA_TOUR_FORMATS.reduce((n, format) => n + (state.tour?.eliteCompleted?.[format] ?? 0), 0);
        const eliteStep = ladder(elite, [1, 3, 10, 25]);
        if (eliteStep) list.push({ id: `elite-${eliteStep}`, family: 'tours', have: elite, need: eliteStep, route: 'career',
          title: [`Win ${eliteStep} elite tour${eliteStep === 1 ? '' : 's'} (${elite}/${eliteStep})`, `Выиграть элитных туров: ${eliteStep} (${elite}/${eliteStep})`] });
      }
    }
  }
  const archive = state.archive;
  if (archive) {
    const owned = new Set(archive.owned);
    const tier = ARCHIVE_TIERS.find(tierId => ARCHIVE_MODELS.some(model => model.tier === tierId && !owned.has(model.id)));
    if (tier !== undefined) {
      const models = ARCHIVE_MODELS.filter(model => model.tier === tier);
      const have = models.filter(model => owned.has(model.id)).length;
      list.push({ id: `collection-tier-${tier}`, family: 'collection', have, need: models.length, route: 'gear',
        title: [`Complete the tier ${tier} collection (${have}/${models.length})`, `Собрать коллекцию уровня ${tier} (${have}/${models.length})`] });
    }
  }
  const partner = state.athlete.selectedPartnerId;
  const together = pairRecord(state.athlete, partner).played;
  const partnerStep = ladder(together, [10, 25, 50, 100, 250, 500, 1000]);
  const partnerName = PARTNERS_CATALOG[partner]?.name.split(' ')[0] ?? partner;
  if (partnerStep) list.push({ id: `partner-${partnerStep}`, family: 'partners', have: together, need: partnerStep, route: 'match',
    title: [`${partnerStep} sets with ${partnerName} (${together}/${partnerStep})`, `${partnerStep} сетов с ${partnerName} (${together}/${partnerStep})`] });
  if (inc) {
    const defences = inc.reputation?.repeatTitles ?? 0;
    const step = state.cleared >= 1 ? ladder(defences, [1, 5, 10, 25, 50, 100]) : undefined;
    if (step) list.push({ id: `defences-${step}`, family: 'defences', have: defences, need: step, route: 'career',
      title: [`Defend club titles ${step} time${step === 1 ? '' : 's'} (${defences}/${step})`, `Защитить титулы клубов: ${step} (${defences}/${step})`] });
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

