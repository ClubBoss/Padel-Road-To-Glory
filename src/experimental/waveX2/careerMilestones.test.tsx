import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_MODELS } from '../bplus/archive';
import { freshRpg, LONG_ATHLETE_THRESHOLDS, type RpgState } from '../../lib/legacies/progression';
import { freshInc, INC_VERSION_V2, type IncState } from '../incrementalV02/state';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { careerMilestones, careerPath, collectionBook, milestoneChapter } from './careerMilestones';
import { beginReturnSession, milestoneTitles, returnLines, returnSnapshot } from './returnSummary';
import { TrophyShelf } from './TrophyShelf';
const t = (en: string) => en;
const rpgAt = (level: number, extra: Partial<RpgState> = {}): RpgState =>
  ({ ...freshRpg(), xp: level ? LONG_ATHLETE_THRESHOLDS[level - 1]! : 0, athleteDevelopmentV1: 3, ...extra });
const pairs = FRONTIERS.flatMap(frontier => [...frontier.ordinaryRivals, frontier.champion].map(rival => rival.name));

function career(sets: number, opts: { cleared: number; medals?: number; mastery?: number; tours?: number; elite?: number;
  owned?: number; tier?: number; defences?: number; rivalWins?: (name: string, i: number) => [number, number] }) {
  const base = createArchiveCareer(1000, 'sport-stable');
  const rivals = Object.fromEntries(pairs.slice(0, Math.min(pairs.length, (opts.cleared + 1) * 3)).map((name, i) => {
    const [played, won] = opts.rivalWins?.(name, i) ?? (sets === 0 ? [0, 0] : [Math.max(1, Math.round(sets / 12)), Math.max(1, Math.round(sets / 20))]);
    return [name, { played, won }];
  }));
  const events = ['glass', 'overhead', 'precision'] as const;
  const state: DeltaState = {
    ...base, matchSeq: sets, wins: Math.round(sets * .6), cleared: opts.cleared, titles: opts.cleared,
    arenaMedals: events.slice(0, opts.medals ?? 0), arenaMastery: events.slice(0, opts.mastery ?? 0),
    tour: opts.tours !== undefined ? { completed: { styles: opts.tours, mastery: 0 }, eliteCompleted: { styles: opts.elite ?? 0, mastery: 0 } } : undefined,
    world: { ...base.world!, version: 1, importedSets: 0, series: { won: 0, lost: 0 }, rivals },
    archive: base.archive && { ...base.archive, owned: ARCHIVE_MODELS.slice(0, opts.owned ?? 2).map(model => model.id) },
    athlete: { ...base.athlete, story: { ...base.athlete.story, pairHistory: { [base.athlete.selectedPartnerId]: { played: sets, wins: Math.round(sets * .6), sessions: 0 } } } },
  };
  const inc: IncState = { ...freshInc(state, 'phase2-200', undefined, INC_VERSION_V2), tier: opts.tier ?? 0,
    ...(opts.defences ? { reputation: { repeatTitles: opts.defences } } : {}) };
  return { state, inc };
}

const STAGES = {
  fresh: { rpg: rpgAt(0), ...career(0, { cleared: 0, owned: 0 }) },
  intermediate: { rpg: rpgAt(10), ...career(30, { cleared: 2, owned: 14 }) },
  crown: { rpg: rpgAt(40), ...career(80, { cleared: 4, medals: 1, owned: 40, tier: 2 }) },
  advanced: { rpg: rpgAt(82), ...career(250, { cleared: 4, medals: 3, mastery: 2, tours: 6, elite: 1, owned: 70, tier: 4, defences: 12 }) },
  thousand: { rpg: rpgAt(100), ...career(1000, { cleared: 4, medals: 3, mastery: 3, tours: 40, elite: 18, owned: ARCHIVE_MODELS.length, tier: 7, defences: 60,
    rivalWins: (_name, i) => [80, i === 2 || i === 9 ? 30 : 50] }) },
};

