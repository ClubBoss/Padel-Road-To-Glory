import { arenaCopy, arenaPair } from '../careerWorld/alphaArenaLabels';
import { pairsOf } from '../liveSettlement/threePairRoster';
import { PEAK_IDENTITY, PEAK_ROMAN, peakMastery } from '../peakMastery/peakMastery';
import { AXIS } from './waveX2Model';
import { ARCHIVE_GRADES, ARCHIVE_MODELS, ARCHIVE_TIERS, archiveFamilyId, archiveModel } from '../bplus/archive';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { hasLongAthlete, remainingSp, type RpgState } from '../../lib/legacies/progression';
import { HOME_NAMES } from '../incrementalV02/IncHomePanel';
import type { IncState } from '../incrementalV02/state';
import { cleanSweep } from '../livingWorld7/seasonModel';
import { recordedSets } from '../livingWorld7/worldModel';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, DELTA_TOUR_FORMATS, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { athleteRank, careerPhase, PARTNER_RANK_NAMES, partnerFirstName, PHASE_COPY, type CareerPhase } from './careerLegacy';
import { ARENA_NAMES, venueName } from './waveX2Model';
import type { ClubRevisitWin } from '../road8/clubRevisit';

type Pair = readonly [en: string, ru: string];
export type MilestoneArt =
  | { kind: 'trophy'; club: number }
  | { kind: 'medal'; event: DeltaArenaEvent }
  | { kind: 'partner'; id: string }
  | { kind: 'rival'; name: string };
/** One earned moment of the career, read from persisted records. Recognition only: nothing is granted. */
export type CareerMilestone = Readonly<{ id: string; title: Pair; detail?: Pair; art?: MilestoneArt }>;

const GRADE = { rare: ['Rare', 'редкая'], epic: ['Epic', 'эпическая'], legendary: ['Legendary', 'легендарная'] } as const;
const SERIES = { common: ['Common', 'обычные'], rare: ['Rare', 'редкие'], epic: ['Epic', 'эпические'], legendary: ['Legendary', 'легендарные'] } as const;
const RU_NAME: Readonly<Record<string, string>> = { Mateo: 'Матео', Sofia: 'София', Lucas: 'Лукас' };
const TOUR = { styles: ['Styles', 'стилей'], mastery: ['Mastery', 'мастерства'] } as const;

/**
 * Career milestones beyond win counters: first recorded wins, titles, clean sweeps, partnerships,
 * the Crown, Arena medals and mastery, title defences, tours, homes, rare gear and athlete rank. Ordered as a
 * career is told, not as a timeline: the records keep totals, not dates.
 */
