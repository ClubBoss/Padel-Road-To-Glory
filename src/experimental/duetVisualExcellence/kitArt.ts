/** Starter-kit pictures for the two slots that have no court art yet. Shown only while nothing is equipped there. */
export const DUET_STARTER_KIT = {
  shorts: '/assets/duet-visual-excellence/kit/equip-starter-shorts.webp',
  shoes: '/assets/duet-visual-excellence/kit/equip-starter-shoes.webp',
} as const;

/** Collection art for an owned shorts or shoes model, same family as the starter pictures. */
export function duetCatalogKit(id: string): string {
  return '/assets/duet-visual-excellence/kit/catalog/' + id.replaceAll(':', '-') + '.webp';
}
