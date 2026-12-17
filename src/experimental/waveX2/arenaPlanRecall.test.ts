import { describe, expect, it } from 'vitest';
import { arenaPlanRecall, type ArenaPlanRecallContext } from './arenaPlanRecall';

const bruno: ArenaPlanRecallContext = {
  seed: '10:delta:23', winner: 'opponent_pair', plan: 'balanced',
  opponentName: 'Bruno & Alba', partnerName: 'Sofia Navarro',
};
describe('Arena Matchday plan recall', () => {
  it('recalls an actual previous plan only for the same pair and partner', () => {
    expect(arenaPlanRecall(bruno, '10:delta:23', 'Bruno & Alba', 'Sofia Navarro')).toBe('balanced');
    expect(arenaPlanRecall(bruno, '10:delta:23', 'Santi & Clara', 'Sofia Navarro')).toBeUndefined();
    expect(arenaPlanRecall(bruno, '10:delta:23', 'Bruno & Alba', 'Lucas')).toBeUndefined();
  });
  it('refuses a different match sequence or a win', () => {
    expect(arenaPlanRecall(bruno, '10:delta:24', 'Bruno & Alba', 'Sofia Navarro')).toBeUndefined();
    expect(arenaPlanRecall({...bruno, winner:'player_pair'}, '10:delta:23', 'Bruno & Alba', 'Sofia Navarro')).toBeUndefined();
  });
});
