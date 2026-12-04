/**
 * Verified local sprite asset catalog for Padel: Road to Glory.
 * Retains only neutral original pixel-art PNGs (home shell, furniture, protagonist poses,
 * work vignettes, and character portraits). Poker-specific sprites are excluded.
 */

export const STAGE_W = 576;
export const STAGE_H = 448;

export interface SpriteAssetEntry {
  id: string;
  url: string;
}

export const ROOM_SPRITE_ASSETS: SpriteAssetEntry[] = [
  { id: 'room_shell', url: '/assets/sprites/room_shell.png' },
  { id: 'bed_t1', url: '/assets/sprites/bed_t1.png' },
  { id: 'bed_t2', url: '/assets/sprites/bed_t2.png' },
  { id: 'desk_t1', url: '/assets/sprites/desk_t1.png' },
  { id: 'desk_t2', url: '/assets/sprites/desk_t2.png' },
  { id: 'chair_t1', url: '/assets/sprites/chair_t1.png' },
  { id: 'chair_t2', url: '/assets/sprites/chair_t2.png' },
  { id: 'pc_t1', url: '/assets/sprites/pc_t1.png' },
  { id: 'pc_t2', url: '/assets/sprites/pc_t2.png' },
  { id: 'decor_t1', url: '/assets/sprites/decor_t1.png' },
  { id: 'lamp_w09', url: '/assets/w09/lamp.png' },
  { id: 'decor_t2', url: '/assets/sprites/decor_t2.png' },
  { id: 'parcel_box', url: '/assets/sprites/parcel_box.png' },
  { id: 'hero_idle', url: '/assets/sprites/hero_idle.png' },
  { id: 'hero_study', url: '/assets/sprites/hero_study.png' },
  { id: 'hero_rest', url: '/assets/sprites/hero_rest.png' },
  { id: 'hero_eat', url: '/assets/sprites/hero_eat.png' },
  { id: 'vignette_courier', url: '/assets/sprites/vignette_courier.png' },
  { id: 'vignette_barista', url: '/assets/sprites/vignette_barista.png' },
  { id: 'vignette_office', url: '/assets/sprites/vignette_office.png' },
];

export const PORTRAIT_ASSET_MAP: Record<string, string> = {
  portrait_hero: '/assets/sprites/portrait_hero.png',
  portrait_npc_maya: '/assets/sprites/portrait_npc_maya.png',
  portrait_npc_arthur: '/assets/sprites/portrait_npc_arthur.png',
  portrait_npc_diego: '/assets/sprites/portrait_npc_diego.png',
  portrait_npc_nina: '/assets/sprites/portrait_npc_nina.png',
  portrait_npc_frank: '/assets/sprites/portrait_npc_frank.png',
  portrait_npc_sal: '/assets/sprites/portrait_npc_sal.png',
  portrait_npc_clara: '/assets/sprites/portrait_npc_clara.png',
};

export function getEquipmentThumbnailUrl(spriteKey: string): string | null {
  const match = ROOM_SPRITE_ASSETS.find((a) => a.id === spriteKey);
  return match ? match.url : null;
}

export function getPortraitUrl(portraitKey: string): string {
  return PORTRAIT_ASSET_MAP[portraitKey] ?? PORTRAIT_ASSET_MAP.portrait_hero!;
}
