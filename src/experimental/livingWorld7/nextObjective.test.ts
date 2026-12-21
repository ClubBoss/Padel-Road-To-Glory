import { describe, expect, it } from 'vitest';
import { nextObjective, type ObjectiveCandidate } from './nextObjective';

const c = (kind: ObjectiveCandidate['kind'], act = true): ObjectiveCandidate =>
  ({ id: kind, kind, title: kind, detail: '', label: '', ...(act ? { act: () => undefined } : {}) });

describe('post-Crown next objective', () => {
  it('picks the first actionable existing goal by fixed order and never invents one', () => {
    expect(nextObjective([])).toBeUndefined();
    expect(nextObjective([undefined, c('mastery', false)])).toBeUndefined();
    expect(nextObjective([c('tour'), c('collection'), c('athlete')])?.kind).toBe('athlete');
    expect(nextObjective([c('athlete'), c('rival'), c('mastery', false)])?.kind).toBe('rival');
    expect(nextObjective([c('cup'), c('mastery')])?.kind).toBe('mastery');
    // The player's own prepared set leads; an unactionable one never does.
    expect(nextObjective([c('mastery'), c('prepared')])?.kind).toBe('prepared');
    expect(nextObjective([c('mastery'), c('prepared', false)])?.kind).toBe('mastery');
    expect(nextObjective([c('collection'), c('title-gear')])?.kind).toBe('title-gear');
    expect(nextObjective([c('title-gear'), c('athlete')])?.kind).toBe('athlete');
    expect(nextObjective([c('title-gear', false), c('collection')])?.kind).toBe('collection');
  });
});
