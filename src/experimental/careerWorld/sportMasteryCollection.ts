import { MASTERY_KINDS, type MasteryKind, type SportMastery } from './sportMastery';

// Recognition-only TEST. Existing counters are MARKED SETS, never exact shot totals.
export const MASTERY_BADGE_TIERS = [10, 50, 100] as const;
type BadgeTier = typeof MASTERY_BADGE_TIERS[number];
export type MasteryCollectionRow = Readonly<{
  kind: MasteryKind;
  count: number;
  earned: readonly BadgeTier[];
  next: BadgeTier | undefined;
}>;
export function masteryCollection(mastery: SportMastery | undefined): readonly MasteryCollectionRow[] {
  return MASTERY_KINDS.map(kind => {
    const count = mastery?.[kind] ?? 0;
    return { kind, count, earned: MASTERY_BADGE_TIERS.filter(tier => count >= tier),
      next: MASTERY_BADGE_TIERS.find(tier => count < tier) };
  });
}

/** The release wrapper supplies a synthetic hostname. Parse the real href instead.
 * A visual-only exact local hash keeps this out of any hosted or default career,
 * does not enroll a save, and is not a new career profile. */
export function isLocalMasteryCollectionUrl(href: string | undefined): boolean {
  if (!href) return false;
  try {
    const url = new URL(href);
    return (url.protocol === 'http:' || url.protocol === 'https:') &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
      url.pathname === '/' && url.search === '?lang=en' && url.hash === '#courtMasteryCollectionTest=1';
  } catch { return false; }
}
