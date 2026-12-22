import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_MODELS } from '../bplus/archive';
import { freshRpg, LONG_ATHLETE_THRESHOLDS, type RpgState } from '../../lib/legacies/progression';
import { freshInc, INC_VERSION_V2, type IncState } from '../incrementalV02/state';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { careerMilestones, careerPath } from './careerMilestones';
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

  it('names rivalries led and long rivalries cracked from recorded sets only', () => {
    const { state, inc } = STAGES.intermediate;
    const rivals = { [FRONTIERS[0]!.champion.name]: { played: 13, won: 1 }, [FRONTIERS[0]!.ordinaryRivals[0]!.name]: { played: 6, won: 4 },
      [FRONTIERS[0]!.ordinaryRivals[1]!.name]: { played: 2, won: 2 } };
    const list = careerMilestones({ ...state, world: { ...state.world!, rivals } }, rpgAt(10), inc);
    expect(list.find(m => m.id === `crack-${FRONTIERS[0]!.champion.name}`)?.detail?.[0]).toBe('1 won in 13 sets against them');
    expect(list.find(m => m.id === `lead-${FRONTIERS[0]!.ordinaryRivals[0]!.name}`)?.detail?.[0]).toBe(`4–2 in recorded sets · Municipal Club`);
    expect(list.some(m => m.id === `lead-${FRONTIERS[0]!.ordinaryRivals[1]!.name}`)).toBe(false);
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
