import { describe, expect, it, vi } from 'vitest';
import { CourtJoystick, HELD_FAMILY_V2 } from './joystick';

describe('Stage 4 mobile thumb-stick directional visual feedback', () => {
  it('sets engaged and pressure/lob data-aim-dir attributes during drag and clears them on release', () => {
    const court = Object.assign(new EventTarget(), {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 640, right: 320, bottom: 640, x: 0, y: 0, toJSON: () => ({}) }),
      setPointerCapture: vi.fn<(id: number) => void>(),
      releasePointerCapture: vi.fn<(id: number) => void>(),
      hasPointerCapture: vi.fn<(id: number) => boolean>(() => true),
    }) as unknown as HTMLElement;

    const props = new Map<string, string>();
    const stick = {
      hidden: true,
      dataset: {} as Record<string, string | undefined>,
      style: {
        left: '',
        top: '',
        setProperty: (k: string, v: string) => props.set(k, v),
        removeProperty: (k: string) => props.delete(k),
      },
    } as unknown as HTMLElement;

    const aimer = new CourtJoystick(court, stick, () => true, (x) => x >= 0.6, true, true, HELD_FAMILY_V2);

    const emit = (type: string, fields: Record<string, unknown>) => {
      const ev = new Event(type);
      for (const [k, v] of Object.entries(fields)) {
        Object.defineProperty(ev, k, { value: v, configurable: true });
      }
      court.dispatchEvent(ev);
    };

    emit('pointerdown', { button: 0, pointerId: 7, clientX: 250, clientY: 400, timeStamp: 100 });
    expect(stick.hidden).toBe(false);
    expect(stick.dataset.engaged).toBe('true');

    // Drag upward (negative Y -> pressure shot family)
    emit('pointermove', { pointerId: 7, clientX: 250, clientY: 360, timeStamp: 120 });
    expect(stick.dataset.aimDir).toBe('pressure');

    // Drag downward (positive Y -> lob/finesse shot family)
    emit('pointermove', { pointerId: 7, clientX: 250, clientY: 448, timeStamp: 140 });
    expect(stick.dataset.aimDir).toBe('lob');

    // Release clears visual state cleanly
    emit('pointerup', { pointerId: 7, clientX: 250, clientY: 448, timeStamp: 160 });
    expect(stick.hidden).toBe(true);
    expect(stick.dataset.engaged).toBeUndefined();
    expect(stick.dataset.aimDir).toBeUndefined();

    aimer.destroy();
  });
});
