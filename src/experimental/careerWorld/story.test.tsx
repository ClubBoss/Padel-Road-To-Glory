import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { incExtension, isIncOp, type IncSave } from '../incrementalV02/extension';
import { deltaChapterCount } from '../w19/deltaEngine';
import { careerGoals } from './ambition';
import { rememberGuide, validWorld } from './model';
import { doorOpen, FEATURES, isFeature, opening } from './opening';
import { chapterQuests } from './quests';
import { playFeats } from './feats';
import { achievements, tally } from './achievements';
import { QuestCard, ResultSteps } from './Story';
import { StoryBoard } from './StoryBoard';
import { BOOK_ONE, CHAPTER_COUNT, peopleOf, PEOPLE, sceneMark, storyCount, unwatched } from './storyline';
import type { CupProgress } from '../careerReputation/model';

const saves = new Map<number, IncSave>(), MARKS = [1, 2, 4, 8, 12, 30, 70, 150];
const ext = incExtension('phase2-200', 2, 'rpg3', true, true, true);
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 150, 'mixed', (s, n) => { if (MARKS.includes(n)) saves.set(n, s); }, MARKS, .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true });
}, 90_000);
const chapter = (s: IncSave, cups?: CupProgress) => chapterQuests({ ...careerGoals(s.delta, s.rpg, s.inc, undefined, true).sources!, ...(cups ? { cups } : {}), goals: careerGoals(s.delta, s.rpg, s.inc, undefined, true).goals })!;
const at = (s: IncSave) => opening(s.delta, s.inc, s.rpg);
/** The first career save, wound back to before anything happened. */
const fresh = (): IncSave => { const s = saves.get(1)!, d = s.delta; return { ...s, delta: { ...d, matchSeq: 0, wins: 0, cleared: 0, archive: { ...d.archive!, equipped: {}, owned: [] } }, rpg: undefined, inc: { ...s.inc!, tier: 0, contentDone: 0, content: null, world: { ...s.inc!.world!, seq: 0, lessons: [], active: undefined } } } as unknown as IncSave; };

describe('Sections open one after another', () => {
  it('shows a new career only play and training, and names what comes next', () => {
    const o = at(fresh());
    expect(FEATURES.filter(f => o.has(f.id))).toEqual([]);
    expect(o.next?.id).toBe('gear');
    expect(o.fresh).toEqual([]);
  });
  it('opens everything by sets alone, so losing every set shuts no door', () => {
    const s = fresh(), lost = (n: number) => opening({ ...s.delta, matchSeq: n }, s.inc, undefined);
    let before = 0;
    for (let n = 0; n <= 12; n++) { const open = FEATURES.filter(f => lost(n).has(f.id)).length; expect(open).toBeGreaterThanOrEqual(before); before = open; }
    expect(before).toBe(FEATURES.length);
  });
  it('never closes a section again as a real career goes on', () => {
    let open: readonly string[] = [];
    for (const n of MARKS) { const o = at(saves.get(n)!), now = FEATURES.filter(f => o.has(f.id)).map(f => f.id); expect(open.filter(id => !now.includes(id as never))).toEqual([]); open = now; }
    expect(open).toHaveLength(FEATURES.length);
    expect(at(saves.get(70)!).fresh).toEqual([]);
  });
  it('keeps the small doors shut on the first day and never shuts one on a titled or an all-open career', () => {
    const s = fresh(), doors = ['records', 'attributes', 'profile', 'goals', 'trainer', 'totals'] as const;
    const at = (patch: object) => doors.filter(d => doorOpen({ ...s.delta, ...patch }, s.inc, d));
    expect(at({})).toEqual([]);
    expect(at({ matchSeq: 1 })).toEqual(['records', 'attributes']);
    expect(at({ matchSeq: 3 })).toEqual(['records', 'attributes', 'profile', 'goals', 'trainer']);
    expect(at({ matchSeq: 8 })).toEqual(doors);
    expect(at({ cleared: 1 })).toEqual(doors);
    const all = { ...s.inc!, world: rememberGuide(s.inc!.world!, { all: true })! };
    expect(doors.every(d => doorOpen(s.delta, all, d))).toBe(true);
    expect(opening({ ...s.delta, matchSeq: 2 }, s.inc).has('practice')).toBe(true);
    expect(opening({ ...s.delta, matchSeq: 1 }, s.inc).has('practice')).toBe(false);
  });
  it('gives everything at once when asked, and to any save outside Career World', () => {
    const s = fresh(), all = { ...s.inc!, world: rememberGuide(s.inc!.world!, { all: true })! };
    expect(FEATURES.every(f => opening(s.delta, all).has(f.id))).toBe(true);
    const { world: _w, ...plain } = s.inc!;
    expect(FEATURES.every(f => opening(s.delta, plain as never).has(f.id))).toBe(true);
  });
});

