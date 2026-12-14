import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram, toggleHomeProgram } from '../v10c/development';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { livingHomeState } from './livingHomeModel';

const fresh = createArchiveCareer(1800000000000, 'sport-stable');
const receipt = { rival: 'Mia & Leo', scoreLabel: '4–2', won: true };

describe('Living Home committed cues', () => {
  it('never displays an old result to a fresh player or during a prepared match', () => {
    expect(livingHomeState(fresh, receipt)).toEqual({ equipped: 0, titles: 0, training: undefined, recentSet: undefined });
    const returning = { ...fresh, matchSeq: 5, titles: 1 };
    expect(livingHomeState(returning).recentSet).toBeUndefined();
    expect(livingHomeState(returning, receipt)).toMatchObject({ recentSet: receipt, titles: 1 });
    const prepared = prepareDeltaMatch(returning, false, 'balanced');
    expect(prepared.draft).toBeTruthy();
    expect(livingHomeState(prepared, receipt).recentSet).toBeUndefined();
  });

  it('counts only equipped owned models, not inventory or starter placeholders', () => {
    const a = fresh.archive!;
    const owned = { ...fresh, archive: { ...a, owned: ['1:jersey:common'] as typeof a.owned } };
    expect(livingHomeState(owned).equipped).toBe(0);
    const equipped = { ...owned, archive: { ...owned.archive,
      equipped: { jersey: '1:jersey:common', racket: '1:racket:common' } as typeof a.equipped } };
    expect(livingHomeState(equipped).equipped).toBe(1);
  });

  it('distinguishes active, explicitly paused, and match-held training', () => {
    const active = startHomeProgram(fresh, 'power');
    expect(livingHomeState(active).training).toBe('active');
    expect(livingHomeState(toggleHomeProgram(active)).training).toBe('paused');
    expect(livingHomeState(prepareDeltaMatch(active, false, 'balanced')).training).toBe('paused');
  });
});
