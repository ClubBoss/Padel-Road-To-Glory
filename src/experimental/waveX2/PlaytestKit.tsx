import { Footprints } from 'lucide-react';
import type { ArchiveLoadout, ArchiveSlot } from '../bplus/archive';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { resolvePartnerPortrait } from '../waveX/waveXAssets';

export function partnerPortrait(id: string, playtest: boolean) {
  return playtest && id === 'partner_mateo'
    ? '/assets/wave-x8/busts/bust-mateo-192.webp'
    : resolvePartnerPortrait(id);
}

type KitProps = { slot: ArchiveSlot; id?: ArchiveLoadout[ArchiveSlot] };

/** Shared court look for this exact equipped, owned or receipt model. */
export function kitSource({ slot, id }: KitProps) {
  if (slot === 'shorts' || slot === 'shoes') return undefined;
  const look = mapNativeArchiveToEquipmentLoadout({ [slot]: id })[slot];
  const pilot = (slot === 'racket' && look === 'northglass') ||
    (look === 'backyard' && (slot === 'racket' || slot === 'jersey'));
  return `/assets/wave-${pilot ? 'x3' : 'x8'}/equipment/equip-${look}-${slot}.webp`;
}

export function KitIcon(props: KitProps) {
  const src = kitSource(props);
  if (src) return <img src={src} alt="" data-art="court" />;
  return props.slot === 'shoes'
    ? <Footprints aria-hidden="true" data-art="slot" />
    : <svg aria-hidden="true" data-art="slot" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M5 4h14l2 16h-7l-2-7-2 7H3zM5 8h14" />
      </svg>;
}