describe('Chapter steps', () => {
  it('start with the first set and end every chapter with the step that turns the page', () => {
    const first = chapter(fresh());
    expect([first.id, first.now?.id]).toEqual([0, 'first-set']);
    for (const n of MARKS) {
      const s = saves.get(n)!, c = chapter(s);
      expect(c.id).toBe(deltaChapterCount(s.delta) - 1);
      expect(c.quests.filter(q => q.main)).toHaveLength(c.id === 5 ? 0 : 1);
      expect(c.quests.find(q => q.main)?.done ?? false).toBe(false);
      expect(c.now?.done).toBe(false);
      for (const q of c.quests) { expect(q.have).toBeLessThanOrEqual(q.need); expect(q.done).toBe(q.have >= q.need); expect(q.goal.brings).toBeUndefined(); }
    }
  });
  it('never sends the player to a step that cannot be finished today', () => {
    for (const n of MARKS) { const c = chapter(saves.get(n)!); if (!c.now!.main) expect(c.now!.wait).not.toBe(true); }
  });
  it('ask to wear a prize only once its case has been opened', () => {
    const s = saves.get(1)!, d = s.delta, own = (owned: string[]) => ({ ...d, wins: 1, cleared: 0, archive: { ...d.archive!, equipped: {}, owned } }) as typeof d;
    const wear = (seen?: typeof d) => chapterQuests({ state: own(['1:jersey:common']), inc: s.inc!, goals: [], ...(seen ? { seen } : {}) })!.quests.find(q => q.id === 'wear-1')!;
    expect(wear(own([])).wait).toBe(true);
    expect(wear(own(['1:jersey:common'])).wait).toBe(false); expect(wear().wait).toBe(false);
  });
  it('count a set with Sofia only when Sofia played it', () => {
    const s = saves.get(1)!, d = s.delta, mate = { played: 1, wins: 1, sessions: 0 };
    const step = (pairHistory: object) => chapterQuests({ state: { ...d, wins: 1, cleared: 1, athlete: { ...d.athlete, story: { ...d.athlete.story, pairHistory } } } as typeof d, inc: s.inc!, goals: [] })!.quests.find(q => q.id === 'partner')!;
    expect(step({ partner_mateo: mate, partner_lucas: mate }).done).toBe(false);
    expect(step({ partner_mateo: mate, partner_sofia: mate }).done).toBe(true);
  });
  it('are the same facts whether or not they are looked at: nothing is saved or paid', () => {
    const s = saves.get(12)!, before = JSON.stringify(s); chapter(s); at(s); expect(JSON.stringify(s)).toBe(before);
  });
});

