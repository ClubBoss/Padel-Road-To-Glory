import { claimedMasteryCopies, manualMergeProgress } from '../bplus/manualMerge';
import { ManualMergeClaimPanel,ManualMergeMeter,type ClaimManualMerge } from './ManualMergePresentation';
import { bestCollectionTier } from '../bplus/collectionPlan';
import { CollectionDesiredChance, CollectionFacts } from '../bplus/CollectionFacts';
import { masteryCopies, masteryLevel, EQUIPMENT_MASTERY_THRESHOLDS } from '../bplus/equipmentMastery';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { archiveIdentityName, archiveModelName, archiveRarityName, archiveSeriesName, basicCollectionSlots } from '../bplus/archiveLabels';
import {
  ARCHIVE_GRADES, ARCHIVE_MODELS, ARCHIVE_SLOTS, ARCHIVE_TIERS, archiveModelsFor, archiveFamilyId, upgradeTargetEligible, racketRoleOf, archiveModel, archiveTier, commissionAllowed, commissionOptions, commissionPrice, type ArchiveCase, type ArchiveSlot, type ArchiveTier,
} from '../bplus/archive';
import { DELTA_AXES, type DeltaState } from '../w19/deltaEngine';
import { GearDeltaLine } from './GearDecision';
import { GearSlotPicker } from './GearSlotPicker';
import { KitIcon, kitSource, catalogKitEnabled, catalogKitSource } from './PlaytestKit';
import { RacketRoleIcon } from './RacketRoleIcon';
import { AXIS_SHORT, SLOT, compareToEquipped, gearValue } from './gearCompare';
import { ARENA_NAMES, venueName, type T } from './waveX2Model';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { PastSeriesCasePanel, type OpenPastSeriesCase } from './PastSeriesCasePanel';
import { pastSeriesCaseQuote, type PastSeriesQuote } from './pastSeriesCase';
import { currentSeries } from './livingCareerProgress';
import { CollectionSetFitting } from './CollectionKitReview';
import { AlphaOutfitFitting } from './AlphaOutfitFitting';
import { AlphaOutfitStyles } from './AlphaOutfitStyles';
import { AlphaRarityOutfits } from './AlphaRarityOutfits';
import type { KitFitting } from './kitFitting';
import './livingCareerProgress.css';
import './collectionShelf.css';
import './collectionClarity.css';
import './courtNoirGearLibrary.css';
import { CollectionItemArt, CollectionItemIdentity, CollectionItemMastery } from './CollectionItemIdentity';
import type { CollectionReceiptTarget } from './ReceiptCollectionPath';
import { careerWorldPage } from '../careerWorld/flag';
import { bringTool } from '../careerWorld/Tool';
import { road7ExperienceEnabled } from '../road7Experience/road7Flag';
import { formatCashCents } from '../../core/economy/ledger';

type ModelId = Parameters<typeof archiveModel>[0];
type Grade = typeof ARCHIVE_GRADES[number];
export type CollectionState = 'equipped' | 'owned' | 'missing' | 'past' | 'locked';

/** Racket first, then the remaining slots in archive order. */
const SLOT_ORDER: readonly ArchiveSlot[] = ['racket', ...ARCHIVE_SLOTS.filter(s => s !== 'racket')];
const gradesFor = (tier: ArchiveTier) => ARCHIVE_GRADES.filter(g => ARCHIVE_MODELS.some(m => m.tier === tier && m.grade === g));

/**
 * Presentation-only projection of the one ownership inventory (archive.owned/equipped).
 * Current-tier cases are the only source the playtest offers, so lower missing tiers are "past"
 * and higher tiers are "locked"; nothing here grants, sells or stores anything.
 */
export function collectionState(s: DeltaState, id: ModelId): CollectionState {
  const p = s.archive;
  const m = archiveModel(id);
  if (p?.equipped[m.slot] === id) return 'equipped';
  if (p?.owned.includes(id)) return 'owned';
  const current = archiveTier(s.cleared);
  return m.tier > current ? 'locked' : m.tier < current ? 'past' : 'missing';
}

/** A safe no-PP comparison, not a prediction of what a case will drop. */
function ownedCollectionAlternative(state:DeltaState, wanted:ModelId) {
  const archive=state.archive;
  const target=archiveModel(wanted);
  if (archive?.mode !== 'sport-stable' || state.draft || state.tour?.active ||
      target.tier > archiveTier(state.cleared) || archive.owned.includes(wanted) ||
      (target.slot === 'racket' && archive.racketChoiceV1)) return;
  const interested = DELTA_AXES.reduce((axis,other) => target.bonus[other] > target.bonus[axis] ? other : axis);
  if (compareToEquipped(archive.equipped,wanted,archive).deltas[interested] <= 0) return;
  return archive.owned.flatMap(id => {
    if (archiveModel(id).slot !== target.slot) return [];
    const comparison=compareToEquipped(archive.equipped,id,archive);
    return comparison.verdict === 'starter' || comparison.verdict === 'upgrade'
      ? [{id,improvement:comparison.deltas[interested]}] : [];
  }).sort((a,b) => b.improvement - a.improvement || a.id.localeCompare(b.id))[0]?.id;
}

export function collectionSummary(s: DeltaState) {
  const owned = s.archive?.owned ?? [];
  const families = new Set(owned.map(archiveFamilyId));
  const prestige = ARCHIVE_TIERS.flatMap(tier => gradesFor(tier).map(grade =>
    ARCHIVE_MODELS.filter(m => m.tier === tier && m.grade === grade).every(m => families.has(archiveFamilyId(m.id))))).filter(Boolean).length;
  const basic = ARCHIVE_TIERS.filter(tier => basicCollectionSlots(owned, tier).length === 6).length;
  return { owned: owned.length, total: archiveModelsFor(s.archive).length, prestige, prestigeTotal: ARCHIVE_TIERS.reduce((n, tier) => n + gradesFor(tier).length, 0), basic };
}

/** A duplicate never changes the documented origin of an already owned model.
 * Older or ambiguous history stays unlabeled instead of inventing a source. */
function collectionOrigin(state: DeltaState, id: ModelId, t: T, ru: boolean, opened = state.archive?.cases): string | undefined {
  const matches = opened?.filter(c => c.draws.some(d => d.id === id && !d.duplicate));
  if (matches?.length !== 1) return;
  const receipt = matches[0]!;
  return collectionReceiptLabel(receipt, state, t, ru);
}

function collectionReceiptLabel(receipt: ArchiveCase, state: DeltaState, t: T, ru: boolean): string {
  if (receipt.kind === 'sport') return t('From a Sport case', 'Из спортивного кейса');
  if (receipt.kind === 'focus') return t('From a Focus case', 'Из целевого кейса');
  if (receipt.kind === 'daily') return t('From a daily case', 'From a daily case');
  if (receipt.kind === 'commission') return t('Commissioned with Cash', 'Заказано за деньги') + ' · ' + formatCashCents(receipt.paidCents);
  const source = receipt.milestone;
  if (source === 'milestone:first-win') return t('From your first-win case', 'Из кейса за первую победу');
  if (/^win:[0-3]:[12]$/.test(source)) return t('From a qualifying-win case', 'Из кейса за победу в отборе');
  const title = /^milestone:title:([1-4])$/.exec(source);
  if (title && Number(title[1]) <= state.cleared) {
    const frontier = FRONTIERS[Number(title[1]) - 1];
    if (frontier) return t('From a club-title case', 'Из кейса за клубный титул') + ' · ' + venueName(frontier.name, ru);
  }
  const event = /^milestone:cup:(glass|overhead|precision)$/.exec(source)?.[1];
  if (event === 'glass' || event === 'overhead' || event === 'precision') return t('Earned case', 'Заработанный кейс') + ' · ' + ARENA_NAMES[ru ? 'ru' : 'en'][event];
  return t('From an earned case', 'Из заработанного кейса');
}

const MARK: Record<CollectionState, string> = { equipped: '●', owned: '✓', missing: '○', past: '○', locked: '–' };

/** Follow the exact inspection control when it still exists; a collapsed or
 * changed collection still offers its own summary, not an unrelated tab. */
