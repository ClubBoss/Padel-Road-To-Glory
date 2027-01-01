import { NoirPointEntry } from './noirDevelopmentContext';
import { playerWords } from '../careerWorld/plainWords';
import { sportingChoiceContactHint } from '../talentV03/ordinaryTechniqueCopy';
import { BookOpenCheck, Check, ChevronDown, CircleHelp, Crosshair, Footprints, GitMerge, LayoutGrid, Lock, Mountain, Plus, Sparkles, Star, Target, Zap } from 'lucide-react';
import { useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  availableSp,
  nextAthletePointXp,
  permanentRank,
  techniqueAccessV1,
  techniqueEquippedCountV1,
  techniqueEquippedV1,
  techniqueLearnedV1,
  techniqueProfileSignedOrdinary,
  type Axis,
  type RpgState,
} from '../../lib/legacies/progression';
import {
  TECHNIQUE_ACTIVE_CAP_V1,
  TECHNIQUE_IDS_V1,
  TECHNIQUE_REQUIREMENTS_V1,
  techniqueAdmittedV1,
  type TechniqueIdV1,
} from './techniqueRegistryV1';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import {
  TalentBranchRail,
  TalentNodeCard,
  type TalentVisualFamily,
  type TalentVisualStatus,
} from '../rewardExperience/TalentTreePrimitives';
import './noirDevelopment.css';
import { RadialTalentPreview, radialTalentPreviewEnabled, type RadialConcept, type RadialTechniqueView } from './RadialTalentPreview';
import { TechniqueCourt } from '../careerWorld/CourtEffect';
import { careerWorldPage } from '../careerWorld/flag';
import { AXIS_WORD, techniqueStand, useBodyLevels } from '../livingHome/body';
import { ENDURANCE_RANKS } from '../livingHome/rules';
import { closeSheets } from '../careerWorld/Sheet';
import { unifiedAlphaEnabled } from './techniqueMasteryFlag';
import { bringTool, MoreTools, Tool } from '../careerWorld/Tool';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { ordinaryTechniqueDescription, ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';

const STAT_NAMES: Record<Axis, readonly [string, string]> = {
  power: ['Power', 'Сила'],
  agility: ['Agility', 'Ловкость'],
  control: ['Control', 'Контроль'],
  endurance: ['Endurance', 'Выносливость'],
};

const STAT_SHORT: Record<Axis, string> = {
  power: 'Pow',
  agility: 'Agi',
  control: 'Ctrl',
  endurance: 'End',
};

const ROOT_PILLARS: readonly { readonly axis: Axis; readonly en: string; readonly ru: string; readonly x: number }[] = [
  { axis: 'power', en: 'Power', ru: 'Огонь', x: 12.5 },
  { axis: 'agility', en: 'Agility', ru: 'Воздух', x: 37.5 },
  { axis: 'control', en: 'Control', ru: 'Вода', x: 62.5 },
  { axis: 'endurance', en: 'Endurance', ru: 'Земля', x: 87.5 },
];

const CORE_NODES: readonly { readonly id: TechniqueIdV1; readonly x: number; readonly parents: readonly Axis[] }[] = [
  { id: 'flat_drive', x: 12.5, parents: ['power'] },
  { id: 'net_rush', x: 37.5, parents: ['agility'] },
  { id: 'soft_angle', x: 62.5, parents: ['control'] },
  { id: 'reset_lob', x: 87.5, parents: ['endurance'] },
];

const HYBRID_NODES: readonly { readonly id: TechniqueIdV1; readonly x: number; readonly parents: readonly Axis[] }[] = [
  { id: 'overhead_finish', x: 25, parents: ['power', 'agility'] },
  { id: 'glass_counter', x: 50, parents: ['agility', 'endurance'] },
  { id: 'patient_bandeja', x: 75, parents: ['control', 'endurance'] },
];

const PILLAR_X: Record<Axis, number> = { power: 12.5, agility: 37.5, control: 62.5, endurance: 87.5 };

function AxisIcon({ axis, size = 14 }: { axis: Axis | 'hybrid'; size?: number }) {
  if (axis === 'power') return <Zap size={size} aria-hidden="true" />;
  if (axis === 'agility') return <Footprints size={size} aria-hidden="true" />;
  if (axis === 'control') return <Target size={size} aria-hidden="true" />;
  if (axis === 'endurance') return <Mountain size={size} aria-hidden="true" />;
  return <GitMerge size={size} aria-hidden="true" />;
}

/**
 * Original Interactive Visual Athlete Talent Tree (Priority 1).
 *
 * Strictly projects authoritative `TECHNIQUE_IDS_V1`, `TECHNIQUE_ADMITTED_IDS_V1`,
 * `TECHNIQUE_REQUIREMENTS_V1`, `techniqueAccessV1`, `techniqueLearnedV1`, `techniqueEquippedV1`,
 * and `techniqueTierV1`:
 * - Interactive visual constellation graph linking the 4 permanent pillars to 5 evidenced techniques
 *   and 2 clearly marked planned-only future nodes (zero fabricated effects or disallowed actions).
 * - 3-slot Active Loadout dock + wrap-safe SP counter (zero overflow at 320px/393px).
 * - Tapping any node highlights its branch pathway and focuses its interactive action card.
 * - Preserves every `ordinary-technique-<id>` and `ordinary-technique-<id>-action` test contract.
 */
export function InteractiveTalentTree({
  rpg,
  baseAxes,
  ru,
  locked,
  lockedUntil,
  act,
  showcase,
  sportingChoice=false,
}: {
  rpg: RpgState;
  baseAxes?: Readonly<Record<'power' | 'agility' | 'control', number>>;
  ru: boolean;
  locked: boolean;
  /** What has to end before techniques open again. Said on the button itself. */ lockedUntil?: string;
  act: (action: CandidateAction) => void;
  showcase?: ReactNode;
  sportingChoice?:boolean;
}) {
  const visualPilot = usePremiumVisualPilot();
  const body = useBodyLevels();
  const courtScenes = careerWorldPage(), moreTools = useContext(MoreTools);
  const courtNoir = visualPilot && courtScenes && Boolean(moreTools) && typeof window !== 'undefined' &&
    unifiedAlphaEnabled(window.location.pathname, window.location.hostname, new URLSearchParams(window.location.search));
  const noirDeck = courtNoir && !ru;
  const pointsEntry = useContext(NoirPointEntry);
  const libraryRef = useRef<HTMLDivElement>(null);
  const heading = useId();
  const [chosenId, setSelectedId] = useState<TechniqueIdV1>();
  const [radialConcept,setRadialConcept]=useState<RadialConcept>();
  const radialTest=visualPilot && !ru && radialTalentPreviewEnabled();
  const [branchFilter, setBranchFilter] = useState<'all' | Axis | 'hybrid'>('all');
  const detailRefs = useRef<Partial<Record<TechniqueIdV1, HTMLDivElement>>>({});
  const [focusRequest, setFocusRequest] = useState<{id:TechniqueIdV1; keyboard:boolean}>();
  useLayoutEffect(() => {
    if (!focusRequest) return;
    const target = detailRefs.current[focusRequest.id];
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target?.scrollIntoView?.({block:noirDeck?'start':'nearest',behavior:focusRequest.keyboard || reduced ? 'auto' : 'smooth'});
    if (focusRequest.keyboard) target?.focus({preventScroll:true});
  }, [focusRequest,noirDeck]);

  if (rpg.techniqueProfileV1 !== 'ordinary-techniques-v1') return null;

  const t = playerWords((en, local) => (ru ? local : en), ru);
  const free = availableSp(rpg);
  const used = techniqueEquippedCountV1(rpg);
  /** The way to the point a learned technique waits for. A set brings 10 to 12 XP. */
  const pointAt = nextAthletePointXp(rpg), setsToPoint = pointAt === undefined ? 0 : Math.ceil((pointAt - rpg.xp) / 11);
  const witness = techniqueProfileSignedOrdinary(rpg);

  const equippedIds = TECHNIQUE_IDS_V1.filter(id => techniqueAdmittedV1(id, rpg) && techniqueEquippedV1(rpg, id));
  const equippedNames = equippedIds.map(id => ordinaryTechniqueName(id, ru));

  function evaluateTechnique(id: TechniqueIdV1) {
    const copy = ordinaryTechniqueDescription(id, ru);
    const requirements = Object.entries(TECHNIQUE_REQUIREMENTS_V1[id]) as [Axis, number][];
    const family: TalentVisualFamily = requirements.length === 1 ? requirements[0]![0] : 'hybrid';
    const stats = requirements.map(
      ([axis, needed]) => STAT_NAMES[axis][ru ? 1 : 0] + ' ' + permanentRank(rpg, axis) + '/' + needed,
    );
    const admitted = techniqueAdmittedV1(id, rpg);
    const access = admitted && techniqueAccessV1(rpg, id);
    const learned = admitted && techniqueLearnedV1(rpg, id);
    const equipped = learned && techniqueEquippedV1(rpg, id);
    const needsSlot = used >= TECHNIQUE_ACTIVE_CAP_V1;
    const status = !admitted
      ? 'planned'
      : !access
        ? 'locked'
        : equipped
          ? 'equipped'
          : !learned
            ? 'ready-to-learn'
            : needsSlot
              ? 'needs-slot'
              : free < 1
                ? 'needs-point'
                : 'ready-to-equip';
    const tone: TalentVisualStatus =
      status === 'planned' || status === 'locked'
        ? 'locked'
        : status === 'equipped'
          ? 'equipped'
          : status === 'needs-slot' || status === 'needs-point'
            ? 'needs-point'
            : 'ready';
    /** Learned and not worn: its own words and mark, so that a tap on Learn visibly did something. */
    const known = courtScenes && learned && !equipped && status !== 'locked';
    const badge =
      known && status === 'needs-point' ? t('Learned · needs a point', 'Изучен · нужно очко') : known && status === 'needs-slot' ? t('Learned · no free slot', 'Изучен · нет слота') :
      status === 'planned'
        ? t('Not in this pilot', 'Не входит в этот тест')
        : status === 'locked'
          ? learned ? t('Known · locked','Изучен · закрыт') : t('Locked', 'Закрыт')
          : status === 'equipped'
            ? t('Equipped', 'Оснащён')
            : status === 'ready-to-learn'
              ? t('Ready to learn', 'Можно изучить')
              : status === 'needs-slot'
                ? t('No free slot', 'Нет свободного слота')
                : status === 'needs-point'
                  ? t('Needs a point', 'Нужно очко')
                  : t('Ready to equip', 'Можно оснастить');
    const stand = access ? techniqueStand(rpg, id, body) : undefined, tier = stand?.tier ?? 0;
    const action: CandidateAction | undefined =
      status === 'ready-to-learn'
        ? { type: 'learn-technique-v1', id }
        : status === 'equipped' || status === 'ready-to-equip'
          ? { type: 'toggle-technique-v1', id }
          : undefined;
    const actionLabel =
      status === 'ready-to-learn'
        ? t('Learn for free', 'Изучить бесплатно')
        : status === 'equipped'
          ? t('Unequip · return 1 point', 'Снять · вернуть 1 очко')
          : t('Equip · use 1 point', 'Оснастить · занять 1 очко');

    return { id, copy, requirements, family, stats, admitted, access, learned, equipped, status, tone, known, badge, tier, held: stand?.held, action, actionLabel };
  }

  const allNodes = TECHNIQUE_IDS_V1.map(evaluateTechnique);
  const byId = new Map(allNodes.map(n => [n.id, n]));
  const defaultNode = visualPilot
    ? allNodes.find(n => n.status === 'ready-to-equip') ?? allNodes.find(n => n.status === 'ready-to-learn')
      ?? allNodes.find(n => n.equipped)
    : undefined;
  // No available actions: lead with the nearest *actual* unlock, not always the first registry entry.
  const closest = noirDeck && !defaultNode ? allNodes.filter(n=>n.admitted).map(n=>({
    id:n.id, missing:n.requirements.reduce((total,[axis,need])=>total + Math.max(0,need - permanentRank(rpg,axis)),0),
  })).sort((a,b)=>a.missing-b.missing)[0] : undefined;
  const selectedId = chosenId ?? defaultNode?.id ?? closest?.id ?? 'flat_drive';
  const selectedParents = new Set(Object.keys(TECHNIQUE_REQUIREMENTS_V1[selectedId]) as Axis[]);

  /** Under a node: where the technique stands, or the ranks it still asks for. */
  function plainMeta(info: ReturnType<typeof evaluateTechnique>) {
    if (!courtScenes || !info.admitted) return undefined;
    if (info.status === 'locked') {
      const missing = info.requirements
        .filter(([axis, rank]) => permanentRank(rpg, axis) < rank)
        .map(([axis, rank]) => noirDeck
          ? (info.requirements.length > 1 ? `${STAT_SHORT[axis]} r${rank}` : `${STAT_NAMES[axis][0]} rank ${rank}`)
          : `${STAT_NAMES[axis][0]} rank ${rank}`);
      return missing.join(' · ') || (noirDeck ? '1 Live set' : 'Play 1 set');
    }
    if (noirDeck && info.status === 'ready-to-equip') return 'Equip · 1 SP';
    if (noirDeck && info.equipped && info.tier > 0) return `On court · Lv ${info.tier}`;
    return info.equipped ? 'On court' : info.known ? 'Learned' : 'Learn free';
  }

  /** Concise truthful stat-branch + condition summary for the Court Noir All-techniques library. */
  function libraryMeta(info: ReturnType<typeof evaluateTechnique>) {
    const branch = info.requirements.map(([axis]) => STAT_NAMES[axis][0]).join(' + ');
    if (!info.admitted) return `${branch} · Planned only`;
    if (info.status === 'locked') {
      const missing = info.requirements
        .filter(([axis, need]) => permanentRank(rpg, axis) < need)
        .map(([axis, need]) => {
          const have = permanentRank(rpg, axis);
          return have > 0 ? `${STAT_NAMES[axis][0]} rank ${need} (${have}/${need})` : `${STAT_NAMES[axis][0]} rank ${need}`;
        });
      return missing.length ? `Needs ${missing.join(', ')}` : `${branch} · Finish 1 Live set`;
    }
    if (info.equipped) return info.tier > 0 ? `${branch} · Lv ${info.tier}/3` : branch;
    if (info.status === 'ready-to-learn') return info.tier > 0 ? `${branch} · Lv ${info.tier}/3` : branch;
    if (info.status === 'ready-to-equip') return `${branch} · 1 refundable SP`;
    if (info.status === 'needs-point') return `${branch} · Learned · needs 1 SP`;
    if (info.status === 'needs-slot') return `${branch} · Learned · 3/3 slots full`;
    return `${branch} · ${info.badge}`;
  }

  function selectTreeNode(id: TechniqueIdV1, keyboard: boolean) {
    setRadialConcept(undefined);
    closeSheets();
    setSelectedId(id);
    setBranchFilter('all');
    setFocusRequest({id,keyboard});
  }

  function matchesFilter(node: ReturnType<typeof evaluateTechnique>): boolean {
    if (branchFilter === 'all') return true;
    if (branchFilter === 'hybrid') return node.requirements.length > 1;
    return node.requirements.some(([axis]) => axis === branchFilter);
  }

  function renderAction(info: ReturnType<typeof evaluateTechnique>, isSpotlight: boolean) {
    const action = info.action;
    if (visualPilot && isSpotlight && rpg.athleteDevelopmentV1===3 && !locked && equippedIds.length &&
      (info.status==='needs-slot' || info.status==='needs-point')) {
      return <div role="group" aria-label={t('Choose which technique to replace','Выберите приём для замены')}>
        {equippedIds.map(from=><button key={from} type="button" className="t3-link-btn am9-node-action"
          data-testid={'exchange-technique-'+from+'-for-'+info.id}
          aria-label={t('Equip '+info.copy.name+' instead of '+ordinaryTechniqueName(from,false),
            'Оснастить «'+info.copy.name+'» вместо «'+ordinaryTechniqueName(from,true)+'»')}
          onClick={()=>act({type:'exchange-known-technique',from,to:info.id})}>
          {t('Replace '+ordinaryTechniqueName(from,false),'Заменить «'+ordinaryTechniqueName(from,true)+'»')}
        </button>)}
      </div>;
    }
    return action && <button
      className={`t3-link-btn am9-node-action${info.status === 'equipped' ? ' is-unequip' : ' is-primary'}${visualPilot && isSpotlight && info.status !== 'equipped' ? ' pv-primary' : ''}`}
      type="button"
      disabled={locked}
      aria-label={info.copy.name + ': ' + info.actionLabel}
      data-testid={'ordinary-technique-' + info.id + '-action'}
      onClick={() => {
        if (locked) return;
        if (visualPilot) setSelectedId(info.id);
        act(action);
      }}
    >{locked && lockedUntil ? lockedUntil : info.actionLabel}</button>;
  }

  const renderNodeCard = (info: ReturnType<typeof evaluateTechnique>, isSpotlight: boolean) => {
    const hidden = !isSpotlight && !matchesFilter(info);
    const isSelected = selectedId === info.id;
    return (
      <div
        key={info.id}
        className={`am9-node-wrap${isSelected ? ' is-selected' : ''}${isSpotlight ? ' is-spotlight' : ''}${!info.admitted ? ' is-planned' : ''}`}
        hidden={hidden}
        ref={el => { if (el) detailRefs.current[info.id] = el; else delete detailRefs.current[info.id]; }}
        tabIndex={-1}
        role="group"
        aria-label={info.copy.name}
      >
        {visualPilot && isSpotlight ? <article
          className={`am9-pv-selected is-${info.family}`}
          data-testid={'ordinary-technique-' + info.id}
          data-status={info.status}
          data-tier={info.tier}
          data-talent-primitive="node"
          data-noir-talent-spotlight={noirDeck || undefined}
        >
          <header>
            <strong><AxisIcon axis={info.family} size={16} />{info.copy.name}</strong>
            <small className={noirDeck ? 'cn-talent-status-pill' : undefined} data-tone={noirDeck ? info.tone : undefined} aria-live="polite">
              {noirDeck && info.status === 'ready-to-equip' ? 'Learned' : info.badge}{info.tier > 0 && (noirDeck ? ` · Lv ${info.tier}/3` : courtScenes ? ` · Level ${info.tier} of 3` : ` · ${t('Tier','Уровень')} ${info.tier}/3`)}
            </small>
          </header>
          {info.admitted ? <>
            {courtScenes ? <div className="cw-technique-row"><TechniqueCourt id={info.id} /><p>{noirDeck && sportingChoice && info.id === 'net_rush'
              ? <>Auto: attacks a deep open corner when rivals leave the net. Manual: you aim.</>
              : sportingChoiceContactHint(info.id,ru) ?? info.copy.contact}</p></div>
            : <p>{sportingChoice ? sportingChoiceContactHint(info.id,ru) ?? info.copy.contact : info.copy.contact}</p>}
            <div className="am9-pv-requirements" aria-label={t('Requirements','Условия')}>
              {info.requirements.map(([axis, rank], index) => <span key={axis} data-met={permanentRank(rpg, axis) >= rank || undefined}>
                {permanentRank(rpg, axis) >= rank && <Check size={12} aria-hidden="true" />}
                {courtScenes ? <><i className="am9-rank-star" aria-hidden="true">★</i>{permanentRank(rpg, axis) >= rank ? `${STAT_NAMES[axis][0]} rank ${rank}` : `${STAT_NAMES[axis][0]} rank ${rank} · ${permanentRank(rpg, axis)}/${rank}`}</> : info.stats[index]}
              </span>)}
              {!witness && <span><Lock size={12} aria-hidden="true"/>{t('Finish 1 ordinary Live set','Завершите 1 обычный Live-сет')}</span>}
            </div>
            {noirDeck && info.status === 'locked' && (() => {
              const missingRanks = info.requirements.filter(([axis, rank]) => permanentRank(rpg, axis) < rank);
              if (witness && missingRanks.length > 0 && free > 0 && pointsEntry && !locked) {
                return <button type="button" className="t3-link-btn am9-node-action is-primary pv-primary"
                  data-testid="cn-talent-spend-points" onClick={event => bringTool(event.currentTarget.closest('.am9-tree-shell')?.querySelector('[data-testid="cw-tool-attributes-sheet"]'))}>
                  Spend points · {free} SP free
                </button>;
              }
              const tip = !witness && !missingRanks.length
                ? 'Ranks met — finish 1 set on Matchday to unlock learning.'
                : !witness
                  ? 'Play 1 Live set on Matchday and build permanent ranks to unlock.'
                  // Home drills raise levels, not ★; only Living Endurance training opens ★ by itself.
                  : body && missingRanks.some(([axis]) => axis === 'endurance')
                    ? `Endurance ★ comes from skipping rope (Lv ${ENDURANCE_RANKS.join(' and ')}) or a skill point. Gear never counts.`
                    : '★ comes from skill points and late Mastery sessions. Training levels and gear never count.';
              return <p className="cn-talent-next-step" data-testid="cn-talent-next-step">
                <Sparkles size={13} aria-hidden="true" /><span>{tip}</span>
              </p>;
            })()}
          </> : <p>{t('Planned only. Does not change your game.', 'Пока только в плане. Не влияет на игру.')}</p>}
          {info.known && info.status === 'needs-point' && !equippedIds.length && <div className="cw-learned" data-testid="cw-technique-learned"><BookOpenCheck size={18} aria-hidden="true" />
            <p>Learned for good. {pointAt === undefined ? 'Every point is already placed.' : <>Your next point puts it on court: about <b className="x2-num">{setsToPoint}</b> {setsToPoint === 1 ? 'set' : 'sets'}.</>}</p>
            {pointAt !== undefined && <progress aria-label="XP to the next point" value={rpg.xp} max={pointAt} />}</div>}
          {info.held && <div className="lh-held" data-testid="living-held"><strong>Level {info.held.tier} waits for the body</strong>
            {info.held.needs.map(n => <button key={n.axis} type="button" disabled={!body?.train} onClick={() => body?.train?.(n.axis)}><AxisIcon axis={n.axis} size={16} /><span>{AXIS_WORD[n.axis]} <b className="x2-num">{n.have}</b> of {n.need}</span><em>Train</em></button>)}</div>}
          {noirDeck && info.status === 'ready-to-learn' && <small className="cn-technique-learning">Learn once for free. Equip for 1 refundable SP.</small>}
          {noirDeck && info.status === 'ready-to-equip' && <small className="cn-technique-learning">Learned for good. Remove from court to get your point back.</small>}
          {renderAction(info, true)}
        </article> : <TalentNodeCard
          family={info.family}
          rawStatus={info.status}
          status={info.tone}
          tier={info.tier}
          maxTier={info.admitted ? 3 : 0}
          elementLabel={info.copy.family}
          statLabel={info.stats.join(' · ')}
          badgeLabel={info.badge}
          testId={'ordinary-technique-' + info.id}
        >
          <header className="am9-node-card-head">
            <strong>{info.copy.name}</strong>
            {info.tier > 0 && <small className="am9-tier-pill">{t('Tier', 'Уровень')} {info.tier}/3</small>}
          </header>
          <p className="am9-node-contact">{sportingChoice ? sportingChoiceContactHint(info.id,ru) ?? info.copy.contact : info.copy.contact}</p>
          {info.admitted && (
            <div className="am9-node-cost-row">
              <span>
                {info.equipped
                  ? t('1 refundable SP in use', 'Занято 1 возвратное очко')
                  : info.learned
                    ? t('Learned · 1 refundable SP to equip', 'Изучен · 1 возвратное очко за слот')
                    : t('Free to learn · 1 refundable SP to equip', 'Изучение бесплатно · 1 возвратное очко за слот')}
              </span>
            </div>
          )}
          {!info.admitted && (
            <small className="am9-planned-tag">
              {t('Planned only. Does not change your game.', 'Пока только в плане. Не влияет на игру.')}
            </small>
          )}
          {info.admitted && !witness && (
            <small className="am9-witness-note">
              {t('Complete one ordinary Live set first.', 'Сначала завершите обычный Live-сет.')}
            </small>
          )}
          {renderAction(info, isSpotlight)}
        </TalentNodeCard>}
      </div>
    );
  };

  const filterStrip = (
    <div className="am9-filter-strip" role="group" aria-label={t('Filter techniques by branch', 'Фильтр по ветке')}>
            {(
              [
                ['all', t('All (7)', 'Все (7)')],
                ['power', t('Power', 'Огонь')],
                ['agility', t('Agility', 'Воздух')],
                ['control', t('Control', 'Вода')],
                ['endurance', t('Endurance', 'Земля')],
                ['hybrid', t('Hybrid', 'Гибрид')],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="am9-filter-pill"
                aria-pressed={branchFilter === key}
                onClick={() => setBranchFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
  );
  const spotlight = byId.get(selectedId) ?? allNodes[0]!;
  const spotlightCard = <div className="ad-talent-spotlight" data-testid="ad-talent-spotlight">
    {renderNodeCard(spotlight, true)}
  </div>;
  const others = allNodes.filter(n => n.id !== spotlight.id);
  const nodeDrawer = (
    <details className="ad-tree-all-drawer" data-testid="ad-talent-all-drawer" open={branchFilter !== 'all' || undefined}>
      <summary className="ad-ledger-summary">
        <span>{visualPilot
          ? t(`All techniques · ${allNodes.filter(n => n.admitted).length} playable`, `Все приёмы · доступны ${allNodes.filter(n => n.admitted).length}`)
          : t(`Browse all ${allNodes.length} techniques`, `Все ${allNodes.length} приёмов по веткам`)}</span>
        <ChevronDown className="ad-ledger-chevron" size={15} aria-hidden="true" />
      </summary>
      <div className="ad-tree-all-body">
        {filterStrip}
        <TalentBranchRail label={t('Ordinary Live techniques', 'Приёмы для обычного Live')}>
          {others.map(info => renderNodeCard(info, false))}
        </TalentBranchRail>
      </div>
    </details>
  );
  const rules = <>
        <p className="x2-small">
          {t(
            'Finish an ordinary Live set and invest in permanent ranks to learn techniques. Equipment bonuses do not qualify.',
            'Сыграйте обычный Live-сет и вложитесь в постоянные ранги. Бонусы экипировки не открывают приёмы.',
          )}
        </p>
        <p className="x2-small">
          {t(
            'Learning is free. Equipping uses one point until you remove the technique. Auto may use an equipped technique when the shot fits; Manual choices stay yours.',
            'Само изучение бесплатно. Оснащённый приём занимает одно очко, пока вы не снимете его. Авто может применить приём в подходящей ситуации; в ручном режиме удар выбираете вы.',
          )}
        </p>
  </>;
  const openCollection = () => {
    setBranchFilter('all');
    bringTool(libraryRef.current);
    libraryRef.current?.querySelector<HTMLElement>('.cn-lib-pills button, select')?.focus({preventScroll:true});
  };
  const equipReadyCount = allNodes.filter(n => n.status === 'ready-to-equip').length;
  const learnReadyCount = allNodes.filter(n => n.status === 'ready-to-learn').length;
  const readyCount = allNodes.filter(n => n.status === 'ready-to-learn' || n.status === 'ready-to-equip').length;
  const knownCount = allNodes.filter(n => n.learned && !n.equipped).length;
  // The library remains an inspection route, not a second Learn/Equip action.
  // Sort only the visible choices by their existing authority status.
  const libraryOrder = (info: ReturnType<typeof evaluateTechnique>) =>
    info.status==='ready-to-equip'?0:info.status==='ready-to-learn'?1:info.equipped?2:info.known?3:info.admitted?4:5;
  const openAttributesSheet = (node: HTMLElement | null) => {
    bringTool(node?.closest('.am9-tree-shell')?.querySelector('[data-testid="cw-tool-attributes-sheet"]'));
  };
  const library = noirDeck && <div className="r8-library" ref={libraryRef} data-testid="ad-talent-all-list">
    <div className="cn-lib-summary" data-testid="cn-lib-summary">
      <span><b>{used}</b>/{TECHNIQUE_ACTIVE_CAP_V1} on court</span>
      {readyCount > 0 && <span className="is-ready"><b>{readyCount}</b> ready</span>}
      {knownCount > 0 && <span><b>{knownCount}</b> learned</span>}
      {free > 0 && pointsEntry && !locked ? (
        <button type="button" className="cn-talent-sp-pill is-ready is-action" data-testid="cn-lib-spend-points" onClick={event => openAttributesSheet(event.currentTarget)}>
          <strong>Spend {free} SP</strong> ›
        </button>
      ) : (
        <span className={`cn-talent-sp-pill${free > 0 ? ' is-ready' : ''}`}><strong>{free}</strong> SP free</span>
      )}
    </div>
    <div className="cn-lib-pills" role="group" aria-label="Filter techniques by stat branch">
      {([
        ['all', 'All', null],
        ['power', 'Power', 'power'],
        ['agility', 'Agility', 'agility'],
        ['control', 'Control', 'control'],
        ['endurance', 'Endurance', 'endurance'],
        ['hybrid', 'Hybrid', 'hybrid'],
      ] as const).map(([key, label, iconAxis]) => (
        <button
          key={key}
          type="button"
          className={`cn-lib-pill${iconAxis ? ` is-${iconAxis}` : ''}`}
          aria-pressed={branchFilter === key}
          data-testid={`cn-lib-filter-${key}`}
          onClick={() => setBranchFilter(key)}
        >
          {iconAxis && <AxisIcon axis={iconAxis} size={13} />}
          <span>{label}</span>
        </button>
      ))}
    </div>
    <div className="r8-tech-list">{allNodes.filter(matchesFilter).sort((a,b)=>libraryOrder(a)-libraryOrder(b)).map(info => {
      const pill = info.equipped ? 'On court' : info.status === 'ready-to-learn' ? 'Learn free' : info.status === 'ready-to-equip' ? 'Equip' : info.known ? 'Learned' : info.admitted ? 'Locked' : 'Planned';
      return <button key={info.id} type="button"
        className="r8-tech-row" data-noir-technique={info.id} data-family={info.family} data-status={info.status} data-testid={'r8-technique-'+info.id}
        onClick={event => selectTreeNode(info.id,event.detail===0)}>
        <span className="cn-lib-court-frame"><TechniqueCourt id={info.id}/></span>
        <span><strong>{info.copy.name}</strong><small>{libraryMeta(info)}</small></span>
        <span className="r8-tech-pill" data-tone={info.tone}>
          {info.equipped ? <Check size={11} aria-hidden="true" /> : info.status === 'locked' || !info.admitted ? <Lock size={10} aria-hidden="true" /> : info.known ? <BookOpenCheck size={11} aria-hidden="true" /> : <Sparkles size={11} aria-hidden="true" />}
          {pill}
        </span>
        <span className="r8-tech-end" aria-hidden="true">›</span>
      </button>;
    })}</div>
  </div>;
  // An empty place shows a real technique that could stand there, nearest first, never three identical blanks.
  const missingRanks = (info: ReturnType<typeof evaluateTechnique>) => info.requirements.reduce((sum,[axis,need]) => sum + Math.max(0, need - permanentRank(rpg, axis)), 0);
  const nextForCourt = noirDeck ? allNodes.filter(n => n.admitted && !n.equipped).sort((a,b) => libraryOrder(a)-libraryOrder(b) || missingRanks(a)-missingRanks(b)) : [];
  const nextRecommendation = nextForCourt[0];
  const renderEmptySlot = (idx: number) => (
    <button type="button" className="r8-empty cn-kit-empty-slot cn-kit-empty-btn" aria-label={`Empty court slot ${idx+1}: browse techniques`} onClick={openCollection}>
      <span className="cn-kit-empty-plus" aria-hidden="true"><Plus size={16} /></span>
      <span><strong>Slot {idx + 1} · Empty</strong><small>{equipReadyCount > 0 ? 'Equip a learned technique' : learnReadyCount > 0 ? 'Learn a technique free' : 'Browse techniques'}</small></span>
    </button>
  );
  const fieldKit = noirDeck && <div className="r8-field-kit" data-testid="am9-loadout-dock">
    <div className="r8-kit-head">
      <div className="cn-kit-title-group">
        <p className="r8-kicker">{used} of {TECHNIQUE_ACTIVE_CAP_V1} on court</p>
        <span className="cn-kit-pips" aria-hidden="true">{Array.from({length:TECHNIQUE_ACTIVE_CAP_V1},(_,i)=><i key={i} data-on={i<used||undefined}/>)}</span>
      </div>
      {free > 0 && pointsEntry && !locked ? (
        <button type="button" className="cn-talent-sp-pill is-ready is-action" data-testid="cn-kit-spend-points" onClick={event => openAttributesSheet(event.currentTarget)}>
          <strong>Spend {free} SP</strong> ›
        </button>
      ) : (
        <span className={`cn-talent-sp-pill${free > 0 ? ' is-ready' : ''}`}><strong>{free}</strong> SP free</span>
      )}
    </div>
    <ol>{Array.from({length:TECHNIQUE_ACTIVE_CAP_V1},(_,idx)=>{
      const target=byId.get(equippedIds[idx]!);
      return <li key={idx} data-slot-index={idx+1} data-filled={Boolean(target) || undefined}>{target ? <button type="button" className="r8-tech-row cn-kit-filled" data-family={target.family}
        onClick={e=>selectTreeNode(target.id,e.detail===0)}><span className="cn-lib-court-frame"><TechniqueCourt id={target.id}/></span><span><strong>{target.copy.name}</strong><small>{target.tier > 0 ? `On court · Lv ${target.tier}/3` : 'On court'}</small></span><span className="r8-tech-end" aria-hidden="true">›</span></button>
        : renderEmptySlot(idx)}</li>;
    })}</ol>
    {used < TECHNIQUE_ACTIVE_CAP_V1 && nextRecommendation && (
      <div className="cn-kit-next-unlock">
        <small className="cn-kit-next-label">{nextRecommendation.status === 'locked' ? 'Next to unlock' : nextRecommendation.status === 'ready-to-learn' ? 'Ready to learn' : nextRecommendation.status === 'needs-point' ? 'Needs one skill point' : nextRecommendation.status === 'needs-slot' ? 'Replace a technique' : 'Ready for a slot'}</small>
        <button type="button" className="r8-tech-row cn-kit-filled" data-family={nextRecommendation.family} data-status={nextRecommendation.status}
          onClick={e => selectTreeNode(nextRecommendation.id, e.detail === 0)}>
          <span className="cn-lib-court-frame"><TechniqueCourt id={nextRecommendation.id} /></span>
          <span><strong>{nextRecommendation.copy.name}</strong><small>{libraryMeta(nextRecommendation)}</small></span>
          {nextRecommendation.status === 'locked' ? <Lock size={14} className="r8-tech-end" aria-hidden="true" /> : <Plus size={16} className="r8-tech-end" aria-hidden="true" />}
        </button>
      </div>
    )}
    <p className="r8-foot">{used ? 'Tap to review. Full SP refund between sets.' : '1 SP each. Full refund between sets.'}</p>
    <button className={`x2-btn r8-open-library${used < TECHNIQUE_ACTIVE_CAP_V1 ? ' is-primary' : ''}`} type="button" data-testid="r8-browse-techniques" onClick={openCollection}>{readyCount > 0 ? `Browse techniques · ${readyCount} ready` : 'Browse techniques'}</button>
  </div>;
  const guideArt = nextForCourt[0]?.id ?? equippedIds[0] ?? 'flat_drive';
  const fieldGuide=noirDeck && <div className="r8-guide"><ol className="cn-guide-steps">
    <li data-step="unlock"><span className="cn-guide-art"><TechniqueCourt id={guideArt}/><Lock size={18} aria-hidden="true"/></span><strong>Unlock</strong><small>Play 1 Live set and raise the ranks it asks for</small></li>
    <li data-step="learn"><span className="cn-guide-art"><TechniqueCourt id={guideArt}/><BookOpenCheck size={18} aria-hidden="true"/></span><strong>Learn free</strong><small>It stays yours for good</small></li>
    <li data-step="equip"><span className="cn-guide-art"><TechniqueCourt id={guideArt}/><Sparkles size={18} aria-hidden="true"/></span><strong>Equip</strong><small>1 SP each, up to {TECHNIQUE_ACTIVE_CAP_V1}. Full refund between sets</small></li>
  </ol><p className="r8-foot">Only your own ranks count, not gear bonuses.</p>
  <div className="cn-guide-modes" role="group" aria-label="Auto versus Manual behavior">
    <div className="cn-guide-mode is-auto"><header><Zap size={14} aria-hidden="true"/><strong>Auto</strong></header><p>May play a technique when the ball fits.</p></div>
    <div className="cn-guide-mode is-manual"><header><Crosshair size={14} aria-hidden="true"/><strong>Manual</strong></header><p>You choose every shot. Techniques never override your input.</p></div>
  </div></div>;
  // Do not show the same gold investment button twice on the first screen.
  const spotlightOffersPoints = noirDeck && !radialConcept && spotlight.status === 'locked' && witness && pointsEntry &&
    free > 0 && !locked && spotlight.requirements.some(([axis, rank]) => permanentRank(rpg, axis) < rank);
  const statusStrip = noirDeck && <div className="cn-talent-status-bar" data-testid="cn-talent-status-bar">
    <div className="cn-talent-status-head">
      <span className="cn-talent-slots-label">On court {used}/{TECHNIQUE_ACTIVE_CAP_V1} <em className="cn-talent-xp-tag">{rpg.xp} XP</em></span>
      {free > 0 && pointsEntry && !locked && !spotlightOffersPoints ? (
        <button type="button" className="cn-talent-sp-pill is-ready is-action" data-testid="cn-talent-sp-pill" onClick={event => openAttributesSheet(event.currentTarget)}>
          <strong>Spend {free} SP</strong> ›
        </button>
      ) : (
        <span className={`cn-talent-sp-pill${free > 0 ? ' is-ready' : ''}`} data-testid="cn-talent-sp-pill" role="status">
          <strong>{free}</strong> SP free
        </span>
      )}
    </div>
    {!radialTest&&<div className="cn-talent-slot-pills" role="group" aria-label={`Equipped techniques: ${used} of ${TECHNIQUE_ACTIVE_CAP_V1}`}>
      {Array.from({ length: TECHNIQUE_ACTIVE_CAP_V1 }, (_, idx) => {
        const id = equippedIds[idx];
        if (!id) {
          return <button key={idx} type="button" className="cn-talent-slot is-empty" aria-label={`Open slot ${idx + 1}: browse techniques`} onClick={openCollection}>
            <Plus size={11} aria-hidden="true" /><span>{idx+1} · Open</span>
          </button>;
        }
        const info = byId.get(id)!;
        return <button key={id} type="button" className={`cn-talent-slot is-filled is-${info.family}`} onClick={event => selectTreeNode(id, event.detail === 0)}>
          <AxisIcon axis={info.family} size={11} /><span>{info.copy.name}</span>
        </button>;
      })}
    </div>}
  </div>;
  const loadout = (
    <div className="am9-loadout-dock" data-testid="am9-loadout-dock">
      <div className="am9-loadout-dock-meta" role="status">
        <span className="am9-dock-label">{t('Equipped', 'Оснащены')}</span>
        <strong className="x2-num">
          {used}/{TECHNIQUE_ACTIVE_CAP_V1}
        </strong>
        <span className="sr-only">{equippedNames.join(' + ') || t('None', 'нет')}</span>
      </div>
      <div className="am9-slot-pills">
        {Array.from({ length: TECHNIQUE_ACTIVE_CAP_V1 }, (_, idx) => {
          const id = equippedIds[idx];
          if (!id) {
            return (
              <span key={idx} className="am9-loadout-slot is-empty">
                {t('Open slot', 'Свободно')}
              </span>
            );
          }
          const info = byId.get(id)!;
          return (
            <button
              key={id}
              type="button"
              className={`am9-loadout-slot is-filled is-${info.family}`}
              onClick={event => selectTreeNode(id,event.detail === 0)}
            >
              <AxisIcon axis={info.family} size={11} />
              <span>{info.copy.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const constellation = (
    <div className="am9-constellation" data-testid="am9-talent-constellation" aria-label={t('Interactive skill tree map', 'Интерактивная карта приёмов')}>
        {/* Row 1: 4 Permanent Element Roots */}
        <div className={`am9-tree-row am9-roots-row${visualPilot && showcase ? ' am9-pv-athlete-stage' : ''}`}>
          {visualPilot && showcase && <div className="am9-pv-athlete-art" aria-hidden="true">{showcase}</div>}
          {ROOT_PILLARS.map(pillar => {
            const rank = permanentRank(rpg, pillar.axis);
            const totalStat = (pillar.axis === 'endurance' ? 0 : (baseAxes?.[pillar.axis] ?? 0)) + rank;
            const active = selectedParents.has(pillar.axis) || branchFilter === pillar.axis;
            return (
              <button
                key={pillar.axis}
                type="button"
                className={`am9-root-node is-${pillar.axis}${active ? ' is-lit' : ''}${rank > 0 ? ' has-rank' : ''}`}
                data-testid={`am9-root-${pillar.axis}`}
                aria-pressed={branchFilter === pillar.axis}
                onClick={event => {
                  if (!courtScenes) { setBranchFilter(branchFilter === pillar.axis ? 'all' : pillar.axis); return; }
                  setBranchFilter(pillar.axis);
                  bringTool(event.currentTarget.closest('.am9-tree-shell')?.querySelector('[data-testid="ad-talent-all-list"]'));
                }}
              >
                <span className="am9-root-icon">
                  <AxisIcon axis={pillar.axis} size={14} />
                </span>
                <span className="am9-root-name">{noirDeck ? STAT_NAMES[pillar.axis][0] : ru ? pillar.ru : pillar.en}</span>
                <strong className="am9-root-rank x2-num">{!courtScenes && t('R', 'Р')}{noirDeck && baseAxes ? totalStat : rank}</strong>
                {noirDeck && <small className="am9-root-perm" data-testid={`am9-root-perm-${pillar.axis}`}>
                  <span>Rank {rank}</span>
                  <span className="cn-rank-pips" aria-hidden="true">{Array.from({ length: Math.max(3, rank) }, (_, i) => (
                    <Star key={i} size={7} fill={i < rank ? 'currentColor' : 'none'} strokeWidth={2.2} data-filled={i < rank || undefined} />
                  ))}</span>
                </small>}
              </button>
            );
          })}
        </div>

        {/* SVG Branch Connectors: Roots -> Core Row */}
        <svg className="am9-connectors" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">
          {CORE_NODES.map(node => {
            const info = byId.get(node.id)!;
            const px = PILLAR_X[node.parents[0]!];
            const lit = selectedId === node.id || info.equipped || info.status === 'ready-to-learn' || info.status === 'ready-to-equip';
            return (
              <line
                key={node.id}
                x1={px}
                y1={0}
                x2={node.x}
                y2={22}
                className={`am9-edge is-${info.family}${lit ? ' is-lit' : ''}${!info.admitted ? ' is-planned' : ''}`}
              />
            );
          })}
        </svg>

        {/* Row 2: 4 Core Single-Axis Technique Nodes */}
        <div className="am9-tree-row am9-core-row">
          {CORE_NODES.map(node => {
            const info = byId.get(node.id)!;
            return (
              <button
                key={node.id}
                type="button"
                className={`am9-map-node is-${info.family} is-${info.status}${selectedId === node.id ? ' is-selected' : ''}`}
                data-testid={`am9-map-node-${node.id}`}
                aria-pressed={selectedId === node.id}
                onClick={event => selectTreeNode(node.id,event.detail === 0)}
              >
                <span className="am9-map-orb">
                  {info.equipped ? (
                    <Check size={14} aria-hidden="true" />
                  ) : !info.admitted || info.status === 'locked' ? (
                    <Lock size={13} aria-hidden="true" />
                  ) : info.known ? (
                    <BookOpenCheck size={14} aria-hidden="true" />
                  ) : (
                    <AxisIcon axis={info.family} size={14} />
                  )}
                </span>
                <span className="am9-map-name">{info.copy.name}</span>
                <span className="am9-map-meta x2-num">
                  {plainMeta(info) ?? (!info.admitted ? t('Planned', 'В плане') : info.tier > 0 ? `${t('T', 'У')}${info.tier}/3` : info.stats[0]?.split(' ').at(-1))}
                </span>
              </button>
            );
          })}
        </div>

        {/* SVG Cross-Branch Converging Connectors: Pillars -> Hybrid Mastery Row */}
        <svg className="am9-connectors is-hybrid" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
          {HYBRID_NODES.flatMap(node => {
            const info = byId.get(node.id)!;
            const lit = selectedId === node.id || info.equipped || info.status === 'ready-to-learn' || info.status === 'ready-to-equip';
            return node.parents.map(parent => (
              <path
                key={`${node.id}-${parent}`}
                d={`M ${PILLAR_X[parent]} 0 C ${PILLAR_X[parent]} 14, ${node.x} 14, ${node.x} 28`}
                fill="none"
                className={`am9-edge is-hybrid${lit ? ' is-lit' : ''}${!info.admitted ? ' is-planned' : ''}`}
              />
            ));
          })}
        </svg>

        {/* Row 3: 3 Cross-Branch Hybrid Mastery Nodes */}
        <div className="am9-tree-row am9-hybrid-row">
          {HYBRID_NODES.map(node => {
            const info = byId.get(node.id)!;
            return (
              <button
                key={node.id}
                type="button"
                className={`am9-map-node is-hybrid is-${info.status}${selectedId === node.id ? ' is-selected' : ''}`}
                data-testid={`am9-map-node-${node.id}`}
                aria-pressed={selectedId === node.id}
                onClick={event => selectTreeNode(node.id,event.detail === 0)}
              >
                <span className="am9-map-orb">
                  {info.equipped ? (
                    <Check size={14} aria-hidden="true" />
                  ) : !info.admitted || info.status === 'locked' ? (
                    <Lock size={13} aria-hidden="true" />
                  ) : info.known ? (
                    <BookOpenCheck size={14} aria-hidden="true" />
                  ) : (
                    <GitMerge size={14} aria-hidden="true" />
                  )}
                </span>
                <span className="am9-map-name">{info.copy.name}</span>
                <span className="am9-map-meta x2-num">
                  {plainMeta(info) ?? (!info.admitted ? t('Planned', 'В плане') : info.tier > 0 ? `${t('T', 'У')}${info.tier}/3` : t('2+2', '2+2'))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
  );

  const radialViews=Object.fromEntries(allNodes.map(n=>[n.id,{name:n.copy.name,status:n.status,tier:n.tier,admitted:n.admitted}])) as Record<TechniqueIdV1,RadialTechniqueView>;
  const radialRanks={power:permanentRank(rpg,'power'),agility:permanentRank(rpg,'agility'),control:permanentRank(rpg,'control'),endurance:permanentRank(rpg,'endurance')};

  return (
    <section
      className={`t3-live-choice am9-tree-shell${visualPilot ? ' am9-pv-tree pv-panel' : ''}`}
      aria-labelledby={heading}
      data-testid="ordinary-technique-tree-v1"
      data-noir-tree={noirDeck || undefined}
    >
      {!visualPilot && !sportingChoice && <small className="x2-small">{t('Techniques are Auto-only in this pilot. Manual shot choices stay yours.',
        'В этом тесте приёмы работают только в Авто. В ручном режиме удар выбираете вы.')}</small>}
      {/* 1. Wrap-safe Interactive Header + 3-Slot Active Loadout Dock */}
      <header className="am9-tree-head">
        <div className="am9-tree-title-row">
          <div className="am9-tree-title">
            <Sparkles size={15} aria-hidden="true" />
            <h3 id={heading}>{visualPilot ? t('Techniques', 'Приёмы') : t('Athlete technique tree', 'Дерево приёмов спортсмена')}</h3>
            {visualPilot && <small className="am9-pv-xp">{rpg.xp} XP</small>}
          </div>
          <span
            className={`am9-sp-chip${free > 0 ? ' is-ready' : ''}`}
            data-testid="rx-talent-sp-pill"
            role="status"
          >
            <strong>{free}</strong>
            <small>{t('SP free', 'ОЧК своб.')}</small>
          </span>
        </div>

        {!visualPilot && loadout}
      </header>

      {statusStrip}
      {radialTest ? <>
        <RadialTalentPreview ranks={radialRanks} techniques={radialViews} selected={selectedId} concept={radialConcept}
          onTechnique={selectTreeNode} onConcept={id=>{closeSheets();setRadialConcept(id);}}/>
        {!radialConcept&&spotlightCard}
      </> : <>
        {visualPilot && spotlightCard}
        {noirDeck
          ? <details className="cn-technique-paths" data-testid="cn-technique-paths">
              <summary data-testid="cn-technique-paths-open"><span><strong>Technique paths</strong><small>Permanent ranks &amp; unlocks</small></span><ChevronDown size={20} aria-hidden="true"/></summary>
              {constellation}
            </details>
          : constellation}
      </>}

      {locked && !lockedUntil && (
        <p className="am9-locked-note">
          {t('Techniques can be changed between sets when the career is ready.', 'Приёмы можно менять между сетами, когда карьера готова к следующей игре.')}
        </p>
      )}

      {courtScenes ? <div className={`cw-launch-row cw-tool-row${noirDeck ? ' cn-talent-tools' : ''}`}>
        <Tool id="cw-tool-loadout" label="Equipped" title="Equipped techniques" icon={BookOpenCheck} badge={`${used}/${TECHNIQUE_ACTIVE_CAP_V1}`} hint={`${used} of ${TECHNIQUE_ACTIVE_CAP_V1}`}>{noirDeck ? fieldKit : loadout}</Tool>
        <Tool id="cw-tool-all" label={noirDeck ? 'Moves' : 'All'} title="All techniques" icon={LayoutGrid} badge={noirDeck && readyCount > 0 ? `+${readyCount}` : undefined}>{noirDeck ? library : <>{filterStrip}<div className="cw-technique-list" data-testid="ad-talent-all-list">{others.map(info => renderNodeCard(info, false))}</div></>}</Tool>
        {noirDeck && pointsEntry}
        <Tool id="cw-tool-how" label="Guide" title={noirDeck?"Technique guide":"How techniques and points work"} icon={CircleHelp}>{noirDeck ? fieldGuide : rules}{courtNoir && <div className="cn-athlete-workshop">{moreTools}</div>}</Tool>
        {!courtNoir && moreTools}
      </div> : <>
      {visualPilot ? <>
        <details className="am9-pv-loadout pv-disclosure" data-testid="am9-pv-loadout-disclosure">
          <summary>{t('Equipped', 'Оснащены')} · {used}/{TECHNIQUE_ACTIVE_CAP_V1}</summary>
          {loadout}
        </details>
        {nodeDrawer}
      </> : rpg.athleteDevelopmentV1 === 3 ? <>
        {spotlightCard}
        {nodeDrawer}
      </> : <>
        {filterStrip}
        <TalentBranchRail label={t('Ordinary Live techniques', 'Приёмы для обычного Live')}>
          {allNodes.map(info => renderNodeCard(info, false))}
        </TalentBranchRail>
      </>}

      {/* 4. Concise Contextual Disclosure (replaces permanent text wall while preserving exact rules) */}
      <details className="rx-train-details am9-tree-rules">
        <summary>{t('How techniques & refundable points work', 'Как работают приёмы и возвратные очки')}</summary>
        {rules}
      </details>
      </>}
    </section>
  );
}
