import { alphaTest } from './alphaTest';
import { ordinaryRoster } from '../liveSettlement/threePairRoster';
import { HOME_DRILLS } from '../livingHome/rules';
import { trainerPreview } from '../livingHome/trainerPreview';
import { WORLD_PLAN } from './planNames';
import { AXIS_NAME, momentsOf, type Moment } from './moments';
export { AXIS_NAME };
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import { homeBenefitText, nextProject, rankFor, renown } from '../careerReputation/model';
import { PEAK_HOME_TIERS, PEAK_ROMAN } from '../peakMastery/peakMastery';
import { globalOrdinal, LEGACY_WING_CENTS, movePrice, price, tierCap, TRACKS, trainingBonus, type Track } from '../incrementalV02/economy';
import { configOf, quote, trackYield, type IncState } from '../incrementalV02/state';
import type { ActualWorldRankView } from '../longTerm/ActualWorldRankCard';
import { LEAGUE_POINTS } from '../longTerm/actualWorldRanking';
import { MAJOR_EVERY, MAJORS, PLAYER, POINTS, SEASON_WEEKS, WARMUP_WEEKS } from '../longTerm/worldAscent';
import { AXES, homeEffort } from '../v10c/development';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { venueName } from '../waveX2/waveX2Model';
import { lessonById, type Pair } from './lessons';
import { cashPerSet, setDay, type RivalMemory, type SetScore, type TitleMemory, type WorldBlock } from './model';
import { nextQueueHome, queueSlots } from './queue';
import { rivalShown } from './rivalIdentity';

