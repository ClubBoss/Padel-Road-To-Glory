import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { RankedCupEvent } from '../longTerm/rankedCup';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { rivalStep } from './ambition';
import { lessonById, type Pair } from './lessons';
import { PLAN_NAME, setLabel, titleName, type Entry } from './view';
import { rivalHistory } from './rivalHistory';
import type { PairSet, WorldBlock } from './model';
import { rivalShown } from './rivalIdentity';

/** One set on an album page. `won` is from the player's side. */
export type PageSet = Readonly<{ label?: Pair; rival: string; score: string; won: boolean; /** English rival chronology; caption and date are separate for the narrow album. */ moment?: Readonly<{ caption: string; when: string }> }>;
export type Page = Readonly<{
  id: string; kind: Entry['kind'] | 'pair'; /** Sets won and lost with this partner. */ tally?: readonly [won: number, lost: number]; titles?: readonly string[]; title: Pair; seq?: number;
  rival?: string; /** What the match was played for. */ stakes?: Pair;
  sets: readonly PageSet[]; partner?: string; /** The mentor whose lesson it was. */ mentor?: number; /** A mentor’s own words at a recorded completion, not a new lesson. */ lessonQuote?: string;
  /** What came of the sets with a pair, one line each. */ notes?: readonly Pair[];
  /** Facts an older career never saved. They are named as missing and never guessed. */
  unknown: readonly ('match' | 'partner')[];
  /** A set with this pair, or the cup itself, that the career can really open now. */
  next?: HorizonGoal;
}>;
const LEG: readonly Pair[] = [['Semi-final', 'Полуфинал'], ['Final', 'Финал']];
const STAKES: Readonly<Record<string, Pair>> = { club: ['Club title set', 'Титульный сет клуба'], medal: ['Arena cup final', 'Финал кубка Арены'], cup: ['Ranked cup', 'Рейтинговый кубок'] };
const partnerOf = (id: string | undefined) => id !== undefined && Object.hasOwn(PARTNERS_CATALOG, id) ? PARTNERS_CATALOG[id as keyof typeof PARTNERS_CATALOG].name : undefined;
/** The next lawful set with this pair, as an ordinary career goal. Nothing is offered when the career cannot open one. */
function rematch(state: DeltaState, rival: string): HorizonGoal | undefined {
  const step = !state.draft && !state.tour?.active ? rivalStep(state, rival) : undefined;
  return step && (step.choice || step.veteran) ? { id: `again-${rival}`, term: 'season', have: 0, need: 1, title: [`Play ${rival} again`, `Сыграть с ${rival} снова`], ...step } : undefined;
}
const cupAgain = (id: string): HorizonGoal => ({ id: 'again-cup', term: 'season', route: 'cup', tier: id.slice(4) as NonNullable<HorizonGoal['tier']>, have: 0, need: 1, title: titleName(id) });

