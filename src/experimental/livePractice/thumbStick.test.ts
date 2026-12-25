import { describe, expect, it } from 'vitest';
import { CourtJoystick, HELD_FAMILY_V2 } from './joystick';

/** A phone court of 320 x 568 and one thumb. */
function rig(kind: 'move' | 'aim' | undefined) {
  const state = { on: true, cancelled: 0 };
  const court = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0, right: 320, bottom: 568, width: 320, height: 568 }), setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false }) as unknown as HTMLElement;
  const stick = { dataset: {}, style: { setProperty() {}, removeProperty() {} } } as unknown as HTMLElement;
  const input = kind === 'move' ? new CourtJoystick(court, stick, () => state.on) : new CourtJoystick(court, stick, () => state.on, () => true, true, true, HELD_FAMILY_V2, true, () => { state.cancelled++; });
  input.thumb = kind;
  let time = 0;
  const send = (type: string, clientX: number, clientY: number) => { const e = Object.assign(new Event(type), { pointerId: 1, clientX, clientY, button: 0 }); Object.defineProperty(e, 'timeStamp', { value: time += 200 }); court.dispatchEvent(e); };
  return { input, send, state };
}
describe('Career World thumb', () => {
  it('reaches a full lob from the bottom edge of the screen', () => {
    for (const [kind, full] of [['aim', true], [undefined, false]] as const) { const { input, send } = rig(kind);
      send('pointerdown', 250, 540); send('pointermove', 250, 562); expect(input.sample()!.z === 1).toBe(full); }
  });
  it('turns back at once after a long drag', () => {
    const { input, send } = rig('move');
    send('pointerdown', 80, 300); send('pointermove', 240, 300); expect(input.sample()!.x).toBe(1);
    send('pointermove', 140, 300); expect(input.sample()!.x).toBeLessThan(-.7);
  });
  it('keeps the hold while the thumb passes the middle from a drive to a lob, and lifting takes the stroke back', () => {
    const { input, send, state } = rig('aim');
    send('pointerdown', 240, 300); send('pointermove', 210, 262); expect(input.sample()!.z).toBeLessThan(0); expect(input.sampleRacket().held).toBe(true);
    send('pointermove', 239, 299); expect(input.sampleRacket().held).toBe(true); expect(state.cancelled).toBe(0);
    send('pointermove', 210, 338); expect(input.sample()!.z).toBeGreaterThan(0);
    send('pointerup', 210, 338); expect(state.cancelled).toBe(1); expect(input.sampleRacket()).toEqual({ held: false });
  });
  it('takes a thumb that was put down between two points, and forgets one that was lifted', () => {
    const { input, send, state } = rig('aim');
    state.on = false; send('pointerdown', 240, 300); expect(input.sampleRacket().held).toBe(false);
    state.on = true; expect(input.sampleRacket().held).toBe(true); send('pointerup', 240, 300); input.sampleRacket();
    state.on = false; send('pointerdown', 240, 300); send('pointerup', 240, 300); state.on = true; expect(input.sampleRacket().held).toBe(false);
  });
});
