/**
 * How well the player obeys the thumb, measured on the real joystick, clock and match rules: time from touch to step and to turn,
 * how much of a rally the thumb is not obeyed, and what the step law does to the share of points won.
 *
 *   node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/step-law.ts [--sets=400] [--modes]
 */
import { newGame } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { CourtJoystick } from '../src/experimental/livePractice/joystick';
import { NEUTRAL_BUILD, PracticePoint, speedOf, stance, STYLE_PROFILES } from '../src/experimental/livePractice/simulation';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import { computeCourtStageRect, projectCourtToStage } from '../src/experimental/integratedMatch/courtProjection';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';

const SETS = Number(process.argv.find(a => a.startsWith('--sets='))?.slice(7) ?? '400'), TICK = 1000 / 60, W = 393, H = 852, MODES = process.argv.includes('--modes');
const stage = computeCourtStageRect(W, H, 'Cplus');
const onScreen = (p: { x: number; z: number }) => projectCourtToStage(p.x, 0, p.z, stage, 'Cplus');

/** One thumb on a phone court of 393 x 852. */
function thumb() {
  const court = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0, right: W, bottom: H, width: W, height: H }), setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false }) as unknown as HTMLElement;
  const stick = { dataset: {}, style: { setProperty() {}, removeProperty() {} } } as unknown as HTMLElement;
  const input = new CourtJoystick(court, stick, () => true); input.thumb = 'move';
  return { input, send(type: string, clientX: number, clientY: number, at: number) { const e = Object.assign(new Event(type), { pointerId: 1, clientX, clientY, button: 0 }); Object.defineProperty(e, 'timeStamp', { value: at }); court.dispatchEvent(e); } };
}
/** An open rally with the player standing in the middle of the half. */
const LAW = !process.argv.includes('--old');
function rally() { const p = new PracticePoint('reach', 7, undefined, LAW ? { alex: { ...NEUTRAL_BUILD, step: 1 } } : {}); while (p.ready) p.step(null); const a = p.athletes[0]!; Object.assign(a, { x: 0, z: 5, vx: 0, vz: 0, stroke: null }); return p; }

/** The thumb goes `travel` px along `angle` at 400 px a second, then stays. Milliseconds from touch. */
function answer(angle: number, travel: number) {
  const point = rally(), a = point.athletes[0]!, { input, send } = thumb(), from = onScreen(a), dx = Math.cos(angle), dy = Math.sin(angle);
  send('pointerdown', 120, 600, 0);
  let step = -1, full = -1, top = 0, way = 0;
  for (let k = 1; k <= 36; k++) {
    const d = Math.min(travel, 400 * k * TICK / 1000);
    send('pointermove', 120 + dx * d, 600 + dy * d, k * TICK); point.step(input.sample());
    const now = onScreen(a), moved = (now.x - from.x) * dx + (now.y - from.y) * dy, speed = Math.hypot(a.vx, a.vz);
    if (step < 0 && moved >= 2) step = k * TICK;
    if (full < 0 && speed >= .9 * speedOf(a)) full = k * TICK;
    top = Math.max(top, speed / speedOf(a)); way = Math.atan2(now.y - from.y, now.x - from.x);
  }
  return { step: Math.round(step), full: full < 0 ? null : Math.round(full), top: `${Math.round(100 * top)}%`, off: `${Math.round(Math.abs(way - angle) * 180 / Math.PI)}°` };
}
/** Running left with the thumb `out` px away, then back at 400 px a second: until the athlete goes right. */
function turn(out: number) {
  const point = rally(), a = point.athletes[0]!, { input, send } = thumb(); a.x = 3; send('pointerdown', 200, 600, 0);
  for (let k = 1; k <= 24; k++) { send('pointermove', 200 - Math.min(out, k * 8), 600, k * TICK); point.step(input.sample()); }
  for (let k = 1; k <= 60; k++) { send('pointermove', 200 - out + k * 400 * TICK / 1000, 600, (24 + k) * TICK); point.step(input.sample()); if (a.vx > 0) return Math.round(k * TICK); }
  return null;
}

