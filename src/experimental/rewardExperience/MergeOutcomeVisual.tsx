import { ArrowUpRight, Crown, Layers, Sparkles, TrendingUp } from 'lucide-react';
import { type ArchiveCase, type ArchiveProgress, type ModelId } from '../bplus/archive';
import {displayMasteryRate} from '../bplus/archiveLabels';
import {
  EQUIPMENT_MASTERY_THRESHOLDS,
  MASTERY_ROMAN,
  masteryDuplicateOutcome,
  masteryItemRate,
} from '../bplus/equipmentMastery';
import type { T } from '../waveX2/waveX2Model';

/**
 * Visual Duplicate & Automatic Merge Outcome indicator (Priority 2).
 *
 * Strictly projects authoritative `masteryDuplicateOutcome(archive, receipt, id)`
 * with no predicted or per-item rounded Live gain.
 * Visually distinguishes:
 * - New Item
 * - Duplicate Progress (segmented meter toward next Roman Level)
 * - Automatic Level Up (Level X -> Level Y)
 * - Maximum Level V
 */
export function MergeOutcomeVisual({
  archive,
  receipt,
  id,
  duplicate,
  t,
}: {
  archive?: ArchiveProgress;
  receipt: ArchiveCase;
  id: ModelId;
  duplicate: boolean;
  t: T;
}) {
  if (!duplicate) {
    return (
      <div className="rx-merge-strip is-new" data-testid="rx-merge-outcome" data-outcome="new">
        <span className="rx-merge-badge is-new">
          <Sparkles size={12} aria-hidden="true" />
          <span>{t('New Item', 'Новый предмет')}</span>
        </span>
      </div>
    );
  }

  const formatRate=(n:number)=>displayMasteryRate(n,t('en','ru')==='ru');
  const event = masteryDuplicateOutcome(archive, receipt, id);
  if (!event) {
    return (
      <div className="rx-merge-strip is-duplicate" data-testid="rx-merge-outcome" data-outcome="duplicate">
        <span className="rx-merge-badge is-duplicate">
          <Layers size={12} aria-hidden="true" />
          <span>{t('Duplicate', 'Дубликат')}</span>
        </span>
      </div>
    );
  }

  const currentRoman = MASTERY_ROMAN[event.level - 1]!;
  const prevRoman = event.level > 1 ? MASTERY_ROMAN[event.level - 2]! : 'I';
  const nextRoman = MASTERY_ROMAN.at(event.level) ?? 'V';

  if (event.kind === 'max') {
    return (
      <div className="rx-merge-strip is-max" data-testid="rx-merge-outcome" data-outcome="max">
        <span className="rx-merge-badge is-max">
          <Crown size={12} aria-hidden="true" />
          <span>{t('Max Level 5', 'Макс. уровень V')}</span>
        </span>
        <span className="rx-merge-rate x2-num">{t('No additional sporting power', 'Без дополнительного усиления')}</span>
      </div>
    );
  }

  if (event.kind === 'promoted') {
    return (
      <div className="rx-merge-strip is-promoted" data-testid="rx-merge-outcome" data-outcome="promoted">
        <div className="rx-merge-promoted-head">
          <span className="rx-merge-badge is-promoted">
            <TrendingUp size={12} aria-hidden="true" />
            <span>{t('Auto Upgrade', 'Автоулучшение')}</span>
          </span>
          <span className="rx-merge-level-jump x2-num" data-testid="rx-merge-level-jump">
            {t('Lv', 'Ур.')} {t(String(event.level-1),prevRoman)} <ArrowUpRight size={12} aria-hidden="true" /> <strong>{t(String(event.level),currentRoman)}</strong>
          </span>
          <span className="rx-merge-rate is-promoted x2-num">{formatRate(masteryItemRate(archive,id,EQUIPMENT_MASTERY_THRESHOLDS[event.level-2]!))}% → +{formatRate(event.rate)}%</span>
        </div>
        <div className="rx-merge-level-track" aria-label={t(`Level ${event.level} of 5`, `Уровень ${currentRoman} из V`)}>
          {MASTERY_ROMAN.map((level,index)=><span key={level} data-achieved={index<event.level}
            data-current={index===event.level-1}>{t(String(index+1),level)}</span>)}
        </div>
      </div>
    );
  }

  // kind === 'progress': duplicate counted toward the next level
  const tierStart = EQUIPMENT_MASTERY_THRESHOLDS[event.level - 1]!;
  const tierGoal = event.next;
  const totalSlots = Math.max(1, tierGoal - tierStart);
  const filledSlots = Math.max(0, Math.min(totalSlots, event.copies - tierStart));
  const nextRate = formatRate(masteryItemRate(archive,id,tierGoal));

  return (
    <div className="rx-merge-strip is-progress" data-testid="rx-merge-outcome" data-outcome="progress">
      <div className="rx-merge-progress-head">
        <span className="rx-merge-badge is-progress">
          <Layers size={12} aria-hidden="true" />
          <span>{t('Copy +1', 'Копия +1')}</span>
        </span>
        <span className="rx-merge-copies x2-num">
          {filledSlots}/{totalSlots} → {t('Lv', 'Ур.')} {t(String(Math.min(event.level+1,5)),nextRoman)} (+{nextRate}%)
        </span>
      </div>
      <div
        className="rx-merge-segments"
        role="progressbar"
        aria-label={t(
          `Upgrade progress ${filledSlots} of ${totalSlots} toward Level ${Math.min(event.level+1,5)}`,
          `Прогресс улучшения ${filledSlots} из ${totalSlots} до уровня ${nextRoman}`,
        )}
        aria-valuemin={0}
        aria-valuemax={totalSlots}
        aria-valuenow={filledSlots}
      >
        {Array.from({ length: totalSlots }, (_, idx) => (
          <span
            key={idx}
            className={`rx-merge-seg${idx < filledSlots ? ' is-filled' : ''}${idx === filledSlots - 1 ? ' is-latest' : ''}`}
          />
        ))}
      </div>
    </div>
  );
}
