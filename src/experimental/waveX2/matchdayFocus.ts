type Band = { top: number; bottom: number };
const OUTLINE_CLEARANCE_PX = 4;

export function focusScrollCorrection(target: Band, visible: Band): number {
  const top = visible.top + OUTLINE_CLEARANCE_PX;
  const bottom = visible.bottom - OUTLINE_CLEARANCE_PX;
  if (target.bottom - target.top > bottom - top) return 0;
  if (target.top < top) return target.top - top;
  if (target.bottom > bottom) return target.bottom - bottom;
  return 0;
}

/** Read only the existing Matchday shell and scroll its actual scroll owner. */
export function revealFocusedMatchdayControl(control: HTMLElement) {
  const doc = control.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;

  // Let native focus scrolling settle first, and never pull focus back to a departed view.
  view.requestAnimationFrame(() => {
    if (doc.activeElement !== control || control.matches(':disabled') || !control.matches(':focus-visible')) return;
    const match = control.closest('[data-testid="wx-matchday-view"]');
    const shell = match?.closest('.x2');
    if (!shell) return;

    const target = control.getBoundingClientRect();
    let scroller = control.parentElement;
    while (scroller && scroller !== doc.scrollingElement &&
      (!/^(auto|scroll|hidden)$/.test(view.getComputedStyle(scroller).overflowY) ||
        scroller.scrollHeight <= scroller.clientHeight)) {
      scroller = scroller.parentElement;
    }
    const viewport = view.visualViewport;
    let top = viewport?.offsetTop ?? 0;
    let bottom = top + (viewport?.height ?? doc.documentElement.clientHeight);
    if (scroller && scroller !== doc.scrollingElement) {
      const bounds = scroller.getBoundingClientRect();
      top = Math.max(top, bounds.top + scroller.clientTop);
      bottom = Math.min(bottom, bounds.top + scroller.clientTop + scroller.clientHeight);
    }

    const bar = shell.querySelector('.x2-top')?.getBoundingClientRect();
    if (bar && bar.width > 0 && bar.height > 0) top = Math.max(top, bar.bottom);
    const dock = shell.querySelector('.x2-dock')?.getBoundingClientRect();
    if (dock && dock.width > 0 && dock.height > 0) bottom = Math.min(bottom, dock.top);
    const actions = match?.querySelector('.x2-dock-action');
    const sticky = actions?.getBoundingClientRect();
    if (actions && sticky && sticky.width > 0 && sticky.height > 0 &&
      view.getComputedStyle(actions).position === 'sticky') {
      bottom = Math.min(bottom, sticky.top);
    }

    const by = focusScrollCorrection(target, { top, bottom });
    if (by !== 0) (scroller ?? doc.scrollingElement)?.scrollBy({top: by, behavior: 'instant'});
  });
}