/** Where the pair's own Auto would send the player now. Read from the rules' private state: a measurement only. */
function wished(point: PracticePoint): { x: number; z: number } {
  const p = point as unknown as { plan?: { chaser: { id: string }; ball: { x: number; y: number; z: number } }; coverage?: { target: { x: number; z: number } }; ball: { x: number; hitter: string }; restDepth(team: string, profile: unknown): number };
  if (p.ball.hitter === 'far' && p.plan) return p.plan.chaser.id === 'alex' ? stance('near', p.plan.ball as never) : p.coverage?.target ?? point.athletes[0]!;
  return { x: point.athletes[0]!.lane * 2.25 + p.ball.x * .16, z: p.restDepth('near', STYLE_PROFILES[point.styles.near]) };
}
/**
 * A person who leads the whole time: they run where the pair's own Auto would send them, `late` ticks behind, and with `walk` they
 * also step towards the middle of their side before the serve. Auto itself is `late` = Infinity.
 */
function play(setup: SportingSetup, late: number, walk: boolean, sum: { points: number; won: number; ticks: number; still: number; stroke: number }): void {
  const recorder = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!recorder.finished) {
    const point = recorder.newPoint(), me = point.athletes[0]!, wishes: Array<{ x: number; z: number }> = [];
    while (!point.result && recorder.withinBudget(point)) {
      const waits = point.hits === 0;
      sum.ticks++; if (waits) sum.still++; else if (me.stroke) sum.stroke++;
      if (late === Infinity) { point.step(null); continue; }
      if (late < 0) { point.step({ x: 0, z: 0 }); continue; } // Manual control with the phone on the table.
      wishes.push(wished(point));
      const wish = wishes[Math.max(0, wishes.length - 1 - late)]!, d = Math.max(.9, Math.hypot(wish.x - me.x, wish.z - me.z));
      point.step(waits && !walk ? null : { x: (wish.x - me.x) / d, z: (wish.z - me.z) / d });
    }
    sum.points++; sum.won += Number(point.result?.winner === 'near'); recorder.complete(point);
  }
}
async function main() {
  const near = onScreen({ x: 0, z: 5 }); console.log('pixels a metre at z 5: across', (onScreen({ x: 1, z: 5 }).x - near.x).toFixed(1), 'along', (onScreen({ x: 0, z: 5.5 }).y - onScreen({ x: 0, z: 4.5 }).y).toFixed(1));
  for (const travel of [15, 25, 35, 50]) console.log(`thumb goes ${travel} px`, 'right', answer(0, travel), 'forward', answer(-Math.PI / 2, travel), 'diagonal', answer(-Math.PI / 4, travel));
  console.log('turn back after 30, 60, 120 px:', [30, 60, 120].map(turn).join(', '), 'ms');
  if (!SETS) return;
  const authority = new MemoryAuthority(), game = () => newGame(authority, 'rpg3', false, false, 2, true, true, true, true);
  let state = await game().open(BASE_SEED);
  await game().write(state, { type: 'prepare', args: [false, 'balanced'], courtSideV1: 'right' } as Parameters<ReturnType<typeof game>['write']>[1]);
  state = await game().open(BASE_SEED);
  const { stepLawV1: _mark, kitLawV1: _kit, depthLawV1: _depth, ...first } = preparedLiveSetup(state.save.delta, state.save.rpg!)!;
  for (const more of [0, 8]) {
    const base = { ...first, athletes: first.athletes.map(a => ({ ...a, effective: { power: a.effective.power + more, agility: a.effective.agility + more, control: a.effective.control + more } })) } as unknown as SportingSetup;
    // `--modes`: only the lines that compare the three ways to control, all under the step law.
    const lines: Array<[string, number, boolean]> = MODES ? [['Auto or Assisted, never touched', Infinity, false], ['Manual, 0.1 s late', 6, false], ['Manual, 0.25 s late', 15, false], ['Manual, 0.5 s late', 30, false], ['Manual, never touched', -1, true]] : [['Auto', Infinity, false], ['person 0.1 s late', 6, false], ['person 0.25 s late', 15, false], ['person 0.1 s late, walks before the serve', 6, true]];
    for (const [name, late, walk] of lines) for (const law of MODES ? ['step law'] : ['before', 'step law']) {
      const sum = { points: 0, won: 0, ticks: 0, still: 0, stroke: 0 }, setup = law === 'before' ? base : { ...base, stepLawV1: 1 as const };
      for (let k = 0; k < SETS; k++) play({ ...setup, seed: `${base.seed}s${k}` }, late, walk, sum);
      console.log(more ? 'later' : 'first set', name, law, `points ${(100 * sum.won / sum.points).toFixed(1)}% of ${sum.points}; waiting for the serve ${Math.round(100 * sum.still / sum.ticks)}%, in a stroke ${Math.round(100 * sum.stroke / sum.ticks)}% of the time`);
    }
  }
}
void main();
