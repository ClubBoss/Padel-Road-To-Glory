import { arenaPair } from './alphaArenaLabels';
import { roadGuide,resumableRoad,type RoadGuideContext } from './roadGuide';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { PrimaryAxisId } from '../../core/types';
import { deedGoal, withDeeds } from '../careerReputation/ReputationCard';
import { careerView, nextDeeds, nextProject, type CupProgress, type DeedFamily, type DeedStep, type Pair } from '../careerReputation/model';
import { LEGACY_WING_CENTS, tierCap } from '../incrementalV02/economy';
import { collectable, configOf, type IncState } from '../incrementalV02/state';
import type { RpgState } from '../../lib/legacies/progression';
import { PEAK_IDENTITY, PEAK_ROMAN, peakMastery } from '../peakMastery/peakMastery';
import { previouslyMetVeterans, type ClubRevisitProgress } from '../road8/clubRevisit';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, type DeltaState } from '../w19/deltaEngine';
import { homeEvolution } from '../waveX2/HomeEvolution';
import { careerHorizon, type HorizonGoal } from '../waveX2/careerHorizonPlan';
import { matchIntent, venueName, type MatchChoice } from '../waveX2/waveX2Model';
import { arenaStep } from './arenaStep';
import { CUP_CHAIN, cupStep } from './season';
import { isAmbitionId, type AmbitionId, type WorldBlock } from './model';
import { CUP_TITLE } from './worldPlace';
import { AXIS_NAME, DIVISION_ROMAN, withLesson } from './view';

/**
 * The one thing the player wants from this career. It is only a saved preference: it reorders goals the career already
 * has, survives defeats and reloads, and can be changed or dropped at any time. It pays nothing and unlocks nothing.
 */
export type Ambition = Readonly<{ id: AmbitionId; name: Pair; /** The step that is open now, or undefined once everything there is reached. */ goal?: HorizonGoal }>;
type Sources = Readonly<{ state: DeltaState; rpg?: RpgState; inc: IncState; cups?: CupProgress; road?: RoadGuideContext; goals: readonly HorizonGoal[] }>;

const NAME: Readonly<Record<string, Pair>> = { home: ['My home', 'Мой дом'], project: ['Build up the clubs', 'Развивать клубы'], collection: ['The collection', 'Коллекция'], sport: ['Titles and cups', 'Титулы и кубки'] };
/** The pair with the longest run against you that a set can still be arranged with. */
export function openRivalry(d: DeltaState, world: WorldBlock): string | undefined {
  return Object.entries(world.rivals).filter(([name, m]) => m.run <= -2 && rivalStep(d, name)).sort((a, b) => a[1].run - b[1].run || b[1].last[0] - a[1].last[0])[0]?.[0];
}
export function rivalStep(d: DeltaState, name: string): Pick<HorizonGoal, 'route' | 'choice' | 'veteran'> | undefined {
  const picks: MatchChoice[] = [{ kind: 'ordinary', name }, { kind: 'title' }, ...(['glass', 'overhead', 'precision'] as const).map(event => ({ kind: 'cup', event }) as const)];
  const busy = Boolean(d.draft || d.tour?.active), choice = busy ? undefined : picks.find(pick => matchIntent(d, pick)?.rivalName === name);
  if (choice) return { route: 'match', choice };
  const met = previouslyMetVeterans(d).find(p => p.rival === name);
  if (met) return d.cleared >= FRONTIERS.length ? { route: 'match', veteran: { club: met.club, rival: name } } : undefined;
  return FRONTIERS.slice(0, d.cleared + 1).some(f => f.champion.name === name) || busy ? { route: 'match' } : undefined;
}
const deedOf = ({ state, inc, cups }: Sources, pick: (s: DeedStep) => boolean): HorizonGoal | undefined => {
  const view = careerView(state, inc), step = view && nextDeeds(state, inc, cups).find(pick);
  return view && step ? deedGoal(state, step, view) : undefined;
};
const family = (...list: DeedFamily[]) => (s: DeedStep) => list.includes(s.deed.family);

