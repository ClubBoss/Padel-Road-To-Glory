import { nativeRarity } from '../bplus/rarityPool';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { Coins, FastForward, Sparkles } from 'lucide-react';
import { PadelBallIcon } from '../careerWorld/PadelBallIcon';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { archiveIdentityName, archiveModelName, archiveRarityName, archiveSeriesName } from '../bplus/archiveLabels';
import { archiveModel, type ArchiveCase, type ArchiveProgress, type ArchiveRequest, type ArchiveTier, archivePurchaseAllowed } from '../bplus/archive';
import { masteryDuplicateOutcome } from '../bplus/equipmentMastery';
import type { DeltaState } from '../w19/deltaEngine';
import { MergeOutcomeVisual } from './MergeOutcomeVisual';
import type { T } from '../waveX2/waveX2Model';
import { unifiedAlphaVisualWorldEnabled, visualWorldChestArt } from '../visualWorld/visualWorldAssets';
import { careerWorldPage } from '../careerWorld/flag';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import { compareToEquipped, gearDeltaText } from '../waveX2/gearCompare';
import { formatCashCents } from '../../core/economy/ledger';
import { ChestRarityHalo } from '../road7Experience/ChestRarityHalo';
import './courtNoirPaidReceipt.css';

const GRADE_RANK = { common: 1, rare: 2, epic: 3, legendary: 4 } as const;

function highestGrade(receipt: ArchiveCase) {
  let best: 'common' | 'rare' | 'epic' | 'legendary' = 'common';
  for (const draw of receipt.draws) {
    const grade = archiveModel(draw.id).grade;
    if (GRADE_RANK[grade] > GRADE_RANK[best]) best = grade;
  }
  return best;
}

type PaidRequest = Readonly<{
  career: number;
  seq: number;
  revision: number;
  caseCount: number;
  tier: ArchiveTier;
  request: ArchiveRequest;
}>;

/** Snapshot before dispatch; caller keeps it only after authority confirms a purchase. */
export function paidChestRevealRequest(state: DeltaState, request: ArchiveRequest, tier: ArchiveTier): PaidRequest | undefined {
  const archive = state.archive;
  if (!archive || !archivePurchaseAllowed(state, tier, request, archive.revision)) return;
  return { career: state.athlete.createdAtMs, seq: state.matchSeq, revision: archive.revision,
    caseCount: archive.cases.length, tier, request: { ...request } };
}

export function isPaidChestRevealFresh(state: DeltaState, pending: PaidRequest | undefined, receipt: ArchiveCase | undefined): boolean {
  const archive = state.archive;
  return Boolean(archive && pending && receipt && !state.draft &&
    state.athlete.createdAtMs === pending.career && state.matchSeq === pending.seq &&
    archive.revision === pending.revision + 1 && archive.cases.length === pending.caseCount + 1 &&
    archive.cases.at(-1) === receipt && receipt.seq === pending.seq && receipt.tier === pending.tier &&
    receipt.kind === pending.request.kind &&
    (receipt.kind !== 'sport' || pending.request.kind==='sport'&&receipt.mergeTarget===pending.request.mergeTarget&&receipt.upgradeTarget===pending.request.upgradeTarget) &&
    (receipt.kind !== 'focus' || (pending.request.kind === 'focus' && receipt.slot === pending.request.slot)));
}

type StageProps = {
  receipt: ArchiveCase;
  archive?: ArchiveProgress;
  title: string;
  fresh?: boolean;
  ru: boolean;
  t: T;
  compact?: boolean;
  externalSkip?: boolean;
  enabled?: boolean;
  /** Presentation only: paid Sport/Focus receipts in the admitted Court Noir wardrobe. */
  courtNoirPaid?: boolean;
  children?: ReactNode;
};

