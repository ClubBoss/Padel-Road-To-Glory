import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld } from '../v10d/career';
import { type DeltaState } from '../w19/deltaEngine';
import { AthleteCareerCard, HomeCareerBrief, LegacyPaths, ResultHistoryLine } from './CareerLife';
import { resultMilestone } from './lifeModel';
import { careerRecords, careerStage, featuredRival, journeyGoals, partnerIdentity, titlePayoff } from './journeyModel';

const tEn = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;
const base = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 0, localWins: 0 });
const make = (over: Partial<DeltaState>, rivals: Record<string, { played: number; won: number }> = {}): DeltaState =>
  ({ ...base, ...over, world: { ...base.world!, rivals } } as DeltaState);
const withPartner = (s: DeltaState, played: number, wins: number, chemistry?: number): DeltaState => {
  const id = s.athlete.selectedPartnerId;
  return { ...s, athlete: { ...s.athlete,
    partnerChemistry: chemistry === undefined ? s.athlete.partnerChemistry : { ...s.athlete.partnerChemistry, [id]: chemistry },
    story: { ...s.athlete.story, pairHistory: { [id]: { played, wins, sessions: 0 } } } } } as DeltaState;
};
const fresh = make({ wins: 0, matchSeq: 0 });
const crown = (rivals: Record<string, { played: number; won: number }>, over: Partial<DeltaState> = {}) =>
  make({ cleared: 4, wins: 30, matchSeq: 40, arenaMedals: [], ...over }, rivals);

describe('career stages (meaningful evolution)', () => {
  it('names early, rising, contender, champion and legend careers from earned titles only', () => {
    expect(careerStage(fresh, false)).toMatchObject({ id: 'opening', step: 1, line: expect.stringContaining('first win') });
    expect(careerStage(make({ wins: 1, matchSeq: 1 }), false)!.line).toContain('Now the title');
    expect(careerStage(make({ cleared: 1, wins: 4, matchSeq: 6 }), false)).toMatchObject({ id: 'rising', step: 2 });
    expect(careerStage(make({ cleared: 3, wins: 10, matchSeq: 14 }), true)).toMatchObject({ id: 'contender', label: 'Претендент на корону' });
    expect(careerStage(crown({}), false)).toMatchObject({ id: 'champion', step: 4 });
    expect(careerStage(crown({}, { arenaMedals: ['glass', 'overhead', 'precision'] }), false)).toMatchObject({ id: 'legend', step: 5 });
    expect(careerStage(make({ cleared: 7 }), false)).toBeUndefined();
  });
});

describe('goals within reach (long-term motivation)', () => {
  it('leads with the nearest real step and never more than three', () => {
    const goals = journeyGoals(make({ wins: 1, matchSeq: 2, localWins: 1 }, { 'Mia & Leo': { played: 1, won: 1 }, 'Nora & Sam': { played: 1, won: 0 } }), false);
    expect(goals.length).toBeLessThanOrEqual(3);
    expect(goals[0]).toMatchObject({ kind: 'title', remaining: 1, progress: { value: 1, max: 2 } });
    const rival = goals.find(g => g.kind === 'rival')!;
    expect(rival).toMatchObject({ title: 'Answer Nora & Sam', detail: 'They lead 1–0', pick: { kind: 'ordinary', name: 'Nora & Sam' } });
    for (let i = 1; i < goals.length; i++) expect(goals[i]!.remaining).toBeGreaterThanOrEqual(goals[i - 1]!.remaining);
  });

  it('offers no action while a set is already being prepared or a tour is active', () => {
    expect(journeyGoals({ ...fresh, draft: { champion: false } } as unknown as DeltaState, false)).toEqual([]);
    expect(featuredRival({ ...fresh, tour: { active: {} } } as unknown as DeltaState)).toBeUndefined();
  });

  it('after the Crown points at the nearest rivalry rung through the existing rematch route', () => {
    const f = featuredRival(crown({ 'Bruno & Alba': { played: 6, won: 4 }, 'Santi & Clara': { played: 2, won: 0 } }))!;
    expect(f).toMatchObject({ name: 'Bruno & Alba', angle: 'rung', target: 5, pick: { kind: 'ordinary', name: 'Bruno & Alba' } });
    const goals = journeyGoals(crown({ 'Bruno & Alba': { played: 6, won: 4 } }), true);
    expect(goals.find(g => g.kind === 'rival')!.title).toBe('5 побед над Bruno & Alba');
    expect(goals.some(g => g.kind === 'title')).toBe(false);
  });

  it('prefers a pair that has your number, then a tie, then a first meeting, then a lead', () => {
    const at = (rivals: Record<string, { played: number; won: number }>) => featuredRival(make({ wins: 1, matchSeq: 3, localWins: 1 }, rivals))!;
    expect(at({ 'Mia & Leo': { played: 2, won: 2 }, 'Nora & Sam': { played: 2, won: 0 } })).toMatchObject({ name: 'Nora & Sam', angle: 'answer' });
    expect(at({ 'Mia & Leo': { played: 2, won: 1 }, 'Nora & Sam': { played: 1, won: 1 } })).toMatchObject({ name: 'Mia & Leo', angle: 'decider' });
    expect(at({ 'Mia & Leo': { played: 1, won: 1 } })).toMatchObject({ name: 'Nora & Sam', angle: 'first' });
    expect(at({ 'Mia & Leo': { played: 3, won: 3 }, 'Nora & Sam': { played: 3, won: 2 } })).toMatchObject({ name: 'Nora & Sam', angle: 'defend' });
  });
});

