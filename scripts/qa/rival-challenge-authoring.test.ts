import { describe, expect, it } from 'vitest';
import { buildRivalAuthoringReview, listAuthorableRivals } from './rival-challenge-authoring';

const three = [
  { id: 'club-serve-side', rivalName: 'Mia & Leo', context: 'deuce-receive',
    question: 'Which player takes deuce?', ordinaryFallback: 'Keep the usual receiver.' },
  { id: 'glass-depth', rivalName: 'Nora & Sam', context: 'post-glass',
    question: 'When is waiting for glass useful?', ordinaryFallback: 'Take a legal direct ball when it is comfortable.' },
  { id: 'pressure-receive', rivalName: 'Lina & Hugo', context: 'deuce-receive',
    question: 'Who starts the reply against net pressure?', ordinaryFallback: 'Receive with the normal pair assignment.' },
];
const document = (challenges: unknown[]) => ({ version: 1, challenges });
const archive = { matchId: 'opaque-test-fixture-id', rivalName: 'Mia & Leo', file: 'fixture.json', sha256: 'a'.repeat(64),
  scenarios: ['deuce-receive'] };
const manifest = { archives: [archive] };

describe('local ordinary rival/challenge authoring', () => {
  it('resolves three styles and ordered profiles through existing catalog data', () => {
    const report = buildRivalAuthoringReview(document(three));
    expect(report.cards.map(c => [c.style, c.profileSeats])).toEqual([
      ['Club Regulars', ['all_rounder', 'all_rounder']],
      ['Glass Retrievers', ['defensive_retriever', 'lob_specialist']],
      ['Net Pressers', ['net_attacker', 'power_finisher']],
    ]);
    expect(report.cards.map(c => c.context)).toEqual(['deuce-receive', 'post-glass', 'deuce-receive']);
    expect(report.cards.every(c => c.evidence.status === 'not-linked')).toBe(true);
    expect(listAuthorableRivals().every(r => r.name !== 'Inez & Dani')).toBe(true);
  });

  it('links only matching pair and context in an existing H68 manifest without claiming verified evidence', () => {
    const report = buildRivalAuthoringReview(document(three), manifest);
    expect(report.cards.map(c => c.evidence)).toEqual([
      { status: 'linked-not-verified', matchIds: [archive.matchId] },
      { status: 'not-linked', matchIds: [] },
      { status: 'not-linked', matchIds: [] },
    ]);
    expect(report.scope).toBe('draft-only');
    expect(() => buildRivalAuthoringReview(document(three), { archives: [{ ...archive, sha256: 'not-a-pin' }] }))
      .toThrow(/sha256/i);
    expect(() => buildRivalAuthoringReview(document(three), { archives: [{ ...archive, rivalName: 'Inez & Dani' }] }))
      .toThrow(/ordinary/i);
  });

  it('rejects protected or unknown rivals and contexts without hand-written profiles', () => {
    for (const rivalName of ['Inez & Dani', 'New & Unknown', '__proto__']) {
      expect(() => buildRivalAuthoringReview(document([{ ...three[0], rivalName }]))).toThrow(/ordinary/i);
    }
    expect(() => buildRivalAuthoringReview(document([{ ...three[0], context: 'always-win' }]))).toThrow(/context/i);
  });

  it('rejects injected gameplay fields, duplicate cases and missing ordinary fallback', () => {
    for (const field of ['rewards', 'opponentPolicyV1', 'save', 'eligible', 'admission', 'aiOverride']) {
      expect(() => buildRivalAuthoringReview(document([{ ...three[0], [field]: {} }]))).toThrow(/fields/i);
    }
    expect(() => buildRivalAuthoringReview(document([three[0], three[0]]))).toThrow(/duplicate/i);
    expect(() => buildRivalAuthoringReview(document([{ ...three[0], ordinaryFallback: ' ' }]))).toThrow(/fallback/i);
  });
});