export function ChestRevealStage(props: StageProps) {
  const { archive, receipt, fresh } = props;
  if (props.enabled === false) return <>{props.children}</>;
  const index = archive?.cases.indexOf(receipt) ?? -1;
  // Timers/state may not follow a replacement receipt, even with the same set sequence.
  const key = JSON.stringify([index, receipt, Boolean(fresh && index >= 0)]);
  const committedFresh = Boolean(fresh && index >= 0);
  if (props.courtNoirPaid && (receipt.kind === 'sport' || receipt.kind === 'focus') && index >= 0)
    return <PaidReceiptStage key={key} {...props} fresh={committedFresh}/>;
  return <ReceiptStage key={key} {...props} fresh={committedFresh} />;
}

function ReceiptStage({ receipt, archive, title, fresh, t, compact, externalSkip, children }: StageProps) {
  const [motion, setMotion] = useState(() => fresh && typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: no-preference)').matches);
  const [finished, setFinished] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLElement>(null);
  // Career World: a case opened in the wardrobe shows its prize at once instead of below the fold.
  const show = Boolean(fresh && compact && careerWorldPage()), calm = useRef(!motion);
  useEffect(() => { if (show) stage.current?.scrollIntoView?.({ block: 'start', behavior: calm.current ? 'auto' : 'smooth' }); }, [show]);
  const grade = highestGrade(receipt);
  const native=receipt.draws[0]&&nativeRarity(receipt.draws[0].id);
  const nativeLabel=native?native[0]!.toUpperCase()+native.slice(1):undefined;
  const compactPrize = usePremiumVisualPilot() && archive?.cases.includes(receipt);
  const movements = receipt.draws.flatMap(draw => {
    const outcome = masteryDuplicateOutcome(archive, receipt, draw.id);
    return outcome ? [{ draw, outcome }] : [];
  });
  const visualPrize = unifiedAlphaVisualWorldEnabled() && receipt.draws.length === 1;
  // When the true item row is already the hero, do not spend the same first
  // screen on a second series/outcome banner. Preserve multi-draw summaries.
  const itemTellsOutcome = compactPrize && visualPrize && Boolean(children);
  const hasPromotion = movements.some(({ outcome }) => outcome.kind === 'promoted');
  const hasNewItem = receipt.draws.some(draw => !draw.duplicate);
  const phase = motion && !finished ? 'anticipation' : 'revealed';
  useEffect(() => {
    if (!motion || finished) return;
    const media = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const cancelMotion = () => { if (!media.matches) setMotion(false); };
    media.addEventListener?.('change', cancelMotion);
    const timer = window.setTimeout(() => setFinished(true), 380);
    return () => { window.clearTimeout(timer); media.removeEventListener?.('change', cancelMotion); };
  }, [motion, finished]);

  return (
    <section
      ref={stage}
      className={`rx-chest-stage is-${grade}${compact ? ' is-compact' : ''}${phase === 'revealed' ? ' is-revealed' : ' is-opening'}${motion ? '' : ' is-static'}`}
      data-testid="rx-chest-stage"
      data-chest-grade={grade}
      data-prize-spotlight={visualPrize || undefined}
      data-premium-chest-pilot={compactPrize || undefined}
      data-chest-phase={phase}
      data-chest-fresh={fresh ? 'yes' : 'no'}
      aria-label={title}
    >
      <header className="rx-chest-head">
        <div className="rx-chest-emblem-wrap" aria-hidden="true">
          {unifiedAlphaVisualWorldEnabled() ? (
            <>
              <ChestRarityHalo grade={grade} />
              <img
                className="vw-chest-img"
                src={visualWorldChestArt(grade, phase)}
                alt=""
                width={48}
                height={48}
                decoding="async"
                draggable={false}
                data-testid="vw-chest-art"
              />
            </>
          ) : (
            <svg
              className="rx-chest-svg"
              viewBox="0 0 36 32"
              fill="none"
              shapeRendering="crispEdges"
              focusable="false"
            >
              {/* Pixel-art athletic equipment case: lid rotates open on reveal */}
              <g className="rx-chest-lid">
                <rect x="4" y="6" width="28" height="8" fill="currentColor" opacity="0.22" />
                <rect x="3" y="5" width="30" height="2" fill="currentColor" />
                <rect x="3" y="7" width="2" height="7" fill="currentColor" />
                <rect x="31" y="7" width="2" height="7" fill="currentColor" />
                <rect x="5" y="7" width="26" height="5" fill="#17242a" />
                <rect x="15" y="7" width="6" height="6" fill="currentColor" />
                <rect x="17" y="9" width="2" height="2" fill="#0d1519" />
              </g>
              {/* Case body */}
              <rect x="3" y="14" width="30" height="14" fill="#131e24" />
              <rect x="3" y="14" width="30" height="2" fill="currentColor" opacity="0.85" />
              <rect x="3" y="26" width="30" height="2" fill="currentColor" />
              <rect x="3" y="14" width="2" height="14" fill="currentColor" />
              <rect x="31" y="14" width="2" height="14" fill="currentColor" />
              <rect x="8" y="18" width="20" height="5" fill="currentColor" opacity="0.16" />
              <rect x="16" y="16" width="4" height="5" fill="currentColor" />
            </svg>
          )}
          {phase === 'revealed' && motion && <span className="rx-chest-burst" />}
        </div>

        <div className="rx-chest-title-group">
          <h4 ref={heading} tabIndex={-1} className="rx-chest-kicker">
            <Sparkles size={12} aria-hidden="true" />
            <span>{title}</span>
          </h4>
          {compactPrize && (careerWorldPage() ? <p className={`cw-prize-rarity x2-r-${grade}`}>{nativeLabel??archiveRarityName(t, grade)}</p>
            : <p className="rx-chest-credited">{t('Already credited', 'Уже начислено')}</p>)}
          {!itemTellsOutcome && <div className="rx-chest-meta">
            <span className={`rx-rarity-chip is-${grade}`}>
              {nativeLabel??archiveSeriesName(t, receipt.tier)+' · '+archiveIdentityName(t, grade)}
            </span>
            {hasPromotion ? (
              <span className="rx-outcome-tag is-promoted">{t('Item upgraded!', 'Уровень повышен!')}</span>
            ) : hasNewItem ? (
              <span className="rx-outcome-tag is-new">{t('New Gear', 'Новое')}</span>
            ) : (
              <span className="rx-outcome-tag is-progress">{t('Duplicate', 'Дубликат')}</span>
            )}
          </div>}
        </div>

        {!externalSkip && motion && phase === 'anticipation' && (
          <button
            type="button"
            className="rx-chest-skip"
            data-testid="rx-chest-skip"
            onClick={() => {
              setMotion(false);
              heading.current?.focus();
            }}
          >
            <FastForward size={13} aria-hidden="true" />
            <span>{t('Skip', 'Пропустить')}</span>
          </button>
        )}
      </header>

      {/* Existing receipt is the sole financial summary and its actions never wait.
          The spotlight uses the actual illustrated receipt row, never a second prize. */}
      {visualPrize ? <div className="rx-chest-contents rx-prize-spotlight">{children}</div> : null}
      {movements.map(({ draw }) => <MergeOutcomeVisual key={draw.id} archive={archive} receipt={receipt}
        id={draw.id} duplicate={draw.duplicate} t={t} />)}
      {!visualPrize && <div className="rx-chest-contents">{children}</div>}
    </section>
  );
}

