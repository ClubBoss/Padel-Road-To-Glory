import { describe, expect, it } from 'vitest';
import { CourtJoystick, HELD_FAMILY_V2 } from './joystick';
import { PointClosure, PracticePoint, RACKET_COORDINATION_V1, replayPoint } from './simulation';
import type { Ball } from './ball';
import { stopAtNet } from './ball';

const aim = { x: .8, y: -1 };
/** Holds the aim for `hold` ticks once the rival has hit, then lifts the thumb. */
function play(seed: number, hold: number, lift: 'keep' | 'drop') {
  const point = new PracticePoint('serve', seed, undefined, { alex: { power: 5, agility: 5, control: 5, charge: 1 } } as never, 'near', { server: 'leo', attempt: 1, deuce: true } as never, RACKET_COORDINATION_V1 as never);
  let ticks = 0, charge = 0;
  while (!point.result && point.tick < 1500) {
    const mine = point.ball.hitter === 'far' && point.hits > 0 && !point.athletes[0]!.stroke;
    const consumed = point.aimCommand?.phase === 'release' || point.aimCommand?.phase === 'committed';
    ticks = mine && !consumed ? ticks + 1 : 0;
    const down = ticks > 0 && ticks <= hold, kept = ticks > hold && lift === 'keep';
    point.step(null, down || kept ? aim : null, { held: down || kept, ...(kept ? { kept: true as const } : {}) });
    if (ticks === hold) charge = point.athletes[0]!.preparation ?? 0;
    if (kept && !point.athletes[0]!.stroke && ticks > hold + 1) expect(point.athletes[0]!.preparation).toBeCloseTo(charge, 9);
  }
  return point;
}
const aimed = (p: PracticePoint) => p.events.filter(e => e.kind === 'stroke' && e.actor === 'alex' && e.resolved === 'pressure').length;

describe('an aim kept after the thumb is lifted', () => {
  it('plays the chosen stroke with the strength reached, where a dropped aim plays nothing of the kind', () => {
    let keep = 0, drop = 0;
    for (let seed = 1; seed <= 25; seed++) { keep += aimed(play(seed, 14, 'keep')); drop += aimed(play(seed, 14, 'drop')); }
    expect(keep).toBeGreaterThan(8); expect(drop).toBeLessThan(keep / 3);
  });

  it('is part of the record and replays tick by tick', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const p = play(seed, 14, 'keep'), again = replayPoint(JSON.parse(JSON.stringify(p.replayData())));
      expect(again.replayData()).toEqual(p.replayData()); expect(again.athletes).toEqual(p.athletes);
    }
  });

  function thumb() {
    const court = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0, right: 390, bottom: 760, width: 390, height: 760 }), setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false }) as unknown as HTMLElement;
    const stick = { dataset: {}, style: { setProperty() {}, removeProperty() {} } } as unknown as HTMLElement;
    const pad = new CourtJoystick(court, stick, () => true, () => true, true, true, HELD_FAMILY_V2, true);
    pad.thumb = 'aim'; pad.keeps = () => true;
    let time = 0;
    const fire = (type: string, clientX: number, clientY: number) => { const e = Object.assign(new Event(type), { pointerId: 1, button: 0, clientX, clientY }); Object.defineProperty(e, 'timeStamp', { value: time += 40 }); court.dispatchEvent(e); };
    return { pad, fire };
  }

  it('keeps the drag, takes a new one without a break and lets go on a tap without a swing', () => {
    const { pad, fire } = thumb();
    fire('pointerdown', 300, 500); fire('pointermove', 340, 460);
    const first = pad.sample(); expect(pad.sampleRacket()).toEqual({ held: true });
    fire('pointerup', 340, 460);
    expect(pad.sample()).toEqual(first); expect(pad.sampleRacket()).toEqual({ held: true, kept: true }); expect(pad.keptFor).toBe(1); expect(pad.engaged()).toBe(true);
    fire('pointerdown', 300, 500);
    expect(pad.sample()).toEqual(first);
    fire('pointermove', 260, 460);
    expect(pad.sample()!.x).toBeLessThan(0); expect(pad.sampleRacket()).toEqual({ held: true });
    fire('pointerup', 260, 460); expect(pad.sampleRacket().kept).toBe(true);
    fire('pointerdown', 300, 500); fire('pointerup', 300, 500);
    expect(pad.keptFor).toBeUndefined();
    pad.sample(); expect(pad.sampleRacket()).toEqual({ held: false });
    expect(pad.engaged()).toBe(false);
  });

  it('goes with the stroke it was made for', () => {
    const { pad, fire } = thumb();
    fire('pointerdown', 300, 500); fire('pointermove', 340, 460); pad.sample(); pad.sampleRacket(); fire('pointerup', 340, 460);
    pad.letGo(); pad.sample();
    expect(pad.sampleRacket()).toEqual({ held: false }); expect(pad.engaged()).toBe(false);
  });
});

describe('a ball in the net', () => {
  it('drops on the side it came from and stays there', () => {
    for (const from of [1, -1]) for (const y of [.1, .4, .8]) {
      const point = { result: { winner: 'far', reason: 'net' }, athletes: [], tick: 1, ball: { x: 1, y, z: 0, vx: 4, vy: -1, vz: -from * 20 } as Ball } as unknown as PracticePoint;
      const closure = new PointClosure(point);
      while (!closure.done) { closure.step(); expect(closure.ball.z * from).toBeGreaterThan(0); }
      expect(Math.abs(closure.ball.z)).toBeLessThan(.7); expect(closure.ball.y).toBeLessThan(.1);
      expect(point.ball.z).toBe(0);
    }
    expect(stopAtNet({ x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: -20 } as Ball).z).toBeGreaterThan(0);
  });
});