describe('career path and milestones', () => {
  it('tells each stage of a long career with different earned milestones and a different next stage', () => {
    const ids = Object.fromEntries(Object.entries(STAGES).map(([k, s]) => [k, careerMilestones(s.state, s.rpg, s.inc).map(m => m.id)]));
    expect(ids.fresh).toEqual([]);
    expect(ids.intermediate).toEqual(expect.arrayContaining(['first-win', 'title-0', 'title-1']));
    expect(ids.intermediate).not.toContain('crown');
    expect(ids.crown).toEqual(expect.arrayContaining(['crown', 'medal-glass', 'home-2']));
    expect(ids.crown).not.toContain('medal-overhead');
    expect(ids.advanced).toEqual(expect.arrayContaining(['mastery-overhead', 'defence', 'tour-styles', 'elite-styles', 'home-4']));
    expect(ids.thousand).toEqual(expect.arrayContaining(['mastery-precision', 'gear-legendary', 'legend', 'rank-100']));
    expect(new Set(Object.values(ids).map(list => list.join())).size).toBe(5);

    const next = Object.fromEntries(Object.entries(STAGES).map(([k, s]) => [k, careerPath(s.state, s.rpg)]));
    expect(next.fresh.phase).toBe('early');
    expect(next.fresh.next?.[0]).toBe('Next stage: win your first club title');
    expect(next.intermediate.next?.[0]).toBe('Next stage: the Crown, 2/4 club titles');
    expect(next.crown.next?.[0]).toMatch(/^Next stage: all three Arena medals \(1\/3\) and every development point/);
    expect(next.thousand).toMatchObject({ phase: 'legendary', next: undefined });
    expect(next.thousand.stages.map(s => s.status)).toEqual(['done', 'done', 'done', 'current']);
  });

  it('recognizes only immutable first recorded wins; cumulative losses do not prove breakthrough order', () => {
    const { state, inc } = STAGES.intermediate;
    const [a,b]=FRONTIERS[0]!.ordinaryRivals.map(r=>r.name);
    const champion=FRONTIERS[0]!.champion.name;
    const withRivals=(rivals:NonNullable<DeltaState['world']>['rivals'])=>({...state,world:{...state.world!,rivals}});
    const before=withRivals({[a!]:{played:6,won:4},[b!]:{played:13,won:1},[champion]:{played:1,won:1}});
    const after=withRivals({[a!]:{played:14,won:4},[b!]:{played:18,won:10},[champion]:{played:1,won:1}});
    const invalid=withRivals({[a!]:{played:1,won:2},[b!]:{played:3,won:0}});
    const earned=(s:DeltaState)=>careerMilestones(s,rpgAt(10),inc).filter(m=>m.id.startsWith('rival-win-'));
    expect(earned(before).map(m=>m.id)).toEqual([`rival-win-${a}`,`rival-win-${b}`]);
    expect(earned(after).map(m=>m.id)).toEqual(earned(before).map(m=>m.id));
    expect(earned(before)[1]?.title[0]).toBe(`First recorded win over ${b}`);
    expect(earned(before)[1]?.detail?.[0]).toBe('1–12 in recorded sets · Municipal Club');
    expect(earned(invalid)).toEqual([]);
    expect(careerMilestones(before,rpgAt(10),inc).some(m=>m.id.startsWith('lead-')||m.id.startsWith('crack-'))).toBe(false);
  });

  it('does not announce migrated rivalry IDs or recurring standings as new irreversible milestones', () => {
    const {state,inc,rpg}=STAGES.intermediate;
    const [a,b]=FRONTIERS[0]!.ordinaryRivals.map(r=>r.name);
    const withRivals=(played:number,won:number,wins:number,otherWins=0)=>({...state,wins,matchSeq:state.matchSeq+played,
      world:{...state.world!,rivals:{[a!]:{played,won},[b!]:{played:otherWins,won:otherWins}}}});
    const lead=withRivals(6,4,12), trail=withRivals(12,4,12), regains=withRivals(14,9,17);
    const snap=(s:DeltaState)=>returnSnapshot('same',0,s,rpg,inc);
    const legacy={...snap(lead),milestones:snap(lead).milestones!.filter(id=>!id.startsWith('rival-win-')).concat(`lead-${a}`)};
    expect(returnLines(legacy,snap(lead),milestoneTitles(lead,rpg,inc)).some(l=>l.id==='milestones')).toBe(false);
    expect(returnLines(snap(trail),snap(regains),milestoneTitles(regains,rpg,inc)).some(l=>l.id==='milestones')).toBe(false);
    const newOpponent=withRivals(14,9,18,1);
    expect(returnLines(snap(regains),snap(newOpponent),milestoneTitles(newOpponent,rpg,inc))[0]?.en).toBe(`New milestone: First recorded win over ${b}`);
    expect(returnLines(legacy,snap(newOpponent),milestoneTitles(newOpponent,rpg,inc)).some(l=>l.id==='milestones')).toBe(false);
    const down=returnSnapshot('same',0,state,rpgAt(4),inc), up=returnSnapshot('same',1,state,rpgAt(20),inc);
    expect(returnLines(up,down,milestoneTitles(state,rpgAt(4),inc)).some(l=>l.id==='rank')).toBe(false);
    expect(returnLines(down,up,milestoneTitles(state,rpgAt(20),inc)).find(l=>l.id==='rank')?.en).toMatch(/^Athlete rank now:/);
  });

  it('leads the return summary with a new milestone, but never for older snapshots', () => {
    const a = STAGES.intermediate, b = STAGES.crown;
    const before = returnSnapshot('c', 0, a.state, a.rpg, a.inc), after = returnSnapshot('c', 1, b.state, b.rpg, b.inc);
    const titles = milestoneTitles(b.state, b.rpg, b.inc);
    const line = returnLines(before, after, titles)[0]!;
    expect(line.id).toBe('milestones');
    expect(line.en).toMatch(/^New milestone: .+ · \+\d+ more$/);
    const { milestones: _m, ...old } = before;
    expect(returnLines(old, after, titles).some(l => l.id === 'milestones')).toBe(false);
    expect(returnLines(before, before, titles).some(l => l.id === 'milestones')).toBe(false);
    const store = new Map<string, string>();
    const io = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
    expect(beginReturnSession(io, before)).toBeUndefined();
    expect(beginReturnSession(io, { ...after, at: 60 * 60_000 }, titles)?.lines[0]?.id).toBe('milestones');
  });

  it('renders the path and milestones on the trophy shelf in English and Russian', () => {
    const { state, inc, rpg } = STAGES.advanced;
    const en = renderToStaticMarkup(<TrophyShelf state={state} rpg={rpg} inc={inc} t={t} ru={false} />);
    expect(en).toContain('data-testid="career-path"');
    expect(en).toContain('aria-current="step"');
    expect(en).toContain('Career milestones · ');
    const ru = renderToStaticMarkup(<TrophyShelf state={state} rpg={rpg} inc={inc} t={(_e, r) => r} ru />);
    expect(ru).toContain('Вехи карьеры · получено: ');
    expect(ru).toContain('Чемпион Короны');
  });
});