describe('partner identity', () => {
  it('reads the teammate, duo rank and next rank from existing partner growth', () => {
    const p = partnerIdentity(withPartner(fresh, 3, 1, 60), false)!;
    expect(p).toMatchObject({ nickname: expect.any(String), rank: 1, rankLabel: 'Synced pair', played: 3, wins: 1 });
    expect(p.next).toMatchObject({ label: 'Trusted duo', needPlayed: 5, needWins: 2, needChemistry: 68 });
    expect(partnerIdentity(withPartner(fresh, 3, 1, 60), true)!.rankLabel).toBe('Сыгранная пара');
    const goal = journeyGoals(withPartner(make({ cleared: 1, wins: 5, matchSeq: 8 }), 3, 1, 60), false).find(g => g.kind === 'partner');
    expect(goal).toMatchObject({ title: expect.stringMatching(/^Trusted duo with /), progress: { value: 1, max: 2 } });
  });
});

describe('narrative payoff and records', () => {
  it('pays off earlier title-set defeats and says how a lost title set reopens', () => {
    const won = make({ cleared: 1, wins: 4, matchSeq: 6 }, { 'Inez & Dani': { played: 3, won: 1 } });
    expect(titlePayoff(won, 'Inez & Dani', true, true, false)).toMatchObject({ kind: 'title-answer', text: expect.stringContaining('won 2 title sets before') });
    expect(titlePayoff(make({ cleared: 1, wins: 2, matchSeq: 2 }, { 'Inez & Dani': { played: 1, won: 1 } }), 'Inez & Dani', true, true, false)).toBeUndefined();
    expect(titlePayoff(crown({ 'Helena & Marco': { played: 1, won: 1 } }), 'Helena & Marco', true, true, false)!.kind).toBe('crown');
    const lost = titlePayoff(make({ wins: 2, matchSeq: 3, localWins: 0 }, { 'Inez & Dani': { played: 1, won: 0 } }), 'Inez & Dani', false, false, true)!;
    expect(lost).toMatchObject({ kind: 'title-reopen' });
    expect(lost.text).toContain('0/2');
    expect(titlePayoff(make({ wins: 2, matchSeq: 3 }), 'Mia & Leo', true, false, false)).toBeUndefined();
  });

  it('marks a cosmetic rivalry rung only on the exact winning set', () => {
    const s = crown({ 'Bruno & Alba': { played: 5, won: 3 } }, { wins: 31 });
    expect(resultMilestone(s, true, false, 'Bruno & Alba')).toBe('Rivalry rung: 3 wins over Bruno & Alba');
    expect(resultMilestone(s, true, true, 'Bruno & Alba')).toBe('Ступень соперничества: 3 победы над Bruno & Alba');
    expect(resultMilestone(s, false, false, 'Bruno & Alba')).toBeUndefined();
    expect(resultMilestone(crown({ 'Bruno & Alba': { played: 5, won: 4 } }, { wins: 31 }), true, false, 'Bruno & Alba')).toBeUndefined();
  });

  it('keeps personal records from recorded sets in reached clubs', () => {
    const r = careerRecords(make({ cleared: 1, wins: 5, matchSeq: 9 }, {
      'Mia & Leo': { played: 4, won: 3 }, 'Nora & Sam': { played: 2, won: 1 }, 'Inez & Dani': { played: 2, won: 1 }, 'Lina & Hugo': { played: 1, won: 0 },
    }))!;
    expect(r).toMatchObject({ beaten: 3, met: 4, total: 6, sweeps: 1, longest: { name: 'Mia & Leo', played: 4 } });
  });
});

