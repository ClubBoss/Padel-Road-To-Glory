import { resolveX3EquipmentSlotArt } from '../waveX3/waveX3Assets';
import type { ArchiveSlot } from '../bplus/archive';

/** Only pilot icons depict a mapped court look. Reuse other alpha shapes as slot symbols. */
export function KitIcon({ slot, id }: { slot: ArchiveSlot; id?: string }) {
  const art = resolveX3EquipmentSlotArt(slot, id);
  return art.pilotPixelArt
    ? <img src={art.src} alt="" data-art="court" />
    : <span aria-hidden="true" data-art="slot" style={{ mask: `url("${art.src}") center/contain no-repeat` }} />;
}
