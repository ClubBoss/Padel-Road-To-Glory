/**
 * What a player may set for their own eyes, hands and phone. It lives on the device, beside the sound switch: the career save,
 * the rules and the match record know nothing of it. Left thumb and clear marks keep the court's own older keys.
 */
export type Comfort = 'big' | 'calm' | 'buzz';
const KEY = 'padel_rtg_career_world_comfort_v1', DEFAULTS: Readonly<Record<Comfort, boolean>> = { big: false, calm: false, buzz: true };
export function readComfort(storage?: Pick<Storage, 'getItem'>): Readonly<Record<Comfort, boolean>> {
  try {
    const saved: unknown = JSON.parse((storage ?? window.localStorage).getItem(KEY) ?? '{}');
    if (!saved || typeof saved !== 'object') return DEFAULTS;
    return Object.fromEntries(Object.entries(DEFAULTS).map(([k, d]) => { const v = (saved as Record<string, unknown>)[k]; return [k, typeof v === 'boolean' ? v : d]; })) as Record<Comfort, boolean>;
  } catch { return DEFAULTS; }
}
export function writeComfort(now: Readonly<Record<Comfort, boolean>>, storage?: Pick<Storage, 'setItem'>): void {
  try { (storage ?? window.localStorage).setItem(KEY, JSON.stringify(now)); } catch { /* It still holds until the page is closed. */ }
}

/** Wider phones retain the existing 320px layout magnification. At the
 * minimum layout width enlarge text without narrowing the playable court. */
export const SMALLEST = 320;
const PLAIN = 'width=device-width, initial-scale=1.0', BIG = `width=${SMALLEST}`, REST = ', maximum-scale=5.0, viewport-fit=cover';
export const viewportFor = (big: boolean): string => (big ? BIG : PLAIN) + REST;
const phoneSide = () => Math.min(window.screen?.width ?? 0, window.screen?.height ?? 0);
/** Do not narrow the viewport on small phones: use the browser's text size
 * adjustment, preserving existing layout width and pinch-zoom access. */
export const comfortTextMode = (side = phoneSide(), touch = navigator.maxTouchPoints > 0): 'text' | 'viewport' | 'none' =>
  !touch || side < SMALLEST || side >= 600 ? 'none' : side < SMALLEST + 24 ? 'text' : 'viewport';
export const canGrow = (side = phoneSide(), touch = navigator.maxTouchPoints > 0): boolean => comfortTextMode(side, touch) !== 'none';
export const canBuzz = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && navigator.maxTouchPoints > 0;

const ASKS = /\(\s*prefers-reduced-motion\s*(?::\s*(reduce|no-preference)\s*)?\)/g;
/** The same question, answered as a phone with "reduce motion" switched on would answer it. */
export const calmQuery = (query: string): string => query.replace(ASKS, (_all, want: string | undefined) => want === 'no-preference' ? '(max-width: 0px)' : '(min-width: 0px)');

/** Rules rewritten for calm motion, with their own words, so that switching it off gives them back. */
const before = new Map<MediaList, string>();
let ask: typeof window.matchMedia | undefined, watching = false, calm = false;
function calmRules(rules: CSSRuleList): void {
  for (const rule of rules) {
    const media = (rule as CSSMediaRule).media as MediaList | undefined;
    if (media?.mediaText.includes('prefers-reduced-motion')) { before.set(media, media.mediaText); media.mediaText = calmQuery(media.mediaText); }
    const inner = (rule as CSSMediaRule).cssRules as CSSRuleList | undefined;
    if (inner?.length) calmRules(inner);
  }
}
const calmSheets = () => { for (const sheet of document.styleSheets) try { calmRules(sheet.cssRules); } catch { /* A sheet of another site cannot be read. */ } };
/** Styles and code ask the phone the same question; both get the player's answer. Screens loaded later are covered as their styles arrive. */
function setCalm(on: boolean): void {
  if (on === calm) return;
  calm = on;
  ask ??= window.matchMedia.bind(window);
  window.matchMedia = on ? query => ask!(calmQuery(query)) : ask;
  if (on) calmSheets();
  else { for (const [media, text] of before) media.mediaText = text; before.clear(); }
  if (!watching) { watching = true; document.addEventListener('load', e => { if (calm && e.target instanceof HTMLLinkElement) calmSheets(); }, true); }
}
export const calmMotion = (): boolean => calm;
export function applyComfort(now = readComfort()): void {
  if (typeof document === 'undefined') return;
  const mode = comfortTextMode();
  const meta = document.querySelector('meta[name="viewport"]'), content = viewportFor(now.big && mode === 'viewport');
  if (meta && meta.getAttribute('content') !== content) meta.setAttribute('content', content);
  for (const property of ['text-size-adjust', '-webkit-text-size-adjust']) {
    if (now.big && mode === 'text') document.documentElement.style.setProperty(property, '112%');
    else document.documentElement.style.removeProperty(property);
  }
  if (typeof window.matchMedia === 'function') setCalm(now.calm);
}
