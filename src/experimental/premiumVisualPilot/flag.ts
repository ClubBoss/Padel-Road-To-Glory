import { useCollectionMastery } from '../collectionMastery/context';

/** Local Collection B presentation-only challenger. Never changes save or eligibility. */
export function premiumVisualPilotEnabled(variant: number | undefined, path: string, host: string, search: string): boolean {
  if (variant !== 2 || path !== '/playtest' || !['localhost', '127.0.0.1', '[::1]'].includes(host)) return false;
  const query = new URLSearchParams(search);
  return query.getAll('visualPilot1').length === 1 && query.get('visualPilot1') === '1';
}

export function usePremiumVisualPilot(): boolean {
  const variant = useCollectionMastery()?.variant;
  return typeof window !== 'undefined' && premiumVisualPilotEnabled(variant, window.location.pathname, window.location.hostname, window.location.search);
}
