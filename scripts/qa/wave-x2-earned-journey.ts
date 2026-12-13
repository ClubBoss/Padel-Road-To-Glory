// Wave X.2: reproducible earned-progression journey through the real CandidateCareer write path.
// Uses only the actions the UI issues (prepare, canonical, develop/train, advance, buy, equip) and the
// real economy. The only simulated input is wall-clock waiting, passed as explicit timestamps.
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer, type CandidateSnapshot, type CandidateAction } from '../../src/experimental/liveSettlement/candidateCareer';
import { archiveModel, archivePrice, archiveTier } from '../../src/experimental/bplus/archive';
import { canPlayChampion, deltaFrontier, effectiveAxes } from '../../src/experimental/w19/deltaEngine';
import { startHomeProgram } from '../../src/experimental/v10c/development';
import type { PrimaryAxisId } from '../../src/core/types';

const T0 = Number(process.env.T0 ?? 1_800_000_000_000);
const MAX_SETS = Number(process.env.MAX_SETS ?? 40);
const career = new CandidateCareer(new MemoryAuthority());
let now = T0;
let snap: CandidateSnapshot = await career.open(now);
const log: unknown[] = [];

async function act(action: CandidateAction, at = now) {
  const r = await career.writeSnapshot(snap, action, at);
  if (r.status === 'applied') snap = r.snapshot;
  return r.status;
}
const pp = () => (snap.save.delta.archive?.ppHalf ?? 0) / 2;
const weakest = (): PrimaryAxisId => {
  const a = snap.save.delta.athlete.axes;
  return (['power', 'agility', 'control'] as const).reduce((m, k) => (a[k] < a[m] ? k : m), 'power');
};

let purchased: string | undefined;
for (let set = 0; set < MAX_SETS; set++) {
  const s = snap.save.delta;
  // Train between sets exactly as a player would (free home drill), then wait it out.
  if (s.development && !s.development.home && !s.development.coach) {
    await act({ type: 'develop', change: st => startHomeProgram(st, weakest()) });
  }
  now += 6 * 60_000; // six real minutes between sets
  await act({ type: 'advance', now }, now);
  const champion = canPlayChampion(snap.save.delta);
  const rivals = deltaFrontier(snap.save.delta).ordinaryRivals;
  const ordinaryName = champion ? undefined : rivals[0]!.name;
  const prep = await act({ type: 'prepare', args: [champion, 'balanced', undefined, false, ordinaryName] });
  if (prep !== 'applied') { log.push({ set, prep }); break; }
  await act({ type: 'canonical' });
  const d = snap.save.delta;
  log.push({ set: d.matchSeq, rival: d.last?.match.opponentName, score: `${d.last?.match.finalScore.gamesPlayer}-${d.last?.match.finalScore.gamesOpponent}`,
    win: d.last?.match.winner === 'player_pair', cleared: d.cleared, pp: pp(), owned: d.archive?.owned.length, cash: d.athlete.economy.cashCents,
    axes: effectiveAxes(d) });
  const price = archivePrice(archiveTier(d.cleared), { kind: 'sport' });
  if (!purchased && pp() >= price && process.env.STOP_BEFORE_BUY) { log.push({ stop: 'affordable', price, pp: pp() }); break; }
  if (!purchased && pp() >= price && !process.env.NO_BUY) {
    const before = new Set(d.archive!.owned);
    const ppBefore = pp();
    if (await act({ type: 'buy' }) === 'applied') {
      const after = snap.save.delta.archive!;
      const drawn = after.cases.at(-1)!.draws.map(x => x.id);
      const item = drawn.find(id => !before.has(id)) ?? drawn[0]!;
      const eq = await act({ type: 'equip', model: item });
      purchased = item;
      log.push({ purchase: { price, ppBefore, ppAfter: pp(), drawn, equip: eq, equipped: snap.save.delta.archive!.equipped, model: archiveModel(item) } });
      break;
    }
  }
}
const d = snap.save.delta;
const summary = { T0, sets: d.matchSeq, wins: d.wins, cleared: d.cleared, pp: pp(), earnedCases: d.archive?.cases.filter(c => c.kind === 'earned').map(c => ({ milestone: (c as { milestone: string }).milestone, draws: c.draws.map(x => x.id), pp: c.ppHalf / 2 })),
  owned: d.archive?.owned, equipped: d.archive?.equipped, purchased };
console.log(JSON.stringify({ log, summary }, null, 1));
if (process.env.OUT) (await import('node:fs')).writeFileSync(process.env.OUT, JSON.stringify(snap.row));
