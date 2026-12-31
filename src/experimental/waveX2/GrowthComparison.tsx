import type { PrimaryAxisId } from '../../core/types';
import { statPoints } from './statPointsDisplay';
import { gearValue, signedGear } from './gearCompare';
import type { T } from './waveX2Model';

export function growthComparison({ axis, base, beforeRank, afterRank = beforeRank, beforeKit, afterKit = beforeKit }: {
  axis: PrimaryAxisId;
  base: number;
  beforeRank: number;
  afterRank?: number;
  beforeKit: number;
  afterKit?: number;
}) {
  return { axis, base, beforeRank, afterRank, beforeKit, afterKit,
    current:base + beforeRank + beforeKit, after:base + afterRank + afterKit };
}

export function growthComparisonScope(t: T) {
  return t('Base + development + kit, before separate racket tuning and one-set effects.',
    'База + развитие + экипировка, до отдельной настройки ракетки и эффектов на один сет.');
}

export function GrowthComparison({ comparison: c, t, compact = false,integerGear=false }: {
  integerGear?:boolean;
  comparison: ReturnType<typeof growthComparison>; t: T; compact?: boolean;
}) {
  if(integerGear)return <span data-testid={`growth-comparison-${c.axis}`}>Body rank {c.base+c.beforeRank} → <b>{c.base+c.afterRank}</b><small style={{display:'block'}}>Gear points {signedGear(statPoints(c.beforeKit))}{c.beforeKit!==c.afterKit?' → '+signedGear(statPoints(c.afterKit)):' unchanged'}. Gear does not qualify permanent techniques.</small></span>;
  const beforeRank = signedGear(c.beforeRank), afterRank = signedGear(c.afterRank);
  const beforeKit = signedGear(gearValue(c.beforeKit)), afterKit = signedGear(gearValue(c.afterKit));
  return <span data-testid={`growth-comparison-${c.axis}`}>
    <span>{gearValue(c.current)} → <b>{gearValue(c.after)}</b></span>{' '}
    {compact ? <small style={{display:'block'}}>
      {t(`Base ${gearValue(c.base)} · Rank ${beforeRank}`, `База ${gearValue(c.base)} · Ранг ${beforeRank}`)}<br />
      {t(`Kit ${beforeKit}`, `Экип. ${beforeKit}`)}{beforeKit !== afterKit ? ' → ' + afterKit : ''}
    </small> : <small style={{display:'block'}}>
      {t(`Base ${gearValue(c.base)}`, `База ${gearValue(c.base)}`)} · {c.beforeRank === c.afterRank
        ? t(`Development rank ${beforeRank} unchanged`, `Ранг развития ${beforeRank} без изменений`)
        : t(`Development rank ${beforeRank} → ${afterRank}`, `Ранг развития ${beforeRank} → ${afterRank}`)} · {c.beforeKit === c.afterKit
        ? t(`Worn kit bonus ${beforeKit} unchanged`, `Бонус надетой экипировки ${beforeKit} без изменений`)
        : t(`Worn kit bonus ${beforeKit} → ${afterKit}`, `Бонус экипировки ${beforeKit} → ${afterKit}`)}
    </small>}
    {!compact && <small style={{display:'block'}}>{growthComparisonScope(t)}</small>}
  </span>;
}
