import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Activity,
  Anchor,
  ArrowUp,
  ArrowUpRight,
  Award,
  BookOpenCheck,
  Check,
  Clock,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  Crosshair,
  Crown,
  Droplets,
  Eye,
  Feather,
  Flame,
  Footprints,
  HeartPulse,
  Layers,
  Lock,
  Mountain,
  Navigation,
  RefreshCw,
  Shield,
  Sliders,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Axis } from '../../lib/legacies/progression';
import type { TechniqueIdV1 } from './techniqueRegistryV1';
import {
  SKILL_WEB_EDGES,
  SKILL_WEB_NODES,
  SKILL_WEB_NODE_BY_ID,
  SKILL_WEB_SCHOOLS,
  SKILL_WEB_SCHOOL_BY_ID,
  prerequisitePathIds,
  schoolNodesForView,
  type SkillWebIconId,
  type SkillWebNodeSpec,
  type SkillWebViewMode,
} from './skillWebManifest';

if (import.meta.env.DEV) void import('./radialTalentPreview.css');

export type RadialConcept = string;
export type RadialTechniqueView = { name: string; status: string; tier: number; admitted: boolean };

/** Exported primary landmark subset (4 cores + 6 hybrids) derived from the 34-node manifest. */
export const RADIAL_NODES = SKILL_WEB_NODES.filter(n => n.kind === 'core' || n.kind === 'hybrid').map(n => ({
  key: n.id,
  x: n.overviewPos[0],
  y: n.overviewPos[1],
  label: n.shortLabel,
  axes: n.axes,
  technique: n.technique,
  concept: n.technique ? undefined : n.id,
}));

const ICON_MAP: Readonly<Record<SkillWebIconId, LucideIcon>> = {
  flame: Flame,
  wind: Wind,
  mountain: Mountain,
  droplets: Droplets,
  zap: Zap,
  footprints: Footprints,
  target: Target,
  shield: Shield,
  compass: Compass,
  crosshair: Crosshair,
  swords: Swords,
  feather: Feather,
  anchor: Anchor,
  activity: Activity,
  eye: Eye,
  clock: Clock,
  crown: Crown,
  award: Award,
  sparkles: Sparkles,
  'corner-up-left': CornerUpLeft,
  'corner-up-right': CornerUpRight,
  'arrow-up': ArrowUp,
  'arrow-up-right': ArrowUpRight,
  layers: Layers,
  'heart-pulse': HeartPulse,
  navigation: Navigation,
  refresh: RefreshCw,
  sliders: Sliders,
  'trending-up': TrendingUp,
};

export function isRadialTalentPreviewLocation(dev: boolean, address: Pick<Location, 'pathname' | 'hostname' | 'hash'>) {
  return (
    dev &&
    ['/playtest', '/playtest/'].includes(address.pathname) &&
    ['127.0.0.1', 'localhost', '[::1]'].includes(address.hostname) &&
    address.hash === '#radial-talent-test'
  );
}

export function radialTalentPreviewEnabled() {
  return typeof location !== 'undefined' && isRadialTalentPreviewLocation(import.meta.env.DEV, location);
}

function resolveStatus(node: SkillWebNodeSpec, techniques: Readonly<Record<TechniqueIdV1, RadialTechniqueView>>) {
  const t = node.technique ? techniques[node.technique] : undefined;
  return t?.admitted ? t.status : 'planned';
}

function stateLabel(status: string, compact = false): string {
  switch (status) {
    case 'equipped':
      return 'On court';
    case 'locked':
      return 'Locked';
    case 'ready-to-learn':
      return compact ? 'Learn' : 'Learn free';
    case 'ready-to-equip':
      return compact ? 'Equip' : 'Equip ready';
    case 'needs-slot':
      return compact ? 'Learned' : 'Slots full';
    case 'needs-point':
      return compact ? 'Learned' : 'Needs 1 SP';
    case 'planned':
      return 'Concept';
    default:
      return 'Learned';
  }
}

function isActionableStatus(status: string): boolean {
  return status === 'ready-to-learn' || status === 'ready-to-equip';
}

function isLearnedStatus(status: string): boolean {
  return status === 'equipped' || status === 'ready-to-equip' || status === 'needs-slot' || status === 'needs-point';
}

