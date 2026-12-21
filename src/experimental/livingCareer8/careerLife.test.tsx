import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld } from '../v10d/career';
import { type DeltaState } from '../w19/deltaEngine';
import { careerResultReaction } from '../waveX2/careerResultReaction';
import { AthleteCareerCard, LegacyPaths, HomeCareerBrief, ResultHistoryLine } from './CareerLife';
import {
  athleteStatus, careerLifeEnabled, careerMilestones, legacyPaths, openingHook, partnerLine,
  REACTION_ALIASES, resultHistory, resultMilestone, rivalSignatures,
} from './lifeModel';

const tEn = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;
const base = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 0, localWins: 0 });
const make = (over: Partial<DeltaState>, rivals: Record<string, { played: number; won: number }> = {}): DeltaState =>
  ({ ...base, ...over, world: { ...base.world!, rivals } } as DeltaState);
const fresh = make({ wins: 0, matchSeq: 0 });

describe('career8 flag', () => {
  it('is off by default, requires all markers exactly once, and never activates off local playtest', () => {
    const enabled = (search: string, hostname = '127.0.0.1', pathname = '/playtest') =>
      careerLifeEnabled({ search, hostname, pathname });
    const preset = '?world7=1&career8=1&closedAlpha1=1';
    for (const q of ['', '?career8=1', '?world7=1', '?world7=1&career8=1', '?closedAlpha1=1', preset + '&career8=1']) {
      expect(enabled(q)).toBe(false);
    }
    expect(enabled(preset)).toBe(true);
    expect(enabled(preset, 'localhost')).toBe(true);
    expect(enabled(preset, 'padel.test')).toBe(false);
    expect(enabled(preset, 'localhost', '/career')).toBe(false);
  });
});

describe('athlete status (R47/R32)', () => {
  it('names only earned honours and the next real one', () => {
    expect(athleteStatus(fresh, false)).toMatchObject({ id: 'newcomer', next: { title: 'First win' } });
    const member = athleteStatus(make({ wins: 1, matchSeq: 1, localWins: 1 }), false)!;
    expect(member.id).toBe('member');
    expect(member.title).toBe('Club member · Municipal Club');
    expect(member.next!.title).toBe('Municipal Club title');
    expect(member.next!.progress).toEqual({ value: 1, max: 2 });
    const champ = athleteStatus(make({ wins: 4, matchSeq: 5, cleared: 1, localWins: 0 }), true)!;
    expect(champ).toMatchObject({ id: 'champion' });
    expect(champ.title).toContain('Чемпион');
    const crown = athleteStatus(make({ wins: 14, matchSeq: 16, cleared: 4, arenaMedals: [] }), false)!;
    expect(crown.id).toBe('crown');
    expect(crown.title).toMatch(/title holder$/);
    const legend = athleteStatus(make({ wins: 20, matchSeq: 22, cleared: 4, arenaMedals: ['glass', 'overhead', 'precision'] }), false)!;
    expect(legend).toMatchObject({ id: 'legend', next: { title: '25 career sets', progress: { value: 22, max: 25 } } });
  });

  it('rejects malformed progress instead of guessing', () => {
    expect(athleteStatus(make({ cleared: 9 }), false)).toBeUndefined();
    expect(athleteStatus(make({ cleared: -1 }), false)).toBeUndefined();
  });
});

describe('people around the athlete (R42/R44/R45)', () => {
  it('reads best and toughest recorded rivalries from reached clubs only', () => {
    const s = make({ wins: 4, matchSeq: 9, cleared: 1 }, {
      'Mia & Leo': { played: 3, won: 3 }, 'Nora & Sam': { played: 4, won: 1 }, 'Lina & Hugo': { played: 2, won: 1 },
      'Bruno & Alba': { played: 5, won: 0 },
    });
    const { best, toughest } = rivalSignatures(s);
    expect(best).toMatchObject({ name: 'Mia & Leo', record: { won: 3, lost: 0 } });
    expect(toughest).toMatchObject({ name: 'Nora & Sam', record: { won: 1, lost: 3 } });
  });

  it('shows the selected partner with only valid shared history', () => {
    const id = base.athlete.selectedPartnerId;
    const p = partnerLine({ ...fresh, athlete: { ...fresh.athlete, story: { ...fresh.athlete.story, pairHistory: { [id]: { played: 6, wins: 4, sessions: 0 } } } } } as DeltaState);
    expect(p).toMatchObject({ played: 6, wins: 4 });
    const bad = partnerLine({ ...fresh, athlete: { ...fresh.athlete, story: { ...fresh.athlete.story, pairHistory: { [id]: { played: 1, wins: 5, sessions: 0 } } } } } as DeltaState);
    expect(bad).toMatchObject({ played: 0, wins: 0 });
  });
});

