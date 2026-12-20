import { expect, it } from 'vitest';
import type { OpponentPolicyV1 } from './opponentPolicyV1';
import { PracticePoint, RACKET_D23_STAMINA_CAREER, replayPoint, type RacketVersion, type ServeSpec } from './simulation';
import { fullStamina } from './unifiedStamina';

// Intentionally pin the wire identity independently from the implementation.
const variant = 'racket-d23-rpg-stamina-a633-1' as RacketVersion;
const rivals: OpponentPolicyV1 = { version: 1, far: ['all_rounder', 'defensive_retriever'] };
const serve: ServeSpec = { server:'mia', deuce:true, attempt:1 };
const point = (version: RacketVersion, spec = serve) =>
  new PracticePoint('serve', 16, undefined, undefined, 'near', spec, version, undefined, rivals, fullStamina());

it('rejects the career law without a legal served point, frozen opponents and Unified Stamina', () => {
  expect(() => new PracticePoint('glass', 16, undefined, undefined, 'near', undefined, variant, undefined, rivals, fullStamina())).toThrow('A633 career');
  expect(() => new PracticePoint('serve', 16, undefined, undefined, 'near', serve, variant, undefined, undefined, fullStamina())).toThrow();
  expect(() => new PracticePoint('serve', 16, undefined, undefined, 'near', serve, variant, undefined, rivals)).toThrow();
});

it('plays and independently replays ordinary serves under the isolated rule identity', () => {
  for (const kind of [RACKET_D23_STAMINA_CAREER, variant]) {
    const p = point(kind);
    while (!p.result && p.tick < 1800) {
      const held = p.tick > 145 && p.tick < 560;
      p.step(null, held ? {x:-0.35,y:-0.7} : null, {held});
    }
    expect(p.result).toBeDefined();
    expect(p.unifiedStaminaV1).toEqual(fullStamina());
    expect(p.athletes.some(a => (a.staminaV1 ?? 1) < 1)).toBe(true);
    expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
    expect(replayPoint(p.replayData()).events).toEqual(p.events);
    if (kind === RACKET_D23_STAMINA_CAREER) expect(p.lastRehearsalAimRisk()).toBeUndefined();
  }
});