const CUPS = ['open', 'regional', 'national', 'world'] as const;
const won = (n: number, league?: true): CupProgress => ({ titles: Object.fromEntries(CUPS.map((c, i) => [c, i < n])) as CupProgress['titles'], open: [], ...(league ? { league } : {}) });
describe('The second book', () => {
  it('turns a page for the World League and for each cup, and never turns one back', () => {
    const s = saves.get(150)!;
    expect(deltaChapterCount(s.delta)).toBe(BOOK_ONE);
    expect([undefined, won(0, true), won(0), won(1), won(2), won(3), won(4)].map(c => storyCount(s.delta, c))).toEqual([7, 7, 8, 9, 10, 11, 12]);
    // The league flag is only about the way in; a cup already won still counts.
    expect(storyCount(s.delta, won(2, true))).toBe(10);
    expect(storyCount(saves.get(12)!.delta, won(4))).toBe(deltaChapterCount(saves.get(12)!.delta));
  });
  it('gives every chapter steps with one main step, and the finished book goes on with real awards', () => {
    const s = saves.get(150)!;
    for (const cups of [won(0, true), won(0), won(1), won(2), won(3)]) { const c = chapter(s, cups); expect(c.quests.filter(q => q.main && !q.done)).toHaveLength(1); expect(c.now).toBeDefined(); }
    const after = chapter(s, won(4)); expect(after.id).toBe(11); expect(after.quests.length).toBeGreaterThan(1); expect(after.now).toBeDefined();
  });
  it('keeps the steps left behind and lists nothing twice', () => {
    for (const n of MARKS) { const c = chapter(saves.get(n)!), ids = [...c.quests, ...c.left].map(q => q.id.replace(/-\d+$/, ''));
      expect(new Set(ids).size).toBe(ids.length); expect(c.left.every(q => !q.done && !q.main)).toBe(true); expect(c.sealed.every(id => id < c.id)).toBe(true); }
  });
});

describe('People', () => {
  it('open a scene for time lived together, offer it once and remember it in the save', () => {
    const s = saves.get(150)!, people = peopleOf(s.delta, s.inc!.world!), first = unwatched(people)[0]!;
    expect(first).toBe('mateo-1');
    const next = ext.act!(s, { op: 'world-guide', note: { seen: sceneMark('mateo', 1) } } as never) as IncSave;
    expect(validWorld(next.inc!.world, s.delta.matchSeq)).toBe(true);
    expect(unwatched(people, next.inc!.world!.guide!.seen)).not.toContain('mateo-1');
  });
  it('can all be remembered together with every section', () => {
    let w = saves.get(150)!.inc!.world!;
    for (const seen of [...FEATURES.map(f => f.id), ...PEOPLE.flatMap(p => [1, 2, 3].map(n => sceneMark(p.id, n)))]) w = rememberGuide(w, { seen }) ?? w;
    expect(w.guide!.seen).toHaveLength(new Set([...FEATURES.map(f => f.id), ...PEOPLE.flatMap(p => [1, 2, 3].map(n => sceneMark(p.id, n)))]).size);
    expect(validWorld(w, saves.get(150)!.delta.matchSeq)).toBe(true);
  });
});

describe('Awards', () => {
  it('every earned item can be read even when a shelf has more than three; an undated item stays undated', () => {
    const s=saves.get(150)!, shelves=achievements(s.delta,s.inc!,undefined);
    expect(shelves.some(row=>row.done>3)).toBe(true);
    for(const row of shelves) {
      expect(row.earned).toHaveLength(row.done);
      expect(new Set(row.earned.map(f=>f.id)).size).toBe(row.done);
      expect(row.latest).toEqual(row.earned.slice(0,3));
      expect(row.earned.every(f=>f.done && (!f.seq || f.seq<=s.delta.matchSeq))).toBe(true);
    }
  });
  it('only grow as a career goes on, and each has its own id', () => {
    let before = 0;
    for (const n of MARKS) { const s = saves.get(n)!, shelves = achievements(s.delta, s.inc!, undefined), { done, total } = tally(shelves); expect(done).toBeGreaterThanOrEqual(before); expect(total).toBeGreaterThan(200); before = done; }
    const s = saves.get(150)!, ids = playFeats(s.delta, s.inc!.world!).map(f => f.id); expect(new Set(ids).size).toBe(ids.length);
  });
  it('once earned are never lost, and a dated one belongs to a set already played', () => {
    let had: string[] = [];
    for (const n of MARKS) { const s = saves.get(n)!, now = playFeats(s.delta, s.inc!.world!).filter(f => f.have >= f.need); expect(had.filter(id => !now.some(f => f.id === id))).toEqual([]); expect(now.every(f => f.seq === undefined || f.seq <= n)).toBe(true); had = now.map(f => f.id); }
    expect(had.length).toBeGreaterThan(8);
  });
});

