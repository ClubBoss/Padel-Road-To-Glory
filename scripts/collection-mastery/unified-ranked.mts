/** Unified Career World QA carrier with a real ranked history: a scripted Quick career, then signed Live sets through the same authority.
 * Losses stay losses. Run: npx tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/collection-mastery/unified-ranked.mts <seedOffset> <startSet> <events> <out.carrier> */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { newGame, playCareer } from '../economy-pilot/playable';
import { BASE_SEED } from '../economy-pilot/trace';
import type { IncSave } from '../../src/experimental/incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import type { CandidateAction } from '../../src/experimental/liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from '../../src/experimental/liveSettlement/candidateSave';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';
import { rankedCupAccess, rankedCupBinding, rankedRegionalCupAccess, type RankedCupTier } from '../../src/experimental/longTerm/rankedCup';
import { rankedEventBinding } from '../../src/experimental/longTerm/rankedWorld';

const [off = '0', start = '150', events = '4', out = 'ranked.carrier'] = process.argv.slice(2);
let source: IncSave | undefined;
await playCareer(BASE_SEED + Number(off), 'returning', 'rpg3', Number(start), 'mixed', s => { source = s; }, [Number(start)], .6, 'top', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: true, unified: true });
const a = new MemoryAuthority(), game = () => newGame(a, 'rpg3', false, false, 2, true, true, true, true), claims: unknown[] = [], rows: string[] = [];
await a.adopt(CANDIDATE_SLOT, encodeCandidate(source!));
const g = game();
let s = await game().open();
const act = async (action: CandidateAction) => { assert.equal(await g.write(s, action), 'applied', JSON.stringify(action)); s = await game().open(); };
if (s.save.delta.development?.home) await act({ type: 'advance', now: s.save.delta.clockMs + 1_200_000 });
if (s.save.delta.tour?.active) await act({ type: 'cancelTour' });
const live = async (kind: string, action: CandidateAction) => {
  await act(action);
  const rec = new LiveMatchRecorder(preparedLiveSetup(s.save.delta, s.save.rpg!)!, CONVERGENCE_SCALE), reservation = s.save.reservation!;
  while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null, null); rec.complete(p); }
  const record = rec.build();
  await act({ type: 'checkpoint', checkpoint: rec.checkpoint(), finished: record });
  assert.equal((await g.settle(record, reservation)).status, 'applied');
  claims.push(await a.claim(record.slot)); s = await game().open();
  rows.push(`${kind} ${record.setup.rivalName} ${record.outcome.finalScore.gamesPlayer}:${record.outcome.finalScore.gamesOpponent}`);
};
const league = async () => { await act({ type: 'ranked-world-start' }); do { const b = rankedEventBinding(s.save.rankedWorldV1)!; await live('league', { type: 'prepare-ranked-world', ordinal: b.ordinal, leg: b.leg, plan: 'balanced', courtSideV1: 'right' }); } while (s.save.rankedWorldV1?.active); };
const cup = async (tier: RankedCupTier) => { await act({ type: 'ranked-cup-start', tier }); do { const b = rankedCupBinding(s.save.rankedCupV1)!; await live(tier, { type: 'prepare-ranked-cup', ordinal: b.ordinal, leg: b.leg, plan: 'balanced', courtSideV1: 'right' }); } while (s.save.rankedCupV1?.active); };
for (const rival of ['Bruno & Alba', 'Santi & Clara']) await live('ordinary', { type: 'prepare', args: [false, 'balanced', undefined, false, rival], postCrownLive: true, courtSideV1: 'right' });
for (let i = 0; i < Number(events); i++) {
  if (rankedRegionalCupAccess(s.save.delta, s.save.rankedWorldV1, s.save.rankedCupV1, 1).ready && i % 2) await cup('regional');
  else if (rankedCupAccess(s.save.delta, s.save.rankedWorldV1).ready) await cup('open'); else await league();
}
writeFileSync(out, JSON.stringify({ payload: s.row.payload, claims })); // A QA clone, never a player save.
console.log(off, start, JSON.stringify((s.save as unknown as IncSave).inc?.world?.mates), rows.join(' | '));