function nodePos(node: SkillWebNodeSpec, view: SkillWebViewMode): readonly [number, number] {
  if (view !== 'all' && node.schoolPos?.[view]) return node.schoolPos[view]!;
  return node.overviewPos;
}

/** Build an organic curved SVG path in 0..300 × 0..300 coordinate space. */
function curvePath(
  from: readonly [number, number],
  to: readonly [number, number],
  kind: 'branch' | 'hybrid-ring' | 'hybrid-opposite',
  view: SkillWebViewMode,
): string {
  const x1 = from[0] * 3;
  const y1 = from[1] * 3;
  const x2 = to[0] * 3;
  const y2 = to[1] * 3;

  if (view === 'all' && kind === 'hybrid-ring') {
    // Bow outward gently along the outer ring instead of straight chord lines.
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = mx - 150;
    const dy = my - 150;
    const cx = mx + dx * 0.22;
    const cy = my + dy * 0.22;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  if (view === 'all' && kind === 'hybrid-opposite') {
    // Gentle S-curve through the court heart for opposite-school links.
    const dx = x2 - x1;
    const dy = y2 - y1;
    const bend = Math.abs(dx) > Math.abs(dy) ? 18 : -18;
    const cx1 = x1 + dx * 0.35 + (Math.abs(dx) < 10 ? bend : 0);
    const cy1 = y1 + dy * 0.35 + (Math.abs(dy) < 10 ? bend : 0);
    const cx2 = x1 + dx * 0.65 - (Math.abs(dx) < 10 ? bend : 0);
    const cy2 = y1 + dy * 0.65 - (Math.abs(dy) < 10 ? bend : 0);
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)} ${cx2.toFixed(1)} ${cy2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  // Organic vertical/radial branch curve.
  const my = (y1 + y2) / 2;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function RadialTalentPreview({
  ranks,
  techniques,
  selected,
  concept,
  onTechnique,
  onConcept,
}: {
  ranks: Readonly<Record<Axis, number>>;
  techniques: Readonly<Record<TechniqueIdV1, RadialTechniqueView>>;
  selected: TechniqueIdV1;
  concept?: RadialConcept;
  onTechnique: (id: TechniqueIdV1, keyboard: boolean) => void;
  onConcept: (id: RadialConcept) => void;
}) {
  const [view, setView] = useState<SkillWebViewMode>('all');
  const focusRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (concept) {
      focusRef.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      focusRef.current?.focus({ preventScroll: true });
    }
  }, [concept]);

  const activeId = concept ?? selected;
  const activePath = useMemo(() => prerequisitePathIds(activeId), [activeId]);

  const nextActionableId = useMemo(() => {
    for (const node of SKILL_WEB_NODES) {
      if (!node.technique) continue;
      const st = resolveStatus(node, techniques);
      if (isActionableStatus(st)) return node.id;
    }
    return undefined;
  }, [techniques]);

  const liveCounts = useMemo(() => {
    let admitted = 0;
    let learned = 0;
    let ready = 0;
    for (const node of SKILL_WEB_NODES) {
      if (!node.technique) continue;
      const t = techniques[node.technique];
      if (!t?.admitted) continue;
      admitted += 1;
      if (isLearnedStatus(t.status)) learned += 1;
      if (isActionableStatus(t.status)) ready += 1;
    }
    return { admitted, learned, ready };
  }, [techniques]);

  const visibleNodes = useMemo(() => schoolNodesForView(view), [view]);
  const interactiveNodes = useMemo(
    () => (view === 'all' ? visibleNodes.filter(n => n.kind === 'core' || n.kind === 'hybrid') : visibleNodes),
    [view, visibleNodes],
  );
  const ambientBranchNodes = useMemo(
    () => (view === 'all' ? visibleNodes.filter(n => n.kind === 'branch' || n.kind === 'capstone') : []),
    [view, visibleNodes],
  );
  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map(n => n.id)), [visibleNodes]);

  const visibleEdges = useMemo(
    () => SKILL_WEB_EDGES.filter(e => visibleNodeIds.has(e.from) && visibleNodeIds.has(e.to)),
    [visibleNodeIds],
  );

  const activeConceptNode = concept ? SKILL_WEB_NODE_BY_ID[concept] : undefined;
  const activeSchoolSpec = view === 'all' ? undefined : SKILL_WEB_SCHOOL_BY_ID[view];

  function schoolHasActionable(schoolId: Axis): boolean {
    return SKILL_WEB_NODES.some(
      n => n.axes.includes(schoolId) && n.technique && isActionableStatus(resolveStatus(n, techniques)),
    );
  }

  function renderNode(node: SkillWebNodeSpec) {
    const t = node.technique ? techniques[node.technique] : undefined;
    const status = resolveStatus(node, techniques);
    const title = t?.name ?? node.label;
    const isCore = node.kind === 'core';
    const isHybrid = node.kind === 'hybrid';
    const isCapstone = node.kind === 'capstone';
    const isSelected = activeId === node.id;
    const isOnPath = activePath.has(node.id) && !isSelected;
    const isNext = nextActionableId === node.id;
    const Icon = ICON_MAP[node.icon];

    const primaryAxis = node.axes[0]!;
    const secondaryAxis = node.axes[1] ?? primaryAxis;
    const colorA = SKILL_WEB_SCHOOL_BY_ID[primaryAxis].color;
    const colorB = SKILL_WEB_SCHOOL_BY_ID[secondaryAxis].color;
    const [px, py] = nodePos(node, view);

    const rankFull = isCore ? `${SKILL_WEB_SCHOOL_BY_ID[primaryAxis].axisLabel} R${ranks[primaryAxis]}` : undefined;
    const rankCompact = isCore ? `${SKILL_WEB_SCHOOL_BY_ID[primaryAxis].shortAxis} R${ranks[primaryAxis]}` : undefined;
    const fullState = stateLabel(status, false);
    const compactState = stateLabel(status, true);
    const ariaNote = rankFull ? `${rankFull} · ${fullState}` : fullState;
    const displayLabel = view === 'all' ? node.shortLabel : isHybrid ? node.shortLabel : node.shortLabel;
    const displaySub =
      view === 'all'
        ? isCore
          ? `${rankCompact}`
          : compactState
        : isCore
          ? `${rankCompact} · ${compactState}`
          : compactState;

    const statusTone =
      status === 'equipped'
        ? 'equipped'
        : isActionableStatus(status)
          ? 'ready'
          : isLearnedStatus(status)
            ? 'learned'
            : status === 'locked'
              ? 'locked'
              : 'planned';

    return (
      <button
        key={node.id}
        type="button"
        className={`rt-node is-${node.kind}${node.oppositeBridge && view === 'all' ? ' is-opposite' : ''}${isOnPath ? ' is-on-path' : ''}${isNext ? ' is-next-action' : ''}`}
        data-testid={`rt-${node.id}`}
        data-tone={status}
        data-visual-state={statusTone}
        data-next-action={isNext ? 'true' : undefined}
        aria-pressed={isSelected}
        aria-label={`${node.shortLabel}: ${title}, ${ariaNote}`}
        style={
          {
            '--rt-a': colorA,
            '--rt-b': colorB,
            left: `${px}%`,
            top: `${py}%`,
          } as CSSProperties
        }
        onClick={event => {
          if (node.technique) onTechnique(node.technique, event.detail === 0);
          else onConcept(node.id);
        }}
      >
        <span className={`rt-emblem${isHybrid ? ' is-hybrid-crest' : ''}${isCapstone ? ' is-capstone-crest' : ''}`}>
          <Icon size={isCore ? 19 : isCapstone ? 17 : 15} strokeWidth={2.1} aria-hidden="true" />
          {status === 'equipped' ? (
            <Check className="rt-mark is-equipped" size={11} strokeWidth={2.8} aria-hidden="true" />
          ) : isActionableStatus(status) ? (
            <Sparkles className="rt-mark is-ready" size={11} aria-hidden="true" />
          ) : isLearnedStatus(status) ? (
            <BookOpenCheck className="rt-mark is-learned" size={11} aria-hidden="true" />
          ) : (
            <Lock className="rt-mark is-locked" size={10} aria-hidden="true" />
          )}
        </span>
        <strong className="rt-label">{displayLabel}</strong>
        <small className="rt-sub">{displaySub}</small>
      </button>
    );
  }

  return (
    <section
      className="rt-preview"
      aria-label="Mastery skill web"
      data-testid="radial-talent-preview"
      data-web-view={view}
    >
      <header className="rt-head">
        <div className="rt-head-title">
          <strong>{activeSchoolSpec ? `${activeSchoolSpec.name} School` : 'Skill Web'}</strong>
          <small>
            {activeSchoolSpec
              ? `${activeSchoolSpec.axisLabel} R${ranks[activeSchoolSpec.id]} · ${activeSchoolSpec.motto}`
              : liveCounts.ready > 0
                ? `${liveCounts.ready} ready now · ${liveCounts.learned}/${liveCounts.admitted} live learned`
                : `${liveCounts.learned}/${liveCounts.admitted} live · 34-node preview`}
          </small>
        </div>
        <span className="rt-test-badge">TEST</span>
      </header>

      <div className="rt-scope-bar" role="tablist" aria-label="Skill web view">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'all'}
          className={`rt-scope-btn${view === 'all' ? ' is-active' : ''}`}
          data-testid="rt-scope-all"
          onClick={() => setView('all')}
        >
          <Compass size={13} aria-hidden="true" />
          <span>Web</span>
        </button>
        {SKILL_WEB_SCHOOLS.map(school => {
          const SchoolIcon = ICON_MAP[school.icon];
          const hasAction = schoolHasActionable(school.id);
          return (
            <button
              key={school.id}
              type="button"
              role="tab"
              aria-selected={view === school.id}
              className={`rt-scope-btn is-${school.id}${view === school.id ? ' is-active' : ''}`}
              data-testid={`rt-scope-${school.id}`}
              style={{ '--rt-school': school.color } as CSSProperties}
              onClick={() => setView(school.id)}
            >
              <SchoolIcon size={13} aria-hidden="true" />
              <span>{school.name}</span>
              {hasAction && <i className="rt-scope-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className={`rt-map${view === 'all' ? ' is-overview' : ' is-school-focus'}`}>
        <svg className="rt-lines" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <radialGradient id="rt-aura-fire" cx="50%" cy="12%" r="42%">
              <stop offset="0%" stopColor="#ff9b79" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#ff9b79" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="rt-aura-air" cx="88%" cy="50%" r="42%">
              <stop offset="0%" stopColor="#79e5c6" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#79e5c6" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="rt-aura-earth" cx="50%" cy="88%" r="42%">
              <stop offset="0%" stopColor="#efcb8a" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#efcb8a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="rt-aura-water" cx="12%" cy="50%" r="42%">
              <stop offset="0%" stopColor="#79c4f5" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#79c4f5" stopOpacity="0" />
            </radialGradient>
          </defs>

          {view === 'all' ? (
            <g className="rt-backdrop-group">
              <rect x="0" y="0" width="300" height="300" fill="url(#rt-aura-fire)" />
              <rect x="0" y="0" width="300" height="300" fill="url(#rt-aura-air)" />
              <rect x="0" y="0" width="300" height="300" fill="url(#rt-aura-earth)" />
              <rect x="0" y="0" width="300" height="300" fill="url(#rt-aura-water)" />
              {/* Subtle padel court architectural watermark */}
              <rect x="78" y="66" width="144" height="168" rx="14" className="rt-court-frame" />
              <line x1="78" y1="150" x2="222" y2="150" className="rt-court-net" />
              <line x1="150" y1="86" x2="150" y2="214" className="rt-court-line" />
              <circle cx="150" cy="150" r="102" className="rt-outer-halo" />
              <circle cx="150" cy="150" r="56" className="rt-inner-halo" />
            </g>
          ) : (
            <g className="rt-backdrop-group">
              <rect x="40" y="20" width="220" height="260" rx="18" className="rt-court-frame" />
              <line x1="40" y1="98" x2="260" y2="98" className="rt-court-net" />
              <line x1="150" y1="98" x2="150" y2="268" className="rt-court-line" />
            </g>
          )}

          {/* Organic branching & hybrid paths */}
          <g className="rt-edges">
            {visibleEdges.map(edge => {
              const fromNode = SKILL_WEB_NODE_BY_ID[edge.from];
              const toNode = SKILL_WEB_NODE_BY_ID[edge.to];
              if (!fromNode || !toNode) return null;
              const fromPos = nodePos(fromNode, view);
              const toPos = nodePos(toNode, view);
              const toStatus = resolveStatus(toNode, techniques);
              const fromStatus = resolveStatus(fromNode, techniques);
              const isHighlighted = activePath.has(edge.from) && activePath.has(edge.to);
              const isEquippedEdge = toStatus === 'equipped' && (fromStatus === 'equipped' || isLearnedStatus(fromStatus));
              const isActionEdge = isActionableStatus(toStatus);
              const isAmbient = view === 'all' && edge.kind === 'branch';
              const strokeColor =
                edge.school === 'hybrid'
                  ? '#f1d477'
                  : SKILL_WEB_SCHOOL_BY_ID[edge.school].color;
              return (
                <path
                  key={edge.id}
                  d={curvePath(fromPos, toPos, edge.kind, view)}
                  className={`rt-edge is-${edge.kind}${isAmbient ? ' is-ambient' : ''}${isHighlighted ? ' is-lit' : ''}${isEquippedEdge ? ' is-equipped' : ''}${isActionEdge ? ' is-ready' : ''}${toStatus === 'planned' ? ' is-concept' : ''}`}
                  style={{ '--rt-edge-color': strokeColor } as CSSProperties}
                />
              );
            })}
          </g>

          {/* Outer 24 deeper branch constellation pips in Overview mode */}
          {ambientBranchNodes.length > 0 && (
            <g className="rt-constellation-pips">
              {ambientBranchNodes.map(node => {
                const [px, py] = node.overviewPos;
                const color = node.school === 'hybrid' ? '#f1d477' : SKILL_WEB_SCHOOL_BY_ID[node.school].color;
                const isLit = activePath.has(node.id);
                return (
                  <g key={node.id} className={`rt-pip${node.kind === 'capstone' ? ' is-capstone' : ''}${isLit ? ' is-lit' : ''}`}>
                    <circle
                      cx={px * 3}
                      cy={py * 3}
                      r={node.kind === 'capstone' ? 4.4 : 2.8}
                      fill={isLit ? color : '#14262e'}
                      stroke={color}
                      strokeWidth={node.kind === 'capstone' ? 1.4 : 1}
                    />
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        {interactiveNodes.map(renderNode)}
      </div>

      {activeConceptNode && (
        <section
          ref={focusRef}
          tabIndex={-1}
          className="rt-concept"
          aria-live="polite"
          data-testid="rt-concept-focus"
        >
          <header className="rt-concept-head">
            <span
              className="rt-concept-icon"
              style={
                {
                  '--rt-a': SKILL_WEB_SCHOOL_BY_ID[activeConceptNode.axes[0]!].color,
                } as CSSProperties
              }
            >
              {(() => {
                const ConceptIcon = ICON_MAP[activeConceptNode.icon];
                return <ConceptIcon size={16} aria-hidden="true" />;
              })()}
            </span>
            <div className="rt-concept-titles">
              <strong>{activeConceptNode.label}</strong>
              <small className="rt-concept-school">
                {activeConceptNode.axes.map(ax => SKILL_WEB_SCHOOL_BY_ID[ax].name).join(' × ')}
                {activeConceptNode.oppositeBridge ? ' · Opposite-school route' : activeConceptNode.kind === 'capstone' ? ' · School capstone' : ' · Branch preview'}
              </small>
            </div>
            <span className="rt-concept-pill">Concept</span>
          </header>
          <p>{activeConceptNode.conceptSummary}</p>
          {activeConceptNode.parents.length > 0 && (
            <div className="rt-concept-path">
              <span>Follows:</span>
              <strong>
                {activeConceptNode.parents.map(pid => SKILL_WEB_NODE_BY_ID[pid]?.label ?? pid).join(' + ')}
              </strong>
            </div>
          )}
          <small className="rt-concept-truth">
            <Lock size={13} aria-hidden="true" />
            <span>Design concept · not available in play. No points can be spent here.</span>
          </small>
        </section>
      )}
    </section>
  );
}
