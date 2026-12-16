import { describe, expect, it } from 'vitest';
import { creditTraining, freshRpg } from '../../lib/legacies/progression';
import { advanceCandidate } from '../liveSettlement/candidateCareer';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { completedEarthDrill } from './drillProgress';

const delta = createArchiveCareer(1000, 'sport-stable');
const optional = freshRpg();
const rpg = creditTraining(optional, { id: 'previous', axis: 'endurance', effort: 15 });
const id = 'career:earth:71';
const before = { rpg, sessionId: id };
const completed = { rpg: creditTraining(rpg, { id, axis: 'endurance', effort: 19 }) };
describe('Earth drill receipt', () => {
  it('reads only actual effort and the separate Endurance training rank change', () => {
    expect(completedEarthDrill(delta, delta, before, completed))
      .toEqual({ axis: 'endurance', effort: 19, gain: 1 });
    expect(completedEarthDrill(delta, delta, { rpg: optional, sessionId: id },
      { rpg: creditTraining(optional, { id, axis: 'endurance', effort: 15 }) }))
      .toEqual({ axis: 'endurance', effort: 15, gain: 0 });
  });
  it('tracks the existing timer settlement once without adding any claim or write', () => {
    const started = { ...wrapCandidate(delta), rpg, earth: { id, remaining: 1000 } };
    const waiting = advanceCandidate(started, delta.clockMs + 500);
    expect(completedEarthDrill(started.delta, waiting.delta, before, { rpg: waiting.rpg!, sessionId: waiting.earth?.id })).toBeUndefined();
    const settled = advanceCandidate(waiting, delta.clockMs + 1100);
    expect(completedEarthDrill(waiting.delta, settled.delta, before, { rpg: settled.rpg! }))
      .toEqual({ axis: 'endurance', effort: 15, gain: 1 });
    const reloaded = advanceCandidate(settled, delta.clockMs + 2100);
    expect(reloaded.rpg?.claimedTraining).toEqual(['previous', id]);
    expect(completedEarthDrill(settled.delta, reloaded.delta, { rpg: settled.rpg! }, { rpg: reloaded.rpg! })).toBeUndefined();
  });
  it('rejects cancellation, another claim, a stale duplicate, a replacement and a different career or set', () => {
    const draft = { ...delta, draft: {} as NonNullable<typeof delta.draft> };
    expect(completedEarthDrill(delta, delta, before, { rpg })).toBeUndefined();
    expect(completedEarthDrill(delta, delta, before,
      { rpg: creditTraining(rpg, { id: 'other', axis: 'endurance', effort: 19 }) })).toBeUndefined();
    expect(completedEarthDrill(delta, delta, before,
      { rpg: creditTraining(completed.rpg, { id: 'other', axis: 'endurance', effort: 5 }) })).toBeUndefined();
    expect(completedEarthDrill(delta, delta, before, { ...completed, sessionId: 'replacement' })).toBeUndefined();
    expect(completedEarthDrill(delta, delta, { ...completed, sessionId: id }, completed)).toBeUndefined();
    expect(completedEarthDrill(delta, createArchiveCareer(1001, 'sport-stable'), before, completed)).toBeUndefined();
    expect(completedEarthDrill(delta, { ...delta, matchSeq: 1 }, before, completed)).toBeUndefined();
    expect(completedEarthDrill(draft, delta, before, completed)).toBeUndefined();
  });
});
