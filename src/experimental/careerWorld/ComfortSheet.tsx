import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ALargeSmall, CircleDot, Hand, Languages, Layers, Vibrate, Volume2, VolumeX, Waves, X, type LucideIcon } from 'lucide-react';
import { readHighContrastCourt, writeHighContrastCourt } from '../livePractice/courtContrastPref';
import { readAimOnLeft, writeAimOnLeft } from '../livePractice/touchLayout';
import type { CareerFiles } from '../liveSettlement/careerFile';
import { CareerFile } from './CareerFile';
import { CareerSwitch } from './CareerSwitch';
import { ControlChoice } from './ControlChoice';
import { applyComfort, canBuzz, canGrow, readComfort, writeComfort, type Comfort } from './comfort';
import './comfort.css';

declare const __PADEL_BUILD_ID__: string;
function Row({ id, icon: Icon, name, note, on, onToggle }: { id: string; icon: LucideIcon; name: string; note?: string; on: boolean; onToggle: () => void }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={name} className="cw-comfort-row" data-testid={`cw-comfort-${id}`} onClick={onToggle}>
    <Icon size={24} aria-hidden="true" /><span><strong>{name}</strong>{note && <small>{note}</small>}</span><i aria-hidden="true" />
  </button>;
}
/** Settings for the player's eyes, hands and phone, one tap from every screen. English only for now, like all new text. */
export function ComfortSheet({ muted, files, trial, onSound, language, onMore, onClose }: { /** Living Home TEST: the shelf, the homes and the notes, which have no picture on Home. */ onMore?: () => void; muted: boolean; files?: CareerFiles; /** Which career is open; left out where there is no other one to go to. */ trial?: boolean; onSound: () => void; /** The link that opens the game in the other language. */ language: ReactNode; onClose: () => void }) {
  const [now, setNow] = useState(readComfort), [left, setLeft] = useState(() => readAimOnLeft()), [clear, setClear] = useState(() => readHighContrastCourt());
  const sheet = useRef<HTMLElement>(null), back = useRef<Element>(null), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    back.current = document.activeElement; sheet.current?.querySelector<HTMLElement>('.cw-shop-close')?.focus({ preventScroll: true });
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); if (back.current instanceof HTMLElement) back.current.focus({ preventScroll: true }); };
  }, []);
  const flip = (what: Comfort) => { const next = { ...now, [what]: !now[what] }; setNow(next); writeComfort(next); applyComfort(next); if (what === 'buzz' && next.buzz) try { navigator.vibrate(18); } catch { /* Only a taste of it. */ } };
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const all = [...sheet.current!.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')], edge = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); }
  };
  const build = typeof __PADEL_BUILD_ID__ === 'string' ? __PADEL_BUILD_ID__.slice(0, 8) : '';
  return <div className="x2-sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="cw-comfort-title" onKeyDown={keys} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="x2-sheet cw-comfort" data-testid="cw-comfort" ref={sheet}>
      <header><h2 id="cw-comfort-title">Settings</h2><button type="button" className="cw-shop-close" aria-label="Close" onClick={onClose}><X size={22} aria-hidden="true" /></button></header>
      {trial !== undefined && <CareerSwitch trial={trial} />}
      <Row id="sound" icon={muted ? VolumeX : Volume2} name="Sound" on={!muted} onToggle={onSound} />
      {canGrow() && <Row id="big" icon={ALargeSmall} name="Bigger text" on={now.big} onToggle={() => flip('big')} />}
      <Row id="calm" icon={Waves} name="Calm motion" note="No shakes or flashes" on={now.calm} onToggle={() => flip('calm')} />
      {canBuzz() && <Row id="buzz" icon={Vibrate} name="Feel your shots" note="The phone taps on contact" on={now.buzz} onToggle={() => flip('buzz')} />}
      <h3>On court</h3>
      <ControlChoice />
      <Row id="left" icon={Hand} name="Left-handed aim" note={left ? 'Aim left, move right' : 'Move left, aim right'} on={left} onToggle={() => { writeAimOnLeft(!left); setLeft(!left); }} />
      <Row id="clear" icon={CircleDot} name="Clearer ball and pairs" note="Bold ball, marked pairs" on={clear} onToggle={() => { writeHighContrastCourt(!clear); setClear(!clear); }} />
      {onMore && <button type="button" className="x2-btn is-quiet" data-testid="cw-comfort-more" onClick={onMore}><Layers size={18} aria-hidden="true" />Shelf, homes and notes</button>}
      {files && <CareerFile files={files} />}
      <footer><span><Languages size={18} aria-hidden="true" />{language}</span>{build && <small>Build {build}</small>}</footer>
    </section>
  </div>;
}
