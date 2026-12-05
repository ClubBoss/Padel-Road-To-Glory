/** Locally authored furniture, room props, and portraits. */

export const STAGE_W = 576;
export const STAGE_H = 448;

export interface SpriteAssetEntry {
  id: string;
  url: string;
}

export const ROOM_SPRITE_ASSETS: SpriteAssetEntry[] = [
  { id: 'bed_t1', url: '/assets/club-furniture/bed_t1.png' },
  { id: 'bed_t2', url: '/assets/club-furniture/bed_t2.png' },
  { id: 'desk_t1', url: '/assets/club-furniture/desk_t1.png' },
  { id: 'desk_t2', url: '/assets/club-furniture/desk_t2.png' },
  { id: 'chair_t1', url: '/assets/club-furniture/chair_t1.png' },
  { id: 'chair_t2', url: '/assets/club-furniture/chair_t2.png' },
  { id: 'pc_t1', url: '/assets/club-furniture/pc_t1.png' },
  { id: 'pc_t2', url: '/assets/club-furniture/pc_t2.png' },
  { id: 'decor_t1', url: '/assets/club-furniture/decor_t1.png' },
  { id: 'lamp_w09', url: '/assets/w09/lamp.png' },
  { id: 'decor_t2', url: '/assets/club-furniture/decor_t2.png' },
  { id: 'parcel_box', url: '/assets/club-furniture/parcel_box.png' },
];

const PORTRAIT_ASSET_MAP: Record<string, string> = {
  portrait_hero: '/assets/w08/hero-portrait.png',
  portrait_npc_maya: '/assets/w08/sofia-portrait.png',
  portrait_npc_arthur: '/assets/w08/lucas-portrait.png',
  portrait_npc_diego: '/assets/w08/mateo-portrait.png',
  portrait_npc_nina: '/assets/w11/mara.svg',
  portrait_npc_frank: '/assets/w08/rafi-portrait.png',
  portrait_npc_sal: '/assets/w11/rafi.svg',
  portrait_npc_clara: '/assets/w08/elena-portrait.png',
};

export function getEquipmentThumbnailUrl(spriteKey: string): string | null {
  const match = ROOM_SPRITE_ASSETS.find((a) => a.id === spriteKey);
  return match ? match.url : null;
}

export function getPortraitUrl(portraitKey: string): string {
  return PORTRAIT_ASSET_MAP[portraitKey] ?? PORTRAIT_ASSET_MAP.portrait_hero!;
}
