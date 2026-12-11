import {IDENTITY_POSE, PoseTransform, SpriteFrame} from './motion';
import {clamp01, dampedOscillation, easeInOutSine, easeOutBack, easeOutCubic, segment} from './easing';

/**
 * Character reactions: short, readable, personality-driven, layered on existing frames
 * (`celebrate` bitmap for winners; `ready` + posture for everyone else). No new rig needed.
 */
export type Temperament = 'composed' | 'fiery' | 'playful' | 'stoic';
export type ReactionKind =
  | 'win_fist' // controlled fist-pump (composed)
  | 'win_roar' // big leap + hold (fiery)
  | 'win_hop' // light hop, grin (playful)
  | 'win_nod' // understated nod (stoic)
  | 'lose_shake' // head shake, shoulders drop
  | 'lose_hips' // hands-on-hips slump
  | 'lose_racket' // looks at racket, small exhale
  | 'acknowledge' // opponent nods to good shot
  | 'partner_cheer'; // teammate joins in, shorter

export interface ReactionPlan {
  readonly kind: ReactionKind;
  readonly frame: SpriteFrame;
  readonly duration: number;
  /** Delay before starting (s) relative to reaction beat start. */
  readonly delay: number;
  /** Optional readable emote tag UI may surface (icon/bubble); never a text requirement. */
  readonly emote?: 'star' | 'sweat' | 'spark' | 'dots';
}

export function pickWinnerReaction(t: Temperament, opts: {bigPoint?: boolean} = {}): ReactionPlan {
  const big = !!opts.bigPoint;
  switch (t) {
    case 'fiery': return {kind: 'win_roar', frame: 'celebrate', duration: big ? 1.6 : 1.1, delay: 0, emote: big ? 'spark' : undefined};
    case 'playful': return {kind: 'win_hop', frame: 'celebrate', duration: 1.0, delay: 0, emote: 'star'};
    case 'stoic': return {kind: 'win_nod', frame: 'ready', duration: 0.8, delay: 0.1};
    default: return {kind: 'win_fist', frame: 'celebrate', duration: big ? 1.3 : 0.9, delay: 0};
  }
}
export function pickLoserReaction(t: Temperament, cause: 'outplayed' | 'own_error'): ReactionPlan {
  if (cause === 'outplayed') return {kind: 'acknowledge', frame: 'ready', duration: 0.8, delay: 0.25};
  if (t === 'fiery') return {kind: 'lose_racket', frame: 'ready', duration: 1.0, delay: 0.15, emote: 'sweat'};
  if (t === 'stoic') return {kind: 'lose_shake', frame: 'ready', duration: 0.7, delay: 0.3};
  return {kind: 'lose_hips', frame: 'ready', duration: 1.0, delay: 0.25, emote: 'dots'};
}

/** Pose at local time `s` seconds since the plan's own start (after delay). Pivot = feet. */
export function reactionPose(kind: ReactionKind, s: number, duration: number): PoseTransform {
  const u = clamp01(s / duration);
  switch (kind) {
    case 'win_fist': {
      const pump = Math.sin(Math.PI * segment(u, 0.05, 0.45));
      const rock = dampedOscillation(segment(u, 0.45, 1), 2, 3) * 0.02;
      return {dx: 0, dy: -2.5 * pump, rot: rock, scaleX: 1 - 0.02 * pump, scaleY: 1 + 0.045 * pump, shadow: 1 - 0.1 * pump};
    }
    case 'win_roar': {
      const crouch = Math.sin(Math.PI * segment(u, 0, 0.18)) * 3.5;
      const leap = Math.sin(Math.PI * segment(u, 0.18, 0.5));
      const hold = (1 - easeInOutSine(segment(u, 0.6, 1)));
      return {dx: 0, dy: crouch - 13 * leap, rot: -0.04 * leap * hold, scaleX: 1 + 0.05 * (crouch / 3.5) - 0.04 * leap, scaleY: 1 - 0.07 * (crouch / 3.5) + 0.07 * leap, shadow: 1 - 0.3 * leap};
    }
    case 'win_hop': {
      const h1 = Math.abs(Math.sin(Math.PI * 2 * segment(u, 0, 0.6))) * (1 - segment(u, 0.4, 0.6));
      return {dx: Math.sin(u * 6) * 1.2, dy: -7 * h1, rot: Math.sin(u * Math.PI * 4) * 0.05 * (1 - u), scaleX: 1, scaleY: 1 + 0.04 * h1, shadow: 1 - 0.22 * h1};
    }
    case 'win_nod': {
      const n = Math.sin(Math.PI * segment(u, 0.1, 0.5));
      return {...IDENTITY_POSE, dy: 1.2 * n, rot: 0.025 * n};
    }
    case 'lose_shake': {
      const slump = easeOutCubic(segment(u, 0, 0.35)) * (1 - easeInOutSine(segment(u, 0.75, 1)));
      return {dx: Math.sin(u * Math.PI * 7) * 1.4 * slump, dy: 2 * slump, rot: Math.sin(u * Math.PI * 6) * 0.02 * slump, scaleX: 1, scaleY: 1 - 0.02 * slump, shadow: 1};
    }
    case 'lose_hips': {
      const slump = easeOutBack(segment(u, 0, 0.35), 0.8) * (1 - easeInOutSine(segment(u, 0.8, 1)));
      return {dx: 0, dy: 3 * slump, rot: 0.045 * slump, scaleX: 1 + 0.02 * slump, scaleY: 1 - 0.045 * slump, shadow: 1};
    }
    case 'lose_racket': {
      const look = easeOutCubic(segment(u, 0, 0.3)) * (1 - easeInOutSine(segment(u, 0.75, 1)));
      return {dx: -1.5 * look, dy: 2.2 * look, rot: -0.06 * look, scaleX: 1, scaleY: 1 - 0.03 * look, shadow: 1};
    }
    case 'acknowledge': {
      const n = Math.sin(Math.PI * segment(u, 0.05, 0.6));
      return {...IDENTITY_POSE, dy: 1.6 * n, rot: 0.03 * n};
    }
    case 'partner_cheer': {
      const h = Math.sin(Math.PI * segment(u, 0, 0.5));
      return {dx: 0, dy: -4 * h, rot: 0, scaleX: 1, scaleY: 1 + 0.03 * h, shadow: 1 - 0.1 * h};
    }
  }
}
