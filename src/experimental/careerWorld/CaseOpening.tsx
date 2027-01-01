import { nativeRarity } from '../bplus/rarityPool';
import { signedGearPoints } from '../waveX2/statPointsDisplay';
import { RarityTargetReceipt, targetProgressHasGap } from '../waveX2/RarityTargetPresentation';
import { manualMergeProgress } from '../bplus/manualMerge';
import { ManualMergeClaimPanel, ManualMergeMeter, type ClaimManualMerge } from '../waveX2/ManualMergePresentation';
import { Check, Coins } from 'lucide-react';
import { PadelBallIcon } from './PadelBallIcon';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { archiveModel, racketRoleOf, type ArchiveCase, type ModelId } from '../bplus/archive';
import { archiveIdentityName, archiveModelName, archiveRarityName, archiveSeriesName, localize, racketRoleName, slots } from '../bplus/archiveLabels';
import { EQUIPMENT_MASTERY_THRESHOLDS, masteryDuplicateOutcome, masteryItemRate } from '../bplus/equipmentMastery';
import { visualWorldChestArt } from '../visualWorld/visualWorldAssets';
import type { DeltaState } from '../w19/deltaEngine';
import type { RpgState } from '../../lib/legacies/progression';
import { formOf, ordinaryAthlete } from './courtNumbers';
import { courtValue } from './CourtEffect';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import { compareToEquipped, gearDeltaText } from '../waveX2/gearCompare';
import { receiptAction } from '../waveX2/resultReceipt';
import { formatResultCash } from '../waveX2/resultNumbers';
import './caseOpening.css';
import './courtNoirResult.css';

const en = (word: string) => word;
const RANK = ['common', 'rare', 'epic', 'legendary'] as const;
/** One case drawn at three moments on one spot: only the lid moves from picture to picture. */
const caseArt = (rank: (typeof RANK)[number], lid: 'closed' | 'ajar' | 'open') => `/assets/career-art/cases/${rank}-${lid}.webp`;
/** Milliseconds the case is shut and shaking, ajar with light in the gap, and wide open before its content comes. */
const STEPS = [750, 650, 500] as const;
const FULL: Readonly<Record<string, string>> = { PWR: 'Power', AGI: 'Agility', CTL: 'Control', END: 'Endurance' };

/** A won case waiting to be opened. It never says what is inside. */
export function CaseRow({ count, onOpen, disabled }: { count: number; onOpen: () => void; disabled?: boolean }) {
  return <button type="button" className="cw-case-row" data-testid="cw-case-open" disabled={disabled} onClick={onOpen} aria-label={count > 1 ? `Open a case. ${count} are waiting` : 'Open your case'}>
    <img src={visualWorldChestArt('common', 'anticipation')} alt="" width={56} height={56} decoding="async" /><span><strong>{count === 1 ? '1 case' : `${count} cases`}</strong><small>Earned · ready to open</small></span><b>Open</b></button>;
}


/** A routine reward is banked already. It opens in one tap here, and just as well later: it is never a step between matches. */
export function CaseSaved({ count, today, onOpen, disabled }: { count: number; /** Rewarded wins of this day, in a career that counts them. */ today?: Readonly<{ used: number; of: number }>; onOpen: () => void; disabled?: boolean }) {
  return <button type="button" className="cw-case-saved" data-testid="cw-case-saved" disabled={disabled} onClick={onOpen} aria-label="Open the case you won">
    <img src={caseArt('common', 'closed')} alt="" width={56} height={56} decoding="async" />
    <span><strong>Case added</strong><small>{today ? today.used === today.of ? 'Daily cases complete · milestones still earned' : `${today.used}/${today.of} rewarded wins today` : `${count} waiting at Home`}</small></span><b>Open</b>
  </button>;
}

const SPARKS = Array.from({ length: 8 }, (_, i) => i);
/** The prize of the set, large and alive: it breathes, a light runs over it and now and then the lid jumps and light gets out. The whole picture is the button. */
export function CaseHero({ onOpen, disabled }: { onOpen: () => void; disabled?: boolean }) {
  const art = caseArt('common', 'closed');
  return <button type="button" className="cw-case-hero" data-testid="cw-case-open" disabled={disabled} onClick={onOpen} aria-label="Open your case">
    <span className="cw-case-stage" aria-hidden="true"><i className="cw-case-rays" /><i className="cw-case-glow" /><i className="cw-case-ground" />
      <span className="cw-case-body" style={{ '--case': `url(${art})` } as CSSProperties}><img src={art} alt="" width={640} height={640} decoding="async" /><img src={caseArt('common', 'ajar')} alt="" width={640} height={640} decoding="async" /><i /></span>
      {SPARKS.map(i => <b key={i} style={{ '--i': i } as CSSProperties} />)}</span>
    <strong>Open case</strong><small>Or open later at Home</small></button>;
}

