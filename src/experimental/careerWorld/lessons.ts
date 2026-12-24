import type { PrimaryAxisId } from '../../core/types';
import { careerPartnerEligible } from '../v10d/career';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { previouslyMetVeterans } from '../road8/clubRevisit';
import type { RivalMemory, SetFact, SetForm, WorldBlock } from './model';

/**
 * Mentor lessons. Each club's mentor has six, taken one at a time and only by choice. A lesson asks for a way of playing,
 * not for a number of matches, and is checked against the settled set. Finishing one grants nothing but the next lesson and a
 * line in the chronicle.
 */
export type Pair = readonly [en: string, ru: string];
export type LessonId = `${'tide' | 'slipstream' | 'kiln' | 'bedrock'}-${1 | 2 | 3 | 4 | 5 | 6}`;
export type LessonInput = Readonly<{ fact: SetFact; before: RivalMemory | undefined; drilled: readonly PrimaryAxisId[]; form: SetForm | undefined; marks: readonly string[] }>;
export type Lesson = Readonly<{
  id: LessonId; mentor: number; step: number; need: number; live?: true;
  title: Pair; task: Pair; done: Pair;
  /** The marks after this set. The same array means the set did not count either way. */
  mark: (x: LessonInput) => readonly string[];
  /** Extra condition of the career itself, such as a second partner to play with. */
  can?: (d: DeltaState) => boolean;
}>;
/** Renown rank that opens the last two lessons of every mentor. */
export const MASTER_RANK = 3;

const set = (x: LessonInput) => String(x.fact.seq);
const once = (ok: (x: LessonInput) => boolean) => (x: LessonInput) => ok(x) ? [...x.marks, set(x)] : x.marks;
/** Different values, each counted once. */
const distinct = (of: (x: LessonInput) => string | undefined) => (x: LessonInput) => { const v = of(x); return v && !x.marks.includes(v) ? [...x.marks, v] : x.marks; };
/** Wins in a row among the sets the lesson is about; a loss there starts it again. */
const inRow = (about: (x: LessonInput) => boolean, value: (x: LessonInput) => string = set) => (x: LessonInput) =>
  !about(x) ? x.marks : !x.fact.won ? (x.marks.length ? [] : x.marks) : x.marks.includes(value(x)) ? x.marks : [...x.marks, value(x)];
const big = (x: LessonInput) => x.fact.champion || Boolean(x.fact.event) || x.fact.ranked;

