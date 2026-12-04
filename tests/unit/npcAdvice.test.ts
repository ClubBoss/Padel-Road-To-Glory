import { describe, expect, it } from 'vitest';
import { createInitialAthleteState, startActivity, processClockTick, selectPartner } from '../../src/core/engine';
import { coachAdvice, relationshipLabel } from '../../src/core/world/npcAdvice';
describe('Contextual people', () => {
  it('advice reflects readiness and partner relationship is derived', () => {
    const s = createInitialAthleteState('cafe_runner', 1000);
    expect(coachAdvice({...s, readiness: {...s.readiness, energy: 10}}).action).toBe('rest_bed_recovery');
    expect(relationshipLabel({...s, partnerChemistry: {partner_mateo: 90}}, 'partner_mateo')).toBe('Trusted teammate');
  });
  it('credits the actual partner at start even if selection changes before settlement', () => {
    const s = {...createInitialAthleteState('cafe_runner', 1000), careerStarted: true, reputation: 1, selectedPartnerId: 'partner_mateo'};
    const started = startActivity(s, 'train_partner_session', 1000);
    expect(started.error).toBeUndefined();
    const swapped = selectPartner(started.state, 'partner_sofia').state;
    const done = processClockTick(swapped, 21000);
    expect(done.partnerChemistry.partner_mateo).toBe((s.partnerChemistry.partner_mateo ?? 42) + 5);
    expect(done.partnerChemistry.partner_sofia).toBe(swapped.partnerChemistry.partner_sofia);
  });
});