export function collectionCompareReturnTarget(opener: HTMLButtonElement | undefined, summary: HTMLElement | null) {
  const focusable = (target: HTMLElement | null | undefined) => Boolean(target?.isConnected &&
    target.getClientRects().length && !target.matches(':disabled') && !target.closest('[inert], [aria-hidden="true"]') &&
    target.ownerDocument.defaultView?.getComputedStyle(target).visibility === 'visible');
  return focusable(opener) ? opener : focusable(summary) ? summary : null;
}

/** The navigation control is before the model. Align there rather than jumping past it. */
export function focusCollectionInspection(inspection: HTMLElement | null, back: HTMLButtonElement | null, keyboard: boolean) {
  if (!inspection) return;
  const start = back ?? inspection;
  start.scrollIntoView({block:'start',behavior:'instant'});
  if (keyboard) start.focus({preventScroll:true});
}

/** Open the existing shelf after an explicit Career handoff, without changing any gear. */
export function revealGearCollection(surface: HTMLElement | null, keyboard: boolean) {
  const shelf = surface?.querySelector<HTMLDetailsElement>('details[data-testid="wx-collection"]');
  if (!shelf) {
    const flat = surface?.querySelector<HTMLElement>('section[data-testid="wx-collection"]');
    if (!flat) return;
    if (careerWorldPage()) bringTool(flat);
    const target = collectionCompareReturnTarget(undefined, flat);
    if (!target) return;
    target.scrollIntoView({block:'start', behavior:'instant'});
    if (keyboard) target.focus({preventScroll:true});
    return;
  }
  if (careerWorldPage()) bringTool(shelf);
  const candidate = shelf.querySelector<HTMLElement>('summary');
  if (!candidate?.isConnected) return;
  // The visual B wardrobe nests the actual shelf in a collapsed disclosure.
  // Open only that ancestor before measuring/focusing its real summary.
  const wardrobe = candidate.closest<HTMLDetailsElement>('details.pv-wardrobe-disclosure');
  const wasOpen = wardrobe?.open;
  if (wardrobe) wardrobe.open = true;
  const summary = collectionCompareReturnTarget(undefined, candidate);
  if (!summary) {
    if (wardrobe && !wasOpen) wardrobe.open = false;
    return;
  }
  shelf.open = true;
  summary.scrollIntoView({block:'center', behavior:'instant'});
  if (keyboard) summary.focus({preventScroll:true});
}

