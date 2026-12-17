type Service = { readonly server: string; readonly attempt: 1 | 2 };

/** A ready phase may still carry the previous result or an uncommitted
 * practice feed. Paint only when the actual upcoming serve and HUD agree. */
export function readyServiceMarker(eligible: boolean, phase: string, ready: boolean,
  serve: Service | undefined, shown: Service | undefined): Service | undefined {
  if (!eligible || phase !== 'ready' || !ready || !serve || !shown ||
      serve.server !== shown.server || serve.attempt !== shown.attempt ||
      (serve.attempt !== 1 && serve.attempt !== 2)) return;
  return { server: serve.server, attempt: serve.attempt };
}

/** Two close stitches read differently from one even without color. The
 * marker sits beyond the athlete's own ring and shares the real foot pivot. */
export function serviceMarkerStrokes(x: number, y: number, rx: number, attempt: 1 | 2) {
  const size = Math.max(2, Math.min(4, rx * 0.27));
  const left = x + rx * 1.45 + 3.5;
  return Array.from({ length: attempt }, (_, index) => {
    const start = left + index * (size + 1);
    return { x: start, y, size };
  });
}
