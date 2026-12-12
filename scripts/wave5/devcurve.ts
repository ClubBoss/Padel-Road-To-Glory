// V.A P1 (kernel level): developed athlete vs fixed opponents of three strengths; hero all-axes earned grid; same seeds across the grid and curves.
import { AX, stageSetup, playSet, physicalAxisV1, invA, mean, ptShare, paired, PHYSICAL_COORDINATION_SCALE, type Axes, type SportingSetup } from './lib';
const N = Number(process.env.N ?? 300), OFF = Number(process.env.OFFSET ?? 0);
const LIN_E = Number(process.env.LIN_E ?? 36);
const CURVES: Record<string, (e: number) => number> = { A: physicalAxisV1, C: e => 1 + 9 * Math.min(1, Math.max(0, e) / LIN_E) };
const curve = process.env.CURVE ?? 'A'; const f = CURVES[curve]!;
const toEff = (e: Axes): Axes => Object.fromEntries(AX.map(a => [a, invA(Math.min(9.999, f(e[a])))])) as Axes;
const all = (v: number): Axes => ({ power: v, agility: v, control: v });
const base = stageSetup('intermediate').setup; // partner 10/6/5 fixed, intermediate frontier
const HERO = (process.env.HERO ?? '6,12,18,24,30').split(',').map(Number), RIV = (process.env.RIV ?? '10,14,20').split(',').map(Number);
const out: unknown[] = [];
const cell: Record<string, ReturnType<typeof playSet>[]> = {};
for (const r of RIV) for (const h of HERO) {
  const ath = [base.athletes[0], base.athletes[1], base.athletes[2], base.athletes[3]].map((a, k) => ({ ...a, effective: toEff(k === 0 ? all(h) : k >= 2 ? all(r) : a.effective) }));
  cell[`${r}/${h}`] = Array.from({ length: N }, (_, i) => playSet({ ...base, seed: base.seed + ':v' + (OFF + i), athletes: ath } as unknown as SportingSetup, PHYSICAL_COORDINATION_SCALE, OFF + i));
  console.error(curve, 'rival', r, 'hero', h);
}
for (const r of RIV) {
  const ref = HERO[0]!; const idxs = Array.from({ length: N }, (_, i) => i).filter(i => HERO.every(h => cell[`${r}/${h}`]![i] !== null));
  const g = (h: number) => idxs.map(i => cell[`${r}/${h}`]![i]!);
  out.push({ curve, rival: r, n: idxs.length, rows: HERO.map(h => ({ hero: h, heroBuild: +f(h).toFixed(2), rivalBuild: +f(r).toFixed(2), winRate: +mean(g(h).map(x => x.win)).toFixed(3), ptsShare: +mean(g(h).map(ptShare)).toFixed(4), gameMargin: +mean(g(h).map(x => x.gameMargin)).toFixed(2),
    dWinVsLowest: paired(g(h).map(x => x.win), g(ref).map(x => x.win)), dPtsVsLowest: paired(g(h).map(ptShare), g(ref).map(ptShare)) })) });
}
console.log(JSON.stringify(out, null, 1));