export function careerMilestones(state: DeltaState, rpg: RpgState | undefined, inc: IncState | undefined, veteranWins?: readonly ClubRevisitWin[]): CareerMilestone[] {
  const list: CareerMilestone[] = [];
  const club = (i: number): Pair => [venueName(FRONTIERS[i]!.name, false), venueName(FRONTIERS[i]!.name, true)];
  if (state.wins > 0) list.push({ id: 'first-win', title: ['First set won', 'Первый выигранный сет'],
    detail: [`${state.wins} won so far`, `выиграно всего: ${state.wins}`] });
  FRONTIERS.forEach((_, i) => {
    if (i < state.cleared) list.push({ id: `title-${i}`, title: [`${club(i)[0]} champion`, `Чемпион: ${club(i)[1]}`], art: { kind: 'trophy', club: i } });
    if (i <= state.cleared && cleanSweep(state, i)) list.push({ id: `sweep-${i}`,
      title: [`Clean sweep at ${club(i)[0]}`, `Чистая серия: ${club(i)[1]}`],
      detail: ['every pair there beaten at least once', 'обыграна каждая пара клуба'] });
  });
  if (state.cleared >= FRONTIERS.length) list.push({ id: 'crown', title: ['The Crown', 'Корона'],
    detail: ['all four club titles', 'все четыре титула клубов'], art: { kind: 'trophy', club: FRONTIERS.length - 1 } });

  // A first recorded win remains true after any later defeat. The aggregate
  // rivalry ledger cannot say whether the win came before or after losses;
  // CareerStory shows current standings, and the existing latest receipt
  // tells a real breakthrough only when its chronology is supported.
  FRONTIERS.forEach((_,i) => {
    if (i > state.cleared) return;
    for (const pair of pairsOf(state, i)) {
      const r=recordedSets(state,pair.name);
      if (!r?.won) continue;
      list.push({id:`rival-win-${pair.name}`,title:[`First recorded win over ${pair.name}`,`Первая учтённая победа над ${pair.name}`],
        detail:[`${r.won}–${r.lost} in recorded sets · ${club(i)[0]}`,`${r.won}–${r.lost} в учтённых сетах · ${club(i)[1]}`], art: { kind: 'rival', name: pair.name }});
    }
  });

  // Champion returns (Premium Journey TEST): each signed veteran rivalry win, recorded once. Recognition only.
  for (const pair of veteranWins ?? []) list.push({ id: `veteran-${pair.rival}`,
    title: [`Veteran rivalry won: ${pair.rival}`, `Ветеранская встреча выиграна: ${pair.rival}`],
    detail: [`back at ${club(pair.club)[0]}, against their champion-strength pair`, `возвращение в клуб «${club(pair.club)[1]}», против пары в силе чемпионов`], art: { kind: 'rival', name: pair.rival } });

  // Partnerships that grew beyond a new duo, with the sets behind them.
  for (const id of Object.keys(PARTNERS_CATALOG)) {
    const history = state.athlete.story.pairHistory?.[id];
    if (!history?.played) continue;
    const rank = getPartnerGrowth(state.athlete, id).rank;
    if (rank < 1) continue;
    const name = partnerFirstName(id), names = PARTNER_RANK_NAMES[rank]!;
    list.push({ id: `partner-${id}-${rank}`, title: [`${name} and you: ${names[0]}`, `Вы и ${RU_NAME[name] ?? name}: «${names[1]}»`],
      detail: [`${history.played} sets together, ${history.wins} won`, `сетов вместе: ${history.played}, побед: ${history.wins}`], art: { kind: 'partner', id } });
  }

  for (const event of DELTA_ARENA_EVENTS) {
    if (state.arenaMedals?.includes(event)) list.push({ id: `medal-${event}`, title: [`${ARENA_NAMES.en[event]} medal`, `Медаль: ${ARENA_NAMES.ru[event]}`],
      art: { kind: 'medal', event } });
    if (state.arenaMastery?.includes(event)) list.push({ id: `mastery-${event}`, title: [`${ARENA_NAMES.en[event]} mastered`, `Мастерство: ${ARENA_NAMES.ru[event]}`],
      detail: ['the cup objective met', 'цель кубка выполнена'], art: { kind: 'medal', event } });
  }
  const defences = inc?.reputation?.repeatTitles ?? 0;
  if (defences > 0) list.push({ id: 'defence', title: ['Title defended', 'Титул защищён'],
    detail: [`${defences} title defence${defences === 1 ? '' : 's'}`, `защит титула: ${defences}`] });
  for (const format of DELTA_TOUR_FORMATS) {
    const done = state.tour?.completed[format] ?? 0, elite = state.tour?.eliteCompleted?.[format] ?? 0;
    if (done > 0) list.push({ id: `tour-${format}`, title: [`${TOUR[format][0]} tour completed`, `Тур ${TOUR[format][1]} пройден`],
      detail: [`${done} completed`, `пройдено: ${done}`] });
    if (elite > 0) list.push({ id: `elite-${format}`, title: [`Elite ${TOUR[format][0]} tour won`, `Элитный тур ${TOUR[format][1]} выигран`],
      detail: [`${elite} won`, `выиграно: ${elite}`] });
  }

  if (inc && inc.tier > 0) list.push({ id: `home-${inc.tier}`, title: [`Home: ${HOME_NAMES.en[inc.tier]}`, `Дом: ${HOME_NAMES.ru[inc.tier]}`],
    detail: [`moved ${inc.tier} time${inc.tier === 1 ? '' : 's'} since the Borrowed Room`, `переездов со снятой комнаты: ${inc.tier}`] });
  const grades = (state.archive?.owned ?? []).map(id => ARCHIVE_GRADES.indexOf(archiveModel(id).grade));
  const best = grades.length ? ARCHIVE_GRADES[Math.max(...grades)] : undefined;
  if (best && best !== 'common') list.push({ id: `gear-${best}`, title: [`${GRADE[best][0]} gear earned`, `Получена ${GRADE[best][1]} вещь`] });
  // 3.0 TEST: each completed Basic collection (one model per slot of a tier) and exact-rarity series is its own accomplishment.
  const vault = state.archive;
  const families = new Set(vault?.owned.map(archiveFamilyId));
  if (vault?.incremental3V1 === 1) for (const tier of ARCHIVE_TIERS) {
    const mine = ARCHIVE_MODELS.filter(m => m.tier === tier && families.has(archiveFamilyId(m.id)));
    if (new Set(mine.map(m => m.slot)).size === 6) list.push({ id: `basic-${tier}`,
      title: [`Tier ${tier} Basic collection`, `Базовая коллекция уровня ${tier}`], detail: ['one model in every slot', 'модель в каждом слоте'] });
    for (const grade of ARCHIVE_GRADES) {
      const all = ARCHIVE_MODELS.filter(m => m.tier === tier && m.grade === grade);
      if (all.length && all.every(m => families.has(archiveFamilyId(m.id)))) list.push({ id: `series-${tier}-${grade}`,
        title: [`Tier ${tier} ${SERIES[grade][0]} series`, `Серия уровня ${tier}: ${SERIES[grade][1]}`], detail: ['all six slots at this rarity', 'все шесть слотов этой редкости'] });
    }
  }
  const rank = athleteRank(rpg).current;
  if (rank && rank.level > 1) list.push({ id: `rank-${rank.level}`, title: [`Rank: ${rank.name[0]}`, `Ранг: ${rank.name[1]}`],
    detail: [`Athlete level ${rank.level}+`, `уровень атлета ${rank.level}+`] });
  // 3.0 TEST: the highest Peak Mastery tier reached on each maxed attribute, and the identity it names.
  const pm = peakMastery(state, inc);
  for (const x of pm?.axes ?? []) if (x.tier > 0) list.push({ id: `peak-${x.axis}-${x.tier}`,
    title: [`Peak Mastery ${PEAK_ROMAN[x.tier - 1]}: ${AXIS.en[x.axis]}`, `Мастерство пика ${PEAK_ROMAN[x.tier - 1]}: ${AXIS.ru[x.axis]}`],
    detail: [`${x.effort} lifetime trainer effort`, `усилий тренажёров за всю карьеру: ${x.effort}`] });
  for (let w = 1; w <= (inc?.legacyWings ?? 0); w++) list.push({ id: `legacy-wing-${w}`,
    title: [`Legacy Wing ${w} built`, `Крыло наследия ${w} построено`], detail: [`Peak Mastery up to tier ${8 + w === 9 ? 'IX' : 'X'}`, `мастерство пика до уровня ${8 + w === 9 ? 'IX' : 'X'}`] });
  if (pm?.identity) list.push({ id: `identity-${pm.identity}`, title: PEAK_IDENTITY[pm.identity],
    detail: ['named by your most mastered attribute', 'по самой освоенной характеристике'] });
  if (careerPhase(state, rpg) === 'legendary') list.push({ id: 'legend', title: ['Every skill point earned', 'Все очки развития получены'] });
  return list;
}