describe('milestone chapters (Premium completion)', () => {
  it('reads a long career as chapters with counts and the proudest line, and records champion returns once', () => {
    const s = STAGES.thousand;
    const veteranWins = [{ club: 0, rival: 'Mia & Leo', seq: 990, matchId: '0123456789abcd' }];
    const ids = careerMilestones(s.state, s.rpg, s.inc, veteranWins).map(m => m.id);
    expect(ids).toContain('veteran-Mia & Leo');
    expect(milestoneChapter('veteran-Mia & Leo')).toBe('rivals');
    expect(milestoneChapter('crown')).toBe('titles');
    expect(milestoneChapter('series-4-epic')).toBe('collection');
    expect(milestoneChapter('peak-power-6')).toBe('athlete');
    expect(milestoneChapter('elite-styles')).toBe('arena');
    const html = renderToStaticMarkup(<TrophyShelf state={s.state} rpg={s.rpg} inc={s.inc} veteranWins={veteranWins} t={t} ru={false} />);
    for (const chapter of ['titles', 'arena', 'rivals', 'athlete', 'collection']) expect(html).toContain(`milestone-chapter-${chapter}`);
    expect(html).toContain('Veteran rivalry won: Mia &amp; Leo');
    // Every milestone still renders inside its chapter.
    for (const id of ids) expect(html).toContain(`milestone-${id.replaceAll("&", "&amp;")}`);
    // A short career keeps one plain list.
    const early = career(2, { cleared: 0, owned: 1 });
    expect(careerMilestones(early.state, rpgAt(3), early.inc).length).toBeLessThanOrEqual(8);
    const short = renderToStaticMarkup(<TrophyShelf state={early.state} rpg={rpgAt(3)} inc={early.inc} t={t} ru={false} />);
    expect(short).toContain('career-milestones');
    expect(short).not.toContain('milestone-chapter-');
  });
  it('counts complete collection sets against all that exist, only in 3.0', () => {
    const s = STAGES.thousand;
    expect(collectionBook(s.state)).toBeUndefined();
    const book = collectionBook({ ...s.state, archive: { ...s.state.archive!, incremental3V1: 1 } as never })!;
    expect(book.total).toBeGreaterThan(0);
    expect(book.done).toBe(book.total);
  });
});
