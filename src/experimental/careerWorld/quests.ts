import { availableSp, type RpgState } from '../../lib/legacies/progression';
import { BASE_RACKET_V1 } from '../bplus/racketChoiceV1';
import { nextProject, type CupProgress } from '../careerReputation/model';
import { collectable, type IncState } from '../incrementalV02/state';
import { deltaChapterCount, type DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { wornItems } from './opening';
import { lessonsDone } from './model';
import type { Pair } from './lessons';

/**
 * The steps of the current story chapter. Each is a fact the save already keeps, so nothing is counted twice, stored or paid:
 * the usual rewards of a set, a drill or a lesson stay the only rewards. The last step is the one that turns the page.
 */
export type QuestKind = 'match' | 'title' | 'gear' | 'train' | 'points' | 'lesson' | 'partner' | 'home' | 'club' | 'medal' | 'cup';
export type Quest = Readonly<{ id: string; kind: QuestKind; name: Pair; have: number; need: number; done: boolean; goal: HorizonGoal; /** Turns the page. */ main?: true; wait?: boolean }>;
export type Chapter = Readonly<{ id: number; quests: readonly Quest[]; now?: Quest }>;
type Src = Readonly<{ state: DeltaState; inc: IncState; rpg?: RpgState; cups?: CupProgress; goals: readonly HorizonGoal[] }>;

const ownedSlots = (state: DeltaState) => new Set((state.archive?.owned ?? []).filter(id => id !== BASE_RACKET_V1).map(id => id.split(':')[1])).size;
const go = (route: HorizonGoal['route'], extra: Partial<HorizonGoal> = {}) => ({ route, ...extra });
type Row = Readonly<{ id: string; kind: QuestKind; name: Pair; have: number; need?: number; go: ReturnType<typeof go>; main?: true; /** Cannot be finished today, so it is never offered as the next step. */ wait?: boolean }>;

function rows(x: Src, chapter: number): readonly Row[] {
  const { state, inc, rpg, cups } = x, world = inc.world!;
  const drills = world.drills.power + world.drills.agility + world.drills.control, worn = wornItems(state);
  const points = rpg ? Object.values(rpg.ranks).reduce((n, r) => n + r, 0) : 0;
  const partners = Object.values(state.athlete.story.pairHistory ?? {}).filter(p => p && p.played > 0).length;
  const cash = state.athlete.economy.cashCents + collectable(inc, state), project1 = nextProject(state, inc.career);
  const move = x.goals.find(g => g.id === 'next-home'), moveReady = Boolean(move && move.have >= move.need);
  // The drill card joins Home after three sets; before that the same drills live on the Athlete page.
  const train = state.matchSeq >= 3 ? go('home', { panel: 'drill' }) : go('athlete');
  const sport = x.goals.find(g => g.id === 'club-title' || g.id === 'first-win'), set = go('match', sport?.choice ? { choice: sport.choice } : {});
  const title = (club: number): Row => ({ id: `title-${club}`, kind: 'title', name: ([['Win the club title', 'Титул клуба'], ['Win the regional title', 'Титул региона'], ['Win the Masters title', 'Титул мастеров'], ['Win the Arena title', 'Титул Арены']] as const)[club]!, have: Number(state.cleared > club), go: set, main: true });
  const lessons = (m: number, n: number, name: Pair): Row => ({ id: `lesson-${m}-${n}`, kind: 'lesson', name, have: lessonsDone(world, m), need: n, go: go('career') });
  const wear = (n: number, name: Pair): Row => ({ id: `wear-${n}`, kind: 'gear', name, have: worn, need: n, go: go('gear'), wait: ownedSlots(state) < n });
  const home = (n: number, name: Pair): Row => ({ id: `home-${n}`, kind: 'home', name, have: inc.tier, need: n, go: go('home', { panel: 'spend' }), wait: !moveReady });
  const project = (n: number, name: Pair): Row => ({ id: `project-${n}`, kind: 'club', name, have: inc.career?.projects ?? 0, need: n, go: go('home', { panel: 'spend' }), wait: !project1?.open || project1.cents > cash });
  const cup = (tier: 'open' | 'regional' | 'national' | 'world', name: Pair, main?: true): Row => ({ id: `cup-${tier}`, kind: 'cup', name, have: Number(Boolean(cups?.titles[tier])), go: go('cup', { tier: cups?.league ? 'league' : tier }), ...(main ? { main } : {}) });
  // The three Arena cups can be won in any order, so none of them alone turns that page.
  switch (chapter) {
    case 0: return [
      { id: 'first-set', kind: 'match', name: ['Play your first set', 'Сыграть первый сет'], have: state.matchSeq, go: set },
      { id: 'first-drill', kind: 'train', name: ['Train for a minute', 'Минута тренировки'], have: drills, go: train },
      { id: 'first-win', kind: 'title', name: ['Win a set', 'Выиграть сет'], have: state.wins, go: set, main: true }];
    case 1: return [
      wear(1, ['Wear what you won', 'Надеть награду']),
      { id: 'drill', kind: 'train', name: ['Train for a minute', 'Минута тренировки'], have: drills, go: train },
      lessons(0, 1, ['Elena’s first lesson', 'Первый урок Елены']),
      { id: 'points', kind: 'points', name: ['Spend a development point', 'Вложить очко развития'], have: points, go: go('athlete'), wait: !rpg || availableSp(rpg) < 1 },
      title(0)];
    case 2: return [
      { id: 'partner', kind: 'partner', name: ['Play a set with Sofia', 'Сет с Софией'], have: state.athlete.story.pairHistory?.partner_sofia?.played ?? Math.max(0, partners - 1), go: go('partner') },
      wear(3, ['Wear three items', 'Надеть три вещи']), home(1, ['Move out of the rented room', 'Съехать из комнаты']), lessons(1, 1, ['Sofia’s first lesson', 'Первый урок Софии']), title(1)];
    case 3: return [
      project(1, ['Help your first club', 'Помочь первому клубу']), wear(6, ['Fill all six slots', 'Собрать весь комплект']), lessons(2, 1, ['Lucas’s first lesson', 'Первый урок Лукаса']), title(2)];
    case 4: return [
      home(3, ['Reach your fourth home', 'Четвёртый дом']), project(3, ['Three club projects', 'Три проекта клубов']), lessons(3, 1, ['Marco’s first lesson', 'Первый урок Марко']), title(3)];
    case 5: return [
      ...(['glass', 'overhead', 'precision'] as const).map((event, i): Row => ({ id: `medal-${event}`, kind: 'medal', have: Number(Boolean(state.arenaMedals?.includes(event))), go: x.goals.find(g => /^arena-/.test(g.id)) ?? go('match'), 
        name: ([['Win the Glass Cup', 'Стеклянный кубок'], ['Win the Overhead Cup', 'Кубок верхних ударов'], ['Win the Precision Cup', 'Кубок точности']] as const)[i]! })),
      cup('open', ['Win the Open Cup', 'Открытый кубок'])];
    default: return [
      cup('open', ['Win the Open Cup', 'Открытый кубок']), cup('regional', ['Win the Regional Cup', 'Региональный кубок']), cup('national', ['Win the National Cup', 'Национальный кубок']), cup('world', ['Win the World Cup', 'Кубок мира'], true)];
  }
}

export function chapterQuests(x: Src): Chapter | undefined {
  if (!x.inc.world) return undefined;
  const id = Math.min(6, deltaChapterCount(x.state) - 1);
  const quests = rows(x, id).map(({ go: { route, ...to }, need = 1, have, ...r }): Quest => {
    const { id: _id, term: _term, have: _have, need: _need, title: _title, ...where } = to;
    return { ...r, need, have: Math.min(have, need), done: have >= need, goal: { id: `quest-${r.id}`, term: 'season', route, ...where, title: r.name, have: Math.min(have, need), need } };
  });
  // Side steps that can be finished today first, then the one that turns the page.
  const now = quests.find(q => !q.done && !q.main && !q.wait) ?? quests.find(q => !q.done && q.main) ?? quests.find(q => !q.done);
  return { id, quests, ...(now ? { now } : {}) };
}
