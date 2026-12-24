import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { incExtension, isIncOp, type IncSave } from '../incrementalV02/extension';
import { deltaChapterCount } from '../w19/deltaEngine';
import { careerGoals } from './ambition';
import { rememberGuide, validWorld } from './model';
import { FEATURES, isFeature, opening } from './opening';
import { chapterQuests } from './quests';
import { QuestCard, StoryShelf } from './Story';

const saves = new Map<number, IncSave>(), MARKS = [1, 2, 4, 8, 12, 30, 70, 150];
const ext = incExtension('phase2-200', 2, 'rpg3', true, true, true);
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 150, 'mixed', (s, n) => { if (MARKS.includes(n)) saves.set(n, s); }, MARKS, .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true });
}, 90_000);
const chapter = (s: IncSave) => chapterQuests({ ...careerGoals(s.delta, s.rpg, s.inc, undefined, true).sources!, goals: careerGoals(s.delta, s.rpg, s.inc, undefined, true).goals })!;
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
  it('are the same facts whether or not they are looked at: nothing is saved or paid', () => {
    const s = saves.get(12)!, before = JSON.stringify(s); chapter(s); at(s); expect(JSON.stringify(s)).toBe(before);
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
    for (const bad of [{ story: 0 }, { story: 8 }, { story: 1, all: true }, { seen: 'NOPE!' }, { all: 1 }, null, {}]) expect(isIncOp({ op: 'world-guide', note: bad })).toBe(false);
    const w = saves.get(12)!.inc!.world!;
    for (const guide of [{ story: 9 }, { seen: ['gear', 'gear'] }, { all: false }, []]) expect(validWorld({ ...w, guide })).toBe(false);
    expect(FEATURES.every(f => isFeature(f.id) && isIncOp({ op: 'world-guide', note: { seen: f.id } }))).toBe(true);
  });
});

describe('Story on screen', () => {
  it('keeps later chapters closed: only what opens them is named', () => {
    const s = saves.get(4)!, count = deltaChapterCount(s.delta), html = renderToStaticMarkup(<StoryShelf state={s.delta} inc={s.inc} seen={0} onScene={() => {}} ru={false} />);
    expect(html.match(/data-testid="cw-chapter-/g)).toHaveLength(count);
    expect(html.match(/cw-chapter-ahead/g)).toHaveLength(7 - count);
  });
  it('marks a chapter that has not been watched, and every step has a spoken name', () => {
    const s = saves.get(12)!, card = (unread: boolean) => renderToStaticMarkup(<QuestCard state={s.delta} inc={s.inc!} chapter={chapter(s)} unread={unread} onScene={() => {}} onGo={() => {}} ru />);
    expect(card(true)).toContain('data-unread'); expect(card(false)).not.toContain('data-unread');
    expect(card(true).match(/data-testid="cw-quest-(?!go)[^"]+" [^>]*aria-label="[^"]+"/g)).toHaveLength(chapter(s).quests.length);
  });
});
