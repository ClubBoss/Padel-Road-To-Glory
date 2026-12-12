import {describe, expect, it} from 'vitest';
import {
  CONTACT_AT, ballSettle, cameraPushAt, emit, frameFor, hitStopMs, pickLoserReaction, pickWinnerReaction, planClosure,
  presentationTier, SIGNATURE_PER_MATCH, reactionPose, runCycle, selectEffect, stepParticles, strokePose, timeScaleAt, mulberry32, splitStep,
} from './index';

describe('stroke motion', () => {
  it('anticipates before contact and recovers to neutral', () => {
    const early = strokePose('forehand', 0.2);
    expect(early.dy).toBeGreaterThan(0); // load crouch
    const end = strokePose('forehand', 1);
    expect(Math.abs(end.rot)).toBeLessThan(1e-6);
    expect(Math.abs(end.dx)).toBeLessThan(1e-6);
  });
  it('smash leaps higher than forehand and shrinks shadow', () => {
    const c = CONTACT_AT.smash + 0.04;
    expect(strokePose('smash', c).dy).toBeLessThan(strokePose('forehand', CONTACT_AT.forehand).dy);
    expect(strokePose('smash', c).shadow).toBeLessThan(1);
  });
  it('mirrors lean for sides', () => {
    expect(strokePose('forehand', 0.46, 1).rot).toBeCloseTo(-strokePose('forehand', 0.46, -1).rot, 6);
  });
  it('hit-stop is selective and zero under reduced motion', () => {
    expect(hitStopMs('forehand')).toBe(0);
    expect(hitStopMs('smash', {decisive: true})).toBeGreaterThan(hitStopMs('smash'));
    expect(hitStopMs('smash', {decisive: true, reduced: true})).toBe(0);
  });
  it('run cycle and split-step are bounded', () => {
    for (let i = 0; i <= 20; i++) {
      expect(Math.abs(runCycle(i / 20, 1).dy)).toBeLessThanOrEqual(3.3);
      expect(splitStep(i / 20).scaleY).toBeGreaterThan(0.9);
    }
  });
  it('picks existing frames', () => {
    expect(frameFor({moving: false, stridePhase: 0})).toBe('ready');
    expect(frameFor({moving: true, stridePhase: 0.7})).toBe('runB');
    expect(frameFor({moving: false, stridePhase: 0, stroke: 'backhand', strokeT: 0.5})).toBe('backhand');
  });
});

describe('point closure', () => {
  it('never changes the score before the ball is dead and reaction is underway', () => {
    for (const e of ['winner_floor', 'winner_glass', 'error_net', 'error_out', 'double_bounce', 'smash_winner'] as const) {
      const p = planClosure(e);
      const settle = p.beats.find((b) => b.id === 'settle')!;
      const react = p.beats.find((b) => b.id === 'reaction')!;
      expect(p.scoreAt).toBeGreaterThan(settle.end);
      expect(react.start).toBeLessThan(p.scoreAt);
      expect(p.total).toBeGreaterThan(p.scoreAt);
    }
  });
  it('slow-down is bounded and reduced motion disables it', () => {
    const p = planClosure('smash_winner');
    for (let t = 0; t < p.total; t += 0.05) {
      const s = timeScaleAt(p, t);
      expect(s).toBeGreaterThanOrEqual(0.6 - 1e-9);
      expect(s).toBeLessThanOrEqual(1);
      expect(cameraPushAt(p, t)).toBeLessThanOrEqual(p.cameraPush + 1e-9);
    }
    const r = planClosure('smash_winner', {reduced: true});
    expect(timeScaleAt(r, 0.5)).toBe(1);
    expect(r.cameraPush).toBe(0);
  });
  it('match point lengthens the reaction', () => {
    expect(planClosure('winner_floor', {matchPoint: true}).total).toBeGreaterThan(planClosure('winner_floor').total);
  });
  it('ball settles with decaying bounces then stops', () => {
    let last = Infinity; let dead = false;
    for (let t = 0; t < 3; t += 0.01) {
      const s = ballSettle(t, 120);
      expect(s.height).toBeGreaterThanOrEqual(0);
      if (s.dead) dead = true;
    }
    expect(dead).toBe(true);
    const first = Math.max(...Array.from({length: 40}, (_, i) => ballSettle(i * 0.01, 120, 22).height));
    expect(first).toBeLessThanOrEqual(22.001);
    void last;
  });
});

