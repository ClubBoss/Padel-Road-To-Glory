// Wave IV.A2 measurement: glass recovery grid, Auto points, role switching, mirrored receiver. usage: tsx a2-grid.ts > out.json
import { PracticePoint, RACKET_CAPABILITY_V1, RACKET_COORDINATION_V1, replayPoint } from '../../src/experimental/livePractice/simulation';
type Team = 'near' | 'far';
import { stageSetup, STAGE_IDS } from '../../src/experimental/livePractice/careerSetup';
import { physicalBuildsV1, physicalAxisV1 } from '../../src/experimental/livePractice/physicalV1';
const versions = { D: RACKET_CAPABILITY_V1, A2: RACKET_COORDINATION_V1 } as const;
const parity = (p: PracticePoint) => { const q = replayPoint(JSON.parse(JSON.stringify(p.replayData()))); return JSON.stringify(q.replayData()) === JSON.stringify(p.replayData()) && JSON.stringify(q.athletes) === JSON.stringify(p.athletes); };
/** Chaser changes within one ball flight (reset at every stroke): the role-switching measure. */
function flightSwitches(events: any[]) { let n = 0, last = ''; for (const e of events) { if (e.kind === 'stroke') last = ''; else if (e.kind === 'coverage') { if (last && e.chaser !== last) n++; last = e.chaser; } } return n; }
const SEEDS = Number(process.env.SEEDS ?? 48);
const out: any = { glass: [], auto: [] };
for (const stage of STAGE_IDS) for (const [v, version] of Object.entries(versions)) for (const side of ['near', 'far'] as Team[]) {
  // Same construction as scripts/wave4a-capability-probe.ts: early hero with only Agility set to the stage's earned value.
  const base = physicalBuildsV1(stageSetup('early').setup);
  const b = { ...base, alex: { ...base.alex!, agility: physicalAxisV1(stageSetup(stage).setup.athletes[0].effective.agility) } };
  let alex = 0, partner = 0, none = 0, replays = 0, n = 0, switches = 0;
  for (let delay = 5; delay <= 21; delay++) for (const intensity of [.25, .5, .75, 1]) for (let i = 0; i < 8; i++) {
    const p = new PracticePoint('glass', 16 + i * 7919, undefined, b, side, undefined, version);
    // manual drift is applied on whichever side Alex receives; mirrored side drifts the opposite x direction
    const dir = side === 'near' ? 1 : -1;
    while (!p.result && p.tick < 240 && !p.events.some(e => e.kind === 'stroke')) { const t = p.tick + 1; p.step(t >= 73 && t < 73 + delay ? { x: dir * intensity, z: 0 } : null); }
    const e: any = p.events.find(e => e.kind === 'stroke');
    if (e?.actor === 'alex') alex++; else if (e) partner++; else none++;
    switches += flightSwitches(p.events as any[]);
    replays += Number(parity(p)); n++;
  }
  out.glass.push({ stage, v, side, n, alex, partner, none, switchesPerTrial: +(switches / n).toFixed(3), replays });
}
for (const stage of STAGE_IDS) for (const [v, version] of Object.entries(versions)) for (const scene of ['reach', 'glass', 'high', 'short', 'wide', 'coverage'] as const) for (const side of ['near', 'far'] as Team[]) {
  let wins = 0, points = 0, switches = 0, hits = 0, fails = 0, replays = 0, ticks = 0;
  for (let i = 0; i < SEEDS; i++) {
    const p = new PracticePoint(scene, 16 + i * 7919, undefined, physicalBuildsV1(stageSetup(stage).setup), side, undefined, version);
    while (!p.result && p.tick < 900) { p.step(null); }
    switches += flightSwitches(p.events as any[]); for (const e of p.events as any[]) if (e.kind === 'stroke') hits++;
    points++; wins += Number(p.result?.winner === 'near'); ticks += p.tick; replays += Number(parity(p));
    const t: any = [...p.events].reverse().find(e => e.kind === 'point'); if (t?.reason === 'second_bounce') fails++;
  }
  out.auto.push({ stage, v, scene, side, points, nearWins: wins, switchesPerPoint: +(switches / points).toFixed(3), hits, secondBounce: fails, meanTicks: +(ticks / points).toFixed(1), replays });
}
console.log(JSON.stringify(out));
