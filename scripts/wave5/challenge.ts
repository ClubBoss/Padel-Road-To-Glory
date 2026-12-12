// V.A P0 step 3: curve challengers evaluated through the A-equivalent inverse (all four athletes mapped; no src change).
import { AX, STAGE_IDS, stageSetup, playSet, physicalAxisV1, invA, paired, ptShare, mean, PHYSICAL_COORDINATION_SCALE, type Axes, type StageId, type SetMetrics, type SportingSetup } from './lib';
export const CURVES: Record<string, (e: number) => number> = {
  A: physicalAxisV1,
  // B(tau,E): same bounded 1..10 range, exponent normalised so the asymptote is reached at E earned (tau larger = later saturation)
  B: e => 1 + 9 * (1 - Math.exp(-Math.max(0, e) / Number(process.env.TAU ?? 20))) / (1 - Math.exp(-Number(process.env.EMAX ?? 40) / Number(process.env.TAU ?? 20))),
};
// C: bounded linear actor-local map, 1 at 0 earned to 10 at LIN_E earned (limit case of "no premature saturation"; non-strictly monotonic beyond)
CURVES.C = e => 1 + 9 * Math.min(1, Math.max(0, e) / Number(process.env.LIN_E ?? 36));
const N = Number(process.env.N ?? 300);
const OFF = Number(process.env.OFFSET ?? 0); // seed partition: discovery 0, holdout 100000
const curveName = process.env.CURVE ?? 'A';
const f = CURVES[curveName]!;
const stages = (process.env.STAGES ?? STAGE_IDS.join(',')).split(',') as StageId[];
const toEff = (e: Axes): Axes => Object.fromEntries(AX.map(a => [a, invA(Math.min(9.999, f(e[a])))])) as Axes;
const lift = (e: Axes, d: Partial<Axes>): Axes => ({ power: e.power + (d.power ?? 0), agility: e.agility + (d.agility ?? 0), control: e.control + (d.control ?? 0) });
const L = process.env.LIFTS ? process.env.LIFTS.split(',').map(Number) : [1, 3, 6];
const out: unknown[] = [];
for (const stage of stages) {
  const base = stageSetup(stage).setup;
  const cfgs: { name: string; d: Partial<Axes> }[] = [{ name: 'base', d: {} }, ...L.map(k => ({ name: `all+${k}`, d: { power: k, agility: k, control: k } })), ...(process.env.PER_AXIS === '0' ? [] : AX.map(a => ({ name: `${a}+3`, d: { [a]: 3 } as Partial<Axes> })))];
  const res: Record<string, (SetMetrics | null)[]> = {};
  for (const c of cfgs) {
    res[c.name] = Array.from({ length: N }, (_, i) => {
      const ath = base.athletes.map((a, k) => ({ ...a, effective: toEff(k === 0 ? lift(a.effective, c.d) : a.effective) }));
      return playSet({ ...base, seed: base.seed + ':c' + (OFF + i), athletes: ath } as unknown as SportingSetup, PHYSICAL_COORDINATION_SCALE, OFF + i);
    });
    console.error(curveName, stage, c.name);
  }
  const idx = Array.from({ length: N }, (_, i) => i).filter(i => cfgs.every(c => res[c.name]![i] !== null));
  const g = (n: string) => idx.map(i => res[n]![i]!); const b = g('base');
  out.push({ curve: curveName, tau: process.env.TAU, emax: process.env.EMAX, stage, heroBuild: AX.map(a => +f(base.athletes[0].effective[a]).toFixed(2)), rivalBuild: AX.map(a => +f(base.athletes[2].effective[a]).toFixed(2)), n: idx.length,
    rows: cfgs.map(c => { const r = g(c.name); return { cfg: c.name, winRate: +mean(r.map(x => x.win)).toFixed(3), dWin: paired(r.map(x => x.win), b.map(x => x.win)), dPtsShare: paired(r.map(ptShare), b.map(ptShare)), dGameMargin: paired(r.map(x => x.gameMargin), b.map(x => x.gameMargin)) }; }) });
}
console.log(JSON.stringify(out, null, 1));