describe('reactions', () => {
  it('winner and loser are staggered', () => {
    const w = pickWinnerReaction('composed');
    const l = pickLoserReaction('composed', 'outplayed');
    expect(l.delay).toBeGreaterThan(w.delay);
  });
  it('fiery big-point reaction is longest and uses celebrate bitmap', () => {
    const f = pickWinnerReaction('fiery', {bigPoint: true});
    expect(f.frame).toBe('celebrate');
    expect(f.duration).toBeGreaterThan(pickWinnerReaction('playful').duration);
  });
  it('all reaction poses finish neutral', () => {
    for (const k of ['win_fist', 'win_roar', 'win_hop', 'win_nod', 'lose_shake', 'lose_hips', 'lose_racket', 'acknowledge', 'partner_cheer'] as const) {
      const p = reactionPose(k, 1, 1);
      expect(Math.abs(p.dy)).toBeLessThan(0.3);
      expect(Math.abs(p.rot)).toBeLessThan(0.01);
    }
  });
});

describe('selective spectacle', () => {
  const idle = {rallyCount: 0, sinceLast: 9};
  it('ordinary contacts get nothing; decisive ones get little', () => {
    expect(selectEffect({kind: 'ordinary', decisive: false, budget: idle})).toBeNull();
    expect(selectEffect({kind: 'ordinary', decisive: true, budget: idle})).toBe('chalk_puff');
  });
  it('respects budget, cooldown and reduced motion', () => {
    expect(selectEffect({kind: 'smash', decisive: false, budget: {rallyCount: 2, sinceLast: 9}})).toBeNull();
    expect(selectEffect({kind: 'recovery', decisive: false, budget: {rallyCount: 0, sinceLast: 0.2}})).toBeNull();
    expect(selectEffect({kind: 'smash', decisive: true, reduced: true, budget: idle})).toBeNull();
    expect(selectEffect({kind: 'smash', decisive: true, matchPoint: true, budget: idle})).toBe('match_sparks');
  });
  it('particles are deterministic and expire', () => {
    const a = emit('glass_dust', 10, 10, 7); const b = emit('glass_dust', 10, 10, 7);
    expect(a).toEqual(b);
    let ps = a; for (let i = 0; i < 100; i++) ps = stepParticles(ps, 0.02);
    expect(ps.length).toBe(0);
    expect(mulberry32(1)()).toBe(mulberry32(1)());
  });
});

describe('presentation tiers (effect-budget reconciliation)', () => {
  const base = {kind: 'smash' as const, decisive: true, signaturesUsed: 0, sinceLastSignature: 99};
  it('signature only for decisive smash or match point', () => {
    expect(presentationTier(base)).toBe('signature');
    expect(presentationTier({...base, kind: 'glass'})).toBe('selective');
    expect(presentationTier({...base, kind: 'glass', matchPoint: true})).toBe('signature');
    expect(presentationTier({...base, decisive: false})).toBe('selective');
    expect(presentationTier({...base, kind: 'ordinary', decisive: false})).toBe('restrained');
  });
  it('respects per-match cap, cooldown and reduced motion', () => {
    expect(presentationTier({...base, signaturesUsed: SIGNATURE_PER_MATCH})).toBe('selective');
    expect(presentationTier({...base, sinceLastSignature: 5})).toBe('selective');
    expect(presentationTier({...base, sinceLastSignature: 5, matchPoint: true})).toBe('signature');
    expect(presentationTier({...base, reduced: true})).toBe('restrained');
  });
});
