import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, type LiveMatchRecord } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { cancelDeltaTour } from '../w19/deltaEngine';
import { eligibleClubRevisitPairs, validClubRevisitWins } from './clubRevisit';

/** A win over a pair of an earlier club, in the career people actually play, must leave a career that opens again. */
let start: IncSave;
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 90, 'mixed', s => { start = s; }, [], .6, 'top', undefined, false, 2, true, false, { reputation: true, projects: true, world: true, unified: true });
}, 120_000);

describe('a win over a pair of an earlier club', () => {
  it('is written down once, and the career opens after every set', async () => {
    const authority = new MemoryAuthority(), game = () => newGame(authority, 'rpg3', false, false, 2, true, true, true, true);
    await authority.adopt(CANDIDATE_SLOT, encodeCandidate({ ...start, delta: cancelDeltaTour(start.delta) }));
    let won: LiveMatchRecord | undefined, snapshot = await game().open(BASE_SEED);
    const pair = eligibleClubRevisitPairs(snapshot.save.delta)[0]!;
    for (let n = 0; n < 12 && !won; n++) {
      const ready = await game().writeSnapshot(snapshot, { type: 'prepare', args: [false, 'balanced', undefined, false, pair.rival], postCrownLive: true, revisitClub: pair.club });
      if (ready.status !== 'applied') throw new Error(ready.status);
      const set = new LiveMatchRecorder(preparedLiveSetup(ready.snapshot.save.delta, ready.snapshot.save.rpg)!, CONVERGENCE_SCALE);
      while (!set.finished) { const p = set.newPoint(); while (!p.result && set.withinBudget(p)) p.step(null); set.complete(p); }
      const record = set.build();
      expect(await game().write(ready.snapshot, { type: 'checkpoint', checkpoint: set.checkpoint(), finished: record })).toBe('applied');
      expect((await game().settle(record, ready.snapshot.save.reservation!)).status).toBe('applied');
      snapshot = await game().open(BASE_SEED);
      if (record.outcome.winner === 'near') won = record;
    }
    expect(won).toBeDefined();
    const { clubRevisitWins, delta, rpg } = snapshot.save;
    expect(clubRevisitWins).toEqual([{ club: pair.club, rival: pair.rival, seq: delta.matchSeq, matchId: won!.matchId }]);
    // A career saved before the win was written down still opens.
    expect(validClubRevisitWins(undefined, delta, rpg!.earnedSets, won)).toBe(true);
    expect(validClubRevisitWins(undefined, delta, rpg!.earnedSets, { ...won!, kernelVersion: 'live-kernel-d23-vision-prime-endurance-1' } as LiveMatchRecord)).toBe(false);
  }, 60_000);
});
