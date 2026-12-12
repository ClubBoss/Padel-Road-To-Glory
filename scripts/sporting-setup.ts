// Frozen SportingSetup from real B+ career states (read-only) and normalisation calibration.
//   WRITE=1 bun scripts/sporting-setup.ts      writes src/experimental/livePractice/stageSetups.json
//   SETS=30 bun scripts/sporting-setup.ts      kernel sets per cell
import { writeFileSync } from 'node:fs';
import { archiveBonus, archiveModel, archivePurchaseAllowed, archiveTier, buyArchiveCase, equipArchiveModel } from '../src/experimental/bplus/archive';
import { createArchiveCareer } from '../src/experimental/v10g/sportFirst';
import { canPlayChampion, improveDeltaAxis, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState } from '../src/experimental/w19/deltaEngine';
import { LiveSet } from '../src/experimental/livePractice/liveSet';
import { PracticePoint } from '../src/experimental/livePractice/simulation';
import { setupBuilds, sportingSetupFromCareer, type ScaleId, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';

const AX = ['power', 'agility', 'control'] as const;
const sum = (x: { power: number; agility: number; control: number }) => AX.reduce((a, k) => a + x[k]!, 0);
function advance(s: DeltaState, sets: number): DeltaState {
  for (let k = 0; k < sets; k += 1) {
    const champ = canPlayChampion(s);
    const d = prepareDeltaMatch(s, champ, 'balanced');
    if (!d.draft) break;
    const before = s.matchSeq;
    s = settleDeltaMatch(lockDeltaTactic(d, 'balanced'), 'balanced');
    if (s.matchSeq === before) break;
    const p = s.archive!;
    if (archivePurchaseAllowed(s, archiveTier(s.cleared), { kind: 'sport' }, p.revision)) s = buyArchiveCase(s, archiveTier(s.cleared), { kind: 'sport' }, p.revision);
    for (const id of s.archive!.owned) {
      const m = archiveModel(id), cur = s.archive!.equipped[m.slot];
      if (!cur || sum(m.bonus) > sum(archiveModel(cur).bonus)) s = equipArchiveModel(s, id, s.archive!.revision);
    }
    s = improveDeltaAxis(s, AX[k % 3]!);
  }
  return s;
}

const SETS = Number(process.env.SETS ?? 30);
const stages = [['early', 0], ['intermediate', 30], ['advanced', 90]] as const;
const setups: Record<string, SportingSetup> = {};
const careers: Record<string, DeltaState> = {};
for (const [stage, n] of stages) {
  const career = advance(createArchiveCareer(1796800400000, 'sport-stable'), n);
  const before = JSON.stringify(career);
  const setup = sportingSetupFromCareer(career)!;
  if (JSON.stringify(career) !== before) throw new Error('career changed by projection');
  setups[stage] = setup; careers[stage] = career;
  const fmt = (a: { power: number; agility: number; control: number }) => AX.map(k => a[k].toFixed(1)).join('/');
  console.log(`${stage.padEnd(12)} cleared ${career.cleared} slots ${Object.keys(career.archive!.equipped).length} gear ${fmt(archiveBonus(career.archive!.equipped))}  hero perm ${fmt(setup.athletes[0].permanent)} eff ${fmt(setup.athletes[0].effective)}  partner ${fmt(setup.athletes[1].effective)} chem ${setup.chemistry}  rival ${fmt(setup.athletes[2].effective)} (${setup.rivalStyleKind})  talents ${setup.talents.eligible.join(',') || '-'}`);
}
if (process.env.WRITE === '1') writeFileSync('src/experimental/livePractice/stageSetups.json', JSON.stringify(setups, null, 1) + '\n');

const scales: ScaleId[] = ['raw-clamp', 'field-relative', 'rival-anchored', 'pair-relative'];
const fmtB = (b: { power: number; agility: number; control: number }) => AX.map(k => b[k].toFixed(1)).join('/');
for (const [stage] of stages) {
  const setup = setups[stage]!;
  // Auto engine: the same career projection with different seeds (matchSeq), exactly as settlement would produce.
  let autoWins = 0; const autoN = 60;
  for (let k = 0; k < autoN; k += 1) {
    const d = prepareDeltaMatch({ ...careers[stage]!, matchSeq: careers[stage]!.matchSeq + k }, canPlayChampion(careers[stage]!), 'balanced').draft;
    if (d?.choices.balanced.winner === 'player_pair') autoWins += 1;
  }
  console.log(`\n${stage}: Auto engine set win ${(100 * autoWins / autoN).toFixed(0)}% (${autoN} seeds)`);
  for (const scale of scales) {
    const builds = setupBuilds(setup, scale);
    const sat = Object.values(builds).flatMap(b => AX.map(k => b![k])).filter(v => v! >= 9.5 || v! <= 1.5).length;
    let wins = 0, games = 0;
    for (let n = 0; n < SETS; n += 1) {
      const set = new LiveSet(n % 2 ? 'far' : 'near');
      let i = 0;
      while (!set.winner && i < 300) {
        const spec = set.next();
        const point = new PracticePoint('serve', 7 + n * 1013 + i * 31 + spec.attempt, setup.styles, builds, 'near', { server: spec.server, attempt: spec.attempt, deuce: spec.deuce });
        for (let t = 0; t < 5400 && !point.result; t += 1) point.step(null);
        i += 1;
        set.record(point.result ?? { winner: spec.team === 'near' ? 'far' : 'near', reason: 'out' }, point.hits);
      }
      if (set.winner === 'near') wins += 1;
      games += set.games.near + set.games.far;
    }
    console.log(`  ${scale.padEnd(15)} hero ${fmtB(builds.alex!)} partner ${fmtB(builds.mateo!)} rival ${fmtB(builds.mia!)}  saturated axes ${sat}/12  kernel set win ${(100 * wins / SETS).toFixed(0)}% (${SETS} sets, ${(games / SETS).toFixed(1)} games)`);
  }
}
