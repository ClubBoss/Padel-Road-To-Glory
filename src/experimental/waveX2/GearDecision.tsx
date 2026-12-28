import { TargetReceiptOutcome } from '../collectionMastery/targetReceiptOutcome';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { masteryDuplicateOutcome, MASTERY_ROMAN } from '../bplus/equipmentMastery';
import type { ReactNode } from 'react';
import { formatCashCents } from '../../core/economy/ledger';
import { archiveModelName,displayMasteryRate } from '../bplus/archiveLabels';
import { archiveModel, type ArchiveCase, type ArchiveLoadout, type ArchiveProgress } from '../bplus/archive';
import { kitSource } from './PlaytestKit';
import { gearArt } from '../careerWorld/careerArt';
import { careerWorldPage } from '../careerWorld/flag';
import { CollectionItemArt, CollectionItemIdentity } from './CollectionItemIdentity';
import { compareToEquipped, gearDeltaText, gearVerdictText, type GearComparison } from './gearCompare';
import { formatResultCash, formatResultGear } from './resultNumbers';
import type { T } from './waveX2Model';

/** One compact line: what this item would do against the item worn in its slot. */
export function GearDeltaLine({ c, ru, t, testId = 'wx-gear-delta', compare = false, plain = false, signed }: { c: GearComparison; ru: boolean; t: T; testId?: string; compare?: boolean; plain?: boolean; signed?: (n: number) => string }) {
  const plainLabels = [['СИЛ','Сила'],['ЛОВ','Ловкость'],['КОН','Контроль'],['PWR','Power'],['AGI','Agility'],['CTL','Control']];
  const delta = gearDeltaText(c, ru, signed);
  const changes = delta.split(' · ').filter(v => !/^0\s/.test(v))
    .map(v => plainLabels.reduce((x, [short, long]) => x.replace(short!,long!),v)).join(' · ');
  return (
    <span className={`x2-small x2-delta is-${c.verdict}`} data-testid={testId} data-verdict={c.verdict}>
      <b>{gearVerdictText(c, t, compare)}</b>
      {c.verdict !== 'equipped' && c.verdict !== 'equal' && (plain ? changes : delta) && <> · {plain ? changes : delta}</>}
    </span>
  );
}

/**
 * Receipt rows for one real case. Each draw keeps its own identity; duplicate Cash is the
 * receipt's single aggregate (already credited), shown once and never allocated per item.
 */
