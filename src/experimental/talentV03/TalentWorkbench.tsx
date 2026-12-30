import { playerWords } from '../careerWorld/plainWords';
import { staminaCareerBenefit } from '../waveX2/staminaCareerCopy';
import { ArrowDown, Check, Droplets, Flame, GitMerge, Lock, Mountain, RotateCcw, Sparkles, Target, Wind } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { angleAccess, axes, type RpgState, type TechniqueId } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';
import {
  allocatePreviewNode,
  buildIdentityOf,
  duetPointGuidanceOf,
  evaluateNode,
  freshTalentBuildV1,
  kitBonusOf,
  parseTalentBuildState,
  previewFitsCareer,
  readPreviewSnapshot,
  talentScope,
  storageKeyForTalentPreview,
  loadoutSummaryOf,
  permanentAxesOf,
  respecTalentBetweenMatches,
  saveIsolatedTalentPreview,
  talentBudgetOf,
  togglePreviewLoadout,
  type TalentBuildStateV1,
} from './planner';
import {
  FAMILY_SPECS,
  TALENT_GRAPH_V1,
  familySpecOf,
  findTalentNode,
  type FamilyId,
  type TalentNodeDef,
  type TalentTabId,
} from './schema';
import { closestMasteryRoute, masteryRouteOf } from './masteryPath';
import type { FlatDrivePilotView } from './FlatDrivePilotChoice';
import { LiveTechniqueChoice } from './LiveTechniqueChoice';
import { WaveX3AthleteHero } from '../waveX3/WaveX3AthleteHero';
import { OrdinaryTechniqueTree } from './OrdinaryTechniqueTree';
import { closedUntil } from './closedUntil';
import { LiveSpecializations, type SpecializationFluency } from './LiveSpecializations';
import './talentV03.css';

const TABS: readonly TalentTabId[] = ['control', 'power', 'agility', 'endurance', 'hybrid'];

function FamilyIcon({ id, size = 16 }: { id: TalentTabId; size?: number }) {
  if (id === 'power') return <Flame size={size} aria-hidden="true" />;
  if (id === 'agility') return <Wind size={size} aria-hidden="true" />;
  if (id === 'control') return <Droplets size={size} aria-hidden="true" />;
  if (id === 'endurance') return <Mountain size={size} aria-hidden="true" />;
  return <GitMerge size={size} aria-hidden="true" />;
}

export interface TalentWorkbenchProps {
  rpg: RpgState;
  delta: DeltaState;
  disabled: boolean;
  ru: boolean;
  staminaCareer?: boolean;
  integratedRpg?: boolean;
  /** Explicit isolated post-M5 profile from the career authority. */
  careerMastery?: boolean;
  /** Presence begins only after Crown Mastery; values come from settled career proofs. */
  specializationFluency?: SpecializationFluency;
  onApplySpecialization?: (technique: TechniqueId) => void;
  /** Namespace for isolated preview-only localStorage persistence (never touches IndexedDB saves). */
  storageNamespace?: string;
  /** Optional controlled initial preview build (for tests/fixtures). */
  initialPlan?: TalentBuildStateV1;
  act: (action: CandidateAction) => void;
  onTrainAxis?: (axis: FamilyId, keyboard: boolean) => void;
  postCapWaterTraining?: boolean;
  flatDrivePilot?: FlatDrivePilotView;
  ordinaryTechniquePilot?: { locked: boolean; sportingChoice?:boolean };
  onOpenPartners?: () => void;
  /** Return only from an explicit earned Control plan; no match start. */
  pointPlanReturn?: { rival: string; open: (keyboard: boolean) => void };
  ordinaryTechniqueReturn?: { rival: string; open: (keyboard: boolean) => void };
}

export function TalentWorkbench(props: TalentWorkbenchProps) {
  const scope = talentScope(props.storageNamespace ?? 'talent-v03-preview', props.delta);
  return <CareerWorkbench key={scope} {...props} storageNamespace={scope} />;
}

