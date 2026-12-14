/** Screen-space cue silhouettes for authoritative events, never for a forecast.
 * No enclosed marker can be mistaken for the moving ball or landing target.
 */
export type CourtGlyphKind = 'contact' | 'bounce' | 'glass';
type Point = readonly [number, number];
type Line = readonly Point[];
export function observedCourtGlyph(kind: CourtGlyphKind, radius: number): readonly Line[] {
  if (kind === 'bounce') return [[[-radius, -2], [-radius * .62, 2], [radius * .62, 2], [radius, -2]]];
  if (kind === 'glass') return [
    [[-radius, -3.5], [-radius * .36, -3.5]],
    [[-radius * .82, .5], [radius * .82, .5]],
    [[radius * .36, 4.5], [radius, 4.5]],
  ];
  return [
    [[-radius, -3], [-radius * .56, 0]],
    [[-radius, 3], [-radius * .56, 0]],
    [[radius, -3], [radius * .56, 0]],
    [[radius, 3], [radius * .56, 0]],
  ];
}
