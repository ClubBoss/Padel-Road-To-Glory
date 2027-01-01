import { ART_TEST_BUILD,ALPHA_ART_LOCAL_BUILD,localAlphaArtRoute } from './alphaArtBuild';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { careerWorldFlag } from '../careerWorld/flag';
import { rarityPoolModel } from '../bplus/rarityPool';
import { LOWER_CATALOG_ART, type CatalogArtEntry } from './catalogArtTestData';
import { MYTHIC_CATALOG_ART } from './mythicCatalogArtTestData';
import { PIZZA_CATALOG_ART } from './pizzaCatalogArtTestData';
import { LITERAL_FAMILY_ART } from './literalFamilyArtTestData';

/** Presentation only, overlaid on the existing local combined career. No new
 * profile, storage or authority. Release/non-loopback/invalid requests keep
 * all current artwork and palettes. No ownership or level is inferred. */
export function catalogArtTestEnabled(href: unknown, dev: boolean, alphaBuild=ALPHA_ART_LOCAL_BUILD): boolean {
  if(localAlphaArtRoute(href,alphaBuild))return true;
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
  if (!ART_TEST_BUILD || typeof location === 'undefined') return;
  const href = location.href;
  if (cachedGate?.href !== href) cachedGate = {href, enabled:catalogArtTestEnabled(href,import.meta.env.DEV)};
  if (!cachedGate?.enabled) return;
  const model = id && rarityPoolModel(id);
  if(!model)return;
  return literalCatalogArtTestEntry(model.id)??LOWER_CATALOG_ART[model.id]??MYTHIC_CATALOG_ART[model.id];
}

/** Pizza uses the same existing combined DEV profile and headwear gate; never
 * select by rarity, a substring, or a complete-set requirement. */
export function literalCatalogArtTestEntry(id:string|undefined,href:unknown=typeof location==='undefined'?undefined:location.href,dev=import.meta.env.DEV):CatalogArtEntry|undefined {
  if(!ART_TEST_BUILD||!catalogArtTestEnabled(href,dev))return;
  const q=new URL(href as string).searchParams;
  if(!localAlphaArtRoute(href)&&(q.getAll('headwearTest').length!==1||q.get('headwearTest')!=='1'))return;
  const model=id&&rarityPoolModel(id);
  return model?(PIZZA_CATALOG_ART[model.id]??LITERAL_FAMILY_ART[model.id]):undefined;
}

export function pizzaCatalogArtTestEntry(id:string|undefined,href:unknown=typeof location==='undefined'?undefined:location.href,dev=import.meta.env.DEV):CatalogArtEntry|undefined {
  const entry=literalCatalogArtTestEntry(id,href,dev);return entry?.family==='Pizza Maestro'?entry:undefined;
}
