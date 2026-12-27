import './rivalBook.css';
import { useState } from 'react';
import { ChevronRight, ChevronsUp, Equal, Lock, Shield, Sparkles, type LucideIcon } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { CrownShelf } from './CrownCard';
import { pairFace } from './pairFace';
import { WORLD_PLAN } from './planNames';
import { rivalBook, STARS, starsOf, type StarId } from './rivalStars';
import { rivalRecordSummary, rivalTendency } from './matchupScout';
import type { RivalMemory, WorldBlock } from './model';

const MARK: Readonly<Record<StarId, readonly [LucideIcon, string]>> = { balanced: [Equal, WORLD_PLAN.balanced[0]], net_pressure: [ChevronsUp, WORLD_PLAN.net_pressure[0]], patient_defense: [Shield, WORLD_PLAN.patient_defense[0]], clean: [Sparkles, '4:0'] };
/** The four stars of one pair. What is won is filled, what this set brought shines. */
export function RivalStars({ memory, stars = starsOf(memory), fresh = [] }: { memory?: RivalMemory; stars?: readonly StarId[]; fresh?: readonly StarId[] }) {
  return <span className="cw-stars" data-testid="cw-stars" role="img" aria-label={stars.length ? `Beaten with: ${stars.map(s => MARK[s][1]).join(', ')}` : 'Not beaten yet'}>{STARS.map(s => { const [Icon] = MARK[s];
    return <i key={s} data-star={s} data-won={stars.includes(s) || undefined} data-fresh={fresh.includes(s) || undefined}><Icon size={13} strokeWidth={3} aria-hidden="true" /></i>; })}</span>;
}

/** Every pair that can still be met, with the ways it has been beaten. A tap arranges the next set with them. */
export function RivalBook({ state, world, onGo }: { state: DeltaState; world: WorldBlock; onGo?: (goal: HorizonGoal, keyboard: boolean) => void }) {
  const [open, setOpen] = useState(false), book = rivalBook(state, world), tour = Boolean(state.tour?.active);
  // Pairs with something left come first; a finished pair moves to the end. Six fit a phone, the rest open on a tap.
  const sorted = book.map((p, i) => ({ p, i })).sort((a, b) => Number(a.p.stars.length === STARS.length) - Number(b.p.stars.length === STARS.length) || Number(!a.p.go) - Number(!b.p.go) || a.i - b.i).map(x => x.p), shown = open ? sorted : sorted.slice(0, 6);
  return <div className="cw-book" data-testid="cw-rival-book">
    <CrownShelf state={state} world={world} />
    <ul className="cw-book-key">{STARS.map(s => { const [Icon, name] = MARK[s]; return <li key={s}><Icon size={15} strokeWidth={3} aria-hidden="true" />{name}</li>; })}</ul>
    {tour && <p className="cw-book-wait"><Lock size={14} aria-hidden="true" />New matches after the Arena tour</p>}
    <ul className="cw-book-pairs">{shown.map(({ name, met, stars, go }) => {
      const a = pairFace(name, false), b = pairFace(name, true);
      const tendency = rivalTendency(name), mem = Object.hasOwn(world.rivals, name) ? world.rivals[name] : undefined, rec = rivalRecordSummary(mem);
      const streak = mem && mem.run <= -2
        ? `${-mem.run} straight losses${mem.near?.[2] ? ` (closest ${mem.near[2]}:${mem.near[3]})` : ''}`
        : undefined;
      const meta = [tendency?.label ?? (!met ? 'Unscouted' : undefined), rec ? `${rec.won}–${rec.lost} fixed-plan sets` : (!met ? 'not met yet' : undefined), streak].filter(Boolean).join(' · ');
      const body = <><span className="cw-book-faces" aria-hidden="true">{a && <img src={a} alt="" loading="lazy" decoding="async" />}{b && <img src={b} alt="" loading="lazy" decoding="async" />}</span>
        <span className="cw-book-text"><strong>{name}</strong>{meta && <small className="cw-book-meta" data-testid={`cw-book-meta-${name}`}>{meta}</small>}<RivalStars stars={stars} /></span></>;
      return <li key={name} data-testid={`cw-book-${name}`} data-met={met || undefined} data-full={stars.length === STARS.length || undefined}>{go && onGo
        ? <button type="button" aria-label={`Play ${name}. Stars: ${stars.length} of ${STARS.length}`} onClick={e => onGo({ id: `book-${name}`, term: 'season', title: [name, name], have: stars.length, need: STARS.length, ...go }, e.detail === 0)}>{body}<ChevronRight size={18} aria-hidden="true" /></button> : <div>{body}</div>}</li>; })}</ul>
    {!open && sorted.length > 6 && <button type="button" className="cw-book-all" data-testid="cw-book-all" onClick={() => setOpen(true)}>All {sorted.length} pairs</button>}
  </div>;
}