export type PathStage = Readonly<{ phase: CareerPhase; name: Pair; line: Pair; status: 'done' | 'current' | 'ahead' }>;
const PHASES: readonly CareerPhase[] = ['early', 'intermediate', 'champion', 'legendary'];

/**
 * The four existing career phases as a path, with what the existing careerPhase rule needs for the next one.
 * Nothing here unlocks a phase: phases follow titles, Arena medals and skill points.
 */
export function careerPath(state: DeltaState, rpg: RpgState | undefined) {
  const phase = careerPhase(state, rpg), at = PHASES.indexOf(phase);
  const stages: PathStage[] = PHASES.map((p, i) => ({ phase: p, name: arenaPair(PHASE_COPY[p].name), line: arenaPair(PHASE_COPY[p].line),
    status: i < at ? 'done' : i === at ? 'current' : 'ahead' }));
  const medals = DELTA_ARENA_EVENTS.filter(event => state.arenaMedals?.includes(event)).length;
  const left = rpg ? remainingSp(rpg) : undefined;
  const next: Pair | undefined = phase === 'early' ? ['Next stage: win your first club title', 'Следующий этап: первый титул клуба']
    : phase === 'intermediate' ? [arenaCopy(`Next stage: the Crown, ${state.cleared}/${FRONTIERS.length} club titles`), `Следующий этап: Корона, титулов ${state.cleared}/${FRONTIERS.length}`]
    : phase === 'champion' ? [
      `Next stage: all three Arena medals (${medals}/3) and every skill point${rpg && hasLongAthlete(rpg) && left !== undefined ? ` (${left} left)` : ''}`,
      `Следующий этап: все три медали Арены (${medals}/3) и все очки развития${rpg && hasLongAthlete(rpg) && left !== undefined ? ` (осталось ${left})` : ''}`]
    : undefined;
  return { phase, stages, next };
}