export const LESSONS: readonly Lesson[] = [
  { id: 'tide-1', mentor: 0, step: 1, need: 1, title: ['Patience first', 'Сначала терпение'],
    task: ['Win a set on the Defend plan.', 'Выиграйте сет с планом «Защита».'],
    done: ['“You let them miss. That is a skill, not luck.”', '«Ошиблись они, а не ты. Это умение, а не везение».'],
    mark: once(x => x.fact.won && x.fact.plan === 'patient_defense') },
  { id: 'tide-2', mentor: 0, step: 2, need: 1, title: ['An answer', 'Ответ'],
    task: ['Beat a pair that won your previous meeting.', 'Обыграйте пару, которой вы проиграли в прошлый раз.'],
    done: ['“The score remembers the loss. Now it remembers the answer too.”', '«Счёт помнит поражение. Теперь помнит и ответ».'],
    mark: once(x => x.fact.won && x.before?.last[1] === 0) },
  { id: 'tide-3', mentor: 0, step: 3, need: 2, live: true, title: ['Old courts', 'Старые корты'],
    task: ['Go back and beat two different pairs from earlier clubs in Live.', 'Вернитесь и обыграйте в Live две разные пары из прежних клубов.'],
    done: ['“They grew as well. Good that you came to see it.”', '«Они тоже выросли. Хорошо, что ты приехал это увидеть».'],
    mark: distinct(x => x.fact.won && x.fact.veteran ? x.fact.rival : undefined), can: d => previouslyMetVeterans(d).length >= 2 },
  { id: 'tide-4', mentor: 0, step: 4, need: 1, live: true, title: ['Nothing given away', 'Ничего не дарить'],
    task: ['Win a Live set with no more than two errors of your own.', 'Выиграйте сет в Live, допустив не больше двух своих ошибок.'],
    done: ['“They had to earn every point. That is a calm hand.”', '«Каждое очко им пришлось заслужить. Вот что значит спокойная рука».'],
    mark: once(x => x.fact.won && x.form !== undefined && x.form.errors <= 2) },
  { id: 'tide-5', mentor: 0, step: 5, need: 3, title: ['A long tide', 'Долгий прилив'],
    task: ['Win three sets in a row on the Defend plan. Sets on other plans do not break the run.', 'Выиграйте три сета подряд с планом «Защита». Сеты с другими планами серию не прерывают.'],
    done: ['“Once is a mood. Three times is a character.”', '«Один раз — настроение. Три раза — характер».'],
    mark: inRow(x => x.fact.plan === 'patient_defense') },
  { id: 'tide-6', mentor: 0, step: 6, need: 1, title: ['Your own final', 'Свой финал'],
    task: ['Win a title, cup or ranked set on the Defend plan.', 'Выиграйте титульный, кубковый или рейтинговый сет с планом «Защита».'],
    done: ['“Not my final, and not Marco’s. Yours.”', '«Не мой финал и не финал Марко. Твой».'],
    mark: once(x => x.fact.won && big(x) && x.fact.plan === 'patient_defense') },

  { id: 'slipstream-1', mentor: 1, step: 1, need: 2, title: ['Two voices', 'Два голоса'],
    task: ['Win a set with two different partners.', 'Выиграйте по сету с двумя разными партнёрами.'],
    done: ['“Every partner covers a different gap. Now you know two.”', '«Каждый партнёр закрывает свою дыру. Теперь ты знаешь двоих».'],
    mark: distinct(x => x.fact.won ? x.fact.partner : undefined), can: d => ['partner_mateo', 'partner_sofia', 'partner_lucas'].filter(id => careerPartnerEligible(d, id)).length >= 2 },
  { id: 'slipstream-2', mentor: 1, step: 2, need: 2, live: true, title: ['Both sides', 'Обе стороны'],
    task: ['Win a Live set from the left side and one from the right.', 'Выиграйте в Live по сету слева и справа.'],
    done: ['“The court looks different from there, doesn’t it?”', '«Оттуда корт выглядит иначе, правда?»'],
    mark: distinct(x => x.fact.won ? x.fact.side : undefined) },
  { id: 'slipstream-3', mentor: 1, step: 3, need: 1, title: ['Warm legs', 'Разогретые ноги'],
    task: ['Finish an Agility drill at home, then win your next set.', 'Завершите дома тренировку Ловкости и выиграйте следующий сет.'],
    done: ['“You heard the first step before you made it.”', '«Первый шаг был слышен ещё до удара».'],
    mark: once(x => x.fact.won && x.drilled.includes('agility')) },
  { id: 'slipstream-4', mentor: 1, step: 4, need: 1, live: true, title: ['Everything comes back', 'Всё возвращается'],
    task: ['Win a Live set and meet at least 35% of your shots without a full stretch.', 'Выиграйте сет в Live, успев к мячу без растяжки хотя бы в 35% ударов.'],
    done: ['“I return everything except borrowed lunchboxes. You are close.”', '«Я возвращаю всё, кроме одолженных контейнеров. Ты уже рядом».'],
    mark: once(x => x.fact.won && x.form !== undefined && x.form.strokes > 0 && x.form.stretched <= x.form.strokes * .65) },
  { id: 'slipstream-5', mentor: 1, step: 5, need: 3, title: ['The whole bench', 'Вся скамейка'],
    task: ['Win a set with each of the three partners.', 'Выиграйте по сету с каждым из трёх партнёров.'],
    done: ['“Three friends, one athlete. That is a team.”', '«Три друга и один игрок. Это команда».'],
    mark: distinct(x => x.fact.won ? x.fact.partner : undefined), can: d => ['partner_mateo', 'partner_sofia', 'partner_lucas'].every(id => careerPartnerEligible(d, id)) },
  { id: 'slipstream-6', mentor: 1, step: 6, need: 3, title: ['No gaps', 'Без просветов'],
    task: ['Beat three different pairs in a row. A loss starts it again.', 'Обыграйте три разные пары подряд. Поражение начинает серию заново.'],
    done: ['“Three pairs looked for a gap. There wasn’t one.”', '«Три пары искали просвет. Его не было».'],
    mark: inRow(() => true, x => x.fact.rival) },

  { id: 'kiln-1', mentor: 2, step: 1, need: 1, title: ['Step forward', 'Шаг вперёд'],
    task: ['Win a set on the Net pressure plan.', 'Выиграйте сет с планом «У сетки».'],
    done: ['“The net is where the notes end and the match starts.”', '«У сетки заканчиваются записи и начинается матч».'],
    mark: once(x => x.fact.won && x.fact.plan === 'net_pressure') },
  { id: 'kiln-2', mentor: 2, step: 2, need: 1, title: ['Short work', 'Без затяжек'],
    task: ['Win a set and concede no more than one game.', 'Выиграйте сет, отдав не больше одного гейма.'],
    done: ['“I had barely opened the notebook.”', '«Я едва успел открыть тетрадь».'],
    mark: once(x => x.fact.won && x.fact.gamesAgainst <= 1) },
  { id: 'kiln-3', mentor: 2, step: 3, need: 1, title: ['Heat, then strike', 'Сначала жар, потом удар'],
    task: ['Finish a Power drill at home, then win your next set on the Net pressure plan.', 'Завершите дома тренировку Силы и выиграйте следующий сет с планом «У сетки».'],
    done: ['“Trained in the morning, used by the evening. I wrote it down.”', '«Утром тренировка, вечером матч. Я всё записал».'],
    mark: once(x => x.fact.won && x.drilled.includes('power') && x.fact.plan === 'net_pressure') },
  { id: 'kiln-4', mentor: 2, step: 4, need: 1, live: true, title: ['Finish it yourself', 'Свои победные мячи'],
    task: ['Win a Live set with at least three winners of your own.', 'Выиграйте сет в Live, если не меньше трёх победных мячей будут вашими.'],
    done: ['“Three balls nobody touched. I counted twice.”', '«Три мяча, до которых никто не дотронулся. Я пересчитал дважды».'],
    mark: once(x => x.fact.won && x.form !== undefined && x.form.winners >= 3) },
  { id: 'kiln-5', mentor: 2, step: 5, need: 3, title: ['Keep the fire', 'Держать огонь'],
    task: ['Win three sets in a row on the Net pressure plan. Sets on other plans do not break the run.', 'Выиграйте три сета подряд с планом «У сетки». Сеты с другими планами серию не прерывают.'],
    done: ['“Anyone can start a fire. You kept it.”', '«Разжечь огонь может каждый. Удержать — нет».'],
    mark: inRow(x => x.fact.plan === 'net_pressure') },
  { id: 'kiln-6', mentor: 2, step: 6, need: 1, title: ['The big stage', 'Большая сцена'],
    task: ['Win a title, cup or ranked set on the Net pressure plan.', 'Выиграйте титульный, кубковый или рейтинговый сет с планом «У сетки».'],
    done: ['“They knew you would attack. It did not help them.”', '«Они знали, что ты пойдёшь к сетке. Не помогло».'],
    mark: once(x => x.fact.won && big(x) && x.fact.plan === 'net_pressure') },

  { id: 'bedrock-1', mentor: 3, step: 1, need: 1, title: ['By one game', 'На один гейм'],
    task: ['Win a set by a single game.', 'Выиграйте сет с разницей в один гейм.'],
    done: ['“The close ones are the ones you keep.”', '«Запоминаются как раз такие сеты».'],
    mark: once(x => x.fact.won && x.fact.gamesFor - x.fact.gamesAgainst === 1) },
  { id: 'bedrock-2', mentor: 3, step: 2, need: 3, title: ['Three answers', 'Три ответа'],
    task: ['Win a set on each of the three plans.', 'Выиграйте по сету с каждым из трёх планов.'],
    done: ['“One plan is a habit. Three are a choice.”', '«Один план — привычка. Три — это уже выбор».'],
    mark: distinct(x => x.fact.won ? x.fact.plan : undefined) },
  { id: 'bedrock-3', mentor: 3, step: 3, need: 1, title: ['Hold the ground', 'Удержать своё'],
    task: ['Win a title, cup or ranked set.', 'Выиграйте титульный, кубковый или рейтинговый сет.'],
    done: ['“I once left a final unplayed. You stayed.”', '«Однажды мой финал остался несыгранным. Твой — сыгран».'],
    mark: once(x => x.fact.won && big(x)) },
  { id: 'bedrock-4', mentor: 3, step: 4, need: 1, title: ['Unfinished business', 'Незаконченное дело'],
    task: ['Beat a pair that has won at least two meetings in a row against you.', 'Обыграйте пару, которая выиграла у вас не меньше двух встреч подряд.'],
    done: ['“Some doors open only from the third knock.”', '«Некоторые двери открываются только с третьего стука».'],
    mark: once(x => x.fact.won && (x.before?.run ?? 0) <= -2) },
  { id: 'bedrock-5', mentor: 3, step: 5, need: 3, title: ['Three trophies, three ways', 'Три кубка, три способа'],
    task: ['Win title, cup or ranked sets against three different pairs.', 'Выиграйте титульные, кубковые или рейтинговые сеты у трёх разных пар.'],
    done: ['“Different opponents, the same nerve.”', '«Соперники разные, выдержка одна».'],
    mark: distinct(x => x.fact.won && big(x) ? x.fact.rival : undefined) },
  { id: 'bedrock-6', mentor: 3, step: 6, need: 5, title: ['Solid ground', 'Твёрдая земля'],
    task: ['Win five sets in a row against any pairs you like. A loss starts it again.', 'Выиграйте пять сетов подряд у любых соперников. Поражение начинает серию заново.'],
    done: ['“Stand on it. You built it.”', '«Стой на ней смело. Она твоя».'],
    mark: inRow(() => true) },
];
const BY_ID = new Map<string, Lesson>(LESSONS.map(l => [l.id, l]));
export const lessonById = (id: unknown): Lesson | undefined => typeof id === 'string' ? BY_ID.get(id) : undefined;

