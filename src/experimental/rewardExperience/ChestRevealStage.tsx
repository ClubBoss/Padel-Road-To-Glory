import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { FastForward, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { archiveIdentityName, archiveRarityName, archiveSeriesName } from '../bplus/archiveLabels';
import { archiveModel, type ArchiveCase, type ArchiveProgress, type ArchiveRequest, type ArchiveTier, archivePurchaseAllowed } from '../bplus/archive';
import { masteryDuplicateOutcome } from '../bplus/equipmentMastery';
import type { DeltaState } from '../w19/deltaEngine';
import { MergeOutcomeVisual } from './MergeOutcomeVisual';
import type { T } from '../waveX2/waveX2Model';
import { unifiedAlphaVisualWorldEnabled, visualWorldChestArt } from '../visualWorld/visualWorldAssets';
import { careerWorldPage } from '../careerWorld/flag';
import { ChestRarityHalo } from '../road7Experience/ChestRarityHalo';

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
  children?: ReactNode;
};

export function ChestRevealStage(props: StageProps) {
  const { archive, receipt, fresh } = props;
  if (props.enabled === false) return <>{props.children}</>;
  const index = archive?.cases.indexOf(receipt) ?? -1;
  // Timers/state may not follow a replacement receipt, even with the same set sequence.
  const key = JSON.stringify([index, receipt, Boolean(fresh && index >= 0)]);
  return <ReceiptStage key={key} {...props} fresh={Boolean(fresh && index >= 0)} />;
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
          {compactPrize && (careerWorldPage() ? <p className={`cw-prize-rarity x2-r-${grade}`}>{archiveRarityName(t, grade)}</p>
            : <p className="rx-chest-credited">{t('Already credited', 'Уже начислено')}</p>)}
          {!itemTellsOutcome && <div className="rx-chest-meta">
            <span className={`rx-rarity-chip is-${grade}`}>
              {archiveSeriesName(t, receipt.tier)} · {archiveIdentityName(t, grade)}
            </span>
            {hasPromotion ? (
              <span className="rx-outcome-tag is-promoted">{t('Merge Level Up!', 'Уровень повышен!')}</span>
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
