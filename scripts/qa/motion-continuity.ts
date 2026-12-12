/**
 * Headless motion-continuity and occlusion probe (see src/experimental/integratedMatch/motionProbe.ts).
 * Usage (repo root):
 *   bun --preload ./scripts/qa/vite-glob-shim.mjs scripts/qa/motion-continuity.ts [out.json] [attempts]
 * Env: WIDTH, HEIGHT (stage CSS px, default 393x560), TRACE=kit:attempt:actor:fromTick:toTick
 */
import { writeFileSync } from 'node:fs';
import { runMotionProbe } from '../../src/experimental/integratedMatch/motionProbe';

const out = process.argv[2];
const summary = runMotionProbe({
  attempts: Number(process.argv[3] ?? 8),
  width: Number(process.env.WIDTH ?? 393),
  height: Number(process.env.HEIGHT ?? 560),
  ...(process.env.TRACE ? { trace: process.env.TRACE } : {}),
  log: (line) => console.error(line),
});
const text = JSON.stringify(summary, null, 2);
if (out) writeFileSync(out, text);
console.log(text);
