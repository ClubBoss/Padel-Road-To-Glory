// Ablates each kernel mechanic on the discovery scenarios (Balanced vs Balanced, mirrored). Run: bun scripts/kernel-ablation.ts
import { KERNEL } from '../src/experimental/livePractice/simulation';
import { mirrored } from './kernel-benchmark';
const q = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.floor(p * xs.length)];
function row(label: string) {
  const g = mirrored('balanced', 'balanced');
  console.log(`${label.padEnd(28)} timeouts ${(100 * g.timeouts / g.points).toFixed(0).padStart(3)}%  faults ${(100 * g.faults / g.points).toFixed(0).padStart(3)}%  unreached winners ${(100 * g.winners / g.points).toFixed(0).padStart(3)}%  shots p50/p90 ${q(g.hits, .5)}/${q(g.hits, .9)}  glass faults ${g.glassFaults}/${g.glassAttempts}`);
}
console.log(`ablation: discovery scenarios, seeds ${process.env.FROM ?? 1}..${Number(process.env.FROM ?? 1) + Number(process.env.SEEDS ?? 100) - 1}, mirrored`);
row('all mechanics on');
for (const key of Object.keys(KERNEL) as Array<keyof typeof KERNEL>) {
  KERNEL[key] = false; row(`without ${key}`); KERNEL[key] = true;
}
for (const key of Object.keys(KERNEL) as Array<keyof typeof KERNEL>) KERNEL[key] = false;
row('all mechanics off (legacy)');
