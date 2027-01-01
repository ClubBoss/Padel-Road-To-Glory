import { useMemo, useState, type CSSProperties } from 'react';
import {
  Activity,
  Award,
  Check,
  Compass,
  CornerUpLeft,
  Crosshair,
  Crown,
  Droplets,
  Feather,
  Flame,
  Footprints,
  GitCompareArrows,
  HeartPulse,
  Lock,
  Mountain,
  Navigation,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { NODES, SCHOOL_NAME, nodeOf, purchasable, type Axis, type School, type SkillNode } from './manifest';
import { blocks, levelAt, type Athlete, type Build } from './progression';
import { availableSkillPoints, resetSkillWeb } from './careerPlan';
import {
  EXCLUSIVE_PAIRS,
  NODE_VISUALS,
  REQUIRED_EDGES,
  SCHOOL_ORDER,
  SCHOOL_THEMES,
  axisDisplayName,
  nodeCoords,
  nodesForScope,
  requiredAncestorIds,
  requiredNodesForRank,
  schoolPairLabel,
  type SkillWebScope,
} from './skillWebLayout';
import { livingLevel } from '../livingHome/rules';
import type { RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import './skillWebPanel.css';

const SCHOOL_ICONS: Readonly<Record<School, LucideIcon>> = {
  fire: Flame,
  air: Wind,
  water: Droplets,
  earth: Mountain,
};

function nodeIcon(node: SkillNode): LucideIcon {
  switch (node.id) {
    case 'fire_foundation': return Flame;
    case 'fire_clean_transfer': return TrendingUp;
    case 'fire_heavy_contact': return Crosshair;
    case 'fire_flat_drive': return Zap;
    case 'fire_deep_pressure': return Swords;
    case 'fire_efficient_drive': return HeartPulse;
    case 'fire_vibora': return Award;

    case 'air_foundation': return Wind;
    case 'air_split_step': return Activity;
    case 'air_quick_recovery': return RefreshCw;
    case 'air_net_rush': return Footprints;
    case 'air_first_step': return Navigation;
    case 'air_light_feet': return Feather;
    case 'air_net_poach': return Award;

    case 'water_foundation': return Droplets;
    case 'water_line_discipline': return Compass;
    case 'water_calm_hands': return Shield;
    case 'water_soft_angle': return Target;
    case 'water_fine_touch': return Crosshair;
    case 'water_easy_touch': return Feather;
    case 'water_chiquita': return Sparkles;

    case 'earth_foundation': return Mountain;
    case 'earth_grounded_stance': return Shield;
    case 'earth_rally_reserve': return HeartPulse;
    case 'earth_reset_lob': return TrendingUp;
    case 'earth_deep_reset': return Shield;
    case 'earth_economy_lob': return HeartPulse;
    case 'earth_iron_rhythm': return Crown;

    case 'hybrid_overhead_finish': return Swords;
    case 'hybrid_court_wall': return CornerUpLeft;
    case 'hybrid_patient_bandeja': return Feather;
    case 'hybrid_heavy_angle': return Compass;
    case 'hybrid_sustained_attack': return Zap;
    case 'hybrid_moving_placement': return Navigation;
    default: return Sparkles;
  }
}

type NodeState = 'concept' | 'maxed' | 'buyable' | 'owned' | 'unaffordable' | 'excluded' | 'locked';

function evaluateNode(
  node: SkillNode,
  ranks: Build,
  athlete: Athlete,
  points: number,
  blocked: boolean,
) {
  const rank = ranks[node.id] ?? 0;
  const maxRank = node.costs.length;
  const isConcept = !purchasable(node);
  const nextRank = rank + 1;
  const nextCost = rank < maxRank ? node.costs[rank] : undefined;
  const rawReasons = isConcept || nextCost === undefined ? [] : blocks(node, nextRank, athlete, ranks);
  const excludedBy = node.exclusiveWith && ranks[node.exclusiveWith] ? nodeOf(node.exclusiveWith)?.name : undefined;
  const prereqsMet = !isConcept && nextCost !== undefined && rawReasons.length === 0;
  const affordable = nextCost !== undefined && nextCost <= points;
  const allowed = prereqsMet && affordable && !blocked;

  let visualState: NodeState;
  if (isConcept) visualState = 'concept';
  else if (nextCost === undefined) visualState = 'maxed';
  else if (excludedBy) visualState = 'excluded';
  else if (prereqsMet && affordable) visualState = 'buyable';
  else if (prereqsMet && !affordable) visualState = rank > 0 ? 'owned' : 'unaffordable';
  else if (rank > 0) visualState = 'owned';
  else visualState = 'locked';

  return {
    node,
    rank,
    maxRank,
    isConcept,
    nextRank,
    nextCost,
    rawReasons,
    excludedBy,
    prereqsMet,
    affordable,
    allowed,
    visualState,
  };
}

function curvePath(
  from: readonly [number, number],
  to: readonly [number, number],
  kind: 'required' | 'hybrid-required' | 'hybrid-opposite',
  scope: SkillWebScope,
): string {
  const x1 = from[0] * 3;
  const y1 = from[1] * 3;
  const x2 = to[0] * 3;
  const y2 = to[1] * 3;

  if (scope === 'all' && kind === 'hybrid-required') {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const cx = mx + (mx - 150) * 0.2;
    const cy = my + (my - 150) * 0.2;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  if (scope === 'all' && kind === 'hybrid-opposite') {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const bend = Math.abs(dx) > Math.abs(dy) ? 18 : -18;
    const cx1 = x1 + dx * 0.35 + (Math.abs(dx) < 12 ? bend : 0);
    const cy1 = y1 + dy * 0.35 + (Math.abs(dy) < 12 ? bend : 0);
    const cx2 = x1 + dx * 0.65 - (Math.abs(dx) < 12 ? bend : 0);
    const cy2 = y1 + dy * 0.65 - (Math.abs(dy) < 12 ? bend : 0);
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)} ${cx2.toFixed(1)} ${cy2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  const my = (y1 + y2) / 2;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function resetHoursLeft(resetAt: number | undefined, clockMs: number): number {
  if (resetAt === undefined) return 0;
  const remaining = 86_400_000 - (clockMs - resetAt);
  return remaining > 0 ? Math.ceil(remaining / 3_600_000) : 0;
}

export function SkillWebPanel({
  rpg,
  delta,
  blocked,
  act,
}: {
  rpg: RpgState;
  delta: DeltaState;
  blocked: boolean;
  act: (a: CandidateAction) => void;
}) {
  const state = rpg.skillWebV1;
  const hasLiving = Boolean(delta.livingV1);

  const own = useMemo<Record<Axis, number>>(
    () =>
      hasLiving
        ? {
            power: livingLevel(delta, 'power'),
            agility: livingLevel(delta, 'agility'),
            control: livingLevel(delta, 'control'),
            endurance: livingLevel(delta, 'endurance'),
          }
        : { power: 0, agility: 0, control: 0, endurance: 0 },
    [delta, hasLiving],
  );

  const level = levelAt(rpg.xp);
  const points = state ? availableSkillPoints(state, rpg.xp) : 0;
  const athlete = useMemo<Athlete>(() => ({ level, own }), [level, own]);
  const ranks = state?.ranks ?? {};

  const evalById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateNode>>();
    for (const node of NODES) {
      map.set(node.id, evaluateNode(node, ranks, athlete, points, blocked));
    }
    return map;
  }, [ranks, athlete, points, blocked]);

  // Pick the most meaningful initial node: prefer a buyable node in a school the athlete already invested in,
  // then any buyable overview node, then any owned node, then fire_foundation.
  const defaultSelection = useMemo(() => {
    const overviewNodes = NODES.filter(n => n.kind === 'foundation' || n.kind === 'hybrid');
    const investedBuyable = overviewNodes.find(n => (ranks[n.id] ?? 0) > 0 && evalById.get(n.id)?.allowed);
    if (investedBuyable) return investedBuyable.id;
    const anyOverviewBuyable = overviewNodes.find(n => evalById.get(n.id)?.allowed);
    if (anyOverviewBuyable) return anyOverviewBuyable.id;
    const anyBuyable = NODES.find(n => evalById.get(n.id)?.allowed);
    if (anyBuyable) return anyBuyable.id;
    const anyOwned = NODES.find(n => (ranks[n.id] ?? 0) > 0);
    return anyOwned?.id ?? 'fire_foundation';
  }, [evalById, ranks]);

  const [scope, setScope] = useState<SkillWebScope>('all');
  const [chosenId, setChosenId] = useState<string | undefined>(undefined);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!state || !hasLiving) return null;

  const selectedId = chosenId && evalById.has(chosenId) ? chosenId : defaultSelection;
  const selectedEval = evalById.get(selectedId)!;
  const selectedNode = selectedEval.node;

  const resetAllowed = resetSkillWeb(state, delta.clockMs, delta.cleared);
  const ownedCount = Object.keys(ranks).length;
  const cooldownHours = resetHoursLeft(state.resetAt, delta.clockMs);

  const visibleNodes = nodesForScope(scope);
  const visibleIds = new Set(visibleNodes.map(n => n.id));
  const interactiveNodes =
    scope === 'all'
      ? visibleNodes.filter(n => n.kind === 'foundation' || n.kind === 'hybrid')
      : visibleNodes;
  const ambientNodes =
    scope === 'all'
      ? visibleNodes.filter(n => n.kind !== 'foundation' && n.kind !== 'hybrid')
      : [];

  // Highlight strictly true required prerequisites for the currently selected node.
  const selectedAncestors = requiredAncestorIds(selectedId);
  const directReqsForNext =
    selectedEval.nextCost !== undefined ? requiredNodesForRank(selectedNode, selectedEval.nextRank) : new Map<string, number>();

  // Visible required edges: in overview show foundation->hybrid edges (and ambient branch edges);
  // in focused school view show all true prerequisite edges between visible nodes.
  const visibleEdges = REQUIRED_EDGES.filter(edge => {
    if (!visibleIds.has(edge.from) || !visibleIds.has(edge.to)) return false;
    // In Overview, connect hybrids cleanly to their required foundations; deeper branch edges render as ambient constellation threads.
    if (scope === 'all' && edge.kind !== 'required') {
      return nodeOf(edge.from)?.kind === 'foundation';
    }
    return true;
  });

  function switchScope(nextScope: SkillWebScope) {
    setScope(nextScope);
    if (nextScope === 'all') {
      if (selectedNode.kind !== 'foundation' && selectedNode.kind !== 'hybrid') {
        const coreId = `${selectedNode.schools[0]!}_foundation`;
        setChosenId(coreId);
      }
      return;
    }
    const inSchool = nodesForScope(nextScope);
    if (!inSchool.some(n => n.id === selectedId)) {
      const preferred =
        inSchool.find(n => (ranks[n.id] ?? 0) > 0 && evalById.get(n.id)?.allowed) ??
        inSchool.find(n => evalById.get(n.id)?.allowed) ??
        inSchool.find(n => n.kind === 'foundation') ??
        inSchool[0];
      if (preferred) setChosenId(preferred.id);
    }
  }

  function schoolHasBuyable(s: School): boolean {
    return NODES.some(n => n.schools.includes(s) && evalById.get(n.id)?.allowed);
  }

  function schoolOwnedCount(s: School): number {
    return NODES.filter(n => n.schools.length === 1 && n.schools[0] === s && (ranks[n.id] ?? 0) > 0).length;
  }

  // Next-rank gate chips for the selected node (only actual rank-specific requirements from manifest.ts).
  const nextGate =
    !selectedEval.isConcept && selectedEval.nextCost !== undefined
      ? selectedNode.gates[selectedEval.nextRank - 1]
      : undefined;

  const gateChips: Array<{ key: string; label: string; met: boolean }> = [];
  if (nextGate) {
    const reqLevel = Math.max(...selectedNode.gates.slice(0, selectedEval.nextRank).map(g => g.level));
    gateChips.push({
      key: 'level',
      label: `Lv ${level}/${reqLevel}`,
      met: level >= reqLevel,
    });
    const ownReqs = new Map<Axis, number>();
    for (const g of selectedNode.gates.slice(0, selectedEval.nextRank)) {
      for (const [ax, min] of Object.entries(g.own ?? {}) as [Axis, number][]) {
        ownReqs.set(ax, Math.max(ownReqs.get(ax) ?? 0, min));
      }
    }
    for (const [ax, min] of ownReqs) {
      gateChips.push({
        key: `own-${ax}`,
        label: `Own ${axisDisplayName(ax)} ${own[ax]}/${min}`,
        met: own[ax] >= min,
      });
    }
    for (const [reqId, reqRank] of directReqsForNext) {
      const have = ranks[reqId] ?? 0;
      const reqName = nodeOf(reqId)?.name ?? reqId;
      gateChips.push({
        key: `node-${reqId}`,
        label: `${reqName} ${have}/${reqRank}`,
        met: have >= reqRank,
      });
    }
    if (selectedEval.excludedBy) {
      gateChips.push({
        key: 'exclusive',
        label: `Locked by ${selectedEval.excludedBy}`,
        met: false,
      });
    }
  }

  const SelectedIcon = nodeIcon(selectedNode);
  const selectedColorA = SCHOOL_THEMES[selectedNode.schools[0]!].color;
  const selectedColorB = SCHOOL_THEMES[selectedNode.schools[1] ?? selectedNode.schools[0]!].color;

  return (
    <section
      className="sw-panel"
      data-testid="skill-web-panel"
      data-web-scope={scope}
      aria-label="Skill web"
    >
      <header className="sw-head">
        <div className="sw-head-left">
          <strong className="sw-title">Skill web</strong>
          <span className="sw-level">Lv {level}/100</span>
        </div>
        <div className="sw-head-right">
          <span
            className={`sw-sp-pill${points > 0 ? ' has-points' : ''}`}
            data-testid="sw-sp-pill"
            role="status"
          >
            <strong>{points}</strong> SP
          </span>
          <span className="sw-test-tag">TEST</span>
        </div>
      </header>

      <nav className="sw-scope-bar" aria-label="Skill school">
        <button
          type="button"
          className={`sw-scope-btn${scope === 'all' ? ' is-active' : ''}`}
          aria-pressed={scope === 'all'}
          data-testid="sw-scope-all"
          onClick={() => switchScope('all')}
        >
          <Compass size={13} aria-hidden="true" />
          <span>Web</span>
        </button>
        {SCHOOL_ORDER.map(s => {
          const theme = SCHOOL_THEMES[s];
          const Icon = SCHOOL_ICONS[s];
          const ready = schoolHasBuyable(s);
          return (
            <button
              key={s}
              type="button"
              className={`sw-scope-btn is-${s}${scope === s ? ' is-active' : ''}`}
              aria-pressed={scope === s}
              data-testid={`sw-scope-${s}`}
              style={{ '--sw-school': theme.color } as CSSProperties}
              onClick={() => switchScope(s)}
            >
              <Icon size={13} aria-hidden="true" />
              <span>{theme.name}</span>
              {ready && <i className="sw-scope-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>

      <div className={`sw-canvas${scope === 'all' ? ' is-overview' : ' is-school'}`}>
        <svg className="sw-svg" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <radialGradient id="sw-aura-fire" cx="50%" cy="12%" r="42%">
              <stop offset="0%" stopColor="#ff9b79" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#ff9b79" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="sw-aura-air" cx="88%" cy="50%" r="42%">
              <stop offset="0%" stopColor="#79e5c6" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#79e5c6" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="sw-aura-earth" cx="50%" cy="88%" r="42%">
              <stop offset="0%" stopColor="#efcb8a" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#efcb8a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="sw-aura-water" cx="12%" cy="50%" r="42%">
              <stop offset="0%" stopColor="#79c4f5" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#79c4f5" stopOpacity="0" />
            </radialGradient>
          </defs>

          {scope === 'all' ? (
            <g className="sw-backdrop">
              <rect x="0" y="0" width="300" height="300" fill="url(#sw-aura-fire)" />
              <rect x="0" y="0" width="300" height="300" fill="url(#sw-aura-air)" />
              <rect x="0" y="0" width="300" height="300" fill="url(#sw-aura-earth)" />
              <rect x="0" y="0" width="300" height="300" fill="url(#sw-aura-water)" />
              <rect x="78" y="64" width="144" height="172" rx="14" className="sw-court-frame" />
              <line x1="78" y1="150" x2="222" y2="150" className="sw-court-net" />
              <line x1="150" y1="84" x2="150" y2="216" className="sw-court-line" />
              <circle cx="150" cy="150" r="100" className="sw-outer-ring" />
              <circle cx="150" cy="150" r="54" className="sw-inner-ring" />
            </g>
          ) : (
            <g className="sw-backdrop">
              <rect x="34" y="16" width="232" height="268" rx="18" className="sw-court-frame" />
              <line x1="34" y1="92" x2="266" y2="92" className="sw-court-net" />
              <line x1="150" y1="92" x2="150" y2="270" className="sw-court-line" />
            </g>
          )}

          {/* True required prerequisite paths from manifest.ts */}
          <g className="sw-edges">
            {visibleEdges.map(edge => {
              const fromNode = nodeOf(edge.from);
              const toNode = nodeOf(edge.to);
              if (!fromNode || !toNode) return null;
              const fromPos = nodeCoords(fromNode, scope);
              const toPos = nodeCoords(toNode, scope);
              const toEval = evalById.get(edge.to)!;
              const isDirectReq = edge.to === selectedId && directReqsForNext.has(edge.from);
              const isOnSelectedRoute = selectedAncestors.has(edge.from) && selectedAncestors.has(edge.to);
              const isOwnedPath = toEval.rank > 0 && (ranks[edge.from] ?? 0) > 0;
              const isAmbient = scope === 'all' && edge.kind === 'required';
              const strokeColor =
                edge.school === 'hybrid'
                  ? '#f1d477'
                  : SCHOOL_THEMES[edge.school].color;
              return (
                <path
                  key={edge.id}
                  d={curvePath(fromPos, toPos, edge.kind, scope)}
                  className={`sw-edge is-${edge.kind}${isAmbient ? ' is-ambient' : ''}${isDirectReq ? ' is-direct-req' : isOnSelectedRoute ? ' is-route' : ''}${isOwnedPath ? ' is-owned' : ''}${toEval.allowed ? ' is-buyable' : ''}${toEval.isConcept ? ' is-concept' : ''}`}
                  style={{ '--sw-edge': strokeColor } as CSSProperties}
                />
              );
            })}
          </g>

          {/* Exclusive variant connector in Focused School View */}
          {scope !== 'all' && (
            <g className="sw-exclusive-links">
              {EXCLUSIVE_PAIRS.filter(([a, b]) => visibleIds.has(a) && visibleIds.has(b)).map(([a, b]) => {
                const posA = nodeCoords(nodeOf(a)!, scope);
                const posB = nodeCoords(nodeOf(b)!, scope);
                const x1 = posA[0] * 3 + 22;
                const x2 = posB[0] * 3 - 22;
                const y = posA[1] * 3;
                return (
                  <line
                    key={`${a}-${b}`}
                    x1={x1}
                    y1={y}
                    x2={x2}
                    y2={y}
                    className="sw-exclusive-arc"
                  />
                );
              })}
            </g>
          )}

          {/* Progressive constellation pips for the 24 branch nodes in Overview mode */}
          {ambientNodes.length > 0 && (
            <g className="sw-pips">
              {ambientNodes.map(node => {
                const ev = evalById.get(node.id)!;
                const [px, py] = nodeCoords(node, 'all');
                const color = SCHOOL_THEMES[node.schools[0]!].color;
                const isLit = ev.rank > 0 || ev.allowed;
                return (
                  <circle
                    key={node.id}
                    cx={px * 3}
                    cy={py * 3}
                    r={node.kind === 'technique' ? 4.2 : node.kind === 'capstone' ? 3.8 : 2.7}
                    className={`sw-pip${ev.rank > 0 ? ' is-owned' : ev.allowed ? ' is-buyable' : ev.isConcept ? ' is-concept' : ''}`}
                    fill={ev.rank > 0 ? '#f1d477' : ev.allowed ? '#8fe0c8' : '#13242c'}
                    stroke={isLit ? (ev.rank > 0 ? '#f1d477' : '#8fe0c8') : color}
                    strokeWidth={node.kind === 'technique' ? 1.4 : 1}
                  />
                );
              })}
            </g>
          )}
        </svg>

        {interactiveNodes.map(node => {
          const ev = evalById.get(node.id)!;
          const visual = NODE_VISUALS[node.id];
          const [px, py] = nodeCoords(node, scope);
          const Icon = nodeIcon(node);
          const colorA = SCHOOL_THEMES[node.schools[0]!].color;
          const colorB = SCHOOL_THEMES[node.schools[1] ?? node.schools[0]!].color;
          const isSelected = selectedId === node.id;
          const isDirectPrereq = directReqsForNext.has(node.id);
          const isFoundation = node.kind === 'foundation';
          const isHybrid = node.kind === 'hybrid';
          const isCapstone = node.kind === 'capstone';
          const isVariant = node.kind === 'variant';
          const subText = ev.isConcept
            ? 'Concept'
            : ev.rank > 0
              ? `${ev.rank}/${ev.maxRank}`
              : ev.allowed
                ? `${ev.nextCost} SP`
                : isFoundation
                  ? `0/${ev.maxRank}`
                  : 'Locked';

          return (
            <button
              key={node.id}
              type="button"
              className={`sw-node is-${node.kind}${visual?.oppositeBridge && scope === 'all' ? ' is-opposite' : ''}${isDirectPrereq ? ' is-prereq' : ''}`}
              data-testid={`sw-node-${node.id}`}
              data-state={ev.visualState}
              aria-pressed={isSelected}
              aria-label={`${node.name}${ev.rank ? `, rank ${ev.rank} of ${ev.maxRank}` : ''}${ev.isConcept ? ', concept not available' : ev.allowed ? `, available for ${ev.nextCost} skill points` : ev.nextCost === undefined ? ', max rank' : ', locked'}`}
              style={
                {
                  '--sw-a': colorA,
                  '--sw-b': colorB,
                  left: `${px}%`,
                  top: `${py}%`,
                } as CSSProperties
              }
              onClick={() => setChosenId(node.id)}
            >
              <span
                className={`sw-emblem${isHybrid ? ' is-hybrid' : ''}${isCapstone ? ' is-capstone' : ''}${isVariant ? ' is-variant' : ''}`}
              >
                <Icon size={isFoundation ? 18 : 14} strokeWidth={2.1} aria-hidden="true" />
                {ev.visualState === 'maxed' || ev.rank > 0 ? (
                  <Check className="sw-badge is-owned" size={10} strokeWidth={3} aria-hidden="true" />
                ) : ev.allowed ? (
                  <Sparkles className="sw-badge is-ready" size={10} aria-hidden="true" />
                ) : ev.excludedBy ? (
                  <GitCompareArrows className="sw-badge is-locked" size={10} aria-hidden="true" />
                ) : (
                  <Lock className="sw-badge is-locked" size={10} aria-hidden="true" />
                )}
              </span>
              <strong className="sw-node-name">{visual?.shortLabel ?? node.name}</strong>
              <small className="sw-node-sub">{subText}</small>
            </button>
          );
        })}
      </div>

      {/* Focused Selected-Node Inspector & Single Clear Primary Action */}
      <article
        className={`sw-detail is-${selectedEval.visualState}`}
        data-testid="sw-detail-card"
        data-node-id={selectedNode.id}
        style={{ '--sw-a': selectedColorA, '--sw-b': selectedColorB } as CSSProperties}
      >
        <header className="sw-detail-head">
          <span className={`sw-detail-icon${selectedNode.kind === 'hybrid' ? ' is-hybrid' : ''}`}>
            <SelectedIcon size={17} aria-hidden="true" />
          </span>
          <div className="sw-detail-titles">
            <strong data-testid="sw-detail-name">
              {selectedNode.name}
              {selectedEval.rank > 0 ? ` · ${selectedEval.rank}/${selectedEval.maxRank}` : ''}
            </strong>
            <small className="sw-detail-meta">
              {schoolPairLabel(selectedNode.schools)}
              {selectedNode.kind === 'variant' ? ' · Exclusive branch' : selectedNode.kind === 'hybrid' ? ' · Hybrid path' : ''}
            </small>
          </div>
          <span className={`sw-status-pill is-${selectedEval.visualState}`}>
            {selectedEval.isConcept
              ? 'Concept'
              : selectedEval.nextCost === undefined
                ? 'Maxed'
                : selectedEval.allowed
                  ? 'Ready'
                  : selectedEval.rank > 0
                    ? `Rank ${selectedEval.rank}`
                    : selectedEval.excludedBy
                      ? 'Excluded'
                      : 'Locked'}
          </span>
        </header>

        <p className="sw-detail-effect">
          {selectedEval.isConcept ? selectedNode.short : selectedNode.effect}
        </p>

        {!selectedEval.isConcept && gateChips.length > 0 && (
          <div className="sw-gates" aria-label="Next rank requirements">
            {gateChips.map(chip => (
              <span key={chip.key} className={`sw-gate${chip.met ? ' is-met' : ''}`}>
                {chip.met ? <Check size={11} aria-hidden="true" /> : <Lock size={10} aria-hidden="true" />}
                <span>{chip.label}</span>
              </span>
            ))}
          </div>
        )}

        {blocked && !selectedEval.isConcept && selectedEval.nextCost !== undefined && (
          <p className="sw-blocked-note" role="status">
            <Lock size={12} aria-hidden="true" />
            <span>Finish your active session or match before investing points.</span>
          </p>
        )}

        <div className="sw-detail-actions">
          {selectedEval.isConcept ? (
            <p className="sw-concept-note">
              <Lock size={13} aria-hidden="true" />
              <span>Concept · not available yet. No points can be spent here.</span>
            </p>
          ) : selectedEval.nextCost === undefined ? (
            <p className="sw-maxed-note">
              <Check size={14} aria-hidden="true" />
              <span>Fully learned ({selectedEval.rank}/{selectedEval.maxRank}). Active automatically in play.</span>
            </p>
          ) : (
            <button
              type="button"
              className={`sw-primary-btn${selectedEval.allowed ? ' is-ready' : ''}`}
              data-testid={`skill-buy-${selectedNode.id}`}
              disabled={!selectedEval.allowed}
              onClick={() => act({ type: 'skill-web-buy', id: selectedNode.id, rank: selectedEval.nextRank })}
            >
              {blocked
                ? `Locked during session · ${selectedEval.nextCost} SP`
                : selectedEval.excludedBy
                  ? `Excluded by ${selectedEval.excludedBy}`
                  : !selectedEval.prereqsMet
                    ? `${selectedEval.rank ? `Rank ${selectedEval.nextRank}` : 'Learn'} locked · ${selectedEval.nextCost} SP`
                    : !selectedEval.affordable
                      ? `Need ${selectedEval.nextCost} SP (have ${points})`
                      : selectedEval.rank > 0
                        ? `Improve to ${selectedEval.nextRank}/${selectedEval.maxRank} · ${selectedEval.nextCost} SP`
                        : `Learn · ${selectedEval.nextCost} SP`}
            </button>
          )}

          {scope === 'all' && selectedNode.kind === 'foundation' && (
            <button
              type="button"
              className="sw-branch-link"
              data-testid={`sw-open-school-${selectedNode.schools[0]}`}
              onClick={() => switchScope(selectedNode.schools[0]!)}
            >
              Explore {SCHOOL_NAME[selectedNode.schools[0]!]} branch ({schoolOwnedCount(selectedNode.schools[0]!)}/7) ›
            </button>
          )}
        </div>
      </article>

      <details className="sw-reset" data-testid="sw-reset-details">
        <summary>
          <RotateCcw size={13} aria-hidden="true" />
          <span>Reset skills</span>
          <small>
            {delta.cleared < 1
              ? 'After 1st title'
              : cooldownHours > 0
                ? `${cooldownHours}h left`
                : ownedCount > 0
                  ? 'Free · ready'
                  : 'No points spent'}
          </small>
        </summary>
        <div className="sw-reset-body">
          <p>
            Free after your first club title, once every 24 hours. All invested points return; training and
            achievements stay.
          </p>
          {confirmReset ? (
            <div className="sw-reset-confirm">
              <button
                type="button"
                className="sw-reset-btn is-danger"
                data-testid="sw-reset-confirm"
                disabled={blocked || !resetAllowed}
                onClick={() => {
                  setConfirmReset(false);
                  act({ type: 'skill-web-reset' });
                }}
              >
                Confirm reset
              </button>
              <button
                type="button"
                className="sw-reset-btn"
                onClick={() => setConfirmReset(false)}
              >
                Keep skills
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="sw-reset-btn"
              data-testid="sw-reset-trigger"
              disabled={blocked || !resetAllowed}
              onClick={() => setConfirmReset(true)}
            >
              {delta.cleared < 1
                ? 'Locked until first club title'
                : cooldownHours > 0
                  ? `Available in ${cooldownHours}h`
                  : ownedCount === 0
                    ? 'No skills to reset'
                    : 'Reset with mentor'}
            </button>
          )}
        </div>
      </details>
    </section>
  );
}
