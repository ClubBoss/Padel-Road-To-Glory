import { Check, Droplets, Flame, GitMerge, Lock, Mountain, Sparkles, Wind } from 'lucide-react';
import type { ReactNode } from 'react';
import type { T } from '../waveX2/waveX2Model';

export type TalentVisualFamily = 'control' | 'power' | 'agility' | 'endurance' | 'hybrid';
export type TalentVisualStatus = 'equipped' | 'learned' | 'ready' | 'needs-point' | 'locked';

export function TalentFamilyEmblem({ family, size = 16 }: { family: TalentVisualFamily; size?: number }) {
  if (family === 'power') return <Flame size={size} aria-hidden="true" />;
  if (family === 'agility') return <Wind size={size} aria-hidden="true" />;
  if (family === 'control') return <Droplets size={size} aria-hidden="true" />;
  if (family === 'endurance') return <Mountain size={size} aria-hidden="true" />;
  return <GitMerge size={size} aria-hidden="true" />;
}

/**
 * Reusable Talent Branch Header + Development Points counter (Priority 5).
 * Designed to support upcoming talent-tree expansions cleanly while displaying
 * strictly authoritative development points and currently equipped techniques.
 */
export function TalentBranchHeader({
  title,
  freePoints,
  equippedCount,
  maxSlots,
  equippedNames,
  heading,
  t,
}: {
  title: string;
  freePoints: number;
  equippedCount: number;
  maxSlots?: number;
  equippedNames: readonly string[];
  heading: string;
  t: T;
}) {
  return (
    <div className="rx-talent-header" data-testid="rx-talent-branch-header">
      <div className="rx-talent-header-title">
        <Sparkles size={15} aria-hidden="true" />
        <h3 id={heading}>{title}</h3>
      </div>
      <div className="rx-talent-header-pills" role="status">
        <span className={`rx-talent-pill${freePoints > 0 ? ' is-ready' : ''}`} data-testid="rx-talent-sp-pill">
          <strong>{freePoints}</strong>
          <small>{t('Development points free', 'Свободных очков развития')}</small>
        </span>
        <span className="rx-talent-pill is-slots">
          <strong>{maxSlots === undefined ? equippedCount : equippedCount + '/' + maxSlots}</strong>
          <small>{t('Equipped', 'Оснащены')}: {equippedNames.join(' + ') || t('None', 'нет')}</small>
        </span>
      </div>
    </div>
  );
}

/**
 * Reusable Talent Branch Rail connecting existing real technique nodes.
 */
export function TalentBranchRail({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <div className="rx-talent-rail" role="group" data-testid="rx-talent-branch-rail" aria-label={label}>
      {children}
    </div>
  );
}

/**
 * Reusable visual Talent Node Card primitive (Priority 5).
 * Purely presentational shell wrapping existing authoritative technique/talent state.
 * Never invents locked talents, hidden multipliers, or unapproved effects.
 */
export function TalentNodeCard({
  family,
  status,
  rawStatus,
  tier = 0,
  maxTier = 3,
  elementLabel,
  statLabel,
  badgeLabel,
  testId,
  children,
}: {
  family: TalentVisualFamily;
  status: TalentVisualStatus;
  rawStatus?: string;
  tier?: number;
  maxTier?: number;
  elementLabel: string;
  statLabel: string;
  badgeLabel: string;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={`t3-live-choice-option rx-talent-node is-${family} is-${status}`}
      data-testid={testId}
      data-status={rawStatus ?? status}
      data-tier={tier}
      data-talent-primitive="node"
    >
      <div className="rx-talent-node-rail" aria-hidden="true">
        <span className={`rx-talent-orb is-${family} is-${status}`}>
          {status === 'equipped' ? (
            <Check size={15} />
          ) : status === 'locked' ? (
            <Lock size={14} />
          ) : (
            <TalentFamilyEmblem family={family} size={15} />
          )}
        </span>
        {maxTier > 0 && (
          <div className="rx-talent-tier-pips">
            {Array.from({ length: maxTier }, (_, idx) => (
              <span key={idx} className={idx < tier ? 'is-on' : ''} />
            ))}
          </div>
        )}
      </div>
      <div className="rx-talent-node-body">
        <div className="rx-talent-node-top">
          <span className={`rx-talent-family-tag is-${family}`}>
            <TalentFamilyEmblem family={family} size={11} />
            <span>{elementLabel} · {statLabel}</span>
          </span>
          <span className={`rx-talent-status-chip is-${status}`}>{badgeLabel}</span>
        </div>
        {children}
      </div>
    </article>
  );
}