function skillGoal(axis: PrimaryAxisId, x: Sources): HorizonGoal | undefined {
  const value = x.state.athlete.axes[axis], name = AXIS_NAME[axis];
  if (value < 30) return { id: `skill-${axis}`, term: 'season', route: 'home', panel: 'drill', have: value, need: 30, title: [`${name[0]} ${value} → 30`, `${name[1]} ${value} → 30`], brings: ['home drills · then Peak Mastery', 'домашние тренировки · затем мастерство пика'] };
  const peak = peakMastery(x.state, x.inc)?.axes.find(a => a.axis === axis);
  if (!peak || peak.next === null) return undefined;
  if (peak.homeLimited) { const home = homeGoal(x); return home && { ...home, brings: [`${name[0]}: Peak ${PEAK_ROMAN[peak.tier]} is ready and waits for this`, `${name[1]}: пик ${PEAK_ROMAN[peak.tier]} готов и ждёт этого шага`] }; }
  return { id: `skill-${axis}`, term: 'career', route: 'home', panel: 'drill', have: peak.effort, need: peak.next, title: [`${name[0]}: Peak ${PEAK_ROMAN[peak.tier]}`, `${name[1]}: пик ${PEAK_ROMAN[peak.tier]}`], brings: PEAK_IDENTITY[axis] };
}
function homeGoal({ inc, state, goals }: Sources): HorizonGoal | undefined {
  const next = goals.find(g => g.id === 'next-home') ?? goals.find(g => g.id.startsWith('legacy-wing-'));
  if (next) return next;
  const built = inc.legacyWings ?? 0, price = LEGACY_WING_CENTS[built], c = configOf(inc);
  // At the last home a wing needs every trainer full first; without this step the way to it was invisible.
  if (!c.peakMasteryV1 || price === undefined || inc.tier !== c.maxTiers - 1) return undefined;
  const levels = Object.values(inc.local).reduce((a, b) => a + b, 0), need = tierCap(c, inc.tier) * Object.keys(inc.local).length;
  if (levels < need) return { id: 'wing-trainers', term: 'legacy', route: 'home', have: levels, need, title: [`Trainers for Legacy Wing ${built + 1}`, `Тренажёры для Крыла наследия ${built + 1}`], brings: ['full trainers open the wing', 'полные тренажёры открывают крыло'] };
  return { id: `legacy-wing-${built + 1}`, term: 'legacy', route: 'home', have: Math.min(price, state.athlete.economy.cashCents + collectable(inc, state)), need: price, title: [`Legacy Wing ${built + 1}`, `Крыло наследия ${built + 1}`] };
}
function projectGoal(x: Sources): HorizonGoal | undefined {
  const project = nextProject(x.state, x.inc.career);
  if (!project) return undefined;
  if (!project.open) { const club = x.goals.find(g => g.id === 'club-title' || g.id === 'first-win'), at = FRONTIERS[project.club - 1]!; return club && { ...club, brings: [`then the first project at ${venueName(at.name, false)}`, `затем проект: ${venueName(at.name, true)}`] }; }
  const cash = x.state.athlete.economy.cashCents + collectable(x.inc, x.state);
  return { id: `project-${project.number}`, term: 'career', route: 'home', panel: 'spend', have: Math.min(cash, project.cents), need: project.cents, title: project.title, brings: ['+3 renown · +5% fans per set', '+3 к известности · +5% фанатов за сет'] };
}
const TIER = ['world', 'national', 'regional', 'open'] as const;
function sportGoal(x: Sources): HorizonGoal | undefined {
  if (x.state.cleared < FRONTIERS.length) return x.goals.find(g => g.id === 'club-title' || g.id === 'first-win');
  const next=x.road&&roadGuide(x.state,x.inc.world,x.road);if(next)return next;
  // The highest cup the player may enter and has not won; then medals and the entry to them; then what the best open cup still keeps.
  const unwon = TIER.find(tier => x.cups?.open.includes(tier) && !x.cups.titles[tier]);
  if (unwon) return deedOf(x, s => s.deed.cup === unwon) ?? { id: `cup-${unwon}`, term: 'season', route: 'cup', have: 0, need: 1, title: CUP[unwon]!, brings: ['permanent ranking points', 'очки постоянного рейтинга'] };
  return deedOf(x, family('arena')) ?? x.goals.find(g => /^arena-/.test(g.id)) ?? deedOf(x, family('cups')) ?? deedOf(x, family('defence', 'tours'));
}
const CUP: Readonly<Record<string, Pair>> = { open: ['Win the Open Cup', 'Выиграть Открытый кубок'], regional: ['Win the Regional Cup', 'Выиграть Региональный кубок'], national: ['Win the National Cup', 'Выиграть Национальный кубок'], world: ['Win the World Cup', 'Выиграть Кубок мира'] };

