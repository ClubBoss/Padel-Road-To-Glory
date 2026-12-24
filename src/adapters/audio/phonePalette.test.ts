import { expect, it } from 'vitest';
import { buildCourtImpulses, IMPACT_SAMPLE_RATE as R, type CourtImpactKind } from './courtImpacts';
import { PHONE_CUES } from './soundFx';

/** Energy share a phone speaker can play, spectral centre and the time 90% of that energy takes. */
function heard(x: Float32Array) {
  const N = 2048; let all = 0, above = 0, centre = 0;
  for (let b = 1; b < N / 2; b += 2) {
    let re = 0, im = 0; const w = 2 * Math.PI * b / N, f = b * R / N;
    for (let i = 0; i < x.length; i++) { re += x[i]! * Math.cos(w * i); im -= x[i]! * Math.sin(w * i); }
    const p = re * re + im * im; all += p; if (f >= 500) { above += p; centre += p * f; }
  }
  const energy = x.reduce((a, v) => a + v * v, 0); let sum = 0, at = 0;
  while (sum < .9 * energy) sum += x[at++]! ** 2;
  return { share: above / all, centre: centre / above, ms: at / R * 1000 };
}
const palette = (indoor: boolean) => [...buildCourtImpulses(indoor, true)].map(([kind, x]) => ({ kind, ...heard(x) }));

it.each([false, true])('keeps every contact in the band a phone speaker plays (indoor %s)', indoor => {
  for (const p of palette(indoor)) expect(p.share, p.kind).toBeGreaterThan(.6);
});

it.each([false, true])('makes hit, glass, wire, net and turf differ in colour or length (indoor %s)', indoor => {
  const kinds: CourtImpactKind[] = ['racket', 'hard_racket', 'soft_racket', 'glass', 'mesh', 'net', 'turf'];
  const p = palette(indoor).filter(x => kinds.includes(x.kind));
  for (const a of p) for (const b of p) if (a.kind < b.kind)
    expect(Math.hypot(Math.log2(a.centre / b.centre), Math.log2(a.ms / b.ms)), a.kind + ' / ' + b.kind).toBeGreaterThan(.45);
});

it('tells point, important point, game and match apart by rhythm', () => {
  const rhythm = (k: keyof typeof PHONE_CUES) => PHONE_CUES[k].map(n => n[1]).join();
  expect(new Set((['point_win', 'pressure_win', 'game_win', 'set_win', 'fault'] as const).map(rhythm)).size).toBe(5);
  for (const k of ['point', 'pressure', 'game', 'set'] as const) expect(PHONE_CUES[`${k}_win`].at(-1)![0]).toBeGreaterThan(PHONE_CUES[`${k}_loss`].at(-1)![0]);
  for (const notes of Object.values(PHONE_CUES)) for (const [hz] of notes) expect(hz).toBeGreaterThanOrEqual(500);
});
