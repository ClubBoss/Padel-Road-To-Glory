import { arenaPair } from './alphaArenaLabels';
import { ropeMinute } from '../livingHome/rules';
import { availableSp, type RpgState } from '../../lib/legacies/progression';
import { BASE_RACKET_V1 } from '../bplus/racketChoiceV1';
import { deedGoal } from '../careerReputation/ReputationCard';
import { careerView, deedById, nextDeeds, nextProject, progress, type CupProgress, type DeedFamily } from '../careerReputation/model';
import { collectable, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import type { RankedCupTier } from '../longTerm/rankedCup';
import { wornItems } from './opening';
import { mostPlansOnOnePair } from './feats';
import { lessonsDone } from './model';
import { rivalStep } from './ambition';
import { nextLessons, type Pair } from './lessons';
import { BOOK_ONE, storyCount } from './storyline';
import type { Who } from './storyBeats';
import { rankOf } from './view';

/**
 * The steps of the current story chapter. Each is a fact the save already keeps, so nothing is counted twice, stored or paid:
 * the usual rewards of a set, a drill or a lesson stay the only rewards. The last step is the one that turns the page.
 * A side step left behind when the page turns is not lost: it stays open, and finishing it gives that chapter its gold seal.
 */
export type QuestKind = 'match' | 'title' | 'gear' | 'train' | 'points' | 'lesson' | 'partner' | 'home' | 'club' | 'medal' | 'cup' | 'tour' | 'defence' | 'rival' | 'clips';
export type Quest = Readonly<{ id: string; kind: QuestKind; name: Pair; have: number; need: number; done: boolean; goal: HorizonGoal; /** Turns the page. */ main?: true; wait?: boolean; /** Whose idea the step is. */ who: Who }>;
export type Chapter = Readonly<{ id: number; quests: readonly Quest[]; now?: Quest; /** Steps of earlier chapters that are still open. */ left: readonly Quest[]; /** Earlier chapters with every step done. */ sealed: readonly number[] }>;
type Src = Readonly<{ state: DeltaState; /** The wardrobe as the player sees it: without what is still inside a closed case. */ seen?: DeltaState; inc: IncState; rpg?: RpgState; cups?: CupProgress; goals: readonly HorizonGoal[] }>;

const ownedSlots = (state: DeltaState) => new Set((state.archive?.owned ?? []).filter(id => id !== BASE_RACKET_V1).map(id => id.split(':')[1])).size;
/** The Crown opens the cups: how the step is called while a cup still waits for it. */
export const CROWN_STEP: Readonly<Record<RankedCupTier, string>> = { open: 'Win sets for your Crown: Open Cup', regional: 'Win sets for your Crown: Regional Cup', national: 'Win sets for your Crown: National Cup', world: 'Win sets for your Crown: World Cup' };
const go = (route: HorizonGoal['route'], extra: Partial<HorizonGoal> = {}) => ({ route, ...extra });
type Row = Readonly<{ id: string; kind: QuestKind; name: Pair; have: number; need?: number; go: ReturnType<typeof go>; who?: Who; main?: true; /** Cannot be finished today, so it is never offered as the next step. */ wait?: boolean }>;

const MENTOR: readonly Who[] = ['elena', 'sofia', 'lucas', 'marco'];
/** Whose voice asks for a step when the step itself names nobody. */
const ASKS: Readonly<Record<QuestKind, Who>> = { match: 'elena', title: 'elena', gear: 'mateo', train: 'sofia', points: 'elena', lesson: 'elena', partner: 'sofia', home: 'mateo', club: 'nora', medal: 'marco', cup: 'elena', tour: 'marco', defence: 'helena', rival: 'nora', clips: 'mateo' };
const FAMILY_KIND: Readonly<Record<DeedFamily, QuestKind>> = { clubs: 'title', rivals: 'rival', partners: 'partner', defence: 'defence', arena: 'medal', tours: 'tour', collection: 'gear', home: 'home', clips: 'clips', projects: 'club', cups: 'cup' };

function rows(x: Src, chapter: number): readonly Row[] {
  const { state, inc, rpg, cups } = x, world = inc.world!;
  const drills = world.drills.power + world.drills.agility + world.drills.control + Number(ropeMinute(state)), worn = wornItems(state);
  const points = rpg ? Object.values(rpg.ranks).reduce((n, r) => n + r, 0) : 0;
  const cash = state.athlete.economy.cashCents + collectable(inc, state), project1 = nextProject(state, inc.career);
  const move = x.goals.find(g => g.id === 'next-home'), moveReady = Boolean(move && move.have >= move.need);
  // The drill card joins Home after three sets; before that the same drills live on the Athlete page.
  const train = state.matchSeq >= 3 ? go('home', { panel: 'drill' }) : go('athlete');
  const sport = x.goals.find(g => g.id === 'club-title' || g.id === 'first-win'), set = go('match', sport?.choice ? { choice: sport.choice } : {});
  const locks = new Map(nextLessons(state, world, rankOf(inc)).map(n => [n.lesson.mentor, n.lock]));
  const title = (club: number): Row => ({ id: `title-${club}`, kind: 'title', name: ([['Win the club title', 'Титул клуба'], ['Win the regional title', 'Титул региона'], ['Win the Masters title', 'Титул мастеров'], ['Win the Arena title', 'Титул Арены']] as const)[club]!, have: Number(state.cleared > club), go: set, main: true });
  const lessons = (m: number, n: number, name: Pair): Row => ({ id: `lesson-${m}-${n}`, kind: 'lesson', name, have: lessonsDone(world, m), need: n, go: go('career'), who: MENTOR[m]!, wait: Boolean(locks.get(m)) });
  const wear = (n: number, name: Pair): Row => ({ id: `wear-${n}`, kind: 'gear', name, have: worn, need: n, go: go('gear'), wait: ownedSlots(x.seen ?? state) < n });
  const home = (n: number, name: Pair): Row => ({ id: `home-${n}`, kind: 'home', name, have: inc.tier, need: n, go: go('home', { panel: 'spend' }), wait: !moveReady });
  const project = (n: number, name: Pair): Row => ({ id: `project-${n}`, kind: 'club', name, have: inc.career?.projects ?? 0, need: n, go: go('home', { panel: 'spend' }), wait: !project1?.open || project1.cents > cash });
  const gate = cups?.gate, ratingGate=cups?.ratingGate;
  /** What opens the next cup: sets won for the Crown. */
  const crown = (tier: string): Partial<Row> => ratingGate?.tier===tier&&!ratingGate.earned ? {name:[`Reach rating ${ratingGate.need}`,`Reach rating ${ratingGate.need}`],have:Math.min(ratingGate.have,ratingGate.need),need:ratingGate.need,go:go('match')} : gate?.tier === tier ? { name: arenaPair([CROWN_STEP[gate.tier], CROWN_STEP[gate.tier]]), have: cups?.defended ?? 0, need: gate.need, go: go('match') } : {};
  const cup = (tier: 'open' | 'regional' | 'national' | 'world', name: Pair, main?: true): Row => ({ id: `cup-${tier}`, kind: 'cup', name, have: Number(Boolean(cups?.titles[tier])), go: go('cup', { tier: cups?.league ? 'league' : tier }), ...(main ? { main } : {}), ...crown(tier) });
  const together = (id: 'partner_sofia' | 'partner_lucas', n: number, name: Pair): Row => ({ id: `${id.slice(8)}-${n}`, kind: 'partner', name, have: state.athlete.story.pairHistory?.[id]?.played ?? 0, need: n, go: go('partner'), who: id === 'partner_sofia' ? 'sofia' : 'lucas' });
  /** A step that an achievement already counts. */
  const deed = (id: string, kind: QuestKind, name: Pair, wait?: boolean): Row => { const d = deedById(id)!; return { id, kind, name, have: progress(state, inc, cups?.titles)(d), need: d.need, go: go(kind === 'gear' ? 'gear' : kind === 'tour' && !state.tour?.active ? 'career' : 'match'), ...(wait ? { wait } : {}) }; };
  // The three Arena cups can be won in any order, so none of them alone turns that page.
  switch (chapter) {
    case 0: return [
      { id: 'first-set', kind: 'match', name: ['Play your first set', 'Сыграть первый сет'], have: state.matchSeq, go: set },
      { id: 'drill', kind: 'train', name: ['Train for a minute', 'Минута тренировки'], have: drills, go: train },
      { id: 'first-win', kind: 'title', name: ['Win a set', 'Выиграть сет'], have: state.wins, go: set, main: true }];
    case 1: return [
      wear(1, ['Wear what you won', 'Надеть награду']),
      { id: 'drill', kind: 'train', name: ['Train for a minute', 'Минута тренировки'], have: drills, go: train },
      lessons(0, 1, ['Elena’s first lesson', 'Первый урок Елены']),
      { id: 'points', kind: 'points', name: ['Spend a skill point', 'Вложить очко развития'], have: points, go: go('athlete'), wait: !rpg || availableSp(rpg) < 1 },
      title(0)];
    case 2: return [
      { id: 'partner', kind: 'partner', name: ['Play a set with Sofia', 'Сет с Софией'], have: state.athlete.story.pairHistory?.partner_sofia?.played ?? 0, go: go('partner') },
      wear(3, ['Wear three items', 'Надеть три вещи']), home(1, ['Move out of the rented room', 'Съехать из комнаты']), lessons(1, 1, ['Sofia’s first lesson', 'Первый урок Софии']), title(1)];
    case 3: return [
      project(1, ['Help your first club', 'Помочь первому клубу']), wear(6, ['Wear gear in all six slots', 'Собрать весь комплект']), lessons(2, 1, ['Lucas’s first lesson', 'Первый урок Лукаса']), title(2)];
    case 4: return [
      home(3, ['Reach your fourth home', 'Четвёртый дом']), project(3, ['Three club projects', 'Три проекта клубов']), lessons(3, 1, ['Marco’s first lesson', 'Первый урок Марко']), title(3)];
    case 5: return [
      ...(['glass', 'overhead', 'precision'] as const).map((event, i): Row => ({ id: `medal-${event}`, kind: 'medal', have: Number(Boolean(state.arenaMedals?.includes(event))), go: x.goals.find(g => /^arena-/.test(g.id)) ?? go('match'), 
        name: ([['Win the Glass Cup', 'Стеклянный кубок'], ['Win the Overhead Cup', 'Кубок верхних ударов'], ['Win the Precision Cup', 'Кубок точности']] as const)[i]! })),
      { id: 'lesson-each', kind: 'lesson', name: ['A lesson from every mentor', 'Урок у каждого наставника'], have: [0, 1, 2, 3].filter(m => lessonsDone(world, m) > 0).length, need: 4, go: go('career') }];
    case 6: return [
      deed('tour-1', 'tour', ['Finish an Arena tour', 'Пройти тур Арены']), lessons(0, 3, ['Three lessons with Elena', 'Три урока Елены']), together('partner_lucas', 3, ['Three sets with Lucas', 'Три сета с Лукасом']),
      { id: 'league', kind: 'cup', name: cups?.defended === undefined ? ['Win a set in the World League', 'Выиграть сет в Мировой лиге'] : ['Win a set in the Open Cup', 'Win a set in the Open Cup'], have: Number(storyCount(state, cups) > BOOK_ONE),
        go: go('cup', { tier: cups?.defended === undefined ? 'league' : 'open' }), main: true, ...crown('open') }];
    case 7: return [
      deed('defence-5', 'defence', ['Defend titles five times', 'Пять защит титула']), lessons(1, 3, ['Three lessons with Sofia', 'Три урока Софии']), { id: 'three-ways', kind: 'match', name: ['Beat one pair with all three plans', 'Обыграть одну пару тремя планами'], have: mostPlansOnOnePair(world), need: 3, go: go('match'), who: 'lucas' }, cup('open', ['Win the Open Cup', 'Открытый кубок'], true)];
    case 8: return [
      { ...deed('rival-nora-sam-10', 'rival', ['Five wins over Nora and Sam', 'Пять побед над Норой и Сэмом']), id: 'nora-5', need: 5, who: 'nora', go: rivalStep(state, 'Nora & Sam') ?? go('match') }, lessons(2, 3, ['Three lessons with Lucas', 'Три урока Лукаса']), project(4, ['Four club projects', 'Четыре проекта клубов']), cup('regional', ['Win the Regional Cup', 'Региональный кубок'], true)];
    case 9: return [
      { id: 'mastery', kind: 'medal', name: ['Master one Arena cup', 'Мастерство в кубке Арены'], have: state.arenaMastery?.length ?? 0, go: x.goals.find(g => /^arena-/.test(g.id)) ?? go('match') }, lessons(3, 3, ['Three lessons with Marco', 'Три урока Марко']), home(5, ['Reach your sixth home', 'Шестой дом']), cup('national', ['Win the National Cup', 'Национальный кубок'], true)];
    case 10: return [
      together('partner_sofia', 15, ['Fifteen sets with Sofia', '15 сетов с Софией']), { id: 'lesson-sixteen', kind: 'lesson', name: ['Sixteen lessons in all', '16 уроков у наставников'], have: world.lessons.length, need: 16, go: go('career') }, deed('items-28', 'gear', ['28 different items', '28 разных вещей'], true), cup('world', ['Win the World Cup', 'Кубок мира'], true)];
    // The book is written; the road goes on. Its steps are now the nearest achievements, so it never runs dry.
    default: {
      const view = careerView(state, inc);
      return view ? nextDeeds(state, inc, cups).slice(0, 4).map((step): Row => { const { id: _id, term: _term, have: _have, need: _need, title: _title, brings: _brings, ...where } = deedGoal(state, step, view);
        return { id: `deed-${step.deed.id}`, kind: FAMILY_KIND[step.deed.family], name: arenaPair(step.deed.title), have: step.have, need: step.deed.need, go: where }; }) : [];
    }
  }
}

const asQuest = ({ go: { route, ...to }, need = 1, have, who, ...r }: Row): Quest => {
  const { id: _id, term: _term, have: _have, need: _need, title: _title, brings: _brings, ...where } = to;
  return { ...r, who: who ?? ASKS[r.kind], need, have: Math.min(have, need), done: have >= need, goal: { id: `quest-${r.id}`, term: 'season', route, ...where, title: r.name, have: Math.min(have, need), need } };
};
/** Steps that count the same thing, such as one, three and six worn items. */
const counter = (q: Quest) => q.id.replace(/-\d+$/, '');
export function chapterQuests(x: Src): Chapter | undefined {
  if (!x.inc.world) return undefined;
  const id = storyCount(x.state, x.cups) - 1, quests = rows(x, id).map(asQuest), known = new Set(quests.map(counter)), left: Quest[] = [], sealed: number[] = [];
  for (let past = 0; past < id; past++) {
    const open = rows(x, past).map(asQuest).filter(q => !q.done && !q.main);
    if (!open.length) sealed.push(past);
    for (const q of open) if (!known.has(counter(q))) { known.add(counter(q)); left.push(q); }
  }
  // Side steps that can be finished today first, then the one that turns the page.
  const now = quests.find(q => !q.done && !q.main && !q.wait) ?? quests.find(q => !q.done && q.main) ?? quests.find(q => !q.done);
  return { id, quests, left, sealed, ...(now ? { now } : {}) };
}
/** The partner that a story step asks to play with: the step opens that set, not the list of partners. */
export const stepPartner = (goal: string): 'partner_sofia' | 'partner_lucas' | undefined =>
  goal === 'quest-partner' || goal.startsWith('quest-sofia-') ? 'partner_sofia' : goal.startsWith('quest-lucas-') ? 'partner_lucas' : undefined;
