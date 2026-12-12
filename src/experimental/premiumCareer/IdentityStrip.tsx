import { Footprints, Grip, Shirt, Scissors, Swords, Trophy, Watch } from 'lucide-react';
import { ARCHIVE_SLOTS, archiveModel, type ArchiveLoadout } from '../bplus/archive';

const ICON = { racket: Swords, shoes: Footprints, jersey: Shirt, shorts: Scissors, overgrip: Grip, wristband: Watch } as const;
type Props = { t: (en: string, ru: string) => string; name: string; titles: number; club: string; loadout: ArchiveLoadout; onOpenGear: () => void };

/** Earned identity at a glance: titles, club and which kit slots are worn (tinted by the actual item grade). Opens the existing gear view. */
export function IdentityStrip({ t, name, titles, club, loadout, onOpenGear }: Props) {
  const worn = ARCHIVE_SLOTS.filter(s => loadout[s]).length;
  return <button type="button" className="pc-identity" data-testid="premium-identity" onClick={onOpenGear} aria-label={`${name}: ${titles} ${t('titles', 'титулов')}, ${club}, ${worn}/6 ${t('gear worn. Open gear', 'надето. Открыть экипировку')}`}>
    <span className="pc-id-text"><strong>{name}</strong><small><Trophy size={11} aria-hidden="true" /> {titles} · {club}</small></span>
    <span className="pc-id-slots" aria-hidden="true">{ARCHIVE_SLOTS.map(s => { const Icon = ICON[s]; const id = loadout[s]; return <i key={s} className="pc-id-slot" data-grade={id ? archiveModel(id).grade : 'empty'}><Icon size={14} /></i>; })}</span>
  </button>;
}
