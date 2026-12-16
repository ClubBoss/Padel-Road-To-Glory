import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import { wrapCandidate, type CandidateSave } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { eligibleForCup, cupEntryBlock } from './legaciesCup';
import { CupEntryBlocked } from './CupEntryBlocked';

const fresh = wrapCandidate(createArchiveCareer(1797000000000, 'sport-stable'));
// Presentation and eligibility fixtures only; not actually earned careers or played Cup results.
const crown: CandidateSave = { ...fresh, rpg: freshRpg(),
  delta: { ...fresh.delta, cleared: 4, titles: 4, sportResearch: 'durable-arena' } };
const ru = (_: string, copy: string) => copy;
const en = (copy: string) => copy;

describe('Legacies Exhibition entry, exact existing authority', () => {
  it('preserves eligibility and explains only the actual unsatisfied game condition', () => {
    const held = { ...crown, delta: { ...crown.delta, draft: {} as NonNullable<typeof crown.delta.draft> } };
    const paused = { ...crown, interrupted: { checkpoint: { slot: 'fixture', setupDigest: 'fixture', attempts: [] } } };
    const finished = { ...paused, interrupted: { ...paused.interrupted,
      finished: {} as NonNullable<NonNullable<CandidateSave['interrupted']>['finished']> } };
    const tour: CandidateSave = { ...crown, delta: { ...crown.delta, tour: { completed: { mastery: 0, styles: 0 },
      active: { format: 'styles', rounds: [] } } } };
    const unverified = { ...crown, rpg: undefined };
    const checks = [[crown, undefined], [fresh, 'club-road'], [held, 'career-set'], [paused, 'career-set'],
      [finished, 'career-result'], [tour, 'arena-tour'], [unverified, 'unverified']] as const;
    for (const [save, reason] of checks) {
      const before = JSON.stringify(save);
      expect(cupEntryBlock(save, true)).toBe(reason);
      expect(eligibleForCup(save, true)).toBe(reason === undefined);
      expect(JSON.stringify(save)).toBe(before);
    }
    expect(eligibleForCup(unverified, false)).toBe(true); // existing legacy closure-off behaviour
  });

  it('does not claim a new Cup link, automatic completion or expose the post-Crown note before scope', () => {
    const card = (reason: Parameters<typeof CupEntryBlocked>[0]['reason'], t: Parameters<typeof CupEntryBlocked>[0]['t'] = en) =>
      renderToStaticMarkup(<CupEntryBlocked reason={reason} t={t} />);
    expect(card('club-road')).toBe('');
    expect(card(undefined)).toBe('');
    expect(card('career-set')).toContain('Resolve your saved career set before entering.');
    expect(card('career-result')).toContain('Recover your saved career result before entering.');
    expect(card('arena-tour', ru)).toContain('Сначала завершите текущий тур Арены.');
    expect(card('unverified')).toContain('This career’s Cup entry could not be verified.');
    for (const reason of ['career-set', 'career-result', 'arena-tour', 'unverified'] as const) {
      expect(card(reason)).not.toMatch(/<a\b|<button\b|href=|Cup ready/);
    }
  });
});
