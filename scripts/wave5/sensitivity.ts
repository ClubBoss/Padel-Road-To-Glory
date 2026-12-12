// V.A P0 step 1: how much does the KERNEL realise per unit of hero build (independent of the earned->build curve)? Other three athletes fixed.
import { AX, STAGE_IDS, stageSetup, withHero, playSet, physicalAxisV1, invA, paired, ptShare, mean, PHYSICAL_COORDINATION_SCALE, type Axes, type StageId, type SetMetrics } from './lib';
const N = Number(process.env.N ?? 96);
const stages = (process.env.STAGES ?? STAGE_IDS.join(',')).split(',') as StageId[];
type Cfg = { name: string; d: Axes };
const z = { power: 0, agility: 0, control: 0 };
const cfgs: Cfg[] = [{ name: 'base', d: z }];
for (const d of [-1, 1, 2]) cfgs.push({ name: `all${d > 0 ? '+' : ''}${d}`, d: { power: d, agility: d, control: d } });
for (const a of AX) for (const d of [1, 2]) cfgs.push({ name: `${a}+${d}`, d: { ...z, [a]: d } });
const out: unknown[] = [];
for (const stage of stages) {
  const base = stageSetup(stage).setup; const h = base.athletes[0].effective;
  const hb = { power: physicalAxisV1(h.power), agility: physicalAxisV1(h.agility), control: physicalAxisV1(h.control) };
  const res: Record<string, (SetMetrics | null)[]> = {};
  for (const c of cfgs) {
    const eff = Object.fromEntries(AX.map(a => [a, invA(hb[a] + c.d[a])])) as Axes;
    res[c.name] = Array.from({ length: N }, (_, i) => playSet(withHero(base, eff, ':v' + i), PHYSICAL_COORDINATION_SCALE, i));
  }
  const ok = (i: number) => cfgs.every(c => res[c.name]![i] !== null);
  const idx = Array.from({ length: N }, (_, i) => i).filter(ok);
  const stale = cfgs.map(c => res[c.name]!.filter(x => x === null).length).reduce((x, y) => x + y, 0);
  const g = (n: string) => idx.map(i => res[n]![i]!);
  const b = g('base');
  const rows = cfgs.map(c => { const r = g(c.name); return { cfg: c.name, winRate: +mean(r.map(x => x.win)).toFixed(3), ptsShare: +mean(r.map(ptShare)).toFixed(4), dPtsShare: paired(r.map(ptShare), b.map(ptShare)), dGameMargin: paired(r.map(x => x.gameMargin), b.map(x => x.gameMargin)),
    speed: +mean(r.map(x => x.speed)).toFixed(3), stretch: +mean(r.map(x => x.stretch)).toFixed(4), recovery: +mean(r.map(x => x.recovery)).toFixed(3), whiffsPerSet: +mean(r.map(x => x.whiffs)).toFixed(2), rallyTicks: +mean(r.map(x => x.rally)).toFixed(1) }; });
  out.push({ stage, heroEarned: h, heroBuild: hb, pairedSeeds: idx.length, stalemateSetsDropped: stale, rows });
  console.error(stage, 'done');
}
console.log(JSON.stringify(out, null, 1));