/** Present only the settled receipt, in its actual order. No RNG or reward write. */
export function caseRevealPages(receipt: ArchiveCase) {
  return [
    ...receipt.draws.map((_, index) => ({ kind: 'item' as const, index })),
    ...(receipt.cashCents > 0 ? [{ kind: 'cash' as const }] : []),
    ...(receipt.ppHalf > 0 ? [{ kind: 'pp' as const }] : []),
    { kind: 'summary' as const },
  ];
}

/** Routine V7 single-item cases share one reveal scene after the same chest animation.
 * Milestones, first-case guidance, Epic+ and extra favorite rewards retain the full ritual. */
export function compactCaseReveal(receipt: ArchiveCase, pool: number | undefined, firstJourney = false): boolean {
  if (pool !== 7 || firstJourney || receipt.draws.length !== 1 || receipt.rarityTarget?.reward) return false;
  const routine = receipt.kind === 'daily' || receipt.kind === 'sport'
    || (receipt.kind === 'earned' && /^win:\d+:\d+$/.test(receipt.milestone));
  const draw = receipt.draws[0]!;
  const rarity = nativeRarity(draw.id);
  return routine && (rarity === 'common' || rarity === 'rare')
    && !['legendary', 'target', 'target-pity', 'dry'].includes(draw.protection ?? '');
}

/** One honest reference from the same court model as Gear. Nothing is applied here. */
export function caseCourtEffect(state: DeltaState, id: ModelId, rpg?: RpgState): string | undefined {
  if (!state.archive?.owned.includes(id) || !state.athlete) return undefined;
  const before = formOf(ordinaryAthlete(state, rpg)), after = formOf(ordinaryAthlete(state, rpg, { ...state.archive.equipped, [archiveModel(id).slot]: id }));
  const rows = [
    { row: 'shot', label: 'drive', unit: 'm/s', gain: (after.shot - before.shot) / before.shot },
    { row: 'run', label: 'movement', unit: 'm/s', gain: (after.run - before.run) / before.run },
    { row: 'spread', label: 'placed-shot spread', unit: 'cm', gain: (before.spread - after.spread) / before.spread },
  ] as const;
  const best = [...rows].sort((a,b) => b.gain-a.gain)[0]!;
  if (best.gain <= 1e-9) return undefined;
  const a = courtValue(best.row, before[best.row], false, after[best.row]), b = courtValue(best.row, after[best.row], false, before[best.row]);
  return a === b ? undefined : `Reference ${best.label}: ${a} → ${b} ${best.unit}`;
}

/** A case is already settled; only equipping needs a separate confirmed save. */
export async function confirmCaseWear(id:ModelId,write:(id:ModelId)=>unknown,lock:{current:boolean},
  pending:(value:boolean)=>void,failed:(value:boolean)=>void,closeOnSuccess?:()=>void) {
  if(lock.current)return;
  lock.current=true;
  pending(true);
  failed(false);
  let success=false;
  try { success=await write(id)===true; } catch { /* Leave the actual receipt and current kit intact. */ }
  lock.current=false;
  pending(false);
  if(success)closeOnSuccess?.();
  else failed(true);
}

