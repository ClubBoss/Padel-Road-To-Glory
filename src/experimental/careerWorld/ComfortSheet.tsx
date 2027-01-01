import { headwearTestActive, useHeadwearHidden, writeHeadwearHidden } from '../heroLook/headwearTest';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ALargeSmall, Archive, CircleDot, Hand, Languages, Layers, Vibrate, Volume2, VolumeX, Waves, X, type LucideIcon } from 'lucide-react';
import { readHighContrastCourt, writeHighContrastCourt } from '../livePractice/courtContrastPref';
import { readAimOnLeft, writeAimOnLeft } from '../livePractice/touchLayout';
import type { CareerFiles } from '../liveSettlement/careerFile';
import { CareerFile } from './CareerFile';
import { CareerSwitch } from './CareerSwitch';
import { ControlChoice } from './ControlChoice';
import { applyComfort, canBuzz, canGrow, comfortTextMode, readComfort, writeComfort, type Comfort } from './comfort';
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
  const hiddenHeadwear=useHeadwearHidden();
  const dialog = useRef<HTMLDialogElement>(null), sheet = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current, opener = document.activeElement;
    if (!node) return;
    node.showModal();
    node.querySelector<HTMLElement>('.cw-shop-close')?.focus({ preventScroll: true });
    return () => { node.close(); if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true }); };
  }, []);
  function toCopy() {
    const target = sheet.current?.querySelector<HTMLElement>('.cw-file h3');
    target?.scrollIntoView({ block: 'start' }); target?.focus({ preventScroll: true });
  }
  const flip = (what: Comfort) => { const next = { ...now, [what]: !now[what] }; setNow(next); writeComfort(next); applyComfort(next); if (what === 'buzz' && next.buzz) try { navigator.vibrate(18); } catch { /* Only a taste of it. */ } };
  const build = typeof __PADEL_BUILD_ID__ === 'string' ? __PADEL_BUILD_ID__.slice(0, 8) : '';
  return <dialog ref={dialog} className="x2-sheet-backdrop cw-settings-dialog" aria-modal="true" aria-labelledby="cw-comfort-title" onCancel={e => {
      e.preventDefault();
      const cancelRestore = e.currentTarget.querySelector<HTMLButtonElement>('[data-testid="cw-file-cancel"]');
      if (cancelRestore) cancelRestore.click(); else onClose();
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="x2-sheet cw-comfort" data-testid="cw-comfort" ref={sheet}>
      <header><h2 id="cw-comfort-title">Settings</h2>
        {files && <button type="button" className="cw-backup-jump" data-testid="cw-comfort-backup" onClick={toCopy}><Archive size={16} aria-hidden="true" />Backup</button>}
        <button type="button" className="cw-shop-close" aria-label="Close" onClick={onClose}><X size={22} aria-hidden="true" /></button></header>
      <h3 className="cw-settings-kicker">Display &amp; audio</h3>
      <div className="cw-settings-group">
        <Row id="sound" icon={muted ? VolumeX : Volume2} name="Sound" on={!muted} onToggle={onSound} />
        {canGrow() && <Row id="big" icon={ALargeSmall} name="Bigger text" note={comfortTextMode() === 'text' ? 'Larger text · same court size' : undefined} on={now.big} onToggle={() => flip('big')} />}
        <Row id="calm" icon={Waves} name="Calm motion" note="No shakes or flashes" on={now.calm} onToggle={() => flip('calm')} />
        {canBuzz() && <Row id="buzz" icon={Vibrate} name="Vibrate on hits" on={now.buzz} onToggle={() => flip('buzz')} />}
      </div>
      <h3 className="cw-settings-kicker">On court</h3>
      <ControlChoice />
      <div className="cw-settings-group">
        <Row id="left" icon={Hand} name="Left-handed aim" note={left ? 'Aim left, move right' : 'Move left, aim right'} on={left} onToggle={() => { writeAimOnLeft(!left); setLeft(!left); }} />
        {headwearTestActive() && <Row id="headwear" icon={Layers} name="Hide headwear" note="Appearance only · bonuses unchanged" on={hiddenHeadwear} onToggle={()=>writeHeadwearHidden(!hiddenHeadwear)} />}
        <Row id="clear" icon={CircleDot} name="Clearer ball and pairs" note="Bold ball, marked pairs" on={clear} onToggle={() => { writeHighContrastCourt(!clear); setClear(!clear); }} />
      </div>
      {onMore && <button type="button" className="x2-btn is-quiet" data-testid="cw-comfort-more" onClick={onMore}><Layers size={18} aria-hidden="true" />Shelf, homes and notes</button>}
      {files && <CareerFile files={files} />}
      {trial !== undefined && <CareerSwitch trial={trial} />}
      <footer><span><Languages size={18} aria-hidden="true" />{language}</span>{build && <small>Build {build}</small>}</footer>
    </section>
  </dialog>;
}
