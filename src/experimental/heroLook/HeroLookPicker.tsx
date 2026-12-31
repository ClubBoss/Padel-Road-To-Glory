import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, Pencil, Play, X } from 'lucide-react';
import { ATHLETE_DISPLAY_NAME_MAX } from '../waveX2/athleteDisplayName';
import { HeroFace } from './HeroFace';
import { HERO_HAIR, HERO_SKIN, PAINTED, PAINTED_SWATCH, type HeroHair, type HeroLook, type HeroSkin } from './heroLook';
import './heroLook.css';

const paint = (rgb: readonly number[]) => ({ '--tone': `rgb(${rgb.join(' ')})` }) as CSSProperties;
const SKINS = Object.keys(HERO_SKIN) as HeroSkin[], HAIRS = Object.keys(HERO_HAIR) as HeroHair[];

/** Two rows of colours and nothing to read. */
export function LookSwatches({ look, onPick }: { look: HeroLook; onPick: (look: HeroLook) => void }) {
  return <div className="hl-rows">
    <div className="hl-row" role="radiogroup" aria-label="Skin colour">{SKINS.map(id => <button key={id} type="button" role="radio" aria-checked={look.skin === id} aria-label={id} data-testid={`hl-skin-${id}`}
      style={paint(HERO_SKIN[id] ?? PAINTED_SWATCH.skin)} onClick={() => onPick({ ...look, skin: id })}>{look.skin === id && <Check strokeWidth={3} size={15} aria-hidden="true" />}</button>)}</div>
    <div className="hl-row" data-hair="" role="radiogroup" aria-label="Hair colour">{HAIRS.map(id => <button key={id} type="button" role="radio" aria-checked={look.hair === id} aria-label={id} data-testid={`hl-hair-${id}`}
      style={paint(HERO_HAIR[id] ?? PAINTED_SWATCH.hair)} onClick={() => onPick({ ...look, hair: id })}>{look.hair === id && <Check strokeWidth={3} size={15} aria-hidden="true" />}</button>)}</div>
  </div>;
}

/** The first screen of a new career: who you are. One tap on the button is enough to go on. The name at home opens it again, with the look worn now. */
export function HeroIntro({ name, look: worn, place, onDone }: { name: string; /** The look worn now; undefined in a career that has not begun. */ look?: HeroLook; /** Picture of the hall, as the story sets it. */ place: CSSProperties; onDone: (look: HeroLook, name: string) => void }) {
  const box = useRef<HTMLDialogElement>(null), go = useRef<HTMLButtonElement>(null), [look, pick] = useState(worn ?? PAINTED), [draft, write] = useState(name);
  useLayoutEffect(() => { const node = box.current; if (node && !node.open) node.showModal?.(); return () => node?.close?.(); }, []);
  useEffect(() => { go.current?.focus({ preventScroll: true }); }, []);
  const done = () => onDone(look, draft.trim()), cancel = () => onDone(worn ?? PAINTED, name);
  return <dialog ref={box} className="hl-intro" data-testid="hero-intro" aria-label="Your player" style={place} onCancel={e => { e.preventDefault(); cancel(); }}>
    <form method="dialog" onSubmit={e => { e.preventDefault(); done(); }}>
      <h2>Your player</h2>
      {worn && <button type="button" className="hl-cancel" aria-label="Cancel changes" data-testid="hero-edit-cancel" onClick={cancel}><X size={21} aria-hidden="true" /></button>}
      <HeroFace full look={look} className="hl-face" />
      <label className="hl-name"><input value={draft} maxLength={ATHLETE_DISPLAY_NAME_MAX} aria-label="Name" autoComplete="off" enterKeyHint="done" data-testid="hero-intro-name"
        onFocus={e => e.target.select()} onChange={e => write(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} /><Pencil size={16} aria-hidden="true" /></label>
      <LookSwatches look={look} onPick={pick} />
      <button ref={go} type="submit" className="x2-cta is-block" data-testid="hero-intro-go">{worn ? <><Check size={18} aria-hidden="true" />Done</> : <><Play size={18} aria-hidden="true" />Start</>}</button>
    </form>
  </dialog>;
}
