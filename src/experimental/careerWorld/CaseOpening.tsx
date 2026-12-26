import { Check, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { archiveModel, type ArchiveCase, type ModelId } from '../bplus/archive';
import { archiveIdentityName, archiveModelName, archiveRarityName, archiveSeriesName, localize, slots } from '../bplus/archiveLabels';
import { MASTERY_ROMAN, masteryDuplicateOutcome } from '../bplus/equipmentMastery';
import { visualWorldChestArt } from '../visualWorld/visualWorldAssets';
import type { DeltaState } from '../w19/deltaEngine';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import { compareToEquipped, gearDeltaText } from '../waveX2/gearCompare';
import { receiptAction } from '../waveX2/resultReceipt';
import { formatResultCash } from '../waveX2/resultNumbers';
import './caseOpening.css';

const en = (word: string) => word;
const RANK = ['common', 'rare', 'epic', 'legendary'] as const;
/** One case drawn at three moments on one spot: only the lid moves from picture to picture. */
const caseArt = (rank: (typeof RANK)[number], lid: 'closed' | 'ajar' | 'open') => `/assets/career-art/cases/${rank}-${lid}.webp`;
/** Milliseconds the case is shut and shaking, ajar with light in the gap, and wide open before its content comes. */
const STEPS = [750, 650, 500] as const;
const FULL: Readonly<Record<string, string>> = { PWR: 'Power', AGI: 'Agility', CTL: 'Control' };

/** A won case waiting to be opened. It never says what is inside. */
export function CaseRow({ count, onOpen, disabled }: { count: number; onOpen: () => void; disabled?: boolean }) {
  return <button type="button" className="cw-case-row" data-testid="cw-case-open" disabled={disabled} onClick={onOpen} aria-label={count > 1 ? `Open a case. ${count} are waiting` : 'Open your case'}>
    <img src={visualWorldChestArt('common', 'anticipation')} alt="" width={56} height={56} decoding="async" /><strong>{count > 1 ? `${count} cases` : 'Your case'}</strong><b>Open</b></button>;
}

const SPARKS = Array.from({ length: 8 }, (_, i) => i);
/** The prize of the set, large and alive: it breathes, a light runs over it and now and then the lid jumps and light gets out. The whole picture is the button. */
export function CaseHero({ onOpen, disabled }: { onOpen: () => void; disabled?: boolean }) {
  const art = caseArt('common', 'closed');
  return <button type="button" className="cw-case-hero" data-testid="cw-case-open" disabled={disabled} onClick={onOpen} aria-label="Open your case">
    <span className="cw-case-stage" aria-hidden="true"><i className="cw-case-rays" /><i className="cw-case-glow" /><i className="cw-case-ground" />
      <span className="cw-case-body" style={{ '--case': `url(${art})` } as CSSProperties}><img src={art} alt="" width={640} height={640} decoding="async" /><img src={caseArt('common', 'ajar')} alt="" width={640} height={640} decoding="async" /><i /></span>
      {SPARKS.map(i => <b key={i} style={{ '--i': i } as CSSProperties} />)}</span>
    <strong>Open case</strong></button>;
}

/** The case shakes, lets light out, opens and gives what it holds. A tap skips the wait; with calm motion there is none. */
export function CaseOpening({ receipt, state, onWear, onClose, disabled }: { receipt: ArchiveCase; state: DeltaState; onWear: (id: ModelId) => unknown; onClose: () => void; disabled?: boolean }) {
  const box = useRef<HTMLDialogElement>(null), done = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState(() => typeof window === 'undefined' || typeof window.matchMedia !== 'function' || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? STEPS.length : 0);
  const open = step >= STEPS.length;
  const archive = state.archive, models = receipt.draws.map(d => archiveModel(d.id));
  const best = RANK[Math.max(...models.map(m => RANK.indexOf(m.grade)))] ?? 'common';
  useEffect(() => { const node = box.current; if (node && !node.open) if (node.showModal) node.showModal(); else node.open = true; }, []);
  useEffect(() => { if (open) { done.current?.focus({ preventScroll: true }); return; } const timer = window.setTimeout(() => setStep(step + 1), STEPS[step]); return () => window.clearTimeout(timer); }, [open, step]);
  const rows = receipt.draws.map((draw, i) => {
    const model = models[i]!, base = draw.duplicate ? undefined : compareToEquipped(archive?.equipped ?? {}, draw.id);
    const real = base && archive?.equipmentMastery === 1 ? compareToEquipped(archive.equipped, draw.id, archive) : base;
    return { draw, model, better: real, fit: base ? receiptAction(false, base.verdict, real?.verdict) : 'none', copy: draw.duplicate ? masteryDuplicateOutcome(archive, receipt, draw.id) : undefined };
  });
  const wear = rows.length === 1 && rows[0]!.fit === 'equip' ? rows[0]!.draw.id : undefined;
  return <dialog ref={box} className={`cw-case x2-r-${best}`} data-testid="cw-case" data-open={open || undefined} data-step={step} aria-label={open ? 'Your new gear' : 'Opening the case'} onCancel={e => { e.preventDefault(); onClose(); }} onClick={() => { if (!open) setStep(STEPS.length); }}>
    <div className="cw-case-scene" aria-hidden="true"><i className="cw-case-rays" /><i className="cw-case-glow" />
      {/* All three pictures are here from the start, so none of them loads in the middle of the show. */}
      <span className="cw-case-chest">{([['common', 'closed'], [best, 'ajar'], [best, 'open']] as const).map(([rank, lid], i) => <img key={lid} src={caseArt(rank, lid)} data-shown={Math.min(step, 2) === i || undefined} alt="" width={640} height={640} draggable={false} />)}</span>
      {step >= 2 && <i className="cw-case-beam" />}{step > 0 && <i key={Math.min(step, 2)} className="cw-case-flash" />}{step >= 2 && SPARKS.map(i => <b key={i} style={{ '--i': i } as CSSProperties} />)}</div>
    {open && <>
      <ul className="cw-case-items" data-many={rows.length > 1 || undefined}>{rows.map(({ draw, model, better, fit, copy }) => <li key={draw.id} className={`x2-r-${model.grade}`} data-testid="cw-case-item" data-model={draw.id}>
        <CollectionItemArt id={draw.id} />
        <small className="cw-prize-rarity">{archiveRarityName(en, model.grade)}</small>
        <strong>{archiveSeriesName(en, model.tier)} {archiveIdentityName(en, model.grade)} {localize(en, slots[model.slot])}</strong>
        {fit === 'worn' ? <span data-good><Check size={16} strokeWidth={3} aria-hidden="true" />On you now</span>
          : better ? better.verdict !== 'equal' && <span data-good={fit === 'equip' || undefined}>{gearDeltaText(better, false).split(' · ').filter(v => !/^0\s/.test(v)).map(v => v.replace(/PWR|AGI|CTL/, k => FULL[k]!)).join(' · ')}</span>
          : <span>{copy?.kind === 'promoted' ? `Level ${MASTERY_ROMAN[copy.level - 1]}` : copy?.kind === 'progress' ? `Copy ${copy.copies} of ${copy.next}` : 'You already have it'}</span>}
        {rows.length > 1 && fit === 'equip' && <button type="button" className="x2-btn is-small" disabled={disabled} aria-label={`Wear it: ${archiveModelName(en, draw.id, true)}`} onClick={() => onWear(draw.id)}>Wear it</button>}
      </li>)}</ul>
      {(receipt.ppHalf > 0 || receipt.cashCents > 0) && <p className="cw-case-extra">{receipt.ppHalf > 0 && <b><Sparkles size={15} aria-hidden="true" />+{receipt.ppHalf / 2} Padel Points</b>}{receipt.cashCents > 0 && <b>+{formatResultCash(receipt.cashCents, false)}</b>}</p>}
      <footer>{wear && <button type="button" className="x2-cta is-block" data-testid="cw-case-wear" disabled={disabled} onClick={() => onWear(wear)}>Wear it</button>}
        <button ref={done} type="button" className={wear ? 'cw-case-later' : 'x2-cta is-block'} data-testid="cw-case-done" onClick={onClose}>{wear ? 'Later' : 'Done'}</button></footer>
    </>}
  </dialog>;
}