export type LessonLock = 'done' | 'club' | 'previous' | 'crown' | 'renown' | 'career';
/** Why a lesson cannot be taken now, or undefined when it can. */
export function lessonLock(l: Lesson, d: DeltaState, world: Pick<WorldBlock, 'lessons'>, renownRank: number): LessonLock | undefined {
  const done = (id: string) => world.lessons.some(row => row[0] === id);
  if (done(l.id)) return 'done';
  if (l.mentor > d.cleared) return 'club';
  if (l.step > 1 && !done(l.id.replace(/\d$/, String(l.step - 1)))) return 'previous';
  if (l.step > 2 && d.cleared < FRONTIERS.length) return 'crown';
  if (l.step > 4 && renownRank < MASTER_RANK) return 'renown';
  return l.can && !l.can(d) ? 'career' : undefined;
}
export const lessonOpen = (l: Lesson, d: DeltaState, world: Pick<WorldBlock, 'lessons'>, renownRank: number) => !lessonLock(l, d, world, renownRank);
/** The one next lesson of each mentor the career has reached. */
export const nextLessons = (d: DeltaState, world: WorldBlock, renownRank: number) => [0, 1, 2, 3].flatMap(mentor => {
  const lesson = LESSONS.find(l => l.mentor === mentor && !world.lessons.some(([id]) => id === l.id));
  return lesson && mentor <= d.cleared ? [{ lesson, lock: lessonLock(lesson, d, world, renownRank) }] : [];
});
