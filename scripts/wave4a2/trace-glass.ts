import { PracticePoint, RACKET_CAPABILITY_V1, RACKET_COORDINATION_V1 } from '../../src/experimental/livePractice/simulation';
import { stageSetup, STAGE_IDS } from '../../src/experimental/livePractice/careerSetup';
import { physicalBuildsV1 } from '../../src/experimental/livePractice/physicalV1';
const stages = process.argv[2] ? [process.argv[2]] : [...STAGE_IDS];
for (const stage of stages as any[]) {
  const s = stageSetup(stage).setup;
  const b = physicalBuildsV1(s);
  const p = new PracticePoint('glass', 16, undefined, b, 'near', undefined, process.env.V === 'A2' ? RACKET_COORDINATION_V1 : RACKET_CAPABILITY_V1);
  const delay = 14, intensity = 1;
  const log: string[] = [];
  while (!p.result && p.tick < 240 && !p.events.some(e => e.kind === 'stroke')) {
    const t = p.tick + 1; p.step(t >= 73 && t < 73 + delay ? { x: intensity, z: 0 } : null);
    if (t >= 70 && t <= 170 && t % 4 === 0) {
      const pl = (p as any).plan; const [a, m] = p.athletes;
      log.push(`t${t} ball(${p.ball.x.toFixed(1)},${p.ball.y.toFixed(1)},${p.ball.z.toFixed(1)}) v(${p.ball.vx.toFixed(1)},${p.ball.vz.toFixed(1)}) bnc${+p.ball.bounced} glass${+p.ball.offGlass} chaser=${pl?.chaser.id} planBall(${pl?.ball.x.toFixed(1)},${pl?.ball.z.toFixed(1)}) alex(${a.x.toFixed(2)},${a.z.toFixed(2)}) mateo(${m.x.toFixed(2)},${m.z.toFixed(2)})`);
    }
  }
  const e = p.events.find(e => e.kind === 'stroke') as any;
  console.log(`== ${stage} first stroke:`, e?.actor, 'tick', e?.tick, 'result', JSON.stringify(p.result));
  console.log(p.events.filter(e => e.kind === 'coverage').map((e: any) => `t${e.tick}:${e.chaser}`).join(' '));
  if (process.argv[2]) console.log(log.join('\n'));
}
