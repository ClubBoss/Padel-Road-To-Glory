import { COURT_WORLD } from '../integratedMatch/courtProjection';

type CourtPosition = Readonly<{ x: number; z: number }>;

/** The lateral run over a reference half-court, derived from the actual contact
 * to the selected opposite-court target. A parallel drive can hug either glass
 * without being a sharply angled shot. Keeps the established trial ramp.
 */
export function rehearsalAngleDispersion(contact: CourtPosition, target: CourtPosition, control: number): number {
  const across = Math.abs(target.x - contact.x);
  const down = Math.abs(target.z - contact.z);
  if (!Number.isFinite(across) || !Number.isFinite(down) || !Number.isFinite(control) ||
      !down || contact.z === 0 || target.z === 0 || (contact.z > 0) === (target.z > 0)) return 1;
  const tangentWidth = across / down * COURT_WORLD.HALF_L;
  const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
  return 1 + 0.20 * clamp01((tangentWidth - 3.2) / 0.9) * (1 - 0.6 * clamp01((control - 1) / 9));
}
