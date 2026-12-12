// V.A P0 step 2: where does an upgrade lose impact? Large-N paired kernel decomposition at +2 build units (curve-independent).
import { AX, STAGE_IDS, stageSetup, playSet, physicalAxisV1, invA, paired, ptShare, mean, PHYSICAL_COORDINATION_SCALE, type Axes, type StageId, type SetMetrics, type SportingSetup } from './lib';
const N = Number(process.env.N ?? 400);
const D = Number(process.env.D ?? 2);
const stages = (process.env.STAGES ?? STAGE_IDS.join(',')).split(',') as StageId[];
const lifted = (e: Axes, d: Axes): Axes => Object.fromEntries(AX.map(a => [a, invA(physicalAxisV1(e[a]) + d[a])])) as Axes;
const z = { power: 0, agility: 0, control: 0 }, all = { power: D, agility: D, control: D };
type Cfg = { name: string; hero: Axes; partner: Axes; style: 'idle' | 'assist' };
const out: unknown[] = [];
for (const stage of stages) {
  const base = stageSetup(stage).setup;
  const [h, p] = [base.athletes[0].effective, base.athletes[1].effective];
  const cfgs: Cfg[] = [{ name: 'base', hero: z, partner: z, style: 'idle' }, ...AX.map(a => ({ name: `hero ${a}+${D}`, hero: { ...z, [a]: D }, partner: z, style: 'idle' as const })),
    { name: `hero all+${D}`, hero: all, partner: z, style: 'idle' }, { name: `partner all+${D}`, hero: z, partner: all, style: 'idle' }, { name: `hero+partner all+${D}`, hero: all, partner: all, style: 'idle' },
    { name: 'ASSIST base', hero: z, partner: z, style: 'assist' }, { name: `ASSIST hero all+${D}`, hero: all, partner: z, style: 'assist' }];
  const res: Record<string, (SetMetrics | null)[]> = {};
  for (const c of cfgs) {
    const [he, pe] = [lifted(h, c.hero), lifted(p, c.partner)];
    res[c.name] = Array.from({ length: N }, (_, i) => {
      const s = { ...base, seed: base.seed + ':d' + i, athletes: [{ ...base.athletes[0], effective: he }, { ...base.athletes[1], effective: pe }, base.athletes[2], base.athletes[3]] } as SportingSetup;
      return playSet(s, PHYSICAL_COORDINATION_SCALE, i, c.style);
    });
    console.error(stage, c.name);
  }
  const idxOf = (names: string[]) => Array.from({ length: N }, (_, i) => i).filter(i => names.every(n => res[n]![i] !== null));
  const sel = (n: string, idx: number[]) => idx.map(i => res[n]![i]!);
  const rows = cfgs.map(c => { const ref = c.style === 'assist' ? 'ASSIST base' : 'base'; const idx = idxOf([c.name, ref]); const r = sel(c.name, idx), b = sel(ref, idx);
    return { cfg: c.name, n: idx.length, winRate: +mean(r.map(x => x.win)).toFixed(3), dWin: paired(r.map(x => x.win), b.map(x => x.win)), dPtsShare: paired(r.map(ptShare), b.map(ptShare)), dGameMargin: paired(r.map(x => x.gameMargin), b.map(x => x.gameMargin)),
      speed: +mean(r.map(x => x.speed)).toFixed(3), recovery: +mean(r.map(x => x.recovery)).toFixed(3), stretch: +mean(r.map(x => x.stretch)).toFixed(4), rally: +mean(r.map(x => x.rally)).toFixed(1) }; });
  out.push({ stage, D, heroEarned: h, partnerEarned: p, rows });
}
console.log(JSON.stringify(out, null, 1));
