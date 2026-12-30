import './homeTour.css';
import { useRef, useState } from 'react';
import { ArrowRight, ChevronRight, House } from 'lucide-react';
import { homeEvolution, HomeEvolutionDetails } from '../waveX2/HomeEvolution';
import { closeSheets, openSheet, Sheet } from './Sheet';
import { openSavedHomePlan } from './saving';

/**
 * All homes of the career as large pictures, from the first room to the last one. It only shows: moving keeps
 * its own page, price and conditions. English only for now.
 */
export function HomeTour({ tier, tiers, disabled = false }: { tier: number; tiers: number; disabled?: boolean }) {
  const sheet = useRef<HTMLDialogElement>(null), row = useRef<HTMLUListElement>(null);
  const [viewed, setViewed] = useState(tier);
  const homes = Array.from({ length: tiers }, (_, i) => homeEvolution(i, tiers, false, true)).flatMap(home => home ? [home] : []);
  const show = (index: number, smooth = true) => {
    const list = row.current, to = list?.children[index];
    if (list && to instanceof HTMLElement) list.scrollTo({ left: to.offsetLeft - list.offsetLeft, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
  };
  // The current home is an ownership fact. The highlighted page instead
  // follows the picture actually visible after either a tap or a swipe.
  const updateViewed = () => {
    const list = row.current;
    if (!list || !list.clientWidth) return;
    const bounds = list.getBoundingClientRect();
    const center = (bounds.left + bounds.right) / 2;
    let nearest = 0, distance = Infinity;
    Array.from(list.children).forEach((child, i) => {
      const slide = child.getBoundingClientRect();
      const next = Math.abs((slide.left + slide.right) / 2 - center);
      if (next < distance) { nearest = i; distance = next; }
    });
    setViewed(homes[nearest]?.tier ?? tier);
  };
  const said = (index: number) => index === tier ? 'You live here' : index < tier ? 'You lived here' : index === tier + 1 ? 'Next home' : undefined;
  return <><button type="button" className="cn-home-tier" data-testid="cn-home-tour-open" aria-label={`Home ${tier + 1} of ${tiers}. See all homes`} disabled={disabled} onClick={() => { setViewed(tier); openSheet(sheet.current); show(tier, false); }}>Home {tier + 1}/{tiers}<ChevronRight size={13} aria-hidden="true" /></button>
    <Sheet ref={sheet} id="cn-home-tour" title="Your road of homes">
      <ul className="cn-homes" ref={row} onScroll={updateViewed} tabIndex={0} aria-label="All homes">{homes.map(home => <li key={home.tier} data-here={home.tier === tier || undefined} data-later={home.tier > tier || undefined}>
        <figure><span className="cn-homes-art"><img src={home.plate.src} alt="" width={768} height={768} loading="lazy" decoding="async" /><HomeEvolutionDetails tier={home.tier} authored={home.authored} /></span>
          <figcaption><small>{home.tier + 1} of {tiers}{said(home.tier) && ` · ${said(home.tier)}`}</small><strong>{home.name}</strong></figcaption></figure></li>)}</ul>
      <nav className="cn-homes-rail" aria-label="Choose a home to look at">{homes.map(home => <button key={home.tier} type="button" aria-label={home.tier === tier ? `${home.name}. Current home` : home.name} aria-current={home.tier === viewed ? 'true' : undefined} data-here={home.tier === tier || undefined} data-reached={home.tier <= tier || undefined} onClick={() => show(home.tier)}><span>{home.tier + 1}{home.tier === tier && <House className="cn-homes-owned" size={13} aria-hidden="true"/>}</span></button>)}</nav>
      {tier + 1 < tiers && <button type="button" className="x2-btn is-quiet cn-homes-next" data-testid="cn-home-tour-next" onClick={() => { closeSheets(); openSavedHomePlan(); }}>What the next home needs <ArrowRight size={16} aria-hidden="true" /></button>}
    </Sheet></>;
}
