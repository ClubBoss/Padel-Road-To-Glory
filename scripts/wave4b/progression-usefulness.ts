// Wave IV.C: does earned athlete progression change Auto outcomes under the physical execution? Paired, same seeds, bounded.
import { stageSetup, STAGE_IDS } from '../../src/experimental/livePractice/careerSetup';
import { PHYSICAL_COORDINATION_SCALE, type SportingSetup } from '../../src/experimental/livePractice/sportingSetup';
import { playLiveSet } from '../../src/experimental/liveSettlement/driver';
import { verifyLiveRecord } from '../../src/experimental/liveSettlement/record';
const N = Number(process.env.N ?? 24);
const lift = (s: SportingSetup, d: number): SportingSetup => { const [h, ...rest] = s.athletes; return { ...s, athletes: [{ ...h!, effective: { power: h!.effective.power + d, agility: h!.effective.agility + d, control: h!.effective.control + d } }, ...rest] } as SportingSetup; };
const out: unknown[] = [];
for (const stage of STAGE_IDS) {
  const base = stageSetup(stage).setup;
  const row: Record<string, unknown> = { stage, hero: base.athletes[0].effective };
  for (const d of (process.env.LIFTS ?? "-3,0,3").split(",").map(Number)) {
    let wins = 0, games = 0, verified = 0;
    for (let i = 0; i < N; i++) {
      const setup = { ...lift(base, d), seed: base.seed + ':s' + i } as SportingSetup;
      const rec = playLiveSet(setup, PHYSICAL_COORDINATION_SCALE, 'idle', i);
      wins += Number(rec.outcome.winner === 'near'); games += rec.outcome.finalScore.gamesPlayer - rec.outcome.finalScore.gamesOpponent;
      if (i < 2) verified += Number(verifyLiveRecord(rec).ok);
    }
    row['lift' + d] = { wins, sets: N, meanGameMargin: +(games / N).toFixed(2), replayVerifiedOfFirst2: verified };
  }
  out.push(row);
}
console.log(JSON.stringify(out, null, 1));
