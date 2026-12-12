// V.A P1: integrated disposable-career proof. Matched career seeds (career k has the same seed in every scenario and scale), kernel-level MemoryAuthority, exactly-once settlement.
import { archiveTier, archivePurchaseAllowed, archiveModel } from '../../src/experimental/bplus/archive';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer } from '../../src/experimental/liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { playLiveSet } from '../../src/experimental/liveSettlement/driver';
import { PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE, type ScaleId } from '../../src/experimental/livePractice/sportingSetup';
import { canPlayChampion, DELTA_AXES } from '../../src/experimental/w19/deltaEngine';

const SETS = Number(process.env.SETS ?? 14), CAREERS = Number(process.env.CAREERS ?? 12), OFF = Number(process.env.OFFSET ?? 0);
const scale: ScaleId = process.env.SCALE === 'v2' ? PHYSICAL_PROGRESSION_SCALE : PHYSICAL_COORDINATION_SCALE;
const style = (process.env.STYLE ?? 'idle') as 'idle' | 'assist';
const scenarios = [{ name: 'none', train: false, gear: false }, { name: 'train', train: true, gear: false }, { name: 'train+gear', train: true, gear: true }];
const out: unknown[] = [];
for (let k = 0; k < CAREERS; k++) for (const sc of scenarios) {
  const authority = new MemoryAuthority(); const career = new CandidateCareer(authority);
  let now = 1796800400000 + (OFF + k) * 86_400_000 * 3; const rows: Record<string, unknown>[] = [];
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
    if (await career.write(snap, { type: 'prepare', args: [champion, 'balanced'] }) !== 'applied') break;
    const p = await career.open(); const setup = preparedLiveSetup(p.save.delta);
    if (!setup) { await career.write(p, { type: 'canonical' }); rows.push({ set: i + 1, canonical: true }); continue; }
    const rec = playLiveSet(setup, scale, style, i);
    const st = await career.settle(rec, p.save.reservation!);
    const after = (await career.open()).save.delta;
    const eff = setup.athletes[0].effective;
    rows.push({ set: i + 1, champion, rival: setup.rivalName, rivalAxes: setup.athletes[2].effective, hero: [eff.power, eff.agility, eff.control].map(v => +v.toFixed(2)), win: +(rec.outcome.winner === 'near'), gm: rec.outcome.finalScore.gamesPlayer - rec.outcome.finalScore.gamesOpponent, settle: st.status, cleared: after.cleared, xp: after.xp });
  }
  out.push({ career: OFF + k, scenario: sc.name, scale, style, rows });
  console.error(scale, 'career', OFF + k, sc.name);
}
console.log(JSON.stringify(out));