export function CollectionPanel({ openedCases, reveal = false, living = false, courtNoir = false, state, ru, t, disabled, onEquip, onSeeCases, onReviewOwned, onUpgradeTarget, openPastSeriesCase, onCommission, onFitCollection, reviewSlot, initialOpen = false, initialView, initialPicked, recordedHistory = false, receiptTarget, onReceiptTargetApplied, seriesTarget, onSeriesTargetApplied, onClaimManualMerge, readyRequest = 0, onReadyRequestApplied }: {
  reveal?: boolean; living?: boolean; courtNoir?: boolean; state: DeltaState; ru: boolean; t: T; disabled: boolean; onEquip: (id: ModelId) => void; onSeeCases?: () => void;
  openPastSeriesCase?: OpenPastSeriesCase;
  /** RPG & Incremental 3.0 TEST: buy a chosen missing model for Cash after the Crown. */
  onCommission?: (id: ModelId,revision:number) => Promise<boolean> | void;
  onFitCollection?: (fitting: KitFitting) => Promise<boolean>;
  onReviewOwned?: (id: ModelId, opener: HTMLButtonElement) => void;
  onUpgradeTarget?: (id:ModelId)=>void;
  /** Keep an in-progress receipt handoff in its original equipment slot. */
  reviewSlot?: ArchiveSlot; openedCases?: ArchiveCase[];
  /** Explicit test/model routes can select a view; Court Noir starts with the collected set. */
  initialOpen?: boolean; initialView?: 'slot' | 'set'; initialPicked?: ModelId; recordedHistory?: boolean; receiptTarget?: CollectionReceiptTarget; onReceiptTargetApplied?: ()=>void;
  /** Career World: open the shelf on this series' set, where its Sport case is reviewed. */
  seriesTarget?: ArchiveTier | {tier:ArchiveTier; grade:Grade; keyboard:boolean}; onSeriesTargetApplied?: ()=>void; onClaimManualMerge?:ClaimManualMerge;
  /** Grows each time the player asks for the items ready to upgrade, so the shelf leaves whatever item it was showing. */
  readyRequest?: number;
  onReadyRequestApplied?: ()=>void;
}) {
  const lang = ru ? 'ru' : 'en';
  const [open, setOpen] = useState(initialOpen);
  const viewId = useId();
  const history = openedCases ?? state.archive?.cases ?? [];
  const [receiptLimit, setReceiptLimit] = useState(4);
  const gallery = courtNoir && !ru;
  const [view, setView] = useState<'slot' | 'set'>(initialView ?? (gallery && !initialPicked ? 'set' : 'slot'));
  const [rarityOpen, setRarityOpen] = useState(Boolean(initialView === 'set' && initialPicked));
  // Begin with something the player actually owns in this series, not eight empty racket frames.
  // Receipt and Career handoffs can still select their exact model/series.
  const [slot, setSlot] = useState<ArchiveSlot>(() => initialPicked ? archiveModel(initialPicked).slot :
    gallery ? SLOT_ORDER.find(sl => state.archive?.owned.some(id => {
      const m=archiveModel(id); return m.slot===sl && m.tier===archiveTier(state.cleared);
    })) ?? 'racket' : 'racket');
  const [filter, setFilter] = useState<'all' | 'owned' | 'missing'>('all');
  const current = archiveTier(state.cleared);
  const [pools, setPools] = useState(Boolean(initialPicked && archiveModel(initialPicked).tier !== current));
  const tiers = living && !pools ? [current] : ARCHIVE_TIERS;
  // RPG & Incremental 3.0 TEST: point to the reached series where a Sport case most likely adds a new model.
  const bestTier = state.archive?.incremental3V1 === 1 && openPastSeriesCase ? bestCollectionTier(state) : undefined;
  const collectionPick = bestTier && bestTier.tier < current ? bestTier : undefined;
  const activeSeries = currentSeries(state);
  const [tier, setTier] = useState<ArchiveTier>(() => initialPicked ? archiveModel(initialPicked).tier : current);
  const [grade, setGrade] = useState<Grade>('common');
  const [caseHandoff, setCaseHandoff] = useState<{ quote:PastSeriesQuote; keyboard:boolean; target:ModelId }>();
  const [picked, setPicked] = useState<ModelId | undefined>(initialPicked);
  const inspection = useRef<HTMLDivElement>(null);
  const backNav = useRef<HTMLButtonElement>(null);
  const readyAsked = useRef(false);
  useEffect(() => { if (readyRequest) { readyAsked.current = true; setOpen(true); setPicked(undefined); setCaseHandoff(undefined); } }, [readyRequest]);
  // The sheet keeps where it was scrolled to; once the list is back on screen, the items asked for stand at its top.
  useEffect(() => {
    if (!readyAsked.current || picked) return;
    readyAsked.current = false;
    shelf.current?.querySelector('[data-testid="mm-ready-list"]')?.scrollIntoView({block:'start',behavior:'instant'});
    onReadyRequestApplied?.();
  }, [readyRequest, picked, onReadyRequestApplied]);
  const receiptFocus=useRef<CollectionReceiptTarget|undefined>(undefined);
  function inspectReceiptTarget(target:CollectionReceiptTarget){
    const model=archiveModel(target.model);
    setOpen(true);setPools(model.tier!==current);setTier(model.tier);setGrade(model.grade);
    setView('slot');setSlot(model.slot);setFilter('all');setPicked(target.model);setCaseHandoff(undefined);
    receiptFocus.current=target;
    // Scroll only after the selected model actually mounts.
    bringTool(shelf.current);
    window.requestAnimationFrame(()=>{
      const el=inspection.current;
      if(!el||el.dataset.model!==target.model||receiptFocus.current!==target)return;
      focusCollectionInspection(el,backNav.current,target.keyboard);
      receiptFocus.current=undefined;
    });
  }
  useEffect(()=>{
    if(receiptTarget){inspectReceiptTarget(receiptTarget);onReceiptTargetApplied?.();}
  },[receiptTarget]); // explicit one-shot receipt handoff
  const shelf = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!seriesTarget) return;
    const selected=typeof seriesTarget==='number' ? undefined : seriesTarget;
    const to=typeof seriesTarget==='number' ? seriesTarget : seriesTarget.tier;
    if(selected) { setGrade(selected.grade); setRarityOpen(true); }
    setOpen(true); setPools(to !== current); setTier(to); setView('set'); setPicked(undefined); setCaseHandoff(undefined);
    onSeriesTargetApplied?.();
    bringTool(shelf.current);
    window.requestAnimationFrame(() => {
      if(selected){ const disclosure=shelf.current?.querySelector<HTMLDetailsElement>('[data-testid=cn-rarity-details]'); if(disclosure) disclosure.open=true; }
      const destination=shelf.current?.querySelector<HTMLElement>(selected?'[data-testid="cn-rarity-choice"]':'[data-testid="wx-past-series-case"]') ?? shelf.current;
      destination?.scrollIntoView({block:'nearest',behavior:'instant'});
      if(selected?.keyboard) destination?.focus({preventScroll:true});
    });
  }, [seriesTarget]); // explicit one-shot series handoff
  // Career World: one tap on the Collection row shows the collection, not a second closed row.
  useEffect(() => {
    const row = careerWorldPage() ? shelf.current?.parentElement?.closest('details') : undefined;
    if (!row) return;
    const show = () => { if (row.open) setOpen(true); };
    row.addEventListener('toggle', show);
    return () => row.removeEventListener('toggle', show);
  }, []);

  useEffect(() => {
    if (reveal && picked) (backNav.current ?? inspection.current)?.scrollIntoView({block:'nearest'});
  }, [picked, reveal]);
  const sum = collectionSummary(state);
  const road7Collection = living && road7ExperienceEnabled();
  const owned = state.archive?.owned ?? [];
  const equipped = state.archive?.equipped ?? {};
  const completedSets = recordedHistory ? ARCHIVE_TIERS.filter(series =>
    basicCollectionSlots(owned, series).length === ARCHIVE_SLOTS.length) : [];

  const catalogue = archiveModelsFor(state.archive);
  const ownedFamilies = new Set(owned.map(archiveFamilyId));
  const visibleCopies = gallery && state.archive?.equipmentMastery===1 ? (state.archive.manualMergeV1?claimedMasteryCopies(state.archive):masteryCopies(history)) : undefined;
  const slotModels = catalogue.filter(m => m.slot === slot && tiers.includes(m.tier));
  const slotOwned = slotModels.filter(m => owned.includes(m.id)).length;

  const stateText = (st: CollectionState, m: ReturnType<typeof archiveModel>) => living ? ({
    equipped: t('Equipped', 'Надето'),
    owned: t('Owned', 'В коллекции'),
    missing: t('Find in current cases', 'В текущих кейсах'),
    past: t('Past series · not in current cases', 'Прошлая серия · нет в текущих кейсах'),
    locked: t('Future series · unlock in Career', 'Будущая серия · откроется в карьере'),
  })[st] : ({
    equipped: t('Equipped', 'Надето'),
    owned: t('Owned', 'Есть'),
    missing: t(`Missing · in Tier ${m.tier} cases now`, `Нет · выпадает в кейсах уровня ${m.tier}`),
    past: t(`Missing · cases now draw Tier ${current}`, `Нет · кейсы сейчас уровня ${current}`),
    locked: t(`Locked · opens at Tier ${m.tier}`, `Закрыто · откроется на уровне ${m.tier}`),
  })[st];

  const cell = (m: ReturnType<typeof archiveModel>, label: string, hideGrade = false) => {
    const st = collectionState(state, m.id);
    const role = racketRoleOf(m.id);
    const cellCopies=visibleCopies&&(st==='owned'||st==='equipped')?visibleCopies.get(m.id)??0:undefined;
    const cellLevel=cellCopies===undefined?undefined:masteryLevel(cellCopies);
    const cellNext=cellLevel===undefined||cellLevel===5?undefined:EQUIPMENT_MASTERY_THRESHOLDS[cellLevel];
    const manualProgress=state.archive?.manualMergeV1&&cellLevel!==undefined?manualMergeProgress(state.archive,m.id,history):undefined;
    const copyLabel=manualProgress?`, Level ${manualProgress.level}, ${manualProgress.level===5?'maximum level':`${manualProgress.copies} of ${manualProgress.next} unclaimed exact copies`}`:cellLevel===undefined?'':`, Level ${cellLevel}, ${cellNext===undefined?'maximum level':`${cellCopies} of ${cellNext} exact copies`}`;
    const roleWord = role ? (careerWorldPage() ? (role === 'drive' ? t('Power', 'Сила') : t('Control', 'Контроль')) : role === 'drive' ? 'Drive' : 'Precision') : undefined;
    const displayLabel = roleWord ? `${label} · ${roleWord}` : label;
    const statusText = st === 'equipped' ? t('Equipped', 'Надето') : st === 'owned' ? t('Owned', 'Есть')
      : st === 'past' ? t('Past', 'Прошлая') : st === 'locked' ? t('Locked', 'Закрыто') : t('In cases', 'В кейсах');
    return (
      <button key={m.id} type="button" className={`x2-col-cell x2-r-${m.grade} is-${st}${gallery ? ' cn-col-card' : ''}`} data-testid={`wx-col-model-${m.id}`} data-state={st} data-grade={m.grade}
        aria-pressed={picked === m.id} aria-label={`${archiveModelName(t, m.id, true)} · ${stateText(st, m)}${copyLabel}`} onClick={event => {
          const keyboard=event.detail===0;
          setPicked(picked === m.id ? undefined : m.id);
          if(gallery) requestAnimationFrame(()=>focusCollectionInspection(inspection.current,backNav.current,keyboard));
        }}>
        {gallery ? <>
          <span className="cn-col-card-top" aria-hidden="true">
            {st === 'owned' && <span className="cn-col-status-pill is-owned">Owned</span>}
            {st === 'equipped' && <span className="cn-col-status-pill is-equipped">Worn</span>}
            {!hideGrade && <small className="cn-model-grade" data-grade={m.grade}>{archiveRarityName(t, m.grade)}</small>}
          </span>
          <span className="collection-shelf-art">{st === 'locked' && m.slot === 'racket' && role ? <span className="cn-col-racket-silhouette" data-role={role} aria-hidden="true"><RacketRoleIcon role={role} /></span> : st === 'locked' ? <KitIcon slot={m.slot} id={m.id} /> : <CollectionItemArt id={m.id} compact />}</span>
          <span className="cn-col-card-ident">
            <strong>{label}</strong>
            {roleWord && <em className="cn-col-role-tag">{roleWord}</em>}
          </span>
          {manualProgress && state.archive ? <ManualMergeMeter archive={state.archive} id={m.id} visibleCases={history}/> : cellLevel !== undefined ? (
            <span className="cn-col-copy" data-testid={`cn-col-copy-${m.id}`} data-max={cellNext === undefined || undefined} aria-hidden="true">
              <span className="cn-col-copy-row"><b>Lv {cellLevel}</b><span>{cellNext === undefined ? 'Max' : `${cellCopies}/${cellNext}`}</span></span>
              <progress value={cellNext === undefined ? 1 : Math.min(cellCopies ?? 0, cellNext)} max={cellNext ?? 1} />
            </span>
          ) : st === 'missing' || st === 'locked' || st === 'past' ? (
            <span className="cn-col-source-foot" aria-hidden="true">
              {st === 'missing' ? `In T${m.tier} cases` : st === 'locked' ? `Club ${m.tier} cases` : `Past T${m.tier} case`}
            </span>
          ) : null}
        </> : living ? <>
          <span className="collection-shelf-art">{st === 'locked' ? <KitIcon slot={m.slot} id={m.id} /> : <CollectionItemArt id={m.id} compact />}</span>
          <strong>{displayLabel}</strong>
          <span className="collection-shelf-status" aria-hidden="true">{statusText}</span>
        </> : <><span aria-hidden="true">{MARK[st]}</span> {displayLabel}</>}
      </button>
    );
  };

  const inspect = picked && (() => {
    const m = archiveModel(picked);
    const st = collectionState(state, picked);
    const art = kitSource({ slot: m.slot, id: picked });
    const catalogArt = catalogKitSource({ slot: m.slot, id: picked }, catalogKitEnabled());
    const mine = st === 'owned' || st === 'equipped';
    const mastery = living && mine && state.archive?.equipmentMastery === 1 ? state.archive : undefined;
    const origin = living && mine ? collectionOrigin(state, picked, t, ru, history) : undefined;
    const missingCurrent = living && st === 'missing';
    const alternative = living && onReviewOwned && !disabled && (st === 'missing' || st === 'past') &&
      (!reviewSlot || m.slot === reviewSlot) ? ownedCollectionAlternative(state,picked) : undefined;
    const pastQuote = view === 'slot' && living && openPastSeriesCase && !disabled && st === 'past'
      ? pastSeriesCaseQuote(state,m.tier) : undefined;
    const coveredSlots = missingCurrent ? basicCollectionSlots(owned, m.tier) : undefined;
    const slotName = SLOT[lang][m.slot];
    const setFit = coveredSlots?.includes(m.slot)
      ? t(`Basic set: ${slotName} already covered`, `Базовый набор: слот «${slotName}» уже закрыт`)
      : coveredSlots ? t(
        `Basic set: first ${slotName} for this series · ${coveredSlots.length}/6 → ${coveredSlots.length + 1}/6`,
        `Базовый набор: первый предмет в слоте «${slotName}» · ${coveredSlots.length}/6 → ${coveredSlots.length + 1}/6`,
      ) : undefined;
    if (gallery) {
      const cleanName = archiveModelName(t, picked, true).replace(/ · (?:Common|Rare|Epic|Legendary) · Tier \d+$/, '');
      const role = racketRoleOf(picked);
      const axisName = { power: 'Power', agility: 'Agility', control: 'Control' } as const;
      const bonuses = DELTA_AXES.filter(a => m.bonus[a] > 0);
      const statusBadge = st === 'equipped' ? 'Equipped' : st === 'owned' ? 'Owned' : st === 'missing' ? 'In current cases' : st === 'past' ? 'Past series' : `Locked · Tier ${m.tier}`;
      return (
        <div className={`x2-col-inspect cn-inspect-card x2-r-${m.grade}`} ref={inspection} tabIndex={-1} data-testid="wx-col-inspect" data-model={picked} data-grade={m.grade} data-state={st} role="region" aria-label="Selected model">
          <div className="cn-inspect-hero">
            {road7Collection && st !== 'locked' ? <span className="wf-inspect-art" data-testid="wf-inspect-art"><CollectionItemArt id={picked} /></span>
              : mine ? <CollectionItemArt id={picked} /> : <span className="x2-col-ghost" aria-hidden="true">{MARK[st]}</span>}
            <div className="cn-inspect-title">
              <strong className="x2-rarity">{cleanName}</strong>
              <div className="cn-inspect-pills">
                <i className="cn-rarity-pill" data-grade={m.grade}>{archiveRarityName(t, m.grade)}</i>
                <i className="cn-tier-pill">Tier {m.tier}</i>
                {role && <i className="cn-role-pill">{role === 'drive' ? 'Diamond · Power' : 'Round · Control'}</i>}
                <i className={`cn-state-pill is-${st}`}>{statusBadge}</i>
              </div>
              {origin ? <span className="x2-small cn-inspect-origin" data-testid="wx-col-source">{origin}</span>
                : !mine ? <span className="x2-small cn-inspect-origin" data-testid="wx-col-source">
                  {st === 'missing' ? `From ${archiveSeriesName(t, m.tier)} cases (wins & Case shop)`
                    : st === 'past' ? `From past ${archiveSeriesName(t, m.tier)} Sport case (PP)`
                    : `Unlocks in ${archiveSeriesName(t, m.tier)} (Club ${m.tier} cases)`}
                </span> : null}
            </div>
          </div>
          {bonuses.length > 0 && <><span className="x2-small cn-inspect-origin">Base item bonuses</span><div className="cn-inspect-stats" aria-label="Base item bonuses">
            {bonuses.map(a => <span key={a} className="cn-inspect-stat"><span>{axisName[a]}</span><b className="x2-num">+{gearValue(m.bonus[a])}</b></span>)}
          </div></>}
          {st !== 'equipped' && (equipped[m.slot] || missingCurrent) && <GearDeltaLine c={compareToEquipped(equipped, picked, state.archive)} ru={ru} t={t} testId="wx-col-delta" compare plain />}
          {!careerWorldPage() && state.archive?.equipmentMastery === 1 && st !== 'equipped' && (equipped[m.slot] || missingCurrent) && <span className="x2-small">Eligible ordinary Live · whole kit change (including upgrades &amp; outfit)</span>}
          {setFit && !careerWorldPage() && <span className="x2-small" data-testid="wx-col-set-fit">{setFit} · if earned</span>}
          {mastery && (mastery.manualMergeV1?<ManualMergeClaimPanel key={picked} archive={mastery} id={picked} visibleCases={history} claim={onClaimManualMerge} disabled={disabled||Boolean(state.draft)||Boolean(state.tour?.active)}/>:<CollectionItemMastery archive={mastery} id={picked} copies={masteryCopies(history).get(picked) ?? 0} t={t} compact />)}
          <div className="cn-inspect-actions">
            {st === 'owned' && (
              <button type="button" className="x2-btn cn-primary" data-testid="wx-col-equip" disabled={disabled || Boolean(state.draft)} onClick={() => onEquip(picked)}>
                Equip
              </button>
            )}
            {st === 'owned' && onReviewOwned && !disabled && !state.draft && (!reviewSlot || m.slot === reviewSlot) && (
              <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
                data-testid="wx-col-review-owned" onClick={event => onReviewOwned(picked, event.currentTarget)}>
                Compare with worn kit
              </button>
            )}
            {mine && onUpgradeTarget && state.archive && !disabled && !state.draft && !state.tour?.active &&
              upgradeTargetEligible(state.archive, picked, m.tier) && <button type="button" className="x2-btn is-small is-quiet"
                style={{minHeight:44}} data-testid="wx-col-upgrade-target" data-model={picked} onClick={() => onUpgradeTarget(picked)}>
                Find copies
              </button>}
            {pastQuote && <button type="button" className="x2-btn cn-primary" style={{minHeight:44}}
              data-testid="wx-col-review-past-case" onClick={event => {
                setPools(true);
                setTier(m.tier);
                setGrade(m.grade);
                setRarityOpen(true);
                setCaseHandoff({ quote: pastQuote, keyboard: event.detail === 0, target: picked });
                setPicked(undefined);
                setView('set');
              }}>
              Review Sport case · {pastQuote.cost} PP
            </button>}
            {st === 'missing' && onSeeCases && <button type="button" className="x2-btn cn-primary"
              style={{minHeight:44}} data-testid="wx-col-see-cases" onClick={onSeeCases}>
              See current cases
            </button>}
            {alternative && onReviewOwned && <button type="button" className="x2-btn is-small is-quiet"
              style={{minHeight:44}} data-testid="wx-col-use-owned" data-model={alternative}
              onClick={event => onReviewOwned(alternative, event.currentTarget)}>
              Compare owned option · 0 PP · {archiveModelName(t, alternative)}
            </button>}
            {onCommission && (st === 'missing' || st === 'past') && state.archive && commissionOptions(state).includes(picked) && <CommissionButton id={picked}
              state={state} disabled={disabled} onCommission={onCommission} t={t} />}
          </div>
          {st === 'owned' && state.draft && <span className="x2-small" style={{display:'block'}}>Finish or cancel this set before changing gear.</span>}
          {(st === 'missing' || st === 'past') && <div className="cn-inspect-odds"><CollectionDesiredChance state={state} id={picked} t={t} ru={ru} /></div>}
        </div>
      );
    }
    return (
      <div className={`x2-col-inspect x2-r-${m.grade}`} ref={inspection} tabIndex={-1} data-testid="wx-col-inspect" data-model={picked} role="region" aria-label={t('Selected model', 'Выбранная модель')}>
        {road7Collection && st !== 'locked' ? <span className="wf-inspect-art" data-testid="wf-inspect-art"><CollectionItemArt id={picked} /></span>
          : mine ? (living ? <CollectionItemArt id={picked} /> : <KitIcon slot={m.slot} id={picked} />) : <span className="x2-col-ghost" aria-hidden="true">{MARK[st]}</span>}
        <div>
          <strong className="x2-rarity">{archiveModelName(t, picked, true)}</strong>
          {living && <CollectionItemIdentity id={picked} t={t} />}
          {mastery && (mastery.manualMergeV1?<ManualMergeClaimPanel key={picked} archive={mastery} id={picked} visibleCases={history} claim={onClaimManualMerge} disabled={disabled||Boolean(state.draft)||Boolean(state.tour?.active)}/>:<CollectionItemMastery archive={mastery} id={picked} copies={masteryCopies(history).get(picked) ?? 0} t={t} compact={gallery} />)}
          <span className="x2-small" style={{ display: 'block' }}>{stateText(st, m)}</span>
          {living&&(st==='missing'||st==='past')&&<CollectionDesiredChance state={state} id={picked} t={t} ru={ru}/>}
          {origin && <span className="x2-small" style={{ display: 'block' }} data-testid="wx-col-source">{origin}</span>}
          <span className="x2-small x2-num" style={{ display: 'block' }}>
            {DELTA_AXES.filter(a => m.bonus[a] > 0).map(a => `+${gearValue(m.bonus[a])} ${AXIS_SHORT[lang][a]}`).join(' · ')}
          </span>
          {setFit && !careerWorldPage() && <span className="x2-small" style={{ display:'block' }} data-testid="wx-col-set-fit">
            {setFit} · {t('if earned', 'если выпадет')}
          </span>}
          {!careerWorldPage() && state.archive?.equipmentMastery === 1 && st !== 'equipped' && (equipped[m.slot] || missingCurrent) && <span className="x2-small">{t('Eligible ordinary Live · whole kit change (including upgrades & outfit)','Допустимый обычный Live · изменение комплекта (Merge и стиль)')}</span>}
          {st !== 'equipped' && (equipped[m.slot] || missingCurrent) && <GearDeltaLine c={compareToEquipped(equipped, picked,state.archive)} ru={ru} t={t} testId="wx-col-delta" compare />}
          {!careerWorldPage() && <span className="x2-small" style={{ display: 'block' }} data-testid="wx-col-art">
            {racketRoleOf(picked) ? t('Only copies of this exact model upgrade this item automatically.', 'Только копии этой модели идут в её улучшение.')
              : art ? t('Art: shared court look for this line, not unique to this model.', 'Картинка: общий вид на корте для линейки, не уникальна для модели.')
              : catalogArt ? t('Collection art · stats only on court.', 'Рисунок в коллекции · на корте меняются только характеристики.')
              : t('Slot icon · stats only, not drawn on court yet.', 'Значок слота · только характеристики, на корте пока не рисуется.')}
          </span>}
          {alternative && onReviewOwned && <button type="button" className="x2-btn is-small is-quiet"
            style={{minHeight:44}} data-testid="wx-col-use-owned" data-model={alternative}
            onClick={event => onReviewOwned(alternative,event.currentTarget)}>
            {t('Compare owned option · 0 PP', 'Сравнить свой предмет · 0 PP')} · {archiveModelName(t,alternative)}
          </button>}
          {onCommission && (st === 'missing' || st === 'past') && state.archive && commissionOptions(state).includes(picked) && <CommissionButton id={picked}
            state={state} disabled={disabled} onCommission={onCommission} t={t} />}
          {living && st === 'missing' && onSeeCases && <button type="button" className="x2-btn is-small is-quiet"
            style={{minHeight:44}} data-testid="wx-col-see-cases" onClick={onSeeCases}>
            {t('See current cases', 'Смотреть текущие кейсы')}
          </button>}
          {pastQuote && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
            data-testid="wx-col-review-past-case" onClick={event => {
              setPools(true);
              setTier(m.tier);
              setGrade(m.grade);
              if(gallery)setRarityOpen(true);
              setCaseHandoff({quote:pastQuote,keyboard:event.detail===0,target:picked});
              if(gallery) setPicked(undefined);
              setView('set');
            }}>
            {t('Review this series’ Sport case', 'Проверить спорт-кейс этой серии')} · {pastQuote.cost} PP
          </button>}
          {living && st === 'owned' && onReviewOwned && !disabled && !state.draft && (!reviewSlot || m.slot === reviewSlot) && (
            <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
              data-testid="wx-col-review-owned" onClick={event => onReviewOwned(picked, event.currentTarget)}>
              {t('Compare with worn kit', 'Сравнить с надетым')}
            </button>
          )}
          {mine && onUpgradeTarget && state.archive && !disabled && !state.draft && !state.tour?.active &&
            upgradeTargetEligible(state.archive,picked,m.tier) && <button type="button" className="x2-btn is-small is-quiet"
              style={{minHeight:44}} data-testid="wx-col-upgrade-target" data-model={picked} onClick={()=>onUpgradeTarget(picked)}>
              {t('Upgrade this item','Улучшить этот предмет')}
            </button>}
          {st === 'owned' && (
            <button type="button" className="x2-btn is-small" data-testid="wx-col-equip" disabled={disabled || Boolean(state.draft)} onClick={() => onEquip(picked)}>
              {t('Equip', 'Надеть')}
            </button>
          )}
          {st === 'owned' && state.draft && <span className="x2-small" style={{display:'block'}}>{t('Finish or cancel this set before changing gear.', 'Завершите или отмените сет, чтобы сменить экипировку.')}</span>}
        </div>
      </div>
    );
  })();

  const slotGrid = () => {
    const rows = tiers.map(tr => {
      const allInTier = gradesFor(tr).flatMap(g => slotModels.filter(m => m.tier === tr && m.grade === g));
      const models = allInTier.filter(m =>
        filter === 'all' || (filter === 'owned' ? owned.includes(m.id) : !owned.includes(m.id)));
      if (!models.length) return null;
      const tierOwned = allInTier.filter(m => owned.includes(m.id)).length;
      return (
        <div key={tr} className="x2-col-row" data-testid={`wx-col-row-${tr}`}>
          {(!gallery || pools) && (gallery
            ? <div className="cn-col-series-bar"><strong>{archiveSeriesName(t, tr)}</strong><span>T{tr} · <b className="x2-num">{tierOwned}/{allInTier.length}</b></span></div>
            : <span className="x2-small">{archiveSeriesName(t, tr)} · {t('T', 'У')}{tr}</span>)}
          <div className="x2-col-cells" data-page={gallery && gradesFor(tr).length === 3 ? filter === 'all' && models.length === 6 ? 'pairs' : 'row' : undefined}>{models.map(m => cell(m, archiveIdentityName(t, m.grade)))}</div>
        </div>
      );
    });
    return rows.some(Boolean) ? rows : <p className="x2-small">{filter === 'owned'
      ? living && !pools ? t('None owned for this slot in the current series.', 'В текущей серии для этого слота ничего нет.')
        : t('Nothing owned for this slot yet.', 'Для этого слота пока ничего нет.')
      : living && !pools ? t('All models for this slot in the current series are owned.', 'Все модели этого слота в текущей серии уже есть.')
        : t('Every model for this slot is owned.', 'Все модели этого слота уже есть.')}</p>;
  };

  // A model gets its own view inside the same sheet, never an extra modal.
  function backToModels(keyboard:boolean) {
    const id=picked;
    setPicked(undefined);
    requestAnimationFrame(()=>{
      const target=shelf.current?.querySelector<HTMLElement>(`[data-testid="wx-col-model-${id}"]`) ??
        shelf.current?.querySelector<HTMLElement>('[role=tab][aria-selected=true]');
      target?.scrollIntoView({block:'nearest',behavior:'instant'}); if(keyboard) target?.focus({preventScroll:true});
    });
  }
  const browseFamily = (s:ArchiveSlot, found:boolean, shownTier:ArchiveTier, keyboard:boolean) => {
    setView('slot');setSlot(s);setFilter(found?'owned':'missing');setPicked(undefined);setCaseHandoff(undefined);
    // The chosen series is still accessible even when All series is active.
    requestAnimationFrame(()=>{
      const row=shelf.current?.querySelector<HTMLElement>(`[data-testid="wx-col-row-${shownTier}"]`);
      const dest=row?.querySelector<HTMLButtonElement>('button') ?? shelf.current?.querySelector<HTMLButtonElement>(`[data-testid="wx-col-slot-${s}"]`);
      dest?.scrollIntoView({block:'nearest',behavior:'instant'});if(keyboard)dest?.focus({preventScroll:true});
    });
  };
  const earnedSet = (shownTier:ArchiveTier) => {
    // Six collected families, never counting two racket models twice. All exact owned models remain in the model list.
    const families=SLOT_ORDER.map(s=>{
      const models=catalogue.filter(m=>m.tier===shownTier&&m.slot===s&&owned.includes(m.id));
      const displayed=models.find(m=>m.id===equipped[s])??models[0];
      return {slot:s,models,displayed};
    });
    const count=families.filter(f=>f.displayed).length,next=families.find(f=>!f.displayed);
    return <section className="cn-earned-set cn-collection-album" data-testid="cn-earned-set" data-tier={shownTier} style={{'--album-stage':`url("/assets/career-art/stages/stage-club-${shownTier-1}.webp")`} as CSSProperties}>
      <header aria-label={`${archiveSeriesName(t,shownTier)} collection`}><strong>{archiveSeriesName(t,shownTier)}</strong><b data-testid="wx-col-basic" data-count={count}>{count}/6 collected</b></header>
      <progress aria-label={`Collected ${count} of six equipment slots`} value={count} max={6}/>
      <p>{state.archive?.racketRolesV1===1?'Either racket shape · any rarity':'Each equipment slot counts once, any rarity.'}</p>
      <div className="cn-basic-slots">{families.map(({slot:s,models,displayed})=><button type="button" key={s} className="cn-basic-slot" data-testid={`cn-basic-slot-${s}`} data-collected={Boolean(displayed)}
        aria-label={`${SLOT.en[s]}, ${displayed?`${models.length} owned ${models.length===1?'model':'models'}`:'missing'}. View ${displayed?'owned':'missing'} models.`} onClick={e=>browseFamily(s,Boolean(displayed),shownTier,e.detail===0)}>
        <span className="cn-basic-art" aria-hidden="true">{displayed?<CollectionItemArt id={displayed.id} compact/>:<KitIcon slot={s}/>}</span>
        <strong>{SLOT.en[s]}</strong>
      </button>)}</div>
      {next && shownTier<=current ? <button type="button" className="x2-btn is-block cn-next-missing" data-testid="cn-next-missing" data-slot={next.slot} onClick={e=>browseFamily(next.slot,false,shownTier,e.detail===0)}>Next missing · {SLOT.en[next.slot]}</button>
        : !next ? <span className="cn-set-complete">All six slots collected ✓</span> : <small>Series unlocks at Tier {shownTier}</small>}

    </section>;
  };
  const setGrid = () => {
    const shownTier = living && !pools ? current : tier;
    const grades = gradesFor(shownTier);
    const g = grades.includes(grade) ? grade : grades[0]!;
    const basic = basicCollectionSlots(owned, shownTier).length;
    const gradeCounts = (gr:Grade) => ARCHIVE_MODELS.filter(m=>m.tier===shownTier && m.grade===gr && ownedFamilies.has(archiveFamilyId(m.id))).length;
    const gradeOptions = grades.map(gr => <option value={gr} key={gr}>{archiveRarityName(t,gr)} · {gradeCounts(gr)}/6</option>);
    const coverage = living && <div className="alpha-collection-coverage x2-small" data-testid="alpha-collection-coverage">
          <span>{t('Apparel collected', 'Одежда собрана')}: {(['jersey', 'shorts', 'shoes', 'wristband'] as const).filter(slot => owned.includes(`${shownTier}:${slot}:${g}`)).length}/4</span>
          <span>{SLOT[lang].racket}: {ownedFamilies.has(`${shownTier}:racket:${g}`) ? t('Owned', 'Есть') : t('Not owned', 'Нет')}</span>
          <span>{SLOT[lang].overgrip}: {owned.includes(`${shownTier}:overgrip:${g}`) ? t('Owned', 'Есть') : t('Not owned', 'Нет')}</span>
        </div>;
    const outfits = <>
        {living && state.archive?.outfitPacing === 2 && <AlphaRarityOutfits key={`${state.athlete.createdAtMs}:${shownTier}:rarity`} state={state} tier={shownTier} ru={ru} t={t} disabled={disabled} confirm={onFitCollection} />}
        {living && state.archive?.outfitStyles === 1 && <AlphaOutfitStyles key={`${state.athlete.createdAtMs}:${shownTier}:styles`} state={state} tier={shownTier} disabled={disabled} ru={ru} t={t} confirm={onFitCollection} />}
        {living && state.archive?.equipmentMastery === 1 && state.archive.outfitPacing !== 2 && <AlphaOutfitFitting key={`${state.athlete.createdAtMs}:${shownTier}`} state={state} tier={shownTier} disabled={disabled} ru={ru} t={t} confirm={onFitCollection} />}
        {living && state.archive?.equipmentMastery !== 1 && onFitCollection && <CollectionSetFitting key={`${state.athlete.createdAtMs}:${shownTier}:${g}`} state={state} tier={shownTier} grade={g} disabled={disabled} ru={ru} t={t} confirm={onFitCollection} />}
      </>;
    const rarityContent = <>
        {gallery ? <label className="cn-catalog-field"><span>Rarity set</span>
          <select value={g} data-testid="cn-rarity-choice" onChange={e=>{setGrade(e.currentTarget.value as Grade);setPicked(undefined);}}>{gradeOptions}</select>
        </label> : <div className="x2-col-chips" role="group" aria-label={t('Rarity set', 'Набор по редкости')}>
          {grades.map(gr => {
            const n = ARCHIVE_MODELS.filter(m => m.tier === shownTier && m.grade === gr && ownedFamilies.has(archiveFamilyId(m.id))).length;
            return (
              <button key={gr} type="button" className={`x2-col-chip x2-r-${gr}`} aria-pressed={g === gr} data-testid={`wx-col-grade-${gr}`} data-count={n} onClick={() => { setGrade(gr); setPicked(undefined); }}>
                {archiveIdentityName(t, gr)} {n}/6{n === 6 ? ' ✓' : ''}
              </button>
            );
          })}
        </div>}
        {!gallery && coverage}
        {gallery && <header className="cn-rarity-album-title"><strong>{archiveSeriesName(t,shownTier)} · {archiveRarityName(t,g)}</strong><b>{gradeCounts(g)}/6 collected</b><progress aria-label="Exact rarity collection" value={gradeCounts(g)} max={6}/></header>}
        <div className="x2-col-set" data-testid="wx-col-set" data-tier={shownTier} data-grade={g}>
          {SLOT_ORDER.flatMap(sl => catalogue.filter(m => m.tier === shownTier && m.grade === g && m.slot === sl).map(m => cell(m, SLOT[lang][sl], gallery)))}
        </div>
        {!gallery && <p className="x2-small">{t(`Prestige set · exact rarity: ${archiveIdentityName(t, g)} ${ARCHIVE_MODELS.filter(m => m.tier === shownTier && m.grade === g && ownedFamilies.has(archiveFamilyId(m.id))).length}/6`,
          `Престижный набор · точная редкость: ${archiveIdentityName(t, g)} ${ARCHIVE_MODELS.filter(m => m.tier === shownTier && m.grade === g && ownedFamilies.has(archiveFamilyId(m.id))).length}/6`)}</p>}
        {gallery ? <details className="cn-library-more" data-testid="cn-series-details"><summary>Outfit bonuses &amp; collection details</summary><p className="x2-small">Collection: own all 6 slots of this rarity and series. Outfit bonuses use 4 worn clothing pieces, not 6 collected slots.</p>{coverage}
          {state.archive?.incremental3V1===1 && shownTier<=current && <CollectionFacts state={state} tier={shownTier} t={t}/>}
          {outfits}</details> : outfits}
    </>;
    return (
      <>
        {(!living || pools) && <div className="x2-col-chips" role="group" aria-label={t('Tier', 'Уровень')}>
          {ARCHIVE_TIERS.map(tr => (
            <button key={tr} type="button" className="x2-col-chip" aria-pressed={shownTier === tr} data-testid={`wx-col-tier-${tr}`} onClick={() => { setTier(tr); setPicked(undefined); setCaseHandoff(undefined); }}>
              {archiveSeriesName(t, tr)} {owned.filter(id => archiveModel(id).tier === tr).length}/{catalogue.filter(m => m.tier === tr).length}{tr > current ? t(' · locked', ' · закрыто') : ''}
            </button>
          ))}
        </div>}

        {!gallery && <p className="x2-small" data-testid="wx-col-basic" data-count={basic}>
          {t(`Basic set · any rarity, Tier ${shownTier}: ${basic}/6`, `Базовый набор · любая редкость, уровень ${shownTier}: ${basic}/6`)}{basic === 6 ? ' ✓' : ''}
        </p>}
        {!gallery && state.archive?.incremental3V1 === 1 && shownTier <= current && (courtNoir
          ? <details className="cn-set-facts"><summary>Collection chances</summary><CollectionFacts state={state} tier={shownTier} t={t}/></details>
          : <CollectionFacts state={state} tier={shownTier} t={t}/>)}
        {onCommission && shownTier <= current && commissionOptions(state, shownTier).length > 0 && <p className="x2-small" data-testid="wx-col-commission-facts">
          {t(`Commission: choose a missing non-Legendary model here from ${formatCashCents(commissionPrice(commissionOptions(state,shownTier)[0]!))} of earned Cash (${commissionOptions(state, shownTier).length} left)`,
            `Заказ: недостающая модель, кроме легендарных, от ${formatCashCents(commissionPrice(commissionOptions(state,shownTier)[0]!))} заработанных денег (осталось ${commissionOptions(state, shownTier).length})`)}
        </p>}
        {living && openPastSeriesCase && shownTier < current && <PastSeriesCasePanel key={`${state.athlete.createdAtMs}:${shownTier}`}
          state={state} tier={shownTier} disabled={disabled} ru={ru} t={t} courtNoir={courtNoir} openCase={openPastSeriesCase}
          initialHandoff={caseHandoff?.quote.tier === shownTier ? caseHandoff : undefined}
          onInspectReceipt={inspectReceiptTarget} onFitCollection={onFitCollection}
          onKeepTarget={(target,keyboard) => {
            setSlot(archiveModel(target).slot);
            setPicked(target);
            setCaseHandoff(undefined);
            setView('slot');
            window.requestAnimationFrame(() => {
              const button = inspection.current?.querySelector<HTMLButtonElement>('[data-testid="wx-col-review-past-case"]');
              if (!button || !collectionCompareReturnTarget(button,null)) return;
              button.scrollIntoView({block:'nearest'});
              if (keyboard) button.focus({preventScroll:true});
            });
          }} />}
        {gallery ? <>{earnedSet(shownTier)}<details className="cn-library-more cn-rarity-details" data-testid="cn-rarity-details" open={rarityOpen} onToggle={e=>{if(e.target===e.currentTarget)setRarityOpen(e.currentTarget.open)}}>
          <summary>Rarity sets</summary>
          {state.archive?.racketRolesV1===1&&<p className="x2-small cn-rarity-slot-rule">Either racket shape counts once. Their copies and upgrades stay separate.</p>}
          {rarityContent}
        </details></> : rarityContent}
      </>
    );
  };

  const body = (
        <div className="x2-col-body">
          {gallery && picked ? <>
            <button type="button" className="cn-back-models" ref={backNav} data-testid="cn-back-models" onClick={e=>backToModels(e.detail===0)}>‹ Back to {view==='slot' ? SLOT[lang][slot] : 'set'}</button>
            {inspect}
          </> : <>
          {gallery && state.archive?.manualMergeV1 && (() => {
            const ready = owned.filter(id => manualMergeProgress(state.archive!, id, history).ready);
            return ready.length > 0 && <section className="mm-ready" data-testid="mm-ready-list" aria-label="Items ready to upgrade"><strong>Ready to upgrade</strong><div>{ready.map(id =>
              <button key={id} type="button" data-testid={`mm-ready-${id}`} aria-label={`Upgrade ${archiveModelName(t, id, true)}`} onClick={event => { const m = archiveModel(id), keyboard = event.detail === 0;
                setView('slot'); setTier(m.tier); setPools(m.tier !== current); setSlot(m.slot); setPicked(id); requestAnimationFrame(() => focusCollectionInspection(inspection.current, backNav.current, keyboard)); }}><CollectionItemArt id={id} compact /></button>)}</div></section>;
          })()}
          {gallery && <div className="x2-seg cn-col-tabs" role="tablist" aria-label={t('Collection view', 'Вид коллекции')}>
            {(['slot', 'set'] as const).map(v => (
              <button key={v} type="button" role="tab" id={`${viewId}-${v}`} aria-controls={`${viewId}-panel`}
                aria-selected={view === v} tabIndex={view === v ? 0 : -1} data-testid={`wx-col-view-${v}`}
                onKeyDown={event => {
                  const { key } = event;
                  const next = key === 'Home' ? 'slot' : key === 'End' ? 'set'
                    : key === 'ArrowLeft' || key === 'ArrowRight' ? (v === 'slot' ? 'set' : 'slot') : undefined;
                  if (!next) return;
                  event.preventDefault();
                  setView(next);
                  if(next==='slot')setFilter('all');
                  setPicked(undefined);
                  setCaseHandoff(undefined);
                  event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-testid="wx-col-view-${next}"]`)?.focus();
                }}
                onClick={() => { setView(v); if(v==='slot')setFilter('all'); setPicked(undefined); setCaseHandoff(undefined); }}>
                {v==='slot'?'Catalogue':'My sets'}
              </button>
            ))}
          </div>}
          {living && (!gallery || pools || view === 'set') && <div className="lc-col-head">
            <p className="x2-small lc-col-current" data-testid="wx-col-current-series">
              {!gallery && <>{t('Current cases', 'Текущие кейсы')} · </>}{(!gallery||view==='slot')&&<>{archiveSeriesName(t, current)}{gallery && view==='slot' && !pools ? ` · T${current}` : ''} <strong className="x2-num">{activeSeries.owned}/{activeSeries.available}</strong></>}
              {gallery && <span className="x2-num cn-col-owned-pill" data-testid="wx-col-owned">{sum.owned} owned{view==='set'?' total':''}</span>}
            </p>
            <button type="button" className="x2-btn is-small is-quiet lc-col-pools" data-testid="wx-col-pools" aria-expanded={pools}
              onClick={() => { setPools(!pools); setTier(current); setPicked(undefined); setCaseHandoff(undefined); }}>
              {gallery ? (pools?'Current series':'All series') : pools ? t('Hide other series', 'Скрыть другие серии') : t('Browse other series', 'Другие серии')}
            </button>
            {collectionPick && (!gallery || pools) && (pools ? tier !== collectionPick.tier : true) && <button type="button" className="x2-btn is-small is-quiet lc-col-pools"
              data-testid="wx-col-best-series" onClick={() => { setPools(true); setTier(collectionPick.tier); if(courtNoir)setView('set'); setPicked(undefined); setCaseHandoff(undefined); }}>
              {t(`Best for the collection: ${archiveSeriesName(t, collectionPick.tier)} · at least ${collectionPick.newChance}% a new model`,
                `Лучше всего для коллекции: ${archiveSeriesName(t, collectionPick.tier)} · новая модель с шансом от ${collectionPick.newChance}%`)}
            </button>}
            {pools && <p className="x2-small" data-testid="wx-col-series-note">
              {openPastSeriesCase
                ? t('Review a reached past series to buy its Sport case. Future series are for preview only.',
                  'Спорт-кейс можно купить в уже открытой прошлой серии. Будущие серии доступны только для просмотра.')
                : t('Past and future series are shown for reference. Current cases only draw from the current series.',
                  'Прошлые и будущие серии для просмотра. В текущих кейсах только текущая серия.')}
            </p>}
          </div>}
          {!gallery && <div className="x2-seg" role="tablist" aria-label={t('Collection view', 'Вид коллекции')}>
            {(['slot', 'set'] as const).map(v => (
              <button key={v} type="button" role="tab" id={`${viewId}-${v}`} aria-controls={`${viewId}-panel`}
                aria-selected={view === v} tabIndex={view === v ? 0 : -1} data-testid={`wx-col-view-${v}`}
                onKeyDown={event => {
                  const { key } = event;
                  const next = key === 'Home' ? 'slot' : key === 'End' ? 'set'
                    : key === 'ArrowLeft' || key === 'ArrowRight' ? (v === 'slot' ? 'set' : 'slot') : undefined;
                  if (!next) return;
                  event.preventDefault();
                  setView(next);
                  setPicked(undefined);
                  setCaseHandoff(undefined);
                  event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-testid="wx-col-view-${next}"]`)?.focus();
                }}
                onClick={() => { setView(v); setPicked(undefined); setCaseHandoff(undefined); }}>
                {v === 'slot' ? t('By slot', 'По слотам') : t('By set', 'По наборам')}
              </button>
            ))}
          </div>}
          <div className="x2-col-view-panel" role="tabpanel" id={`${viewId}-panel`} aria-labelledby={`${viewId}-${view}`}>
          {view === 'slot' ? (
            <>
              {gallery ? <div className="cn-catalog-controls cn-catalog-direct">
                <GearSlotPicker slots={SLOT_ORDER} picked={slot} testId="cn-catalog-slot" itemPrefix="wx-col-slot" onPick={sl=>{setSlot(sl);setPicked(undefined);}}/>
                <div className="cn-catalog-context">
                  <span className="cn-catalog-count" data-testid="wx-col-slot-coverage">{living && !pools && <strong>{archiveSeriesName(t, current)}</strong>}<span><b>{slotOwned}/{slotModels.length}</b> owned</span></span>
                  <details className="cn-catalog-filter-drawer" data-testid="cn-catalog-filter-drawer">
                    <summary>{filter==='all'?'All models':filter==='owned'?'Owned only':'Missing only'}</summary>
                    <div className="cn-catalog-filters" data-testid="cn-catalog-filter" role="group" aria-label="Show">
                      {(['all','owned','missing'] as const).map(f=><button key={f} type="button" aria-pressed={filter===f} data-testid={`wx-col-filter-${f}`} onClick={e=>{setFilter(f);setPicked(undefined); const drawer=e.currentTarget.closest('details');if(drawer){drawer.open=false;drawer.querySelector('summary')?.focus({preventScroll:true});}}}>{f==='all'?'All models':f==='owned'?'Owned':'Missing'}</button>)}
                    </div>
                  </details>
                  {living && !pools && <button type="button" className="x2-btn is-small is-quiet lc-col-pools" data-testid="wx-col-pools" aria-expanded={false}
                    onClick={() => { setPools(true); setTier(current); setPicked(undefined); setCaseHandoff(undefined); }}>All series</button>}
                </div>
                </div> : <>
              <div className={`x2-col-chips${careerWorldPage() ? ' cw-col-slots' : ''}`} role="group" aria-label={t('Slot', 'Слот')}>
                {SLOT_ORDER.map(sl => (
                  <button key={sl} type="button" className="x2-col-chip" aria-pressed={slot === sl} data-testid={`wx-col-slot-${sl}`} onClick={() => { setSlot(sl); setPicked(undefined); }}>
                    {careerWorldPage() && <KitIcon slot={sl} id={catalogue.find(m => m.slot === sl && m.tier === current)?.id} />}
                    {SLOT[lang][sl]} {!living && `${owned.filter(id => archiveModel(id).slot === sl).length}/14`}
                  </button>
                ))}
              </div>
              <div className="x2-col-chips" role="group" aria-label={t('Show', 'Показать')}>
                {(['all', 'owned', 'missing'] as const).map(f => (
                  <button key={f} type="button" className="x2-col-chip is-quiet" aria-pressed={filter === f} data-testid={`wx-col-filter-${f}`} onClick={() => { setFilter(f); setPicked(undefined); }}>
                    {f === 'all' ? t('All', 'Все') : f === 'owned' ? t('Owned', 'Есть') : t('Missing', 'Нет')}
                  </button>
                ))}
              </div></>}
              {living && !gallery && <p className="x2-small" data-testid="wx-col-slot-coverage">{t(
                `${slotOwned}/${slotModels.length} owned · ${SLOT[lang][slot]}`,
                `${slotOwned}/${slotModels.length} в коллекции · ${SLOT[lang][slot]}`,
              )}</p>}
              {slotGrid()}
            </>
          ) : setGrid()}
          {!gallery && inspect}
          {recordedHistory && living && state.archive && history.length > 0 && <details className="collection-case-history" data-testid="wx-collection-case-history">
            <summary>{state.archive.cashCommissionV1===1?t('Recent collection acquisitions','Недавние пополнения коллекции'):t('Recent case history', 'Недавняя история кейсов')}</summary>
            {completedSets.length > 0 && <p data-testid="wx-collection-completed-sets">{t('Completed basic sets: ', 'Собраны базовые наборы: ')}{completedSets.map(series => archiveSeriesName(t, series)).join(', ')}</p>}
            <ul>
              {history.slice(gallery ? -receiptLimit : -4).reverse().map((receipt, index) => <li key={index}>
                <strong>{collectionReceiptLabel(receipt, state, t, ru)}</strong>{' · '}
                {t(`Recorded at set #${receipt.seq}`, `Запись на сете №${receipt.seq}`)}
                <ul>
                  {receipt.draws.map((draw, drawIndex) => <li key={drawIndex}>
                    {archiveModelName(t, draw.id, true)}{draw.duplicate && <> · {t('Duplicate', 'Дубликат')}</>}
                  </li>)}
                </ul>
              </li>)}
            </ul>
            {gallery && history.length > receiptLimit && <button type="button" className="x2-btn is-small is-quiet" data-testid="cn-previous-receipts" onClick={()=>setReceiptLimit(n=>n+4)}>Show earlier receipts · {history.length-receiptLimit}</button>}
          </details>}
          </div></>}
        </div>
  );

  if (gallery) {
    return (
      <section className={`x2-card x2-collection${living ? " collection-shelf" : ""} cn-collection-flat`} data-testid="wx-collection" data-cn-collection="true" data-cn-library="true" tabIndex={-1} aria-label="Collection" ref={shelf as React.RefObject<HTMLElement>}>
        {body}
      </section>
    );
  }

  return (
    <details className={`x2-card x2-collection${living ? " collection-shelf" : ""}`} data-testid="wx-collection" data-cn-collection={courtNoir||undefined} data-cn-library={gallery||undefined} ref={shelf as React.RefObject<HTMLDetailsElement>} open={open} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary data-testid="wx-collection-summary">
        <span>
          {!courtNoir&&<span className="x2-eyebrow">{t('Collection', 'Коллекция')}</span>}{' '}
          {living
            ? <span className="x2-num" data-testid="wx-col-owned">{t(`${sum.owned} owned`, `В наличии: ${sum.owned}`)}</span>
            : <><span className="x2-num">{sum.owned}/{sum.total}</span>
              <span className="x2-small"> · {t('Basic sets', 'Базовые')} {sum.basic}/4 · {t('Prestige', 'Престиж')} {sum.prestige}/{sum.prestigeTotal}</span></>}
          {road7Collection && !gallery && (
            <span className="r7-col-progress" aria-hidden="true" data-testid="r7-col-progress">
              <span className="r7-col-progress-bar">
                <span style={{ width: `${Math.min(100, Math.round((sum.owned / Math.max(1, sum.total)) * 100))}%` }} />
              </span>
              <small className="x2-small x2-num">{sum.owned}/{sum.total}</small>
            </span>
          )}
        </span>
      </summary>
      {open && body}
    </details>
  );
}