/** A paid case's ppHalf can be a negative NET payment. The reward page must
 * use the existing receipt's gross bonus, never pretend the price was earned. */
export function paidCaseRevealPages(receipt: ArchiveCase) {
  const bonus = receipt.masteryChest?.bonusPpHalf ?? Math.max(0, receipt.ppHalf);
  return [
    ...receipt.draws.map((_, index)=>({kind:'item' as const,index})),
    ...(receipt.cashCents > 0 ? [{kind:'cash' as const, amount: receipt.cashCents}] : []),
    ...(bonus > 0 ? [{kind:'pp' as const, amount: bonus}] : []),
    {kind:'summary' as const},
  ];
}

const PAID_SPARKS = Array.from({ length: 8 }, (_, i) => i);

/** Inline within the existing wardrobe/collection sheet, with the same
 * Brawl-Stars tap-to-reveal feel and clean visual summary as earned cases.
 * Neither advancing nor skipping writes anything. Restored receipts always
 * begin at the already saved summary. */
function PaidReceiptStage({ receipt, archive, title, fresh, t, children }: StageProps) {
  const pages=paidCaseRevealPages(receipt);
  const [index,setIndex]=useState(fresh?0:pages.length-1);
  const [opening,setOpening]=useState(Boolean(fresh && typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches));
  const [showDetails,setShowDetails]=useState(false);
  const stage=useRef<HTMLElement>(null), heading=useRef<HTMLHeadingElement>(null);
  const page=pages[index]??pages[pages.length-1]!;
  const summary=!opening&&page.kind==='summary';
  useEffect(()=>{
    if(!fresh)return;
    stage.current?.scrollIntoView({block:'start',behavior:'instant'});
    heading.current?.focus({preventScroll:true});
  },[fresh]);
  useEffect(()=>{
    if(!opening)return;
    const media=window.matchMedia('(prefers-reduced-motion: no-preference)');
    const reduce=()=>{if(!media.matches)setOpening(false);};
    media.addEventListener?.('change',reduce);
    const timer=window.setTimeout(()=>setOpening(false),780);
    return()=>{window.clearTimeout(timer);media.removeEventListener?.('change',reduce);};
  },[opening]);
  useEffect(()=>{if(summary&&fresh){stage.current?.scrollIntoView({block:'start',behavior:'instant'});heading.current?.focus({preventScroll:true});}},[summary,fresh]);
  const draw=page.kind==='item'?receipt.draws[page.index]:undefined, model=draw&&archiveModel(draw.id);
  const firstModel=receipt.draws[0]&&archiveModel(receipt.draws[0].id);
  const grade=model?.grade??firstModel?.grade??'common', outcome=draw?.duplicate?masteryDuplicateOutcome(archive,receipt,draw.id):undefined;
  const itemCompare = draw && !draw.duplicate && archive
    ? compareToEquipped(archive.equipped, draw.id, archive.equipmentMastery === 1 ? archive : undefined)
    : undefined;
  const itemDelta = itemCompare && itemCompare.verdict !== 'equipped' && itemCompare.verdict !== 'equal'
    ? gearDeltaText(itemCompare, false).split(' · ').filter(v => !/^0\s/.test(v)).join(' · ')
    : undefined;
  const itemVerdict = itemCompare?.verdict === 'upgrade' || itemCompare?.verdict === 'starter'
    ? { tone: 'gain', label: 'Upgrade' }
    : itemCompare?.verdict === 'mixed'
      ? { tone: 'mix', label: 'Trade-off' }
      : itemCompare?.verdict === 'weaker'
        ? { tone: 'loss', label: 'Weaker than worn' }
        : itemCompare?.verdict === 'equipped'
          ? { tone: 'gain', label: 'On you now' }
          : undefined;
  const bonusPp=receipt.masteryChest?.bonusPpHalf??Math.max(0,receipt.ppHalf);
  const advance=()=>{if(opening)setOpening(false);else if(!summary)setIndex(i=>Math.min(i+1,pages.length-1));};
  return <section ref={stage} className="cn-paid-receipt" data-testid="cn-paid-receipt" data-page={opening?'opening':page.kind} data-grade={opening?'common':grade} aria-label={title} onClick={!summary?advance:undefined}>
    <header><div><small className="cn-kicker">{summary?'Case rewards':opening?'Opening case':`Reward ${index+1} of ${pages.length-1}`}</small>
      <h3 ref={heading} tabIndex={-1}>{summary?'Case rewards':title}</h3></div>
      {!summary&&<button type="button" className="cn-secondary" data-testid="cn-paid-skip" onClick={e=>{e.stopPropagation();setOpening(false);setIndex(pages.length-1);}}>Skip</button>}</header>
    <div className="cn-paid-steps" aria-hidden="true">{pages.slice(0,-1).map((_,i)=><i key={i} data-seen={(!opening&&(summary||i<=index))||undefined}/>)}</div>
    {opening?<div className="cn-paid-prize cn-paid-chest" aria-live="polite">
        <i className="cn-paid-rays" aria-hidden="true"/><i className="cn-paid-glow" aria-hidden="true"/>
        {PAID_SPARKS.map(i=><b key={i} className="cn-paid-spark" style={{'--i':i} as CSSProperties} aria-hidden="true"/>)}
        <img src="/assets/career-art/cases/common-closed.webp" alt="" width={240} height={240} decoding="async"/>
      </div>
      :page.kind==='item'&&draw&&model?<div key={`item-${page.index}`} className="cn-paid-prize cn-paid-pop" aria-live="polite">
        <i className="cn-paid-rays" aria-hidden="true"/><i className="cn-paid-glow" aria-hidden="true"/>
        <small className="cn-paid-rarity">{nativeRarity(draw.id)?nativeRarity(draw.id)!.replace(/^./,c=>c.toUpperCase()):archiveRarityName(t,model.grade)+' · T'+model.tier}</small>
        <CollectionItemArt id={draw.id}/>
        <strong>{archiveModelName(t,draw.id,true).split(' · ')[0]}</strong>
        <small className="cn-paid-item-status">{draw.duplicate?outcome?.kind==='promoted'?`Level up · Level ${outcome.level}`:outcome?.kind==='max'?'Max level':outcome?`${outcome.copies}/${outcome.next} copies toward Level ${outcome.level+1}`:'Duplicate':'New item'}</small>
        {itemVerdict && <span className={`cn-paid-item-delta is-${itemVerdict.tone}`} data-testid="cn-paid-item-verdict">{itemVerdict.label}{itemDelta ? ` · ${itemDelta}` : ''}</span>}
      </div>:page.kind==='cash'?<div key="cash" className="cn-paid-prize cn-paid-pop" data-loot="cash" aria-live="polite">
        <i className="cn-paid-rays" aria-hidden="true"/><i className="cn-paid-glow" aria-hidden="true"/>
        <Coins size={96} aria-hidden="true"/><strong>+{formatCashCents(page.amount)}</strong><small>Cash</small>
      </div>:page.kind==='pp'?<div key="pp" className="cn-paid-prize cn-paid-pop" data-loot="pp" aria-live="polite">
        <i className="cn-paid-rays" aria-hidden="true"/><i className="cn-paid-glow" aria-hidden="true"/>
        <PadelBallIcon size={96}/><strong>+{page.amount/2} PP</strong><small>Padel Points</small>
      </div>:<div className="cn-paid-summary" data-details-open={showDetails||undefined}>
        {(receipt.cashCents>0||bonusPp>0)&&<div className="cn-paid-loot" aria-label="Case currency rewards">
          {receipt.cashCents>0&&<span data-loot="cash"><Coins size={18} aria-hidden="true"/><b>+{formatCashCents(receipt.cashCents)}</b><small>Cash</small></span>}
          {bonusPp>0&&<span data-loot="pp"><PadelBallIcon size={18}/><b>+{bonusPp/2} PP</b><small>Bonus</small></span>}
        </div>}
        {children}
        <button type="button" className="cn-paid-details-toggle" data-testid="cn-paid-details-toggle" aria-expanded={showDetails} onClick={()=>setShowDetails(v=>!v)}>
          <span>{showDetails?'Hide details':'Details & collection'}</span><i aria-hidden="true"/>
        </button>
      </div>}
    {!summary&&<button type="button" className="cn-paid-tap-cue" data-testid="cn-paid-next" onClick={e=>{e.stopPropagation();advance();}}>{opening?'Tap to open':index+1===pages.length-1?'Tap for summary':'Tap anywhere'}</button>}
  </section>;
}