export function ReceiptDraws({ receipt, equipped, archive, ru, t, compact = false, plain = false, casualReceipt=false, resultCash, action }: {
  receipt: ArchiveCase; equipped: ArchiveLoadout; archive?:ArchiveProgress; ru: boolean; t: T; compact?: boolean; plain?: boolean; casualReceipt?:boolean;
  resultCash?: 'included' | 'separate';
  action?: (draw: ArchiveCase['draws'][number], c: GearComparison) => ReactNode;
}) {
  const ordinary = (usePremiumVisualPilot() || archive?.rarityOverlapV1===1) && archive?.equipmentMastery === 1;
  const signed = resultCash ? (n: number) => formatResultGear(n, ru) : undefined;
  return (
    <>
      {receipt.draws.map((d, i) => {
        const m = archiveModel(d.id);
        const event=masteryDuplicateOutcome(archive,receipt,d.id);
        const level=event?MASTERY_ROMAN[event.level-1]:undefined;
        const masteryText=event?.kind==='max'?t('Already at maximum Level V. No extra power.', 'Уже максимальный уровень V. Усиления нет.')
          : event?.kind==='promoted' ? t(`Upgraded to Level ${level}: +${displayMasteryRate(event.rate,ru)}% to this item’s bonuses in ordinary Live when worn.`,
            `Теперь уровень ${level}: +${displayMasteryRate(event.rate,ru)}% к бонусам надетого предмета в обычном Live.`)
          : event ? t(`Merge progress ${event.copies}/${event.next} toward Level ${MASTERY_ROMAN.at(event.level)}; current bonus unchanged.`,
            `Прогресс улучшения ${event.copies}/${event.next} до уровня ${MASTERY_ROMAN.at(event.level)}; бонус пока не изменился.`) : undefined;
        // The visual pilot shows the same whole-kit sporting comparison as Gear.
        // The receipt callback still receives the base comparison used by its authority.
        const base = d.duplicate ? undefined : compareToEquipped(equipped, d.id);
        const c = base && ordinary ? compareToEquipped(equipped, d.id, archive) : base;
        return (
          <div key={`${i}:${d.id}`} className={`x2-unlock x2-r-${m.grade}${compact ? ' is-compact' : ''}`}
            data-testid={compact ? 'wx-case-draw' : 'wx-reward-item'} data-model={d.id} data-duplicate={d.duplicate ? 'yes' : 'no'} data-verdict={c?.verdict}>
            <CollectionItemArt id={d.id} compact={compact} />
            <div>
              <span className="x2-eyebrow x2-rarity">{d.duplicate ? t('Duplicate', 'Дубликат') : t('New gear', 'Новое снаряжение')}</span>
              {d.protection==='apparel' && <span className="x2-small" data-testid="wx-apparel-protection">
                {t('Filled a missing outfit slot', 'Заполнен недостающий слот комплекта')}
              </span>}
              <strong style={{ display: 'block', fontSize: 15 }}>{archiveModelName(t, d.id, true)}</strong>
              <CollectionItemIdentity id={d.id} t={t} />
              {!plain && !kitSource({ slot: m.slot, id: d.id }) && !(casualReceipt&&!ru&&careerWorldPage()&&gearArt(d.id)) && <span className="x2-small">{casualReceipt&&!ru?'Shared gear illustration':t('Slot icon', 'Значок слота')} </span>}
              {c && ordinary && <span className="x2-small" data-testid="pv-receipt-ordinary-scope">
                {t('Ordinary Live · Merge & outfit', 'Обычный Live · улучшения и комплект')}
              </span>}
              {c ? (action && c.verdict === 'equipped'
                ? <span role="status" data-testid="px-equipped"><GearDeltaLine plain={plain} c={c} ru={ru} t={t} signed={signed} /></span>
                : <GearDeltaLine plain={plain} c={c} ru={ru} t={t} signed={signed} />) : (
                <span className="x2-small" data-testid="wx-duplicate-note" data-merge={event?.kind}>
                  {masteryText ?? (receipt.masteryChest ? t('Exact copy counted for Merge if below maximum', 'Точная копия учитывается для улучшения до максимума') : equipped[m.slot] === d.id ? t('Already owned · equipped', 'Уже есть · надето') : t('Already owned', 'Уже есть в коллекции'))}
                </span>
              )}
            </div>
            {base && action?.(d, base)}
            {event?.kind==='promoted' && !c && action?.(d,compareToEquipped(equipped,d.id))}
          </div>
        );
      })}
      <TargetReceiptOutcome archive={archive} receipt={receipt} t={t}/>
      {receipt.masteryChest && <p className="x2-small" data-testid="wx-mastery-chest-points">
        {receipt.masteryChest.pricePpHalf>0?t('Case price: ','Цена кейса: ')+receipt.masteryChest.pricePpHalf/2+' PP · ':null}
        {receipt.masteryChest.bonusPpHalf>0?'+'+receipt.masteryChest.bonusPpHalf/2+' PP '+t('from this chest','из этого кейса'):t('No bonus PP in this chest','В этом кейсе нет бонусных PP')}
      </p>}
      {receipt.cashCents > 0 && (
        <p className="x2-small x2-dup-cash" data-testid="wx-duplicate-cash">
          {receipt.masteryChest ? t('Guaranteed chest Cash', 'Гарантированные деньги из кейса') : receipt.draws.filter(d => d.duplicate).length > 1 ? t('Duplicates', 'Дубликаты') : t('Duplicate', 'Дубликат')}
          {' → '}+{resultCash ? formatResultCash(receipt.cashCents, ru) : formatCashCents(receipt.cashCents)}{' · '}
          {resultCash === 'separate' ? t('credited separately from Match Cash', 'зачислено отдельно от денег за сет')
            : compact ? t('added to Cash', 'зачислено в деньги') : t('included in Cash above', 'уже в сумме выше')}
        </p>
      )}
    </>
  );
}