describe('What the player has seen', () => {
  const note = (s: IncSave, n: unknown) => ext.act!(s, { op: 'world-guide', note: n } as never) as IncSave | null;
  it('is kept in the save, only grows, and changes nothing else', () => {
    const s = saves.get(12)!, a = note(s, { story: 3 })!, b = note(a, { seen: 'gear' })!;
    expect(b.inc!.world!.guide).toEqual({ story: 3, seen: ['gear'] });
    expect(note(b, { story: 2 })).toBeNull();
    expect(note(b, { seen: 'gear' })).toBeNull();
    expect(b.delta).toEqual(s.delta);
    expect({ ...b.inc, world: { ...b.inc!.world, guide: undefined } }).toEqual({ ...s.inc, world: { ...s.inc!.world, guide: undefined } });
    expect(validWorld(b.inc!.world, s.delta.matchSeq)).toBe(true);
    expect(note(note(b, { all: true })!, { all: false })!.inc!.world!.guide).toEqual({ story: 3, seen: ['gear'] });
  });
  it('refuses anything it does not know', () => {
    for (const bad of [{ story: 0 }, { story: 13 }, { story: 1, all: true }, { seen: 'NOPE!' }, { all: 1 }, null, {}]) expect(isIncOp({ op: 'world-guide', note: bad })).toBe(false);
    const w = saves.get(12)!.inc!.world!;
    for (const guide of [{ story: 13 }, { seen: ['gear', 'gear'] }, { all: false }, []]) expect(validWorld({ ...w, guide })).toBe(false);
    expect(FEATURES.every(f => isFeature(f.id) && isIncOp({ op: 'world-guide', note: { seen: f.id } }))).toBe(true);
  });
});

describe('Story on screen', () => {
  it('keeps later chapters closed: only what opens them is named', () => {
    const s = saves.get(4)!, count = deltaChapterCount(s.delta), html = renderToStaticMarkup(<StoryBoard state={s.delta} inc={s.inc} chapter={chapter(s)} seen={0} tab="chapters" onTab={() => {}} onScene={() => {}} ru={false} />);
    expect(html.match(/data-testid="cw-chapter-/g)).toHaveLength(count);
    expect(html.match(/cw-chapter-ahead/g)).toHaveLength(CHAPTER_COUNT - count);
  });
  it('marks a chapter that has not been watched, and every step has a spoken name', () => {
    const s = saves.get(12)!, card = (unread: boolean) => renderToStaticMarkup(<QuestCard inc={s.inc!} chapter={chapter(s)} unread={unread} onScene={() => {}} onGo={() => {}} ru />);
    expect(card(true)).toContain('data-unread'); expect(card(false)).not.toContain('data-unread');
    expect(card(true).match(/data-testid="cw-quest-(?!go)[^"]+" [^>]*aria-label="[^"]+"/g)).toHaveLength(chapter(s).quests.length);
  });
  it('puts a turned page before the next step on Result, and shows every page of the board', () => {
    const s = saves.get(12)!, html = renderToStaticMarkup(<ResultSteps chapter={chapter(s)} scene={2} onScene={() => {}} onGo={() => {}} ru />);
    expect(html).toContain('cw-result-scene'); expect(html).not.toContain('cw-result-steps');
    for (const [tab, mark, n] of [['people', /data-testid="cw-person-[a-z]+"/g, 7], ['feats', /data-testid="cw-shelf-/g, 16]] as const)
      expect(renderToStaticMarkup(<StoryBoard state={s.delta} inc={s.inc} chapter={chapter(s)} seen={3} tab={tab} onTab={() => {}} onScene={() => {}} ru />).match(mark)).toHaveLength(n);
  });
});