function CareerWorkbench({
  rpg,
  delta,
  disabled,
  ru,
  storageNamespace = 'talent-v03-preview',
  initialPlan,
  act,
  onTrainAxis,
  postCapWaterTraining,
  flatDrivePilot,
  ordinaryTechniquePilot,
  onOpenPartners,
  pointPlanReturn,
  ordinaryTechniqueReturn,
  staminaCareer = false,
  integratedRpg = false,
  careerMastery = false,
  specializationFluency,
  onApplySpecialization,
}: TalentWorkbenchProps) {
  const uid = useId();
  const t = playerWords((en, local) => (ru ? local : en), ru);
  const pick = (text: { readonly en: string; readonly ru: string }) => (ru ? text.ru : text.en);

  const [snapshot, setSnapshot] = useState(() => initialPlan ? undefined : readPreviewSnapshot(storageNamespace));
  const [draft, setDraft] = useState(() => initialPlan ?? parseTalentBuildState(snapshot).state);
  const [conflict, setConflict] = useState(false);
  const loaded = parseTalentBuildState(snapshot);
  const futureLocked = loaded.status === 'unknown_future_version';
  const invalid = loaded.status === 'invalid' || !previewFitsCareer(draft, rpg, delta);
  const previewLocked = futureLocked || invalid || conflict;
  const plan = previewLocked ? freshTalentBuildV1() : draft;
  const [activeTab, setActiveTab] = useState<TalentTabId>('control');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('water_soft_angle');

  useEffect(() => {
    if (snapshot === undefined) return;
    function checkStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== storageKeyForTalentPreview(storageNamespace)) return;
      if (readPreviewSnapshot(storageNamespace) !== snapshot) setConflict(true);
    }
    window.addEventListener('storage', checkStorage);
    return () => window.removeEventListener('storage', checkStorage);
  }, [snapshot, storageNamespace]);

  function setPlan(change: (prev: TalentBuildStateV1) => TalentBuildStateV1) {
    if (previewLocked || disabled || delta.draft) return;
    const next = change(plan);
    if (next === plan || !previewFitsCareer(next, rpg, delta)) return;
    if (snapshot !== undefined) {
      if (!saveIsolatedTalentPreview(storageNamespace, next, snapshot)) {
        setConflict(true);
        return;
      }
      setSnapshot(JSON.stringify(next));
    }
    setDraft(next);
  }

  const inMatch = Boolean(delta.draft);
  const wait = disabled || inMatch;
  const liveChoice = careerMastery && staminaCareer && integratedRpg;
  const techniqueTree = liveChoice && rpg.techniqueProfileV1 === 'ordinary-techniques-v1' ? ordinaryTechniquePilot : undefined;
  const perm = permanentAxesOf(rpg, delta);
  const kit = kitBonusOf(delta);
  const budget = talentBudgetOf(rpg, plan, TALENT_GRAPH_V1);
  const loadout = loadoutSummaryOf(rpg, plan, TALENT_GRAPH_V1);
  const identity = buildIdentityOf(rpg, plan, TALENT_GRAPH_V1);
  const duet = duetPointGuidanceOf(rpg, delta);

  const tabNodes = TALENT_GRAPH_V1.nodes.filter(n => n.family === activeTab);
  const selectedNode: TalentNodeDef =
    findTalentNode(selectedNodeId, TALENT_GRAPH_V1) ?? tabNodes[0] ?? TALENT_GRAPH_V1.nodes[0]!;
  const selectedEval = evaluateNode(selectedNode, rpg, delta, plan, TALENT_GRAPH_V1);
  const route = masteryRouteOf(selectedNode, rpg, delta, plan, TALENT_GRAPH_V1);
  const closest = closestMasteryRoute(rpg, delta, plan, TALENT_GRAPH_V1);
  const liveDetail = useRef<HTMLDivElement>(null);
  const pendingNodeFocus = useRef<string | undefined>(undefined);
  const [previewReturnId, setPreviewReturnId] = useState<string>();
  const previousPreview = previewReturnId && findTalentNode(previewReturnId, TALENT_GRAPH_V1);
  function focusInspector() {
    const detail = liveDetail.current;
    detail?.focus({preventScroll: true});
    detail?.scrollIntoView({block: 'start', behavior: 'instant'});
  }
  useLayoutEffect(() => {
    if (pendingNodeFocus.current !== selectedNode.id) return;
    pendingNodeFocus.current = undefined;
    focusInspector();
  }, [selectedNode.id]);

  function reviewSoftAngle() {
    if (selectedNode.liveBinding === 'soft_angle') { focusInspector(); return; }
    setPreviewReturnId(selectedNode.id);
    pendingNodeFocus.current = 'water_soft_angle';
    focusNode('water_soft_angle');
  }

  function returnToPreview(id: string) {
    pendingNodeFocus.current = id;
    setPreviewReturnId(undefined);
    focusNode(id);
  }

  const tabAccent = activeTab === 'hybrid' ? '#dbfa53' : familySpecOf(activeTab, TALENT_GRAPH_V1).accent;
  const selectedAccent =
    selectedNode.family === 'hybrid' ? '#dbfa53' : familySpecOf(selectedNode.family, TALENT_GRAPH_V1).accent;

  function focusNode(nodeId: string) {
    const node = findTalentNode(nodeId, TALENT_GRAPH_V1);
    if (!node) return;
    setActiveTab(node.family);
    setSelectedNodeId(node.id);
  }

  function selectTab(next: TalentTabId) {
    setActiveTab(next);
    const first = TALENT_GRAPH_V1.nodes.find(n => n.family === next);
    if (first && selectedNode.family !== next) setSelectedNodeId(first.id);
  }

  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    else return;
    e.preventDefault();
    const target = TABS[nextIdx]!;
    selectTab(target);
    document.getElementById(`${uid}-tab-${target}`)?.focus();
  }

  function statusBadgeLabel(ev: ReturnType<typeof evaluateNode>) {
    if (ev.node.liveBinding === 'soft_angle') {
      if (ev.equipped) return { text: t('On Court', 'На корте'), cls: 'is-status-equipped' };
      if (ev.learned) return { text: t('Learned', 'Изучен'), cls: 'is-status-learned' };
      if (ev.state === 'ready') return { text: t('Ready · Free', 'Готов · Бесплатно'), cls: 'is-status-ready' };
      return { text: t('Locked', 'Закрыт'), cls: 'is-status-locked' };
    }
    if (ev.equipped) return { text: t('Equipped', 'В слоте'), cls: 'is-status-equipped' };
    if (ev.allocated) return { text: ev.learned ? t('Learned', 'Изучен') : t('Unlocked', 'Открыт'), cls: 'is-status-learned' };
    if (ev.state === 'learned_inactive') return { text: t('Known · Off', 'Изучен · Сброшен'), cls: 'is-status-learned' };
    if (ev.state === 'ready') return { text: t('Ready', 'Доступен'), cls: 'is-status-ready' };
    return { text: t('Locked', 'Закрыт'), cls: 'is-status-locked' };
  }

  const canRespec = !wait && !previewLocked && (plan.allocatedIds.length > 0 || plan.equippedIds.length > 0);
  const liveTechnique = !angleAccess(rpg) ? 'locked' : loadout.liveSoftAngleActive ? 'equipped' : rpg.learnedAngle ? 'learned' : 'ready';
  const liveTechniqueText = {
    equipped: t('Equipped', 'Оснащён'),
    learned: t('Learned · not equipped', 'Изучен · не оснащён'),
    ready: t('Ready to learn for free', 'Можно изучить бесплатно'),
    locked: t('Locked', 'Закрыт'),
  }[liveTechnique];


  return (
    <section
      className="t3-wrap"
      data-testid="v03-talent-workbench"
      data-schema-version={TALENT_GRAPH_V1.version}
      aria-label={t('V0.3 Talent & Specialization Workbench', 'Мастерская талантов и специализаций V0.3')}
    >
      {liveChoice && ordinaryTechniqueReturn && !wait && !inMatch &&
        <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="wx-technique-return"
          onClick={event => ordinaryTechniqueReturn.open(event.detail === 0)}>
          {t(`Back to Live preparation vs ${ordinaryTechniqueReturn.rival}`,
            `К подготовке на корте: ${ordinaryTechniqueReturn.rival}`)}
        </button>}
      {liveChoice && !techniqueTree && specializationFluency && onApplySpecialization && <LiveSpecializations rpg={rpg} ru={ru}
        fluency={specializationFluency} onApply={onApplySpecialization}
        disabled={wait || Boolean(delta.tour?.active || delta.trialPartner || delta.sportResearch)} />}
      {techniqueTree ? <OrdinaryTechniqueTree sportingChoice={techniqueTree.sportingChoice} rpg={rpg} baseAxes={delta.athlete.axes} ru={ru} locked={techniqueTree.locked || wait} lockedUntil={closedUntil(delta)} act={act}
        showcase={<WaveX3AthleteHero equipped={delta.archive?.equipped} testId="am9-pv-technique-athlete" />} /> :
      liveChoice ? <LiveTechniqueChoice rpg={rpg} delta={delta} ru={ru} frozen={inMatch}
        disabled={disabled || Boolean(delta.tour?.active || delta.trialPartner || delta.sportResearch)} act={act} postCapWaterTraining={postCapWaterTraining}
        flatDrivePilot={flatDrivePilot} /> :
      <div className="t3-club-live" data-live-technique={liveTechnique}>
        <Target size={20} aria-hidden="true" />
        <div>
          <span>{t('Live technique', 'Игровой приём')}</span>
          <strong>{t('Soft Angle', 'Мягкий угол')}</strong>
        </div>
        <b>{liveTechniqueText}</b>
        <button type="button" className="t3-club-review" onClick={reviewSoftAngle}>
          {t('Review technique','К приёму')}
        </button>
      </div>}
      {/* In the integrated career the Live chooser above is the whole playable choice. The V0.3 concept
          graph stays available, folded and labelled, so its preview numbers are not read as match ranks. */}
      <PreviewFold fold={liveChoice} t={t}>
      {/* 1. Compact Header & Separate Budgets */}
      <header className="t3-head">
        <div className="t3-head-row">
          <span className="t3-identity" data-testid="t3-build-identity" data-kind={identity.kind}>
            <Sparkles size={13} aria-hidden="true" />
            {pick(identity.label)}
          </span>
          <span className="t3-level">
            {t('Athlete Lv.', 'Ур. атлета ')}
            {budget.liveLevel} · {t('Preview', 'Превью')}: {plan.learnedIds.length}
          </span>
        </div>

        {closest && <button type="button" className="t3-link-btn" style={{ minHeight: 44 }} data-testid="t3-closest-route"
          onClick={() => focusNode(closest.node.id)}>
          {closest.engineGate === 'live' ? t('Closest unlock', 'Ближайший узел') : t('Closest preview unlock', 'Ближайший узел превью')}: {pick(closest.node.name)}
          {closest.totalRankMissing > 0 ? ` · ${t('ranks needed', 'нужно рангов')} ${closest.totalRankMissing}` : ` · ${t('ranks met', 'ранги набраны')}`}
          {closest.liveSetsMissing > 0 && ` · ${t('finish 1 career set', 'завершите 1 сет карьеры')}`}
          {inMatch && ` · ${t('changes after the set', 'изменения после сета')}`}
        </button>}

        <div className="t3-budgets">
          <div className="t3-budget-pill is-live" data-testid="t3-live-sp">
            <small>{t('Live SP · Current rule', 'Живые очки · Сейчас')}</small>
            <strong>
              {budget.liveFreeSp} / {budget.liveLevel} {t('free', 'своб.')}
            </strong>
          </div>
          <div className="t3-budget-pill is-preview" data-testid="t3-preview-tp">
            <small>{t('Talent Budget · V0.3 Preview', 'Бюджет талантов · Превью V0.3')}</small>
            <strong>
              {budget.freeTp} / {budget.earnedTp} {t('TP', 'ОТ')}
            </strong>
          </div>
        </div>

        <div className="t3-xp-bar">
          {budget.nextLevelXp !== undefined ? (
            <>
              <progress
                aria-label={t('Athlete XP toward next talent point', 'XP атлета до следующего очка')}
                value={budget.currentXp}
                max={budget.nextLevelXp}
              />
              <small>
                {t('Athlete XP', 'XP атлета')} {budget.currentXp}/{budget.nextLevelXp} ·{' '}
                {t('Matches earn +12 win / +10 loss', 'За сет +12 победа / +10 поражение')}
              </small>
            </>
          ) : (
            <small>
              {t(
                'All 8 current level points earned. Talent points are preview only.',
                'Все 8 текущих очков получены. Очки талантов только для превью.',
              )}
            </small>
          )}
        </div>

        {(invalid || conflict) && (
          <div className="t3-hold-banner" role="status" data-testid="t3-invalid-hold">
            {conflict ? t('Preview changed or could not be saved. Reopen to refresh.', 'Превью изменено или не сохранено. Откройте заново.')
              : t('Preview does not match current progress. Stored plan kept, not applied.', 'Превью не соответствует прогрессу. План сохранён, но не применён.')}
          </div>
        )}
        {snapshot === undefined && !initialPlan && <small>{t('Preview only for this session.', 'Превью только на этот сеанс.')}</small>}
        {futureLocked && (
          <div className="t3-hold-banner" role="status" data-testid="t3-future-hold">
            {t(
              `Preview state uses newer schema v${loaded.version}; held read-only to prevent data loss.`,
              `Сохранение превью использует более новую схему v${loaded.version}; открыто только для чтения.`,
            )}
          </div>
        )}
      </header>

      {/* 2. Active Match Loadout Bar (Limited 3-Slot Cap) */}
      <div className="t3-loadout" data-testid="t3-loadout-bar" data-used={loadout.usedSlots} data-cap={loadout.cap}>
        <div className="t3-loadout-head">
          <strong>{liveChoice ? t('Preview layout', 'Слоты превью') : t('Active Loadout', 'Активный набор')}</strong>
          <span>
            {loadout.usedSlots}/{loadout.cap} {t('slots', 'слотов')} ·{' '}
            {liveChoice ? t('separate from Live equipment', 'отдельно от оснащения Live')
              : loadout.liveSoftAngleActive ? t('1 live on court', '1 работает на корте') : t('0 live on court', '0 на корте')}
          </span>
        </div>

        <div className="t3-slots">
          {[0, 1, 2].map(slotIdx => {
            if (slotIdx === 0 && loadout.liveSoftAngleActive) {
              return (
                <button
                  key="live"
                  type="button"
                  className="t3-slot is-live-on"
                  data-testid="t3-slot-live"
                  onClick={() => focusNode('water_soft_angle')}
                >
                  <span className="t3-slot-tag">{liveChoice ? t('LIVE REFERENCE', 'ССЫЛКА НА LIVE') : t('LIVE · COURT', 'РАБОТАЕТ · КОРТ')}</span>
                  <span className="t3-slot-name">{t('Soft Angle', 'Мягкий угол')}</span>
                </button>
              );
            }
            const previewIdx = loadout.liveSoftAngleActive ? slotIdx - 1 : slotIdx;
            const equippedId = loadout.previewEquippedIds[previewIdx];
            const node = equippedId ? findTalentNode(equippedId, TALENT_GRAPH_V1) : undefined;
            if (!node && slotIdx === 0 && !loadout.liveSoftAngleActive) {
              return (
                <button
                  key="live-empty"
                  type="button"
                  className="t3-slot is-empty"
                  data-testid="t3-slot-live"
                  onClick={() => focusNode('water_soft_angle')}
                >
                  <span className="t3-slot-tag">{liveChoice ? t('LIVE REFERENCE', 'ССЫЛКА НА LIVE') : t('LIVE SLOT', 'ЖИВОЙ СЛОТ')}</span>
                  <span className="t3-slot-name">{t('Soft Angle off', 'Мягкий угол снят')}</span>
                </button>
              );
            }
            return (
              <button
                key={slotIdx}
                type="button"
                className={`t3-slot ${node ? 'is-preview-on' : 'is-empty'}`}
                data-testid={`t3-slot-preview-${slotIdx}`}
                onClick={() => (node ? focusNode(node.id) : selectTab('hybrid'))}
              >
                <span className="t3-slot-tag">
                  {node ? t('PREVIEW ONLY', 'ТОЛЬКО ПРЕВЬЮ') : t('PREVIEW SLOT', 'СЛОТ ПРЕВЬЮ')}
                </span>
                <span className="t3-slot-name">{node ? pick(node.name) : t('Empty slot', 'Свободно')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Four Specialization Families + Hybrid Tablist */}
      <div
        className="t3-tablist"
        role="tablist"
        aria-label={t('Four specialization families and hybrids', 'Четыре школы специализации и гибриды')}
      >
        {TABS.map((tabId, idx) => {
          const isHybrid = tabId === 'hybrid';
          const spec = isHybrid ? undefined : familySpecOf(tabId, TALENT_GRAPH_V1);
          const accent = spec?.accent ?? '#dbfa53';
          const nodesInTab = TALENT_GRAPH_V1.nodes.filter(n => n.family === tabId);
          const unlockedCount = nodesInTab.filter(n =>
            n.liveBinding === 'soft_angle' ? rpg.learnedAngle : plan.allocatedIds.includes(n.id),
          ).length;

          return (
            <button
              key={tabId}
              id={`${uid}-tab-${tabId}`}
              type="button"
              role="tab"
              className="t3-tab"
              style={{ '--t3-accent': accent } as React.CSSProperties}
              aria-selected={activeTab === tabId}
              tabIndex={activeTab === tabId ? 0 : -1}
              data-testid={`t3-tab-${tabId}`}
              onClick={() => selectTab(tabId)}
              onKeyDown={e => onTabKeyDown(e, idx)}
            >
              <span style={{ color: accent }}>
                <FamilyIcon id={tabId} size={15} />
              </span>
              <span>{spec ? pick(spec.element) : t('Hybrid', 'Гибрид')}</span>
              <span className="t3-tab-rank">{spec ? perm[spec.id] : `${unlockedCount}/${nodesInTab.length}`}</span>
              <span className="t3-pips" aria-hidden="true">
                {nodesInTab.map(n => {
                  const filled = n.liveBinding === 'soft_angle' ? rpg.learnedAngle : plan.allocatedIds.includes(n.id);
                  return <span key={n.id} className={`t3-pip ${filled ? 'is-filled' : ''}`} />;
                })}
              </span>
            </button>
          );
        })}
      </div>

      {/* 4. Family Live Court Role & Visual Unlock Path */}
      <div
        role="tabpanel"
        aria-labelledby={`${uid}-tab-${activeTab}`}
        style={{ '--t3-accent': tabAccent } as React.CSSProperties}
      >
        <div className="t3-family-banner" data-testid="t3-family-banner">
          {activeTab === 'hybrid' ? (
            <>
              <strong>{t('Cross-School Hybrids', 'Межшкольные гибриды')}</strong>
              <span>{t('No rigid classes (D19/D31)', 'Без жёстких классов (D19/D31)')}</span>
              <p>
                {t(
                  'Combine permanent ranks and foundation nodes across two families to test hybrid techniques.',
                  'Сочетайте постоянные ранги и базовые узлы двух школ для гибридных приёмов.',
                )}
              </p>
            </>
          ) : (
            (() => {
              const spec = familySpecOf(activeTab, TALENT_GRAPH_V1);
              const kitVal = kit[activeTab];
              return (
                <>
                  <strong>
                    {pick(spec.element)} · {pick(spec.axisName)}
                  </strong>
                  <span>
                    {t('Permanent', 'Постоянно')} {perm[activeTab]}
                    {kitVal > 0 ? ` (+${Number(kitVal.toFixed(2))} ${t('kit excl.', 'экип. не учт.')})` : ''}
                  </span>
                  <p>{staminaCareer && activeTab === 'endurance' ? staminaCareerBenefit(t) : pick(spec.liveCourtRole)}</p>
                </>
              );
            })()
          )}
        </div>

        <div className="t3-tree" data-testid={`t3-tree-${activeTab}`}>
          {tabNodes.map((node, index) => {
            const ev = evaluateNode(node, rpg, delta, plan, TALENT_GRAPH_V1);
            const badge = statusBadgeLabel(ev);
            const isSelected = selectedNode.id === node.id;
            const prevLit =
              index > 0 &&
              activeTab !== 'hybrid' &&
              (tabNodes[index - 1]!.liveBinding === 'soft_angle'
                ? rpg.learnedAngle
                : plan.allocatedIds.includes(tabNodes[index - 1]!.id));

            return (
              <div key={node.id}>
                {index > 0 && activeTab !== 'hybrid' && (
                  <div className={`t3-connector ${prevLit ? 'is-lit' : ''}`} aria-hidden="true">
                    <ArrowDown size={14} />
                  </div>
                )}
                {index > 0 && activeTab === 'hybrid' && <div style={{ height: 8 }} aria-hidden="true" />}

                <button
                  type="button"
                  className={[
                    't3-node',
                    node.effectKind === 'live_working' ? 'is-live' : 'is-concept',
                    isSelected ? 'is-selected' : '',
                    ev.equipped ? 'is-equipped' : '',
                    ev.state === 'locked' ? 'is-locked' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-pressed={isSelected}
                  data-testid={`t3-node-${node.id}`}
                  data-effect-kind={node.effectKind}
                  data-node-state={ev.state}
                  onClick={() => setSelectedNodeId(node.id)}
                >
                  <div className="t3-node-top">
                    <span className="t3-node-title">
                      <span className="t3-tier">T{node.tier}</span>
                      {pick(node.name)}
                    </span>
                    <span className="t3-badges">
                      <span className={`t3-badge ${node.effectKind === 'live_working' ? 'is-live' : 'is-concept'}`}>
                        {node.effectKind === 'live_working' ? t('Live', 'Работает') : t('Concept', 'Концепт')}
                      </span>
                      <span className={`t3-badge ${badge.cls}`}>{badge.text}</span>
                    </span>
                  </div>

                  <p className="t3-node-desc">{pick(node.shortSummary)}</p>

                  <div className="t3-node-meta">
                    {ev.statChecks.map(c => {
                      const s = familySpecOf(c.axis, TALENT_GRAPH_V1);
                      return (
                        <span key={c.axis} className={c.met ? 't3-req-ok' : 't3-req-miss'}>
                          {pick(s.shortName)} {c.current}/{c.required} {c.met ? '✓' : ''}
                        </span>
                      );
                    })}
                    <span>
                      {node.liveBinding === 'soft_angle'
                        ? t('Free learn · 1 live SP to equip', 'Изучить 0 · оснастить 1 живое очко')
                        : `${node.talentPointCost} ${t('TP', 'ОТ')}${node.loadoutSlots ? ` · ${t('1 slot', '1 слот')}` : ''}`}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Selected Node Inspector & Action Card */}
      <div
        className="t3-detail"
        style={{ '--t3-accent': selectedAccent } as React.CSSProperties}
        data-testid="t3-node-inspector"
        ref={liveDetail}
        tabIndex={-1}
        aria-label={pick(selectedNode.name)}
        data-node-id={selectedNode.id}
        data-effect-kind={selectedNode.effectKind}
      >
        <div
          className={`t3-truth-strip ${selectedNode.effectKind === 'live_working' ? 'is-live' : 'is-concept'}`}
          data-testid="t3-truth-strip"
        >
          {selectedNode.effectKind === 'live_working'
            ? <> {t('LIVE WORKING ABILITY', 'РАБОЧАЯ СПОСОБНОСТЬ')} · {inMatch
              ? t('This prepared set keeps its saved technique.', 'Подготовленный сет сохраняет выбранный приём.')
              : liveTechnique === 'equipped'
                ? t('Equipped for new Live career sets. Quick is unchanged.', 'Оснащён для новых Live-сетов карьеры. Быстрый результат не меняется.')
                : t('Equip to use in new Live career sets. Quick is unchanged.', 'Оснастите для новых Live-сетов карьеры. Быстрый результат не меняется.')} </>
            : t(
                'CONCEPT PREVIEW — Interactive V0.3 UX prototype only. Zero effect on court physics, Endurance, or saves.',
                'КОНЦЕПТ-ПРЕВЬЮ — Интерактивный прототип UX V0.3. Не влияет на физику корта, Выносливость и сохранения.',
              )}
        </div>

        <h4>{pick(selectedNode.name)}</h4>
        {selectedNode.liveBinding === 'soft_angle' && previousPreview && <button type="button"
          className="t3-link-btn" data-testid="t3-return-preview"
          onClick={() => returnToPreview(previousPreview.id)}>
          {t('Back to preview', 'К превью')}: {pick(previousPreview.name)}
        </button>}
        <p>{pick(selectedNode.detailCopy)}</p>

        {/* Prerequisites checklist */}
        <div className="t3-reqs" data-testid="t3-prereq-list">
          {selectedNode.liveBinding === 'soft_angle' && (
            <div className="t3-req-row">
              <span className={selectedEval.liveSetsMet ? 't3-req-ok' : 't3-req-miss'}>
                {selectedEval.liveSetsMet ? <Check size={12} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}{' '}
                {t('Finished career sets', 'Завершённые сеты')}: {rpg.sets}/1
              </span>
            </div>
          )}

          {selectedEval.statChecks.map(c => {
            const spec = familySpecOf(c.axis, TALENT_GRAPH_V1);
            const kitExtra = kit[c.axis];
            return (
              <div key={c.axis} className="t3-req-row">
                <span className={c.met ? 't3-req-ok' : 't3-req-miss'}>
                  {c.met ? '✓ ' : '• '}
                  {t('Permanent', 'Постоянно')} {pick(spec.element)} / {pick(spec.axisName)}: {c.current}/{c.required}
                  {!c.met && kitExtra > 0
                    ? ` (${t(`kit +${Number(kitExtra.toFixed(2))} excluded`, `экип. +${Number(kitExtra.toFixed(2))} не считается`)})`
                    : ''}
                </span>
                {!c.met && onTrainAxis && (
                  <button
                    type="button"
                    className="t3-link-btn"
                    data-testid={`t3-train-${c.axis}`}
                    onClick={event => onTrainAxis(c.axis, event.detail === 0)}
                  >
                    {t(`Train ${spec.axisName.en}`, `Тренировать: ${spec.axisName.ru}`)}
                  </button>
                )}
              </div>
            );
          })}

          {selectedNode.requiresNodes.map(parentId => {
            const parent = findTalentNode(parentId, TALENT_GRAPH_V1);
            if (!parent) return null;
            const met = !selectedEval.missingParents.includes(parentId);
            return (
              <div key={parentId} className="t3-req-row">
                <span className={met ? 't3-req-ok' : 't3-req-miss'}>
                  {met ? '✓ ' : '• '}
                  {t('Path prerequisite', 'Узел пути')}: {pick(parent.name)}
                </span>
                {!met && (
                  <button
                    type="button"
                    className="t3-link-btn"
                    data-testid={`t3-jump-${parentId}`}
                    onClick={() => focusNode(parentId)}
                  >
                    {t('Inspect', 'Открыть')}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="t3-route" data-testid="t3-remaining-gate" data-engine-gate={route.engineGate}>
          {route.unlocked ? <p>{t('Route: already unlocked.', 'Маршрут: уже открыт.')}</p> : <p>
            {t('Route', 'Маршрут')}: {route.steps.map(n => pick(n.name)).join(' → ')}
            {route.totalRankMissing > 0
              ? ` · ${t('permanent ranks still needed', 'нужно постоянных рангов')}: ${route.totalRankMissing}`
              : ` · ${t('ranks met', 'ранги набраны')}`}
            {route.liveSetsMissing > 0 && ` · ${t('finish 1 career set', 'завершите 1 сет карьеры')}`}
            {route.talentPoints.need > 0 ? ` · ${t('preview points', 'очки превью')} ${route.talentPoints.free}/${route.talentPoints.need}` : ''}
          </p>}
          <p className="t3-route-gate">{route.engineGate === 'live'
            ? t('Live effect when learned, equipped and the shot qualifies.', 'Эффект в Live, если приём изучен, экипирован и подходит удару.')
            : route.engineGate === 'earth_hold'
              ? (staminaCareer
                ? t('This preview talent does not change ordinary Live stamina. Endurance rank does; this talent is not implemented on court.',
                  'Этот талант превью не меняет запас в обычных Live-сетах. На него влияет ранг Выносливости; сам талант на корте не реализован.')
                : t('Court effect: none. This preview talent is not implemented on court.', 'Эффекта на корте нет: этот талант превью не реализован.'))
              : t('Court effect: none yet. Needs a separately approved sporting version; earning ranks will not turn it on.', 'Эффект на корте: пока нет. Нужна отдельно утверждённая спортивная версия; ранги её не включат.')}</p>
        </div>
        {!wait && pointPlanReturn && selectedNode.liveBinding === 'soft_angle' && rpg.activeAngle &&
          <button type="button" className="t3-link-btn" style={{minHeight:44}} data-testid="point-plan-soft-angle-return"
            onClick={event => pointPlanReturn.open(event.detail === 0)}>
            {t(`Back to Live setup: ${pointPlanReturn.rival}`, `К подготовке Live: ${pointPlanReturn.rival}`)}
          </button>}

        {/* Interactive Action Buttons */}
        <div className="t3-actions">
          {selectedNode.liveBinding === 'soft_angle' ? liveChoice ? null : (
            <button
              type="button"
              className="t3-primary-btn"
              data-testid="t3-live-soft-angle-btn"
              disabled={wait || (!rpg.learnedAngle ? !angleAccess(rpg) : !rpg.activeAngle && budget.liveFreeSp === 0)}
              onClick={() => act({ type: rpg.learnedAngle ? 'toggle-angle' : 'learn-angle' })}
            >
              {rpg.activeAngle
                ? t('Unequip Soft Angle · return 1 live SP', 'Снять «Мягкий угол» · вернуть 1 живое очко')
                : rpg.learnedAngle
                  ? t('Equip Soft Angle · use 1 live SP', 'Оснастить «Мягкий угол» · занять 1 живое очко')
                  : t('Learn Soft Angle · Free (Live)', 'Изучить «Мягкий угол» · Бесплатно')}
            </button>
          ) : (
            <>
              {!selectedEval.allocated ? (
                <button
                  type="button"
                  className="t3-primary-btn"
                  data-testid="t3-preview-unlock-btn"
                  disabled={wait || previewLocked || !selectedEval.canActPrimary}
                  onClick={() => setPlan(prev => allocatePreviewNode(prev, selectedNode.id, rpg, delta, TALENT_GRAPH_V1))}
                >
                  {selectedEval.learned
                    ? t(`Re-activate (learned) · ${selectedNode.talentPointCost} TP`, `Активировать снова · ${selectedNode.talentPointCost} ОТ`)
                    : selectedNode.loadoutSlots > 0
                      ? t(`Learn & unlock preview · ${selectedNode.talentPointCost} TP`, `Изучить в превью · ${selectedNode.talentPointCost} ОТ`)
                      : t(`Unlock preview · ${selectedNode.talentPointCost} TP`, `Открыть в превью · ${selectedNode.talentPointCost} ОТ`)}
                </button>
              ) : selectedNode.loadoutSlots > 0 ? (
                <button
                  type="button"
                  className="t3-primary-btn"
                  data-testid="t3-preview-equip-btn"
                  disabled={wait || previewLocked || !selectedEval.canEquipToggle}
                  onClick={() => setPlan(prev => togglePreviewLoadout(prev, selectedNode.id, rpg, delta, TALENT_GRAPH_V1))}
                >
                  {selectedEval.equipped
                    ? t('Unequip preview (stays learned)', 'Снять из слота (остаётся изученным)')
                    : selectedEval.loadoutFull
                      ? t(`Loadout full (${loadout.usedSlots}/${loadout.cap})`, `Набор полон (${loadout.usedSlots}/${loadout.cap})`)
                      : t('Equip to preview loadout', 'Поставить в слот превью')}
                </button>
              ) : (
                <span className="t3-badge is-status-equipped" data-testid="t3-preview-unlocked-status">
                  {t('Active in V0.3 preview build', 'Активно в превью-билде V0.3')}
                </span>
              )}
            </>
          )}
        </div>

        {inMatch && (
          <p data-testid="t3-match-lock-note">
            {t('Finish or cancel the prepared match to change talents or loadout.', 'Завершите или отмените подготовленный матч, чтобы менять таланты и набор.')}
          </p>
        )}
        {!inMatch && selectedNode.effectKind === 'concept_preview' && !selectedEval.allocated && !selectedEval.budgetMet && (
          <p data-testid="t3-tp-short-note">
            {t(
              `Needs ${selectedNode.talentPointCost} preview Talent Point(s). Earn Athlete XP in matches or respec preview points between matches.`,
              `Нужно ${selectedNode.talentPointCost} ОТ. Получите XP атлета в матчах или сбросьте превью-очки между матчами.`,
            )}
          </p>
        )}
      </div>

      {/* 6. Between-Match Respecialization Candidate Control */}
      <div className="t3-respec" data-testid="t3-respec-box">
        <div className="t3-respec-row">
          <strong>{t('Between-match respec · Candidate option', 'Пересборка между матчами · Кандидат')}</strong>
          <button
            type="button"
            className="t3-link-btn"
            data-testid="t3-respec-btn"
            disabled={!canRespec}
            onClick={() => setPlan(prev => respecTalentBetweenMatches(prev, delta))}
          >
            <RotateCcw size={12} aria-hidden="true" />{' '}
            {inMatch
              ? t('Locked in match', 'Закрыто в матче')
              : t(`Respec preview (${budget.spentTp} TP)`, `Сбросить превью (${budget.spentTp} ОТ)`)}
          </button>
        </div>
        <small>
          {t(
            'Refunds preview Talent Points between matches while keeping once-learned techniques. Current live attribute points stay permanent until policy approval.',
            'Возвращает превью-очки талантов между матчами и сохраняет изученные приёмы. Текущие живые очки характеристик остаются постоянными до утверждения политики.',
          )}
        </small>
      </div>

      {/* 7. Preserved Live Attribute Allocation + Duet Progression Guidance */}
      <details className="t3-disclosure" data-testid="t3-live-allocation" open={budget.liveFreeSp > 0}>
        <summary>
          <span>
            {t('Current live points (preserved policy)', 'Текущие живые очки (действующее правило)')}
          </span>
          <span>
            {budget.liveFreeSp > 0
              ? t(`+${budget.liveFreeSp} free`, `+${budget.liveFreeSp} своб.`)
              : t('0 free', '0 своб.')}
          </span>
        </summary>
        <div className="t3-disclosure-body">
          {duet && (
            <div className="t3-duet-note" data-testid="t3-duet-guidance">
              {duet.free > 0 && (
                <p>
                  <b>{t('Permanent:', 'Навсегда:')}</b>{' '}
                  {integratedRpg ? t(
                    'An attribute point is permanent. Unequipping Soft Angle or Net Rush returns the point it was using.',
                    'Очко в характеристике остаётся навсегда. При снятии «Мягкого угла» или атаки у сетки занятое очко возвращается.',
                  ) : t(
                    'An attribute point is permanent. Unequipping Soft Angle returns the point it was using.',
                    'Очко в характеристике остаётся навсегда. При снятии «Мягкого угла» занятое очко возвращается.',
                  )}
                </p>
              )}
              {duet.lastPointBlocksAngle && (
                <p data-testid="t3-duet-last-point">
                  {t(
                    `Keep 1 point free for Soft Angle: once all ${duet.max} are placed it can never be equipped.`,
                    `Оставьте 1 очко для «Мягкого угла»: когда все ${duet.max} вложены, его уже не оснастить.`,
                  )}
                </p>
              )}
              {!duet.lastPointBlocksAngle && duet.angle === 'needs-point' && (
                <p>
                  {duet.level < duet.max
                    ? t('Soft Angle needs 1 free live point: keep your next point if you want it.', '«Мягкому углу» нужно 1 свободное очко: оставьте следующее, если хотите его.')
                    : t(`All ${duet.max} live points are placed, so Soft Angle cannot be equipped in this career.`, `Все ${duet.max} живых очков вложены, поэтому «Мягкий угол» не оснастить.`)}
                </p>
              )}
              {duet.nearCap && !duet.trialQueued && duet.untriedPartners.length > 0 && onOpenPartners && (
                <div className="t3-req-row">
                  <span>
                    {t(`No power needed: try ${duet.untriedPartners[0]} in a trial set.`, `Без прибавки силы: пробный сет с ${duet.untriedPartners[0]}.`)}
                  </span>
                  <button type="button" className="t3-link-btn" disabled={wait} onClick={onOpenPartners}>
                    {t('Partners', 'Напарники')}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="t3-live-axes">
            {axes.map(axis => {
              const spec = familySpecOf(axis, TALENT_GRAPH_V1);
              const kitVal = kit[axis];
              const rankText = perm[axis] + (kitVal ? ` +${Number(kitVal.toFixed(2))}` : '');
              const ready = !wait && budget.liveFreeSp > 0;
              return (
                <button
                  key={axis}
                  type="button"
                  style={{ '--t3-accent': spec.accent } as React.CSSProperties}
                  data-testid={`t3-allocate-${axis}`}
                  disabled={!ready}
                  onClick={() => act({ type: 'allocate', axis })}
                  aria-label={`${ready ? t('Invest live point: ', 'Вложить живое очко: ') : ''}${pick(spec.element)} · ${pick(spec.axisName)} ${rankText}`}
                >
                  <span>{pick(spec.element)}</span>
                  <strong>{rankText}</strong>
                  <b>{pick(spec.axisName)}</b>
                  {ready && <i aria-hidden="true">+</i>}
                </button>
              );
            })}
          </div>
        </div>
      </details>

      {/* 8. Progressive-Disclosure System Contract (Zero Wall of Text) */}
      <details className="t3-disclosure" data-testid="t3-architecture-notes">
        <summary>
          <span>{t('How V0.3 talents work (preview vs live)', 'Как работают таланты V0.3 (превью и реал)')}</span>
          <span>v{TALENT_GRAPH_V1.version}</span>
        </summary>
        <div className="t3-disclosure-body">
          <p className="t3-node-desc">
            {t(
              `1) Permanent stats come from training and current allocation; gear bonuses never satisfy talent prerequisites. 2) Soft Angle is a working Live technique${integratedRpg ? ' and Net Rush works in ordinary Live' : ''}. 3) Concept nodes preview the separate Talent Point budget, once-learned permanence, 3-slot loadout, hybrids, and between-match respec without changing physics, Endurance, or saves.`,
              `1) Постоянные параметры растут от тренировок и текущих очков; бонусы экипировки не открывают таланты. 2) «Мягкий угол» работает в Live${integratedRpg ? ', а атака у сетки — в обычных Live-сетах' : ''}. 3) Концепт-узлы показывают отдельный бюджет ОТ, сохранность изученных приёмов, 3 слота, гибриды и пересборку между матчами без изменения физики, Выносливости и сохранений.`,
            )}
          </p>
        </div>
      </details>
      </PreviewFold>
    </section>
  );
}

function PreviewFold({ fold, t, children }: { fold: boolean; t: (en: string, ru: string) => string; children: ReactNode }) {
  if (!fold) return <>{children}</>;
  return <details className="t3-preview-fold" data-testid="t3-preview-fold">
    <summary style={{ minHeight: 44 }}>
      <span>{t('Future talents · design preview', 'Будущие таланты · превью дизайна')}</span>
      <small>{t(' Not used in matches. Preview points are separate from your skill points.',
        ' В матчах не используется. Очки превью не связаны с вашими очками развития.')}</small>
    </summary>
    {children}
  </details>;
}

export { FAMILY_SPECS, freshTalentBuildV1 };
