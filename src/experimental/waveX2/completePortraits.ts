/** Higher-fidelity original portraits remain opt-in on the isolated experience candidate. */
export function completePortraitsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  const search = new URLSearchParams(window.location.search);
  return search.get('experience') === '1' && search.get('complete') === '1';
}

export function elenaPortrait(): string {
  return completePortraitsEnabled() ? '/assets/max-art/elena.webp' : '/assets/w08/elena-portrait.png';
}