describe('render (EN/RU, static)', () => {
  it('shows stage, goals with Prepare only when a live set exists, partner identity and records', () => {
    const s = withPartner(make({ wins: 1, matchSeq: 2, localWins: 1 }, { 'Nora & Sam': { played: 2, won: 0 } }), 2, 1, 58);
    const card = renderToStaticMarkup(<AthleteCareerCard state={s} name="Alex" ru={false} t={tEn} onPrepare={() => {}} />);
    expect(card).toContain('data-testid="lc-stage"');
    expect(card).toContain('data-testid="lc-goal-rival"');
    expect(card).toContain('data-testid="lc-goal-prepare-rival"');
    expect(card).toContain('lc-nick');
    expect(card).toContain('data-testid="lc-records"');
    const off = renderToStaticMarkup(<AthleteCareerCard state={s} name="Alex" ru={false} t={tEn} onPrepare={() => {}} disabled />);
    expect(off).not.toContain('lc-goal-prepare');
    const ru = renderToStaticMarkup(<AthleteCareerCard state={s} name="Алекс" ru t={tRu} />);
    expect(ru).toContain('Ближайшие цели');
    expect(ru).toContain('Начало карьеры');
  });

  it('keeps Home to one journal button and one next-goal line', () => {
    const s = make({ wins: 1, matchSeq: 3, localWins: 1 }, { 'Mia & Leo': { played: 3, won: 1 } });
    const home = renderToStaticMarkup(<HomeCareerBrief state={s} ru={false} onOpen={() => {}} />);
    expect(home.match(/<button /g)).toHaveLength(1);
    expect(home).toContain('data-testid="lc-home-goal"');
    expect(home).not.toContain('lc-home-rivalry');
    expect(renderToStaticMarkup(<HomeCareerBrief state={fresh} ru={false} onOpen={() => {}} />)).not.toContain('lc-home-goal');
    // After a lost title set, Home names the champions to answer (Play alone says only "title set").
    const lostTitle = make({ wins: 2, matchSeq: 3, localWins: 2 }, { 'Mia & Leo': { played: 1, won: 1 }, 'Nora & Sam': { played: 1, won: 1 }, 'Inez & Dani': { played: 1, won: 0 } });
    const answer = renderToStaticMarkup(<HomeCareerBrief state={lostTitle} ru={false} onOpen={() => {}} />);
    expect(answer).toContain('Answer Inez &amp; Dani in the title set');
    // With the title set open and no loss to answer, Home does not point past it at a lead to defend.
    const open = make({ wins: 2, matchSeq: 2, localWins: 2 }, { 'Mia & Leo': { played: 1, won: 1 }, 'Nora & Sam': { played: 1, won: 1 } });
    const openHome = renderToStaticMarkup(<HomeCareerBrief state={open} ru={false} onOpen={() => {}} />);
    expect(openHome).not.toContain('Defend your lead');
  });

  it('renders the title payoff and rivalry rung dots', () => {
    const won = make({ cleared: 1, wins: 4, matchSeq: 6 }, { 'Inez & Dani': { played: 3, won: 1 } });
    const line = renderToStaticMarkup(<ResultHistoryLine state={won} rival="Inez & Dani" won titleWon ru={false} />);
    expect(line).toContain('data-testid="lc-result-payoff"');
    expect(line).toContain('data-testid="lc-result-status"');
    expect(line).not.toContain('First win over them');
    expect(line).not.toContain('lc-result-next');
    const ordinary = renderToStaticMarkup(<ResultHistoryLine state={make({ wins: 2, matchSeq: 3, localWins: 1 }, { 'Mia & Leo': { played: 2, won: 1 } })} rival="Mia & Leo" won ru />);
    expect(ordinary).toContain('data-testid="lc-result-next"');
    expect(ordinary).toContain('Дальше');
    const legacy = renderToStaticMarkup(<LegacyPaths state={crown({ 'Bruno & Alba': { played: 6, won: 3 } })} ru={false} t={tEn} />);
    expect(legacy).toContain('lc-legacy-rungs-Bruno &amp; Alba');
    expect(legacy).not.toContain('lc-legacy-rungs-Santi');
  });
});