/** A chosen cup, one lawful step at a time: sets won for the Crown, then each cup that opens the next. Older test careers begin with a League win. */
function cupGoal(tier: (typeof CUP_CHAIN)[number], { cups,state,inc,road }: Sources): HorizonGoal | undefined {
  if(road&&state.cleared>=FRONTIERS.length)return roadGuide(state,inc.world,road,tier);
  const step = cups && cupStep(tier, cups.titles, cups.open);
  if (!cups || !step) return undefined;
  const at = CUP_CHAIN.indexOf(tier), won = CUP_CHAIN.slice(0, at + 1).filter(x => cups.titles[x]).length;
  const row = { id: `cup-${step}`, term: 'season' as const, route: 'cup' as const, have: won, need: at + 1, tier: cups.league ? 'league' as const : step };
  if(cups.ratingGate?.tier===step&&!cups.ratingGate.earned){
    const gate=cups.ratingGate, text=`Reach rating ${gate.need} for ${CUP_TITLE[step]}`;
    return {...row,id:`rating-${step}`,route:'match',tier:undefined,have:Math.min(gate.have,gate.need),need:gate.need,title:[text,text],brings:[`Current rating ${gate.current}`,`Current rating ${gate.current}`]};
  }
  if (cups.gate?.tier === step) return { ...row, id: `crown-${step}`, route: 'match', have: Math.min(cups.defended ?? 0, cups.gate.need), need: cups.gate.need, title: arenaPair(['Win sets for your Crown', 'Win sets for your Crown']), brings: [`opens the ${CUP_TITLE[step]}`, `opens the ${CUP_TITLE[step]}`] };
  if (cups.league) return { ...row, title: ['Win a set in the World League', 'Выиграть сет в Мировой лиге'], brings: ['opens the Open Cup', 'откроет Открытый кубок'] };
  return { ...row, title: CUP[step]!, brings: step === tier ? ['permanent ranking points', 'очки постоянного рейтинга'] : [`on the way to: ${CUP[tier]![0]}`, `по пути к цели: ${CUP[tier]![1]}`] };
}

/** The last stage of the career: the divisions of the World League, one after another. */
function leagueGoal({ cups }: Sources): HorizonGoal | undefined {
  const at = cups?.division;
  if (!at?.open || !at.div) return undefined;
  const title = `World League ${DIVISION_ROMAN[at.div]}: win sets (${at.have}/${at.need})`, brings = at.div === 1 ? 'the top of the world' : `then Division ${DIVISION_ROMAN[at.div === 3 ? 2 : 1]}`;
  return { id: `league-${at.div}`, term: 'season', route: 'cup', tier: 'league', have: at.have, need: at.need, title: [title, title], brings: [brings, brings] };
}

export function ambition(id: AmbitionId, x: Sources): Ambition {
  if (id.startsWith('skill-')) { const axis = id.slice(6) as PrimaryAxisId, goal = skillGoal(axis, x); return { id, name: AXIS_NAME[axis], ...(goal ? { goal } : {}) }; }
  if (id.startsWith('rival:')) {
    const name = id.slice(6), m = Object.hasOwn(x.inc.world?.rivals ?? {}, name) ? x.inc.world!.rivals[name] : undefined, step = m && m.run < 0 ? rivalStep(x.state, name) : undefined;
    return { id, name: [`Answer ${name}`, `Ответить: ${name}`], ...(step ? { goal: { id, term: 'season', have: 0, need: 1, title: [`Beat ${name}`, `Победить ${name}`], brings: [`they have won ${-m!.run} in a row`, `их серия побед над вами: ${-m!.run}`], ...step } as HorizonGoal } : {}) };
  }
  if (id.startsWith('cup:')) { const tier = id.slice(4) as (typeof CUP_CHAIN)[number], goal = cupGoal(tier, x); return { id, name: CUP[tier]!, ...(goal ? { goal } : {}) }; }
  const partner = x.state.athlete.selectedPartnerId, who = PARTNERS_CATALOG[partner]?.name.split(' ')[0] ?? partner;
  const goal = id === 'home' ? homeGoal(x) : id === 'project' ? projectGoal(x) : id === 'sport' ? sportGoal(x) : id === 'partner' ? deedOf(x, s => s.deed.family === 'partners' && s.deed.who === partner)
    : x.goals.find(g => g.id.startsWith('collection-')) ?? deedOf(x, family('collection')) ?? x.goals.find(g => g.id === 'outfit' || g.id.startsWith('legendary-'));
  return { id, name: id === 'partner' ? [`With ${who}`, `В паре с ${who}`] : NAME[id]!, ...(goal ? { goal } : {}) };
}
/** What the player may set as the ambition today. Everything here has an open step. */
export function ambitionChoices(x: Sources): readonly Ambition[] {
  const rival = x.inc.world && openRivalry(x.state, x.inc.world), ids: AmbitionId[] = ['sport', ...(rival ? [`rival:${rival}` as const] : []), 'skill-power', 'skill-agility', 'skill-control', 'home', 'project', 'collection', 'partner'];
  const current = chosen(x.inc);
  return (current && !ids.includes(current) ? [current, ...ids] : ids).map(id => ambition(id, x)).filter(a => a.goal);
}
export const chosen = (inc: IncState | undefined): AmbitionId | undefined => isAmbitionId(inc?.world?.ambition) ? inc.world.ambition : undefined;
export type CareerGoals = Readonly<{ goals: readonly HorizonGoal[]; mine?: Ambition; sources?: Sources }>;
/** Every goal of the career in the order the player cares about: the chosen ambition first, then the usual order. */
/** Career World keeps trainers, homes and drills in two cards on Home, so a home goal opens the right one and says one short thing. */
function homeStep(goal: HorizonGoal, inc: IncState): HorizonGoal {
  if (goal.route !== 'home' || goal.panel) return goal;
  const panel = goal.id.startsWith('peak-') ? 'drill' as const : 'spend' as const;
  if (goal.id !== 'next-home') return { ...goal, panel };
  const max = configOf(inc).maxTiers, name = (ru: boolean) => homeEvolution(Math.min(inc.tier + 1, max - 1), max, ru, true)?.name ?? '';
  return { ...goal, panel, title: [`Next home: ${name(false)}`, `Новый дом: ${name(true)}`], brings: [`Home ${inc.tier + 2} of ${max}`, `Дом ${inc.tier + 2} из ${max}`] };
}

