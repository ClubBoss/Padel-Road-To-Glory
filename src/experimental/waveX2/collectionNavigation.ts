import { careerWorldPage } from '../careerWorld/flag';
import { bringTool } from '../careerWorld/Tool';

/** Follow the exact inspection control when it still exists; a collapsed or
 * changed collection still offers its own summary, not an unrelated tab. */
export function collectionCompareReturnTarget(opener: HTMLButtonElement | undefined, summary: HTMLElement | null) {
  const focusable = (target: HTMLElement | null | undefined) => Boolean(target?.isConnected &&
    target.getClientRects().length && !target.matches(':disabled') && !target.closest('[inert], [aria-hidden="true"]') &&
    target.ownerDocument.defaultView?.getComputedStyle(target).visibility === 'visible');
  return focusable(opener) ? opener : focusable(summary) ? summary : null;
}

/** The navigation control is before the model. Align there rather than jumping past it. */
export function focusCollectionInspection(inspection: HTMLElement | null, back: HTMLButtonElement | null, keyboard: boolean) {
  if (!inspection) return;
  const start = back ?? inspection;
  start.scrollIntoView({block:'start',behavior:'instant'});
  if (keyboard) start.focus({preventScroll:true});
}

/** Open the existing shelf after an explicit Career handoff, without changing any gear. */
export function revealGearCollection(surface: HTMLElement | null, keyboard: boolean) {
  const shelf = surface?.querySelector<HTMLDetailsElement>('details[data-testid="wx-collection"]');
  if (!shelf) {
    const flat = surface?.querySelector<HTMLElement>('section[data-testid="wx-collection"]');
    if (!flat) return;
    if (careerWorldPage()) bringTool(flat);
    const target = collectionCompareReturnTarget(undefined, flat);
    if (!target) return;
    target.scrollIntoView({block:'start', behavior:'instant'});
    if (keyboard) target.focus({preventScroll:true});
    return;
  }
  if (careerWorldPage()) bringTool(shelf);
  const candidate = shelf.querySelector<HTMLElement>('summary');
  if (!candidate?.isConnected) return;
  // The visual B wardrobe nests the actual shelf in a collapsed disclosure.
  // Open only that ancestor before measuring/focusing its real summary.
  const wardrobe = candidate.closest<HTMLDetailsElement>('details.pv-wardrobe-disclosure');
  const wasOpen = wardrobe?.open;
  if (wardrobe) wardrobe.open = true;
  const summary = collectionCompareReturnTarget(undefined, candidate);
  if (!summary) {
    if (wardrobe && !wasOpen) wardrobe.open = false;
    return;
  }
  shelf.open = true;
  summary.scrollIntoView({block:'center', behavior:'instant'});
  if (keyboard) summary.focus({preventScroll:true});
}

