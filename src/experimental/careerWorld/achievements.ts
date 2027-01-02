import { arenaPair } from './alphaArenaLabels';
import { deedGoal } from '../careerReputation/ReputationCard';
import { careerView, DEEDS, nextDeeds, progress, type CupProgress, type DeedFamily } from '../careerReputation/model';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { rivalStep } from './ambition';
import { LESSONS, type Pair } from './lessons';
import { isMemoryFeat, playFeats, type FeatShelf } from './feats';

/**
 * Everything a career can be proud of, on one shelf: the reputation deeds that were only seen one at a time, the lessons, and
 * the awards for how the career was played. A view of saved facts: only deeds pay renown, so ranks stay as they are.
 */
export type ShelfId = DeedFamily | 'lessons' | FeatShelf;
export type Feat = Readonly<{ id: string; title: Pair; have: number; need: number; done: boolean; /** The set it happened in, when the save knows it. */ seq?: number; goal?: HorizonGoal }>;
export type Shelf = Readonly<{ id: ShelfId; name: Pair; done: number; total: number; /** 0 to 4: nothing yet, bronze, silver, gold, complete. */ metal: 0 | 1 | 2 | 3 | 4; next: readonly Feat[]; latest: readonly Feat[]; earned: readonly Feat[]; /** Earned only; excluded from completion counts. */ memories: readonly Feat[] }>;
export const SHELF_NAME: Readonly<Record<ShelfId, Pair>> = {
  character: ['Character', 'Характер'], tactics: ['Tactics', 'Тактика'], team: ['Team', 'Команда'], life: ['Off court', 'Off court'], clubs: ['Clubs', 'Клубы'], rivals: ['Rivals', 'Соперники'], lessons: ['Lessons', 'Уроки'], partners: ['Partners', 'Напарники'],
  defence: ['Defences', 'Защиты'], arena: ['Arena', 'Арена'], tours: ['Tours', 'Туры'], cups: ['Cups', 'Кубки'], collection: ['Collection', 'Коллекция'], home: ['Home', 'Дом'], projects: ['Projects', 'Проекты'], clips: ['Clips', 'Клипы'] };
const ORDER = Object.keys(SHELF_NAME) as ShelfId[];
const SHOWN = 3;

function shelf(id: ShelfId, all: readonly Feat[]): Shelf {
  const memories=all.filter(f=>isMemoryFeat(f.id)&&f.done).sort((a,b)=>(b.seq??0)-(a.seq??0));
  const feats=all.filter(f=>!isMemoryFeat(f.id));
  const done = feats.filter(f => f.done), part = done.length / Math.max(1, feats.length);
  const open = feats.filter(f => !f.done).map((f, i) => ({ f, i })).sort((a, b) => Number(Boolean(b.f.goal)) - Number(Boolean(a.f.goal)) || b.f.have / b.f.need - a.f.have / a.f.need || a.i - b.i).map(x => x.f);
  const earned=done.map((f,i)=>({f,i})).sort((a,b)=>(b.f.seq??0)-(a.f.seq??0)||b.i-a.i).map(x=>x.f);
  return { id, name: SHELF_NAME[id], done: done.length, total: feats.length, metal: part >= 1 ? 4 : part >= .6 ? 3 : part >= .3 ? 2 : part > 0 ? 1 : 0,
    next: open.slice(0, SHOWN), latest: earned.slice(0,SHOWN), earned, memories };
}
export function achievements(state: DeltaState, inc: IncState, cups: CupProgress | undefined): readonly Shelf[] {
  const world = inc.world, view = careerView(state, inc);
  if (!world || !view) return [];
  const have = progress(state, inc, cups?.titles), dated = new Map(view.career.log), can = new Set(nextDeeds(state, inc, cups).map(s => s.deed.family));
  const deeds = DEEDS.map(deed => {
    const at = have(deed), done = dated.has(deed.id) || at >= deed.need, step = deed.family === 'rivals' && deed.who ? rivalStep(state, deed.who) : undefined;
    const base = !done && can.has(deed.family) && (deed.family !== 'rivals' || step?.choice || step?.veteran) && (!deed.cup || cups?.open.includes(deed.cup)) ? deedGoal(state, { deed, have: at, cost: 0 }, view) : undefined;
    const seq = dated.get(deed.id), goal = base && { ...base, ...(step ?? {}) };
    return { family: deed.family, feat: { id: deed.id, title: arenaPair(deed.title), have: Math.min(at, deed.need), need: deed.need, done, ...(seq ? { seq } : {}), ...(goal ? { goal } : {}) } satisfies Feat };
  });
  const learned = new Map(world.lessons), played = playFeats(state, world).map(({ shelf: on, go, ...f }) => ({ on, feat: { ...f, done: f.have >= f.need,
    ...(go && f.have < f.need ? { goal: { id: `feat-${f.id}`, term: 'season', route: go, title: f.title, have: f.have, need: f.need } } : {}) } satisfies Feat }));
  const own: Partial<Record<ShelfId, readonly Feat[]>> = {
    ...Object.fromEntries((['character', 'tactics', 'team', 'life'] as const).map(on => [on, played.filter(p => p.on === on).map(p => p.feat)])),
    lessons: LESSONS.map(l => { const seq = learned.get(l.id); return { id: l.id, title: l.title, have: Number(seq !== undefined), need: 1, done: seq !== undefined, ...(seq ? { seq } : {}) }; }),
  };
  return ORDER.map(id => shelf(id, own[id] ?? deeds.filter(d => d.family === id).map(d => d.feat)));
}
export const tally = (shelves: readonly Shelf[]) => shelves.reduce((n, s) => ({ done: n.done + s.done, total: n.total + s.total }), { done: 0, total: 0 });