/** An open tour, then the three Arena medals of the sixth chapter, come before the cups: the same order as Home and the story. */
function arenaGoal(state: DeltaState, goals: readonly HorizonGoal[]): HorizonGoal | undefined {
  const step = arenaStep(state);
  if (!step || !step.tour && (state.arenaMedals?.length ?? 0) >= DELTA_ARENA_EVENTS.length) return undefined;
  const first = step.tour ? `${step.tour.name}: win the ${step.cup}` : `Win the ${step.cup}`, have = step.tour ? step.tour.won : state.arenaMedals?.length ?? 0;
  const title = `${step.winsLeft ? `${step.tour ? `${step.tour.name}: ` : ''}${step.line}` : first} (${have}/${DELTA_ARENA_EVENTS.length})`, own = goals.find(g => g.id.startsWith('arena-'));
  return { id: `${step.tour ? 'tour' : 'arena-medal'}-${step.event}`, term: 'season', route: 'match', have, need: DELTA_ARENA_EVENTS.length, title: [title, title], ...(own?.brings && !step.tour ? { brings: own.brings } : {}), ...(own?.choice && !step.tour ? { choice: own.choice } : {}) };
}

export function careerGoals(state: DeltaState, rpg: RpgState | undefined, inc: IncState | undefined, veteran?: ClubRevisitProgress, caseLed = false, cups?: CupProgress, lesson = true, roadContext?:RoadGuideContext): CareerGoals {
  const plain = careerHorizon(state, rpg, inc, veteran, caseLed), base = inc?.world ? plain.map(g => homeStep(g, inc)) : plain, usual = withDeeds(base, state, inc, cups), rest = lesson ? withLesson(usual, state, inc) : usual;
  if (!inc?.world) return { goals: rest };
  const sources: Sources = { state, ...(rpg ? { rpg } : {}), inc, ...(cups ? { cups } : {}),...(roadContext?{road:roadContext}:{}), goals: base }, id = chosen(inc), mine = id && ambition(id, sources), goal = mine?.goal;
  const active=roadContext&&resumableRoad(state,roadContext);
  if(active)return {goals:[active,...rest.filter(g=>g.id!==active.id)],sources,...(mine?{mine}:{})};
  if (!goal) {
    // After the last club the career has one road left: the cups, the World Cup and the World League. Counters and small awards stand behind it.
    const road = state.cleared >= FRONTIERS.length ? (roadContext?roadGuide(state,inc.world,roadContext):undefined) ?? arenaGoal(state, base) ?? cupGoal('world', sources) ?? leagueGoal(sources) : undefined;
    return { goals: road ? [road, ...rest.filter(g => g.id !== road.id && !(road.route === 'match' && g.id.startsWith('arena-')) && g.title[0] !== road.title[0])] : rest, sources, ...(mine ? { mine } : {}) };
  }
  const same = (g: HorizonGoal) => g.id === goal.id || g.title[0] === goal.title[0] || Boolean(goal.choice && g.choice && JSON.stringify(g.choice) === JSON.stringify(goal.choice));
  return { goals: [{ ...goal, term: 'season', mine: true }, ...rest.filter(g => !same(g))], mine, sources };
}