export type AlbumSources = Readonly<{ state: DeltaState; world: WorldBlock; cups?: readonly RankedCupEvent[]; /** Keep existing Russian album text until localization is in scope. */ ru?: boolean; /** False while no ranked cup can be entered. */ cupOpen?: boolean }>;
/** One earned title with everything the save really knows about it. */
export function titlePage(id: string, { state, world, cups, cupOpen }: AlbumSources): Page {
  const kind = id.split('-')[0]!, row = world.titles.find(t => t[0] === id), stakes = STAKES[kind], base = { id: `title-${id}`, kind: 'title' as const, title: titleName(id), ...(stakes ? { stakes } : {}) };
  const own = kind === 'cup' && cupOpen ? cupAgain(id) : undefined;
  if (!row) return { ...base, sets: [], unknown: ['match'], ...(own ? { next: own } : {}) };
  const [, seq, known, a, b] = row, rival = rivalShown(known), event = kind === 'cup' ? cups?.find(e => e.legs[1]?.seq === seq) : undefined, partner = partnerOf(world.mates?.[id]);
  const sets: PageSet[] = event ? event.legs.map((leg, i) => ({ label: LEG[i]!, rival: event.roster.find(p => p.id === leg.rivalId)?.name ?? rival, score: `${leg.gamesFor}:${leg.gamesAgainst}`, won: leg.won })) : [{ rival, score: `${a}:${b}`, won: true }];
  const next = own ?? rematch(state, known);
  const { stakes: _seen, ...rest } = base; // A cup page already shows its semi-final and final.
  return { ...(event ? rest : base), seq, rival: known, sets, ...(partner ? { partner } : {}), unknown: partner ? [] : ['partner'], ...(next ? { next } : {}) };
}
/** What the player and one partner have been through together, only from saved sets. */
export function pairPage(id: string, { state, world, ru }: AlbumSources): Page | undefined {
  const who = partnerOf(id), h = state.athlete.story.pairHistory?.[id], m = world.pairs?.[id];
  if (!who || !h?.played) return undefined;
  const set = (label: Pair, s: PairSet): PageSet => ({ label, rival: rivalShown(s[1]), score: `${s[3]}:${s[4]}`, won: s[2] === 1 });
  const sharedTitles = world.titles.filter(t => world.mates?.[t[0]] === id), titles = sharedTitles.map(t => t[0]);
  const base = { id: `pair-${id}`, kind: 'pair' as const, title: [who, who] as Pair, tally: [h.wins, h.played - h.wins] as const, titles, unknown: [] as const };
  if (ru) return { ...base, sets: [...(m?.first ? [set(['First set together', 'Первый сет вместе'], m.first)] : []), ...(m?.close && m.close[0] !== m.first?.[0] ? [set(['Closest win', 'Самая трудная победа'], m.close)] : [])] };
  // Keep the first meeting, closest win and the most recent shared title.
  // A single match can be two of these moments: never show or count it twice.
  const rows = new Map<number, { row: PageSet; captions: string[] }>();
  const add = (s: PairSet, label: string) => {
    const existing = rows.get(s[0]);
    if (existing) existing.captions.push(label);
    else rows.set(s[0], { row: set([label, label], s), captions: [label] });
  };
  if (m?.first) add(m.first, 'First set together');
  if (m?.close) add(m.close, 'Closest win');
  const latest = [...sharedTitles].sort((a,b) => b[1]-a[1])[0];
  if (latest) add([latest[1], latest[2], 1, latest[3], latest[4]], titleName(latest[0])[0].replace(': club title', ' title'));
  const sets = [...rows].sort(([a],[b])=>a-b).map(([seq,{row,captions}])=>({ ...row, moment: { caption: captions.join(' · '), when: setLabel(world,seq,false) } }));
  return { ...base, sets };
}
/** Everything the career holds about one pair, under the key their memory is kept by. Undefined before the first recorded set. */
export function rivalPage(name: string, { state, world }: AlbumSources): Page | undefined {
  const history = rivalHistory(name, world), next = rematch(state, name);
  return history && { id: `rivalry-${name}`, kind: 'rival', title: [rivalShown(name), rivalShown(name)], rival: name, unknown: [], ...history, ...(next ? { next } : {}) };
}
/** Any moment of the career story as one page. */
export function albumPage(row: Entry, x: AlbumSources): Page {
  if (row.kind === 'title') return titlePage(row.id.slice(6), x);
  const base = { id: row.id, kind: row.kind, title: row.title, seq: row.seq, unknown: [] as const };
  if (row.kind === 'lesson') { const lesson = lessonById(row.id.slice(7)); const earned = !x.ru && lesson && x.world.lessons.some(([id, seq]) => id === lesson.id && seq === row.seq); return { ...base, sets: [], ...(lesson ? { stakes: lesson.task, mentor: lesson.mentor, ...(earned ? { lessonQuote: lesson.done[0] } : {}) } : {}) }; }
  if (row.kind !== 'rival') return { ...base, sets: [] };
  const rival = row.id.slice(6), next = rematch(x.state, rival);
  if (x.ru) {
    const m = Object.hasOwn(x.world.rivals, rival) ? x.world.rivals[rival] : undefined;
    const set = (label: Pair, s: readonly [number, 0 | 1, number, number]): PageSet => ({ label, rival: rivalShown(rival), score: `${s[2]}:${s[3]}`, won: s[1] === 1 });
    const best = m && Object.entries(m.plans).sort((p, q) => q[1][0] - p[1][0])[0];
    return { ...base, rival, sets: m ? [set(['First set', 'Первый сет'], m.first), ...(m.worst ? [set(['Hardest loss', 'Тяжёлое поражение'], m.worst)] : []), ...(m.best ? [set(['Best win', 'Лучшая победа'], m.best)] : [])] : [],
      ...(best && best[1][0] ? { stakes: [`Most wins with: ${PLAN_NAME[best[0] as keyof typeof PLAN_NAME][0]}`, `Больше всего побед с планом «${PLAN_NAME[best[0] as keyof typeof PLAN_NAME][1]}»`] as Pair } : {}), ...(next ? { next } : {}) };
  }
  return { ...base, rival, sets: [], ...rivalHistory(rival, x.world), seq: row.seq, ...(next ? { next } : {}) };
}
