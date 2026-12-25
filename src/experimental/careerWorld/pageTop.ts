/** A new screen starts at its top. On a phone the page scrolls inside #root (index.css), where `window.scrollTo` alone does nothing. */
export function pageTop(): void {
  window.scrollTo(0, 0);
  document.getElementById('root')?.scrollTo?.(0, 0);
}
