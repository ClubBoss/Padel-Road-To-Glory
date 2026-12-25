import type { ReactNode } from 'react';
import { Footprints } from 'lucide-react';
import { RacketRoleIcon } from './RacketRoleIcon';
import { ARCHIVE_MODELS, racketRoleOf } from '../bplus/archive';
import type { ArchiveLoadout, ArchiveSlot } from '../bplus/archive';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { resolvePartnerPortrait } from '../waveX/waveXAssets';
import { DUET_STARTER_KIT, duetCatalogKit } from '../duetVisualExcellence/kitArt';
import { KitArtImg } from '../duetVisualExcellence/KitArtImg';
import { visualWorldCatalogArt } from '../visualWorld/visualWorldAssets';
import { gearArt } from '../careerWorld/careerArt';
import { paintedArt } from '../careerWorld/paintedArt';
import { careerWorldPage } from '../careerWorld/flag';

export function partnerPortrait(id: string, playtest: boolean) {
  return playtest && id === 'partner_mateo'
    ? paintedArt('/assets/wave-x8/busts/bust-mateo-192.webp')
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

const catalogArtIds = new Set<string>(ARCHIVE_MODELS.filter(model => model.slot === 'shoes' || model.slot === 'shorts').map(model => model.id));
export function catalogKitSource({slot, id}: KitProps, enabled: boolean) {
  return enabled && id && id.split(':')[1] === slot && catalogArtIds.has(id)
    ? '/assets/grand-art/' + id.replaceAll(':', '-') + '.webp'
    : undefined;
}

export function catalogKitEnabled(): boolean {
  const flags = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  return flags?.get('grand') === '1' && flags.get('complete') === '1';
}

export function KitIcon(props: KitProps & { catalogArt?: boolean; fallback?: ReactNode }) {
  const own = props.id && careerWorldPage() ? gearArt(props.id) : undefined;
  if (own) return <img src={own} alt="" data-art="career" decoding="async" draggable={false} />;
  const role=props.slot==='racket' && props.id && racketRoleOf(props.id);
  if(role) return <RacketRoleIcon role={role}/>;
  const catalog = catalogKitSource(props, props.catalogArt ?? catalogKitEnabled());
  if (catalog && props.id) return <KitArtImg src={duetCatalogKit(props.id)} alt="" data-art="catalog" decoding="async" loading={props.fallback ? 'lazy' : undefined}
    fallback={props.fallback ? <KitArtImg src={catalog} data-art="catalog" decoding="async" loading="lazy" fallback={props.fallback} />
      : <img src={catalog} alt="" data-art="catalog" decoding="async" />} />;
  const src = kitSource(props);
  const vwCatalog = visualWorldCatalogArt(props.slot, props.id);
  if (vwCatalog) {
    const courtFallback = src
      ? (props.fallback ? <KitArtImg src={src} data-art="court" decoding="async" loading="lazy" fallback={props.fallback} />
        : <img src={src} alt="" data-art="court" />)
      : props.fallback;
    return <KitArtImg src={vwCatalog} alt="" data-art="visual-world-catalog" decoding="async" loading={props.fallback ? 'lazy' : undefined} fallback={courtFallback} />;
  }
  const shown = src && (props.id ? src : paintedArt(src));
  if (shown) return props.fallback ? <KitArtImg src={shown} data-art="court" decoding="async" loading="lazy" fallback={props.fallback} />
    : <img src={shown} alt="" data-art="court" />;
  const outline = props.slot === 'shoes'
    ? <Footprints aria-hidden="true" data-art="slot" />
    : <svg aria-hidden="true" data-art="slot" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M5 4h14l2 16h-7l-2-7-2 7H3zM5 8h14" />
      </svg>;
  if (props.id === undefined && (props.slot === 'shoes' || props.slot === 'shorts'))
    return <KitArtImg src={paintedArt(DUET_STARTER_KIT[props.slot])} alt="" data-art="starter" fallback={outline} />;
  return outline;
}
