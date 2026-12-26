import { expect, test } from 'vitest';
import { HAND_BACK_MS, HandBack, readControl, writeControl } from './controlMode';

const phone = () => { const kept = new Map<string, string>(); return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }; };
const SPEED = 'padel_rtg_collection_b_ordinary_auto_speed_v1';

test('a phone without a choice, and a damaged one, play Assisted; a choice is kept', () => {
  const store = phone(); expect(readControl(store)).toBe('assisted');
  for (const mode of ['manual', 'auto', 'assisted'] as const) { writeControl(mode, store); expect(readControl(store)).toBe(mode); }
  expect(readControl({ getItem: () => '{' })).toBe('assisted');
});
test('Auto brings a pace of its own and keeps one chosen before', () => {
  const store = phone(); writeControl('manual', store); expect(store.getItem(SPEED)).toBeNull();
  writeControl('auto', store); expect(store.getItem(SPEED)).toBe('2');
  store.setItem(SPEED, '3'); writeControl('auto', store); expect(store.getItem(SPEED)).toBe('3');
});
test('the pace comes back a moment after the last touch, never during one, and not after 1x was chosen', () => {
  const back = new HandBack<number>(); back.choose(3);
  expect(back.frame(0, false, false)).toBeUndefined();
  expect(back.frame(5000, true, true)).toBeUndefined();
  expect(back.frame(5000 + HAND_BACK_MS - 1, false, true)).toBeUndefined();
  expect(back.frame(5000 + HAND_BACK_MS, false, true)).toBe(3);
  back.choose(undefined); expect(back.frame(99999, false, true)).toBeUndefined();
});
test('a pause does not count as waiting: the whole moment is given again after it', () => {
  const back = new HandBack<number>(); back.choose(3);
  back.frame(1000, true, true); back.frame(1100, false, true); back.resumed();
  expect(back.frame(60_000, false, true)).toBeUndefined();
  expect(back.frame(60_000 + HAND_BACK_MS - 1, false, true)).toBeUndefined();
  expect(back.frame(60_000 + HAND_BACK_MS, false, true)).toBe(3);
});