/** The opening is a tap-through of already-earned items. Skip always goes directly to the summary. */
export function CaseOpening({ receipt, state, onWear, onClose, onNext, remaining = 0, disabled, firstJourney = false, rpg, courtNoir = false, revealed, onUpgrade }: { receipt: ArchiveCase; /** Every case already opened, for a career that upgrades by hand. */ revealed?: readonly ArchiveCase[]; onUpgrade?: ClaimManualMerge; firstJourney?: boolean; courtNoir?: boolean; rpg?: RpgState; state: DeltaState; onWear: (id: ModelId) => unknown; onClose: () => void; onNext?: () => void; remaining?: number; disabled?: boolean }) {
  const box = useRef<HTMLDialogElement>(null), done = useRef<HTMLButtonElement>(null), next = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState(() => typeof window === 'undefined' || typeof window.matchMedia !== 'function' || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? STEPS.length : 0);
  const pages = caseRevealPages(receipt);
  const compact = compactCaseReveal(receipt, state.archive?.rarityPoolV1, firstJourney);
  const wearWrite = useRef(false), [wearing, setWearing] = useState(false), [wearFailed, setWearFailed] = useState(false);
  const wearOne = (id:ModelId,continueAfterSave=false) => {
    if(!disabled)void confirmCaseWear(id,onWear,wearWrite,setWearing,setWearFailed,continueAfterSave?onClose:undefined);
  };
  const close = () => { if(!wearWrite.current)onClose(); };
  const nextCase = () => { if(!wearWrite.current&&!disabled)onNext?.(); };
  const [pageIndex, setPageIndex] = useState(() => typeof window === 'undefined' || compact ? pages.length - 1 : 0);
  const page = pages[pageIndex] ?? pages[pages.length - 1]!;
  const open = step >= STEPS.length, summary = open && page.kind === 'summary';
  const archive = state.archive, models = receipt.draws.map(d => archiveModel(d.id));
  const best = RANK[Math.max(...models.map(m => RANK.indexOf(m.grade)))] ?? 'common';
  const rank = open && page.kind === 'item' ? models[page.index]!.grade : best;
  const advance = () => { if (!open) setStep(STEPS.length); else if (!summary) setPageIndex(i => Math.min(i + 1, pages.length - 1)); };
  const skip = () => { setStep(STEPS.length); setPageIndex(pages.length - 1); };
  useEffect(() => { const node = box.current; if (node && !node.open) if (node.showModal) node.showModal(); else node.open = true; }, []);
  useEffect(() => { if (open) return; const timer = window.setTimeout(() => setStep(i => Math.min(i + 1, STEPS.length)), STEPS[step]); return () => window.clearTimeout(timer); }, [open, step]);
  useEffect(() => { if (open) (summary ? done.current : next.current)?.focus({ preventScroll: true }); }, [open, summary]);
  // Only after the player starts opening: warm the actual receipt art while
  // the chest animates, without blocking the first tap or fetching other cases.
  useEffect(() => { box.current?.querySelectorAll<HTMLImageElement>('.cw-case-preload img').forEach(img => { void img.decode?.().catch(() => {}); }); }, []);
  const rows = receipt.draws.map((draw, i) => {
    const model = models[i]!, base = draw.duplicate ? undefined : compareToEquipped(archive?.equipped ?? {}, draw.id,(archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)))?archive:undefined);
    const real = base && archive?.equipmentMastery === 1 ? compareToEquipped(archive.equipped, draw.id, archive) : base;
    return { draw, model, better: real, fit: base ? receiptAction(false, base.verdict, real?.verdict) : 'none', copy: draw.duplicate ? masteryDuplicateOutcome(archive, receipt, draw.id) : undefined };
  });
  const known = [...new Set([...(revealed ?? archive?.cases ?? []), receipt])];
  const upgradeReady = Boolean(onUpgrade && archive?.manualMergeV1 && receipt.draws.some(d => d.duplicate && manualMergeProgress(archive, d.id, known).ready));
  const wear = rows.length === 1 && rows[0]!.fit === 'equip' ? rows[0]!.draw.id : undefined;
  const row = ({ draw, model, better, fit, copy }: typeof rows[number], index: number) => <li key={`${draw.id}:${index}`} className={`x2-r-${model.grade}`} data-testid="cw-case-item" data-rarity={nativeRarity(draw.id)} data-model={draw.id}>
        <small className="cw-prize-rarity">{nativeRarity(draw.id)?nativeRarity(draw.id)!.replace(/^./,c=>c.toUpperCase()):archiveRarityName(en, model.grade)+' · Tier '+model.tier}</small>
        <div className="cw-reveal-item"><i className="cw-reveal-rays" aria-hidden="true" /><i aria-hidden="true" /><CollectionItemArt id={draw.id} /></div>
        <small className="cw-reveal-status" data-duplicate={draw.duplicate || undefined}>{draw.duplicate ? 'Duplicate' : 'New item'}</small>
        <strong>{nativeRarity(draw.id)?archiveModelName(en,draw.id,true).split(' · ')[0]:<>{archiveSeriesName(en, model.tier)} {archiveIdentityName(en, model.grade)} {localize(en, slots[model.slot])}{racketRoleOf(draw.id) ? racketRoleName(en, racketRoleOf(draw.id)!) : ''}</>}</strong>
        {fit === 'worn' ? <span className="cw-reveal-delta" data-good><Check size={16} strokeWidth={3} aria-hidden="true" />On you now</span>
          : better ? better.verdict !== 'equal' && <span className="cw-reveal-delta" data-good={fit === 'equip' || undefined} data-verdict={better.verdict}>{fit === 'equip' ? 'Upgrade · ' : better.verdict === 'mixed' ? 'Trade-off · ' : ''}{gearDeltaText(better, false,(archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)))?n=>signedGearPoints(n,archive):undefined).split(' · ').filter(v => !/^0\s/.test(v)).map(v => v.replace(/PWR|AGI|CTL|END/, k => FULL[k]!)).join(' · ')}{(archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)))?' gear pts':''}</span>
          : draw.duplicate && archive?.manualMergeV1 ? <div className="cw-merge-prize" data-testid="mm-earned-copy" onClick={event => event.stopPropagation()}>{summary && rows.findIndex(r => r.draw.id === draw.id && (archive.equipmentBalanceV1!==1||r.draw.duplicate)) === index
            ? <ManualMergeClaimPanel compact archive={archive} id={draw.id} visibleCases={known} claim={onUpgrade} disabled={Boolean(disabled || wearing)} /> : <ManualMergeMeter archive={archive} id={draw.id} visibleCases={known} />}</div>
          : copy ? (() => {
            const rate = archive ? Math.round(masteryItemRate(archive, draw.id, copy.copies) * 10) / 10 : 0;
            const bonus = rate > 0 ? ` · total +${rate}% item stats` : '';
            return <div className="cw-merge-prize" data-testid="cw-case-merge" data-level={copy.level} data-kind={copy.kind}>
              <b>{copy.kind === 'promoted' ? `Upgraded to Level ${copy.level}${bonus}` : `Level ${copy.level}${bonus}`}</b>
              {copy.level < 5 ? courtNoir ? <><progress aria-label={`${copy.copies} of ${copy.next} exact copies toward Level ${Math.min(copy.level+1,5)} after this case`}
                value={copy.copies} max={copy.next}/><small>{copy.copies}/{copy.next} exact copies toward Level {Math.min(copy.level+1,5)}</small></>
                : <><progress aria-label={`Level ${Math.min(copy.level+1,5)} progress after this case`}
                value={copy.copies - EQUIPMENT_MASTERY_THRESHOLDS[copy.level - 1]!} max={copy.next - EQUIPMENT_MASTERY_THRESHOLDS[copy.level - 1]!} />
                <small>{copy.copies - EQUIPMENT_MASTERY_THRESHOLDS[copy.level - 1]!}/{copy.next - EQUIPMENT_MASTERY_THRESHOLDS[copy.level - 1]!} copies toward Level {Math.min(copy.level+1,5)}</small></>
                : <small>{copy.kind === 'max' ? 'Maximum level · no extra power' : 'Maximum level reached'}</small>}
            </div>;
          })() : <span>You already have it</span>}
        {firstJourney && rows.length === 1 && fit === 'equip' && (() => {
          const effect = caseCourtEffect(state, draw.id, rpg);
          if (!effect) return undefined;
          const reference = <small className="cw-case-court-effect" data-testid="cw-case-court-effect">{effect}</small>;
          // Keep the precise measured reference, but keep the reveal about the
          // prize. Reading it is voluntary and must not advance the reveal.
          return courtNoir ? summary && <details className="cn-case-numbers" onClick={event => event.stopPropagation()}>
            <summary>Court numbers</summary>{reference}
          </details> : reference;
        })()}
        {summary && rows.length > 1 && fit === 'equip' && <button type="button" className="x2-btn is-small" disabled={disabled||wearing} aria-label={`Wear it: ${archiveModelName(en, draw.id, true)}`} onClick={() => wearOne(draw.id)}>Wear it</button>}
      </li>;
  return <dialog ref={box} className={`cw-case x2-r-${rank}`} data-testid="cw-case" data-balance-bag={receipt.bagClassV1&&rows.length>1||undefined} data-compact-reveal={open && compact || undefined} data-court-noir-reveal={courtNoir || undefined} data-v7-single-prize={archive?.rarityPoolV1===7&&rows.length===1&&!rows[0]!.draw.duplicate||undefined} data-open={open || undefined} data-step={step} data-page={open ? page.kind : 'opening'} aria-label={open ? 'Case rewards' : 'Opening the case'} onCancel={e => { e.preventDefault(); close(); }} onClick={advance}>
    <div className="cw-case-preload" aria-hidden="true">{receipt.draws.map((draw, index) => <CollectionItemArt key={index} id={draw.id} />)}</div>
    <header className="cw-reveal-heading">
      <small>{!open ? (receipt.bagClassV1?`${receipt.bagClassV1[0]!.toUpperCase()}${receipt.bagClassV1.slice(1)} Bag`:'Earned case') : summary ? (receipt.bagClassV1?`${receipt.bagClassV1[0]!.toUpperCase()}${receipt.bagClassV1.slice(1)} Bag rewards`:'Case rewards') : `Reward ${pageIndex + 1} of ${pages.length - 1}`}</small>
      {!summary && <button type="button" className="cw-case-skip" data-testid="cw-case-skip" onClick={event => { event.stopPropagation(); skip(); }}>Skip to summary</button>}
      {courtNoir && open && !compact && <div className="cn-case-steps" aria-hidden="true">{pages.slice(0, -1).map((_, index) => <i key={index} data-seen={open && (summary || index < pageIndex) || undefined} data-current={open && index === pageIndex || undefined} />)}</div>}
    </header>
    <div className="cw-case-scene" aria-hidden="true"><i className="cw-case-rays" /><i className="cw-case-glow" />
      {/* All three pictures are here from the start, so none loads in the middle of the show. */}
      <span className="cw-case-chest">{([['common', 'closed'], [best, 'ajar'], [best, 'open']] as const).map(([grade, lid], i) => <img key={lid} src={caseArt(grade, lid)} data-shown={Math.min(step, 2) === i || undefined} alt="" width={640} height={640} draggable={false} />)}</span>
      {step >= 2 && <i className="cw-case-beam" />}{step > 0 && <i key={Math.min(step, 2)} className="cw-case-flash" />}{step >= 2 && SPARKS.map(i => <b key={i} style={{ '--i': i } as CSSProperties} />)}</div>
    {!open && <footer><button type="button" className="cw-tap-cue" data-testid="cw-case-reveal" onClick={event => { event.stopPropagation(); advance(); }}>Tap to open</button></footer>}
    {open && <>
      <div className="cw-reveal-body" aria-live="polite" key={pageIndex}>
        {page.kind === 'item' && <ul className="cw-case-items">{row(rows[page.index]!, page.index)}</ul>}
        {page.kind === 'cash' && <div className="cw-currency-prize" data-testid="cw-case-cash"><span className="cw-currency-medallion" aria-hidden="true"><i className="cw-case-rays" /><i className="cw-currency-glow" /><Coins size={92} aria-hidden="true" /></span><b>+{formatResultCash(receipt.cashCents, false)}</b><strong>Cash</strong></div>}
        {page.kind === 'pp' && <div className="cw-currency-prize" data-testid="cw-case-pp"><span className="cw-currency-medallion" aria-hidden="true"><i className="cw-case-rays" /><i className="cw-currency-glow" /><PadelBallIcon size={92} /></span><b>+{receipt.ppHalf / 2}</b><strong>Padel Points</strong></div>}
        {summary && <><ul className="cw-case-items" data-many={rows.length > 1 || undefined}>{rows.map(row)}</ul><RarityTargetReceipt receipt={receipt} hideTotal={Boolean(archive&&targetProgressHasGap(archive.cases,known))}/>
          {(receipt.ppHalf > 0 || receipt.cashCents > 0) && <p className="cw-case-extra" aria-label="Rewards from this case">{receipt.cashCents > 0 && <span data-loot="cash"><Coins aria-hidden="true" size={19} /><b>+{formatResultCash(receipt.cashCents, false)}</b><small>Cash</small></span>}{receipt.ppHalf > 0 && <span data-loot="pp"><PadelBallIcon size={19} /><b aria-label={compact ? `+${receipt.ppHalf / 2} Padel Points` : undefined}>+{receipt.ppHalf / 2} {compact ? 'PP' : 'Padel Points'}</b></span>}</p>}</>}
      </div>
      {!summary ? <footer><button ref={next} type="button" className="cw-tap-cue" data-testid="cw-case-advance" onClick={event => { event.stopPropagation(); advance(); }}>{pageIndex + 1 === pages.length - 1 ? 'Tap for summary' : 'Tap anywhere'}</button></footer>
        : <footer>{wearing && <small role="status">Saving your kit…</small>}{wearFailed && <small role="status">Could not wear it. Try again or continue without changing your kit.</small>}{wear && <button type="button" className="x2-cta is-block" data-testid="cw-case-wear" disabled={disabled || wearing} onClick={() => wearOne(wear,firstJourney || compact)}>{firstJourney || compact ? 'Wear & continue' : 'Wear it'}</button>}
          {onNext && remaining > 0 && <button type="button" className={courtNoir&&wear?'cw-case-next-secondary':'x2-cta is-block'} data-testid="cw-case-next" disabled={disabled || wearing} onClick={nextCase}>Next case · {remaining} left</button>}
          <button ref={done} type="button" className={wear || remaining > 0 || upgradeReady ? 'cw-case-later' : 'x2-cta is-block'} data-testid="cw-case-done" disabled={wearing} onClick={close}>{wear && (courtNoir||!remaining) ? 'Keep current kit' : 'Done'}</button></footer>}
    </>}
  </dialog>;
}
