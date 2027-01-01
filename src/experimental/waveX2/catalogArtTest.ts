import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { careerWorldFlag } from '../careerWorld/flag';
import { rarityPoolModel } from '../bplus/rarityPool';
import { LOWER_CATALOG_ART, type CatalogArtEntry } from './catalogArtTestData';

/** Presentation only, overlaid on the existing local combined career. No new
 * profile, storage or authority. Release/non-loopback/invalid requests keep
 * all current artwork and palettes. No ownership or level is inferred. */
export function catalogArtTestEnabled(href: unknown, dev: boolean): boolean {
  if (!dev || typeof href !== 'string') return false;
  let url: URL;
  try { url = new URL(href); } catch { return false; }
  const q = url.searchParams;
  return ['http:', 'https:'].includes(url.protocol) &&
    q.getAll('lowerCatalogArtTest').length === 1 && q.get('lowerCatalogArtTest') === '1' &&
    unifiedAlphaEnabled(url.pathname, url.hostname, q) && careerWorldFlag(q) === 'on';
}

let cachedGate: {href: string; enabled: boolean} | undefined;
export function catalogArtTestEntry(id: string | undefined): CatalogArtEntry | undefined {
  if (!import.meta.env.DEV || typeof location === 'undefined') return;
  const href = location.href;
  if (cachedGate?.href !== href) cachedGate = {href, enabled:catalogArtTestEnabled(href, true)};
  if (!cachedGate?.enabled) return;
  const model = id && rarityPoolModel(id);
  return model ? LOWER_CATALOG_ART[model.id] : undefined;
}