export type MilestoneChapter = 'titles' | 'rivals' | 'partners' | 'arena' | 'athlete' | 'collection';
export const MILESTONE_CHAPTERS: readonly { id: MilestoneChapter; name: Pair }[] = [
  { id: 'titles', name: ['Titles and the Crown', 'Титулы и Корона'] },
  { id: 'arena', name: ['Arena Cups and tours', 'Кубки Арены и туры'] },
  { id: 'rivals', name: ['Rivals and champion returns', 'Соперники и возвращения чемпиона'] },
  { id: 'partners', name: ['Partnership', 'Партнёрство'] },
  { id: 'athlete', name: ['Athlete and Home', 'Атлет и дом'] },
  { id: 'collection', name: ['Collection', 'Коллекция'] },
];
/** Which chapter of the career story a milestone belongs to, from its stable id. Presentation only. */
export function milestoneChapter(id: string): MilestoneChapter {
  if (/^(rival-win|veteran)-/.test(id)) return 'rivals';
  if (id.startsWith('partner-')) return 'partners';
  if (/^(medal|mastery|tour|elite)-/.test(id)) return 'arena';
  if (/^(gear|basic|series)-/.test(id)) return 'collection';
  if (/^(home|rank|peak|legacy-wing|identity)-/.test(id) || id === 'legend') return 'athlete';
  return 'titles';
}
/** 3.0 TEST: completed Basic collections and exact-rarity series against all that exist. Read-only. */
export function collectionBook(state: DeltaState): Readonly<{ done: number; total: number }> | undefined {
  const vault = state.archive;
  const families = new Set(vault?.owned.map(archiveFamilyId));
  if (vault?.incremental3V1 !== 1) return;
  let done = 0, total = 0;
  for (const tier of ARCHIVE_TIERS) {
    total += 1;
    if (new Set(ARCHIVE_MODELS.filter(m => m.tier === tier && families.has(archiveFamilyId(m.id))).map(m => m.slot)).size === 6) done += 1;
    for (const grade of ARCHIVE_GRADES) {
      const all = ARCHIVE_MODELS.filter(m => m.tier === tier && m.grade === grade);
      if (!all.length) continue;
      total += 1;
      if (all.every(m => families.has(archiveFamilyId(m.id)))) done += 1;
    }
  }
  return { done, total };
}