export const PLAN_NAME: Readonly<Record<MatchPlan, Pair>> = WORLD_PLAN;
export const rankOf = (inc: IncState | undefined) => inc?.career ? rankFor(renown(inc.career)) : 0;
export const score = (s: SetScore | TitleMemory) => `${s.at(-2)}:${s.at(-1)}`;
/** Russian plural: 1 сет, 2 сета, 5 сетов. */
export const ruCount = (n: number, one: string, few: string, many: string) => {
  const a = Math.abs(n) % 100, b = a % 10;
  return `${n} ${a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many}`;
};
const enCount = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
export function setDate(world: WorldBlock, seq: number, ru: boolean): string {
  return setDay(world, seq)?.toLocaleDateString(ru ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) ?? (ru ? `Сет ${seq}` : `Set ${seq}`);
}
export function setLabel(world: WorldBlock, seq: number, ru: boolean): string {
  const day = setDay(world, seq);
  return `${ru ? 'Сет' : 'Set'} ${seq}${day ? ` · ${day.toLocaleDateString(ru ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}` : ''}`;
}

export type RivalStory = Readonly<{ tone: 'broke' | 'ahead' | 'behind' | 'even'; moment: Pair; line: Pair; seq: number }>;
const pick = (name: string, lines: readonly Pair[]) => lines[[...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % lines.length]!;
/** What this pair means to the career, once there have been three sets: one real moment and one short line about where it stands. */
export function rivalStory(name: string, m: RivalMemory | undefined, played: number): RivalStory | undefined {
  if (!m || played < 3) return undefined;
  const run = Math.abs(m.run);
  if (m.broke && m.run > 0) return { tone: 'broke', seq: m.broke[0],
    moment: [`Set ${m.broke[0]}: your answer after ${m.broke[1]} losses in a row`, `Сет ${m.broke[0]}: ваш ответ после ${ruCount(m.broke[1], 'поражения', 'поражений', 'поражений')} подряд`],
    line: pick(name, [['They no longer walk on court as favourites.', 'Они больше не выходят на корт фаворитами.'], ['They remember exactly when it turned.', 'Они точно помнят, когда всё изменилось.'], ['This pair now prepares for you.', 'Теперь к матчу готовятся они.']]) };
  if (m.run <= -2) return { tone: 'behind', seq: m.last[0],
    moment: m.near && m.near[2] > 0 ? [`${run} losses in a row, the closest ${score(m.near)}`, `${run} losses in a row, the closest ${score(m.near)}`] : m.worst && m.worst[0] !== m.last[0] ? [`${run} losses in a row, the hardest ${score(m.worst)}`, `Поражений подряд: ${run}, самое тяжёлое ${score(m.worst)}`] : [`${run} losses in a row, the last ${score(m.last)}`, `Поражений подряд: ${run}, последнее ${score(m.last)}`],
    line: pick(name, [['They expect the same match again. Change something.', 'Они ждут такого же матча. Измените что-нибудь.'], ['One win here will be worth more than its score.', 'Одна победа здесь будет дороже своего счёта.'], ['They have your number for now.', 'Пока они знают, как играть против вас.']]) };
  if (m.run >= 3) return { tone: 'ahead', seq: m.best?.[0] ?? m.last[0],
    moment: [`${run} wins in a row${m.best ? `, the clearest ${score(m.best)}` : ''}`, `Побед подряд: ${run}${m.best ? `, самая уверенная ${score(m.best)}` : ''}`],
    line: pick(name, [['They come out to stop the run, not to enjoy the evening.', 'Они выходят прервать серию, а не провести вечер.'], ['Nobody at the club has to ask who is favourite.', 'В клубе уже не спрашивают, кто фаворит.'], ['Sooner or later they will try something new.', 'Рано или поздно они попробуют что-то новое.']]) };
  const key = m.best ?? m.worst ?? m.last;
  return { tone: 'even', seq: key[0],
    moment: key[1] ? [`Best day: set ${key[0]}, ${score(key)}`, `Лучший день: сет ${key[0]}, ${score(key)}`] : [`Closest to remember: set ${key[0]}, ${score(key)}`, `Запомнился сет ${key[0]}, ${score(key)}`],
    line: pick(name, [['Neither pair has the last word yet.', 'Последнее слово пока ни за кем.'], ['Every meeting starts from zero.', 'Каждая встреча начинается с нуля.'], ['The next set will tilt it.', 'Следующий сет склонит чашу.']]) };
}

const CUP: Readonly<Record<string, Pair>> = { open: ['Open Cup', 'Открытый кубок'], regional: ['Regional Cup', 'Региональный кубок'], national: ['National Cup', 'Национальный кубок'], world: ['World Cup', 'Мировой чемпионат'],
  glass: ['Glass Cup medal', 'Арена: медаль Кубка стекла'], overhead: ['Overhead Cup medal', 'Арена: медаль Кубка ударов над головой'], precision: ['Precision Cup medal', 'Арена: медаль Кубка точности'] };
/** Divisions of the World League are written as on the board: III is the first, I the last. */
export const DIVISION_ROMAN = { 1: 'I', 2: 'II', 3: 'III' } as const;
export function titleName(id: string): Pair {
  const [kind, which = ''] = id.split('-');
  if (alphaTest() && kind==='club' && which==='3') return ['Arena Champion: club title', 'Арена: титул клуба'];
  if (kind === 'league') { const name = `World League: Division ${DIVISION_ROMAN[Number(which) as 1 | 2 | 3]}`; return [name, name]; }
  const club = kind === 'club' ? FRONTIERS[Number(which)] : undefined;
  return club ? [`${venueName(club.name, false)}: club title`, `${venueName(club.name, true)}: титул клуба`] : CUP[which] ?? [id, id];
}

export type Entry = Readonly<{ id: string; seq: number; kind: 'title' | 'lesson' | 'rival' | 'deed' | 'moment'; moment?: Moment; title: Pair; score?: string; /** The reputation deed behind this moment, for its picture. */ deed?: string }>;
/** One chronicle of the career: titles with their score, lessons, turned rivalries and reputation deeds, newest first. */
export function chronicle(world: WorldBlock, deeds: readonly (readonly [title: Pair, seq: number, club: boolean, id?: string])[]): Entry[] {
  const rows: Entry[] = [
    ...world.titles.map((t): Entry => ({ id: `title-${t[0]}`, seq: t[1], kind: 'title', title: titleName(t[0]), score: score(t) })),
    ...world.lessons.map(([id, seq]): Entry => { const lesson = lessonById(id)!; return { id: `lesson-${id}`, seq, kind: 'lesson', title: lesson.title }; }),
    ...Object.entries(world.rivals).flatMap(([name, m]): Entry[] => m.broke ? [{ id: `rival-${name}`, seq: m.broke[0], kind: 'rival', title: [`${rivalShown(name)}: beaten after ${m.broke[1]} losses`, `${rivalShown(name)}: победа после ${ruCount(m.broke[1], 'поражения', 'поражений', 'поражений')}`] }] : []),
    ...momentsOf(world).map((m): Entry => ({ id: `moment-${m.id}`, seq: m.seq, kind: 'moment', title: m.title, moment: m })),
    // A deed about a title is already told by the title itself, with its score.
    ...deeds.filter(d => !d[2] || !world.titles.some(x => x[1] === d[1])).map(([title, seq, , deed], i): Entry => ({ id: `deed-${i}`, seq, kind: 'deed', title, ...(deed ? { deed } : {}) })),
  ];
  const order = { title: 0, rival: 1, moment: 2, lesson: 3, deed: 4 };
  return rows.sort((a, b) => b.seq - a.seq || order[a.kind] - order[b.kind]);
}

/** The lesson the player has chosen, as the existing next-goal row. */
export function withLesson(goals: readonly HorizonGoal[], state: DeltaState, inc: IncState | undefined): readonly HorizonGoal[] {
  const active = inc?.world?.active, lesson = active && lessonById(active.id);
  if (!lesson) return goals;
  const goal: HorizonGoal = { id: `lesson-${lesson.id}`, term: 'season', route: 'match', have: active.marks.length, need: lesson.need, title: [`Lesson: ${lesson.title[0]}${lesson.need > 1 ? ` (${active.marks.length}/${lesson.need})` : ''}`, `Урок: ${lesson.title[1]}${lesson.need > 1 ? ` (${active.marks.length}/${lesson.need})` : ''}`], brings: lesson.task };
  return state.cleared >= FRONTIERS.length ? [goal, ...goals] : [...goals.slice(0, 1), goal, ...goals.slice(1)];
}

export type Tour = Readonly<{
  above?: { name: string; gap: number }; below?: { name: string; gap: number };
  major: { name: string; events: number }; seasonLeft: number;
  worth: readonly { id: 'league' | 'open' | 'regional' | 'national' | 'world'; points: number }[];
}>;
/** The living ranking as a plan: who is next, who is close behind, what the coming weeks hold and what a win is worth. */
export function tourPlan(view: ActualWorldRankView | undefined, /** The division of the World League that is played now, 0 once all are won. */ div?: 0 | 1 | 2 | 3): Tour {
  const cycles = view?.cycles ?? 0, at = view?.ranking.findIndex(r => r.id === PLAYER) ?? -1, own = view?.ranking[at];
  // Events until the next Major, counting the coming one as zero.
  const wait = (MAJOR_EVERY - 1 - (WARMUP_WEEKS + cycles) % MAJOR_EVERY + MAJOR_EVERY) % MAJOR_EVERY;
  const near = (i: number) => { const row = own && view!.ranking[i]; return row ? { name: row.name, gap: Math.abs(row.points - own.points) } : undefined; };
  const above = at > 0 ? near(at - 1) : undefined, below = at >= 0 ? near(at + 1) : undefined;
  return { ...(above ? { above } : {}), ...(below ? { below } : {}),
    major: { name: MAJORS[Math.floor((WARMUP_WEEKS + cycles + wait) / MAJOR_EVERY) % MAJORS.length]!, events: wait + 1 }, seasonLeft: SEASON_WEEKS - cycles % SEASON_WEEKS,
    worth: [{ id: 'open', points: POINTS.open[4]! }, { id: 'regional', points: POINTS.regional[4]! }, { id: 'national', points: POINTS.national[4]! }, { id: 'world', points: POINTS.tour[4]! }, { id: 'league', points: div === undefined ? POINTS.club[4]! : POINTS[LEAGUE_POINTS[div || 1]][4]! }] };
}

/** What a short home drill credits now. */
export const drillGain = (state: DeltaState, inc: IncState, axis: PrimaryAxisId) => { const base = homeEffort(state, axis); return base + trainingBonus(base, trackYield(inc, axis)); };
export type Spend = Readonly<{ id: 'trainer' | 'home' | 'project' | 'wing'; track?: Track; number?: number; cents: number; title: Pair; gives: Pair; after?: Pair; best?: true }>;
/** The three honest uses of Cash, each with its price, what it gives and what it does to the way to the next home. */
export function spendPlan(state: DeltaState, inc: IncState, direction: readonly PrimaryAxisId[] = [], focus?: string): readonly Spend[] {
  const c = configOf(inc), cash = state.athlete.economy.cashCents, perSet = inc.world && cashPerSet(inc.world), out: Spend[] = [];
  const cap = tierCap(c, inc.tier), move = movePrice(c, inc.tier);
  let levels = 0;
  for (const track of TRACKS) for (let n = inc.local[track]; n < cap; n++) levels += price(c, globalOrdinal(c, inc.tier, n));
  const sets = (cents: number): Pair | undefined => {
    const left = Math.max(0, cents - cash);
    if (!left) return ['You can afford it now.', 'Денег уже хватает.'];
    if (!perSet || perSet <= 0) return undefined;
    const n = Math.ceil(left / perSet);
    if (n > 200) return undefined;
    return [`About ${enCount(n, 'set')}`, `Примерно ${ruCount(n, 'сет', 'сета', 'сетов')}`];
  };
  // The trainer follows the direction the player chose; without one, the attribute that is furthest behind.
  const own = (a: PrimaryAxisId) => Number(direction.includes(a));
  const axis = [...AXES].filter(a => inc.local[a] < cap && state.athlete.axes[a] < 30).sort((a, b) => own(b) - own(a) || state.athlete.axes[a] - state.athlete.axes[b])[0];
  if (axis) {
    const q = quote(inc, Number.MAX_SAFE_INTEGER, axis, 1), base = homeEffort(state, axis), now = drillGain(state, inc, axis), then = base + trainingBonus(base, q.afterYield);
    const english = state.livingV1 ? trainerPreview(axis,trackYield(inc,axis),q.afterYield,true) : undefined;
    out.push({ id: 'trainer', track: axis, cents: q.cost, title: [`${AXIS_NAME[axis][0]} trainer`, `Тренажёр: ${AXIS_NAME[axis][1]}`],
      gives: [english ?? (then > now ? `Drill effort +${now} → +${then}` : 'One level closer to the move'), then > now ? `Усилие за тренировку +${now} → +${then}` : 'На уровень ближе к переезду'],
      after: ['Also required for the next home, so nothing is lost.', 'Он всё равно нужен для переезда, деньги не пропадут.'] });
  }
  if (move !== null) {
    const total = levels + move, benefit = [homeBenefitText(inc.tier + 1, false), homeBenefitText(inc.tier + 1, true)], slot = !inc.world?.singleDrillOnly && nextQueueHome(inc.tier) === inc.tier + 1, n = queueSlots(inc.tier + 1);
    const up = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
    const drills = state.livingV1 ? HOME_DRILLS.filter(d=>d.home===inc.tier+1).map(d=>d.name) : [];
    const gives: Pair = [[benefit[0], ...drills, !state.livingV1 && slot ? `drill queue: ${enCount(n, 'place')}` : ''].filter(Boolean).map((x, i) => i ? x! : up(x!)).join(' · ') || 'Opens the next trainer levels.', [benefit[1], slot ? `очередь тренировок: ${ruCount(n, 'место', 'места', 'мест')}` : ''].filter(Boolean).map((x, i) => i ? x! : up(x!)).join(' · ') || 'Откроет следующие уровни тренажёров.'];
    const after = sets(total);
    out.push({ id: 'home', cents: total, title: ['Next home and all remaining trainer levels', 'Следующий дом вместе с оставшимися тренажёрами'], gives, ...(after ? { after } : {}) });
  }
  const wing = LEGACY_WING_CENTS[inc.legacyWings ?? 0];
  if (move === null && c.peakMasteryV1 && wing !== undefined) {
    const total = levels + wing, tier = PEAK_ROMAN[PEAK_HOME_TIERS + (inc.legacyWings ?? 0)]!, after = sets(total), n = (inc.legacyWings ?? 0) + 1;
    out.push({ id: 'wing', cents: total, title: [`Legacy Wing ${n}${levels ? ' and all remaining trainer levels' : ''}`, `Крыло наследия ${n}${levels ? ' вместе с тренажёрами' : ''}`], gives: [`Opens Peak ${tier}`, `Открывает пик ${tier}`], ...(after ? { after } : {}) });
  }
  const project = nextProject(state, inc.career);
  if (project?.open) {
    const delay = perSet && perSet > 0 ? Math.ceil(project.cents / perSet) : 0;
    out.push({ id: 'project', number: project.number, cents: project.cents, title: project.title, gives: ['+3 renown · +5% fans per set', '+3 известности · +5% фанатов за сет'],
      ...(move !== null && project.cents > levels + move ? { after: ['Costs more than the next home: better after the move.', 'Дороже следующего дома: лучше после переезда.'] as Pair }
        : move !== null && delay && delay <= 200 ? { after: [`Puts the next home off by about ${enCount(delay, 'set')}.`, `Отложит переезд примерно на ${ruCount(delay, 'сет', 'сета', 'сетов')}.`] as Pair } : {}) });
  }
  const mine = out.find(s => s.id === focus || (focus === 'home' && s.id === 'wing') || (focus?.startsWith('skill-') && s.id === 'trainer' && focus === `skill-${s.track}`));
  if (mine) out.sort((a, b) => Number(b === mine) - Number(a === mine));
  const best = (mine && mine.cents <= cash ? mine : undefined) ?? out.find(s => s.id === 'home' && s.cents <= cash) ?? out.find(s => s.id === 'trainer' && s.cents <= cash) ?? (move === null ? out.find(s => s.id === 'project' && s.cents <= cash) : undefined);
  return out.map(s => s === best ? { ...s, best: true } : s);
}

/** Attributes the next pair is ahead in, the widest gap first. Undefined when the pair is not a club pair. */
export function rivalGap(state: DeltaState, rival: string | undefined): { axis: PrimaryAxisId; theirs: number; yours: number } | undefined {
  const pair = FRONTIERS.flatMap(f => [...ordinaryRoster(f.index, true), f.champion]).find(r => r.name === rival);
  return pair && AXES.map(axis => ({ axis, theirs: pair.axes[axis], yours: state.athlete.axes[axis] })).filter(g => g.theirs > g.yours).sort((a, b) => b.theirs - b.yours - a.theirs + a.yours)[0];
}
const FACT: Readonly<Record<PrimaryAxisId, (n: number) => Pair>> = {
  power: n => [`average shot ${Math.round(n)} km/h`, `удар в среднем ${Math.round(n)} км/ч`], agility: n => [`in position for ${n.toFixed(0)}% of shots`, `вовремя у мяча: ${n.toFixed(0)}% ударов`], control: n => [`${n.toFixed(0)}% of shots without an error`, `${n.toFixed(0)}% ударов без ошибки`] };
export const factText = (axis: PrimaryAxisId, n: number) => FACT[axis](n);
