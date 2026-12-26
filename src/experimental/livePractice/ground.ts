/**
 * Career World TEST, ground 1: after the Crown matches travel between the four clubs, and every club's court plays its own way. The hall has old,
 * dead turf, the ball sits up on the sandy clay-circuit court and the glass by the sea is lively. The Arena is the court all the other laws
 * were measured on. Both pairs play on the same ground, and the players read the real flight. A set without the mark plays as before,
 * and a change of any number needs a new mark. Measured: docs/ground-1.md.
 */
export type Ground = 0 | 1 | 2 | 3;
export type GroundMark = { readonly groundV1?: Ground };
export const isGround = (v: unknown): v is Ground => v === 0 || v === 1 || v === 2 || v === 3;
export const hasGroundMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'groundV1'));

/** Shares of the usual bounce height speed, of the pace kept on the turf and of the pace kept by the glass. */
export type Bounce = Readonly<{ lift: number; grip: number; glass: number }>;
export const BOUNCE: Readonly<Record<Ground, Bounce>> = {
  0: { lift: .8, grip: .92, glass: 1 },
  1: { lift: 1.13, grip: .91, glass: .98 },
  2: { lift: 1.05, grip: 1.05, glass: 1.2 },
  3: { lift: 1, grip: 1, glass: 1 },
};
