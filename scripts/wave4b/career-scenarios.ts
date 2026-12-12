// Wave IV.C bounded career scenarios on the disposable authority (kernel level, MemoryAuthority). Not a balance masterclass.
import { archiveTier, archivePurchaseAllowed, archiveModel } from '../../src/experimental/bplus/archive';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer } from '../../src/experimental/liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { playLiveSet } from '../../src/experimental/liveSettlement/driver';
import { PHYSICAL_COORDINATION_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { canPlayChampion, DELTA_AXES } from '../../src/experimental/w19/deltaEngine';

const SETS = Number(process.env.SETS ?? 14);
type Scenario = { name: string; style: 'idle' | 'wander' | 'assist'; train: boolean; gear: boolean; scale?: typeof PHYSICAL_COORDINATION_SCALE };
const scenarios: Scenario[] = [
  { name: 'physical Auto, no development', style: 'idle', train: false, gear: false, scale: PHYSICAL_COORDINATION_SCALE },
  { name: 'physical Auto, training + gear', style: 'idle', train: true, gear: true, scale: PHYSICAL_COORDINATION_SCALE },
  { name: 'physical Assisted intervention, training + gear', style: 'assist', train: true, gear: true, scale: PHYSICAL_COORDINATION_SCALE },
  { name: 'legacy pair-relative Auto, training + gear (reference)', style: 'idle', train: true, gear: true },
];
const out: unknown[] = [];
for (const sc of scenarios) {
  const authority = new MemoryAuthority(); const career = new CandidateCareer(authority);
  let now = 1796800400000; const rows: Record<string, unknown>[] = [];
  await career.open(now);
  for (let i = 0; i < SETS; i++) {
    let snap = await career.open();
    if (sc.train) {
      for (const axis of DELTA_AXES.slice(i % 3, i % 3 + 1)) { await career.write(snap, { type: 'train', axis }); snap = await career.open(); }
      now += 3_600_000; await career.write(snap, { type: 'advance', now }); snap = await career.open();
    }
    if (sc.gear) {
      const s = snap.save.delta;
      if (s.archive && archivePurchaseAllowed(s, archiveTier(s.cleared), { kind: 'sport' }, s.archive.revision)) { await career.write(snap, { type: 'buy' }); snap = await career.open(); }
      const a = snap.save.delta.archive;
      for (const m of a?.owned ?? []) if (snap.save.delta.archive!.equipped[archiveModel(m).slot] !== m) { await career.write(snap, { type: 'equip', model: m }); snap = await career.open(); }
    }
    const champion = canPlayChampion(snap.save.delta);
    if (await career.write(snap, { type: 'prepare', args: [champion, 'balanced'] }) !== 'applied') { rows.push({ set: i + 1, note: 'prepare unavailable (tour/cup route, canonical only)' }); break; }
    const p = await career.open(); const setup = preparedLiveSetup(p.save.delta);
    if (!setup) { rows.push({ set: i + 1, note: 'no live setup (cup/tour)' }); await career.write(p, { type: 'canonical' }); continue; }
    const rec = playLiveSet(setup, sc.scale, sc.style, i);
    const st = await career.settle(rec, p.save.reservation!);
    const after = (await career.open()).save.delta;
    const eff = setup.athletes[0].effective;
    rows.push({ set: i + 1, champion, rival: setup.rivalName, hero: [eff.power, eff.agility, eff.control].map(v => +v.toFixed(1)), win: rec.outcome.winner === 'near', score: `${rec.outcome.finalScore.gamesPlayer}-${rec.outcome.finalScore.gamesOpponent}`, settle: st.status, cleared: after.cleared, xp: after.xp, cash: after.athlete.economy.cashCents / 100 });
  }
  out.push({ scenario: sc.name, wins: rows.filter(r => r.win).length, sets: rows.filter(r => 'win' in r).length, finalCleared: (rows.at(-1) as any)?.cleared, rows });
}
console.log(JSON.stringify(out, null, 1));