describe('result history (R45/R46)', () => {
  const at = (rec: { played: number; won: number }, over: Partial<DeltaState> = {}) => make({ wins: 3, matchSeq: 7, ...over }, { 'Nora & Sam': rec });
  it('reacts to what this set changed in the recorded head-to-head', () => {
    expect(resultHistory(at({ played: 1, won: 1 }), 'Nora & Sam', true, false)!.kind).toBe('first');
    expect(resultHistory(at({ played: 3, won: 1 }), 'Nora & Sam', true, false)).toMatchObject({ kind: 'breakthrough', text: 'First win over them after 2 losses.' });
    expect(resultHistory(at({ played: 3, won: 1 }), 'Nora & Sam', true, true)!.text).toBe('Первая победа над ними после 2 поражений.');
    expect(resultHistory(at({ played: 3, won: 2 }), 'Nora & Sam', true, false)!.kind).toBe('lead');
    expect(resultHistory(at({ played: 4, won: 2 }), 'Nora & Sam', false, false)!.kind).toBe('level');
    expect(resultHistory(at({ played: 3, won: 1 }), 'Nora & Sam', false, false)!.kind).toBe('trail');
    expect(resultHistory(at({ played: 3, won: 3 }), 'Nora & Sam', true, false)!.kind).toBe('streak');
    expect(resultHistory(at({ played: 2, won: 0 }), 'Nora & Sam', false, false)!.kind).toBe('nemesis');
    expect(resultHistory(at({ played: 7, won: 5 }), 'Nora & Sam', true, false)!.kind).toBe('record');
  });

  it('never contradicts the settled result or invents a record', () => {
    expect(resultHistory(at({ played: 2, won: 0 }), 'Nora & Sam', true, false)).toBeUndefined();
    expect(resultHistory(at({ played: 2, won: 2 }), 'Nora & Sam', false, false)).toBeUndefined();
    expect(resultHistory(at({ played: 2, won: 1 }), 'Mia & Leo', true, false)).toBeUndefined();
  });

  it('marks a career rung only on the exact set that reached it', () => {
    expect(resultMilestone(make({ wins: 5, matchSeq: 8 }), true, false)).toBe('Career win 5');
    expect(resultMilestone(make({ wins: 5, matchSeq: 8 }), false, false)).toBeUndefined();
    expect(resultMilestone(make({ wins: 4, matchSeq: 10 }), false, false)).toBe('Career set 10');
    expect(resultMilestone(make({ wins: 4, matchSeq: 11 }), true, false)).toBeUndefined();
    const id = base.athlete.selectedPartnerId;
    const withPartner = (played: number) => ({ ...make({ wins: 4, matchSeq: 17 }), athlete: { ...base.athlete,
      story: { ...base.athlete.story, pairHistory: { [id]: { played, wins: 4, sessions: 0 } } } } }) as DeltaState;
    expect(resultMilestone(withPartner(15), false, false)).toMatch(/^15 sets with /);
    expect(resultMilestone(withPartner(16), false, false)).toBeUndefined();
  });

  it('fixes the Masters quote lookup without touching other pairs', () => {
    const key = REACTION_ALIASES['Valeria & Tomas'];
    expect(careerResultReaction({ won: true, rival: 'Valeria & Tomas', t: tEn })).toBeUndefined();
    expect(careerResultReaction({ won: true, rival: key!, t: tEn })!.kind).toBe('rival');
    expect(REACTION_ALIASES['Mia & Leo']).toBeUndefined();
  });
});

describe('long-term career (R30/R49)', () => {
  it('counts career rungs for hundreds of sets without rewards', () => {
    const m = careerMilestones(make({ wins: 120, matchSeq: 260 }), false);
    expect(m[0]).toMatchObject({ id: 'sets', value: 260, target: 500, reached: 5 });
    expect(m[1]).toMatchObject({ id: 'wins', value: 120, target: 250, reached: 5 });
    const done = careerMilestones(make({ wins: 600, matchSeq: 1200 }), false);
    expect(done.every(x => x.target === undefined)).toBe(true);
  });

  it('opens two legacy paths only after the Crown, on the same athlete', () => {
    expect(legacyPaths(make({ cleared: 3 }), false)).toBeUndefined();
    const s = make({ cleared: 4, wins: 30, matchSeq: 40 }, { 'Bruno & Alba': { played: 6, won: 3 } });
    const view = legacyPaths(s, false)!;
    expect(view.rivals.map(r => r.name)).toEqual(['Bruno & Alba', 'Santi & Clara', 'Helena & Marco']);
    expect(view.rivals[0]).toMatchObject({ target: 5, record: { won: 3, lost: 3 } });
    expect(view.rivals[1]).toMatchObject({ target: 1 });
    expect(view.milestones[0]).toMatchObject({ target: 50 });
  });
});

