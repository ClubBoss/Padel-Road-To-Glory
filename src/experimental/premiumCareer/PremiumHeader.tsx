import { Store, Volume2, VolumeX } from 'lucide-react';

type Props = {
  name: string; cash: string; xp: number; pp?: number; muted: boolean; onToggleSound: () => void; onShop: () => void;
  t: (en: string, ru: string) => string;
};

/** One slim bar replaces the title block, resource card and two controls (≈130px → 56px). */
export function PremiumHeader({ name, cash, xp, pp, muted, onToggleSound, onShop, t }: Props) {
  return <header className="pc-header" data-testid="premium-header">
    <h1 className="sr-only">Padel: Road to Glory · {name}</h1>
    <ul className="pc-chips" aria-label={t('Resources', 'Ресурсы')}>
      <li className="pc-chip pc-chip-cash"><span aria-hidden="true" className="pc-coin" /><span className="sr-only">{t('Cash', 'Деньги')}</span><strong data-testid="delta-cash">{cash}</strong></li>
      <li className="pc-chip pc-chip-xp"><span aria-hidden="true" className="pc-spark" /><span className="sr-only">{t('XP', 'Опыт')}</span><strong>{xp}</strong><small aria-hidden="true">XP</small></li>
      {pp !== undefined && <li className="pc-chip pc-chip-pp"><small>PP</small><strong data-testid="archive-pp">{pp}</strong></li>}
    </ul>
    <button type="button" className="pc-icon-btn" aria-pressed={muted} aria-label={t(muted ? 'Game sound muted' : 'Mute game sound', muted ? 'Звук игры выключен' : 'Выключить звук игры')} onClick={onToggleSound}>
      {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
    </button>
    <button type="button" className="pc-icon-btn" data-testid="slice-shop" aria-label={t('Shop', 'Магазин')} onClick={onShop}><Store size={18} aria-hidden="true" /></button>
  </header>;
}
