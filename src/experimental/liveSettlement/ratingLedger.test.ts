import { describe, expect, it } from 'vitest';
import { freshRating, recordRatedMatch, validRating, type RatingEvidence } from './ratingLedger';

const evidence: RatingEvidence = {
  career: '123', matchSeq: 2, earnedSets: ['quick:1', 'real-court-id'], wins: '11',
  closed: { cup: [], league: [] }, crownLost: {}, arenas: [], formats: [], checkpoint: false,
};

describe('rating ledger classification', () => {
  it('allows the canonical record to be absent, but rejects an extraneous rating row for it', () => {
    const blank = freshRating(evidence.career);
    const genuine = { seq: 2, kind: 'club' as const, rival: 'Pair', matchId: 'real-court-id', won: true };
    const canonical = { ...genuine, seq: 1, matchId: 'quick:1' };
    expect(validRating(recordRatedMatch(blank, genuine), evidence)).toBe(true);
    expect(validRating(recordRatedMatch(recordRatedMatch(blank, canonical), genuine), evidence)).toBe(false);
  });
});