describe('opening hook (R40)', () => {
  it('uses the approved first chapter only before the first set', () => {
    expect(openingHook(fresh, false)!.line).toContain('blank final score');
    expect(openingHook(make({ matchSeq: 1, wins: 0 }), false)).toBeUndefined();
    expect(openingHook({ ...fresh, draft: { champion: false } } as unknown as DeltaState, false)).toBeUndefined();
  });
});

describe('render (EN/RU, static)', () => {
  it('renders the athlete card, legacy, result line and pin with stable ids', () => {
    const crown = make({ cleared: 4, wins: 30, matchSeq: 40 }, { 'Bruno & Alba': { played: 6, won: 3 }, 'Mia & Leo': { played: 2, won: 2 } });
    const card = renderToStaticMarkup(<AthleteCareerCard state={crown} name="Alex" ru={false} t={tEn} />);
    expect(card).toContain('data-testid="lc-athlete"');
    expect(card).toContain('Alex');
    expect(card).toContain('data-testid="lc-best"');
    const ru = renderToStaticMarkup(<AthleteCareerCard state={crown} name="Алекс" ru t={tRu} />);
    expect(ru).toContain('Ваш спортсмен');
    const legacy = renderToStaticMarkup(<LegacyPaths state={crown} ru={false} t={tEn} canPrepare={n => n === 'Bruno & Alba'} onPrepare={() => {}} />);
    expect(legacy).toContain('data-testid="lc-legacy-prepare-Bruno &amp; Alba"');
    expect(legacy).not.toContain('lc-legacy-prepare-Santi');
    expect(legacy).not.toContain('lc-legacy-prepare-Helena');
    const off = renderToStaticMarkup(<LegacyPaths state={crown} ru={false} t={tEn} disabled canPrepare={() => true} onPrepare={() => {}} />);
    expect(off).not.toContain('lc-legacy-prepare');
    expect(renderToStaticMarkup(<LegacyPaths state={make({ cleared: 2 })} ru={false} t={tEn} />)).toBe('');
    const line = renderToStaticMarkup(<ResultHistoryLine state={make({ wins: 5, matchSeq: 8 }, { 'Mia & Leo': { played: 3, won: 1 } })} rival="Mia & Leo" won ru={false} />);
    expect(line).toContain('data-kind="breakthrough"');
    expect(line).toContain('Career win 5');
    const title = renderToStaticMarkup(<ResultHistoryLine state={make({ wins: 3, matchSeq: 4, cleared: 1 }, { 'Inez & Dani': { played: 2, won: 1 } })} rival="Inez & Dani" won titleWon ru={false} />);
    expect(title).toContain('data-testid="lc-result-status"');
    expect(title).toContain('Municipal Club champion');
    // A title won after an earlier title-set defeat says so as the payoff, in place of the bare breakthrough line.
    expect(title).toContain('data-kind="title-answer"');
    const lost = renderToStaticMarkup(<ResultHistoryLine state={make({ wins: 2, matchSeq: 4 }, { 'Inez & Dani': { played: 2, won: 0 } })} rival="Inez & Dani" won={false} titleWon ru={false} />);
    expect(lost).not.toContain('lc-result-status');
  });

  it('shows one optional Home journal link with the newest earned chapter and cosmetic rivalry only', () => {
    const render = (state: DeltaState, ru = false, seen = 0) =>
      renderToStaticMarkup(<HomeCareerBrief state={state} ru={ru} seen={seen} onOpen={() => {}} />);
    const opening = render(fresh);
    expect(opening).toContain('lc-opening-pin');
    expect(opening).toContain('The empty square');
    expect(opening).not.toContain('lc-home-status');
    expect(opening).not.toContain('lc-home-rivalry');
    const progressed = make({ wins: 1, matchSeq: 3, localWins: 1 }, { 'Mia & Leo': { played: 3, won: 1 } });
    const active = render(progressed);
    expect(active.match(/<button /g)).toHaveLength(1);
    expect(active).toContain('lc-continue-pin');
    expect(active).not.toContain('The empty square');
    expect(active).toContain('lc-home-status');
    expect(active).toContain('Club member');
    // The nearest reachable goal replaces the bare head-to-head line (journey wave).
    expect(active).toContain('lc-home-goal');
    expect(active).toContain('Answer Mia &amp; Leo');
    expect(active).not.toContain('lc-home-rivalry');
    expect(render(progressed, true, 2)).toContain('Дневник');
    expect(render(make({wins:1, matchSeq:1}, {'Mia & Leo': {played:1, won:1}}))).not.toContain('lc-home-rivalry');
  });
});
