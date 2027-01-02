import { CHAPTERS } from '../v10f/story';
import type { CupProgress } from '../careerReputation/model';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { deltaChapterCount, type DeltaState } from '../w19/deltaEngine';
import type { Pair } from './lessons';
import { lessonsDone, type TitleMemory, type WorldBlock } from './model';
import { BOOK_TWO_TITLES, FIRST_TITLE, CHAPTER_FACE, CHAPTER_CLUB } from './storyBeats';
import { ALPHA_CHAPTERS, alphaStoryCount } from './alphaStoryContent';
import type { RatingV1 } from '../liveSettlement/ratingLedger';

/**
 * How far the story has been lived. The first seven chapters turn as before; the second book follows the ranked road,
 * from the first set won in a cup to the World Cup. Everything is read from saved facts: nothing here is stored or paid.
 */
export const BOOK_ONE = CHAPTERS.length, CHAPTER_COUNT = BOOK_ONE + BOOK_TWO_TITLES.length;
const ROAD = ['open', 'regional', 'national', 'world'] as const;

export function storyCount(state: DeltaState, cups?: CupProgress, rating?: RatingV1, ru = false): number {
  const alpha = alphaStoryCount(state,rating,cups,ru);
  if(alpha!==undefined)return alpha;
  const first = deltaChapterCount(state);
  // On the road of the Crown the second book opens with the first set won in a cup, in older careers with one won in the League.
  if (first < BOOK_ONE || !cups || ((cups.defended === undefined ? cups.league : !cups.begun) && !ROAD.some(tier => cups.titles[tier]))) return first;
  // The cups open one another, so the first one not won yet is where the book lies open.
  const next = ROAD.findIndex(tier => !cups.titles[tier]);
  return BOOK_ONE + 1 + (next < 0 ? ROAD.length : next);
}
export const chapterTitle = (id: number, alpha = false): Pair => alpha ? [ALPHA_CHAPTERS[id]!.title, ALPHA_CHAPTERS[id]!.title] : id === 0 ? FIRST_TITLE : id < BOOK_ONE ? [CHAPTERS[id]!.title, CHAPTERS[id]!.ruTitle] : BOOK_TWO_TITLES[id - BOOK_ONE]!;

export const chapterFace = (id:number,alpha=false) => alpha ? ALPHA_CHAPTERS[id]!.face : CHAPTER_FACE[id]!;
export const chapterClub = (id:number,alpha=false) => alpha ? ALPHA_CHAPTERS[id]!.club : CHAPTER_CLUB[id]!;

/** Only the prologue offers itself automatically. Earned scenes remain in the story
 * and on the result/Home cards; returning to the court never requires reading one. */
export const pageToTell = (chapter: number | undefined, seen: number, sets: number): number | undefined =>
  chapter === 0 && seen === 0 && sets === 0 ? 0 : undefined;

/** People with a story of their own. Each has three scenes, and each scene waits for something lived together. */
export type PersonId = 'mateo' | 'nora' | 'elena' | 'sofia' | 'lucas' | 'marco' | 'rosa';
export type Person = Readonly<{ id: PersonId; by: 'sets' | 'lessons' | 'wins' | 'career'; needs: readonly [number, number, number]; /** Partner id, rival pair or mentor number. */ key: string | number }>;
export const PEOPLE: readonly Person[] = [
  { id: 'mateo', by: 'sets', key: 'partner_mateo', needs: [10, 40, 120] },
  { id: 'nora', by: 'wins', key: 'Nora & Sam', needs: [1, 5, 15] },
  { id: 'elena', by: 'lessons', key: 0, needs: [2, 4, 6] },
  { id: 'sofia', by: 'sets', key: 'partner_sofia', needs: [3, 15, 50] },
  { id: 'lucas', by: 'sets', key: 'partner_lucas', needs: [3, 15, 50] },
  { id: 'marco', by: 'lessons', key: 3, needs: [2, 4, 6] },
  { id: 'rosa', by: 'career', key: 'sets', needs: [6, 45, 130] },
];
export type PersonView = Readonly<{ person: Person; /** Scenes earned, 0 to 3. */ open: number; have: number; need: number; /** Whether the career has reached them. */ met: boolean }>;
export function personHave(p: Person, state: DeltaState, world: WorldBlock): number {
  if (p.by === 'career') return state.matchSeq;
  if (p.by === 'lessons') return lessonsDone(world, Number(p.key));
  if (p.by === 'sets') return state.athlete.story.pairHistory?.[p.key as string]?.played ?? 0;
  const rows = state.world?.rivals;
  return rows && Object.hasOwn(rows, p.key as string) ? rows[p.key as string]!.won : 0;
}
export function peopleOf(state: DeltaState, world: WorldBlock): readonly PersonView[] {
  const reach: Readonly<Record<PersonId, number>> = { mateo: 0, nora: 0, elena: 0, sofia: 1, lucas: 2, marco: 3, rosa: 0 };
  return PEOPLE.map(person => {
    const have = personHave(person, state, world), open = person.needs.filter(n => have >= n).length;
    return { person, open, have, need: person.needs[Math.min(open, 2)]!, met: state.cleared >= Math.min(reach[person.id], FRONTIERS.length) || have > 0 };
  });
}

/** A scene is a chapter by number, or a person's scene such as `sofia-2`. */
export type SceneId = number | `${PersonId}-${1 | 2 | 3}`;
/** The mark kept in `guide.seen` once a person's scene was watched: letters only, like the other marks there. */
export const sceneMark = (id: PersonId, part: number) => `${id}${'abc'[part - 1]}`;
export const personScene = (id: SceneId): readonly [PersonId, number] | undefined => {
  if (typeof id === 'number') return undefined;
  const [who, part] = id.split('-') as [PersonId, string];
  return [who, Number(part)];
};
/** Scenes of people that are earned and not watched, in the order they were written. */
export const unwatched = (people: readonly PersonView[], seen: readonly string[] = []): readonly SceneId[] =>
  [1, 2, 3].flatMap(part => people.filter(p => p.open >= part && !seen.includes(sceneMark(p.person.id, part))).map(p => `${p.person.id}-${part}` as SceneId));

/** The titles written on the board so far, oldest first. The page in the second book shows the player's own scores. */
export const pageRows = (world: WorldBlock | undefined, upTo?: string, beforeCups = false): readonly TitleMemory[] => {
  const rows = (world?.titles ?? []).filter(t => !beforeCups || !t[0].startsWith('cup-')), at = upTo === undefined ? -1 : rows.findIndex(t => t[0] === upTo);
  return (at < 0 ? rows : rows.slice(0, at + 1)).slice(-4);
};