/** RPG & Incremental 3.0 TEST: one deterministic Cash purchase of the selected missing model. */
function CommissionButton({ id, state, disabled, onCommission, t }: {
  id: ModelId; state: DeltaState; disabled: boolean; onCommission: (id: ModelId,revision:number) => Promise<boolean> | void; t: T;
}) {
  const [busy, setBusy] = useState(false);
  const price = commissionPrice(id), cash = state.athlete.economy.cashCents;
  const affordable = commissionAllowed(state, id, state.archive!.revision);
  return <span style={{ display: 'block' }}>
    <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} data-testid="wx-col-commission" data-model={id}
      disabled={disabled || busy || !affordable} onClick={() => {
        setBusy(true);
        void Promise.resolve(onCommission(id,state.archive!.revision)).finally(() => setBusy(false));
      }}>
      {busy ? t('Commissioning…', 'Заказываем…') : t(`Commission for ${formatCashCents(price)}`, `Заказать за ${formatCashCents(price)}`)}
    </button>
    <small className="x2-small" style={{ display: 'block' }}>
      {affordable ? t(`No case, no chance: this exact model joins your collection. ${formatCashCents(cash - price)} left.`,
        `Без кейса и случайности: именно эта модель попадёт в коллекцию. Останется ${formatCashCents(cash - price)}.`)
        : t(`${formatCashCents(price - cash)} more Cash needed.`, `Нужно ещё ${formatCashCents(price - cash)}.`)}
    </small>
  </span>;
}
