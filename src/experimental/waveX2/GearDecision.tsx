import { Check, Crosshair, Flame, Footprints, Mountain } from 'lucide-react';
import { TargetReceiptOutcome } from '../collectionMastery/targetReceiptOutcome';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { masteryDuplicateOutcome, MASTERY_ROMAN } from '../bplus/equipmentMastery';
import type { ReactNode } from 'react';
import { formatCashCents } from '../../core/economy/ledger';
import { archiveModelName, archiveRarityName, displayMasteryRate } from '../bplus/archiveLabels';
import { nativeRarity } from '../bplus/rarityPool';
import { archiveModel, type ArchiveCase, type ArchiveLoadout, type ArchiveProgress } from '../bplus/archive';
import { kitSource } from './PlaytestKit';
import { gearArt } from '../careerWorld/careerArt';
import { careerWorldPage } from '../careerWorld/flag';
import { CollectionItemArt, CollectionItemIdentity } from './CollectionItemIdentity';
import { compareToEquipped, gearDeltaText, gearVerdictText, signedGear, type GearComparison } from './gearCompare';
import { signedGearPoints } from './statPointsDisplay';
import { formatResultCash, formatResultGear } from './resultNumbers';
import type { T } from './waveX2Model';

/** One compact line: what this item would do against the item worn in its slot. */
export function GearDeltaLine({ c, ru, t, testId = 'wx-gear-delta', compare = false, plain = false, signed }: { c: GearComparison; ru: boolean; t: T; testId?: string; compare?: boolean; plain?: boolean; signed?: (n: number) => string }) {
  const plainLabels = [['СИЛ','Сила'],['ЛОВ','Ловкость'],['КОН','Контроль'],['PWR','Power'],['AGI','Agility'],['CTL','Control'],['END','Endurance']];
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

function VisualStatChips({ c, ru, signed }: { c: GearComparison; ru: boolean; signed?: (n: number) => string }) {
  if (c.verdict === 'equipped') return <span className="cn-stat-chips" data-testid="wx-gear-delta" data-verdict="equipped"><span className="cn-stat-chip is-gain"><Check size={13} aria-hidden="true" /> Equipped</span></span>;
  const rows = [
    { key: 'power', val: c.deltas.power, Icon: Flame, label: ru ? 'Сила' : 'Power' },
    { key: 'agility', val: c.deltas.agility, Icon: Footprints, label: ru ? 'Ловкость' : 'Agility' },
    { key: 'control', val: c.deltas.control, Icon: Crosshair, label: ru ? 'Контроль' : 'Control' },
    ...(c.enduranceDelta===undefined?[]:[{key:'endurance',val:c.enduranceDelta,Icon:Mountain,label:'Endurance'}]),
  ].filter(r => Math.abs(r.val) > 1e-6);
  const fmt = (n: number) => {
    if (signed) return signed(n);
    const num = Number(Math.abs(n).toFixed(2));
    return `${n > 0 ? '+' : '−'}${num}`;
  };
  const verdictBadge = c.verdict === 'upgrade' || c.verdict === 'starter'
    ? { tone: 'gain', label: 'Upgrade' }
    : c.verdict === 'mixed'
      ? { tone: 'mix', label: 'Trade-off' }
      : c.verdict === 'weaker'
        ? { tone: 'loss', label: 'Weaker than worn' }
        : { tone: 'same', label: 'Same stats as worn' };
  return <div className="cn-receipt-verdict-wrap" data-testid="wx-gear-delta" data-verdict={c.verdict}>
    <span className={`cn-receipt-verdict is-${verdictBadge.tone}`}>{verdictBadge.label}</span>
    <span className="cn-stat-chips">
      {rows.map(({ key, val, Icon, label }) => (
        <span key={key} className={`cn-stat-chip ${val > 0 ? 'is-gain' : 'is-loss'}`} aria-label={`${label} ${key==='endurance'?signedGear(val):fmt(val)}`}>
          <Icon size={13} aria-hidden="true" /><b>{key==='endurance'?signedGear(val):fmt(val)}</b><i aria-hidden="true">{val > 0 ? '▲' : '▼'}</i>
        </span>
      ))}
      {!rows.length && <span className="cn-stat-chip">= Same stats</span>}
    </span>
  </div>;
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
  const signed = (archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)))?(n:number)=>signedGearPoints(n,archive):resultCash ? (n: number) => formatResultGear(n, ru) : undefined;
  return (
    <>
      {receipt.draws.map((d, i) => {
        const m = archiveModel(d.id);
        const event=masteryDuplicateOutcome(archive,receipt,d.id);
        const level=event?MASTERY_ROMAN[event.level-1]:undefined;
        const masteryText=archive?.manualMergeV1&&d.duplicate?'Exact copy saved. Claim upgrades in Collection.':event?.kind==='max'?t('Already at maximum Level 5. No extra power.', 'Уже максимальный уровень V. Усиления нет.')
          : event?.kind==='promoted' ? t(`Upgraded to Level ${event.level}: +${displayMasteryRate(event.rate,ru)}% to this item’s bonuses in ordinary Live when worn.`,
            `Теперь уровень ${level}: +${displayMasteryRate(event.rate,ru)}% к бонусам надетого предмета в обычном Live.`)
          : event ? t(`${event.copies}/${event.next} copies toward Level ${event.level+1}; current bonus unchanged.`,
            `Прогресс улучшения ${event.copies}/${event.next} до уровня ${MASTERY_ROMAN.at(event.level)}; бонус пока не изменился.`) : undefined;
        // The visual pilot shows the same whole-kit sporting comparison as Gear.
        // The receipt callback still receives the base comparison used by its authority.
        const base = d.duplicate ? undefined : compareToEquipped(equipped, d.id,(archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)))?archive:undefined);
        const c = base && ordinary ? compareToEquipped(equipped, d.id, archive) : base;
        return (
          <div key={`${i}:${d.id}`} className={`x2-unlock x2-r-${m.grade}${compact ? ' is-compact' : ''}`}
            data-testid={compact ? 'wx-case-draw' : 'wx-reward-item'} data-model={d.id} data-duplicate={d.duplicate ? 'yes' : 'no'} data-verdict={c?.verdict}>
            <CollectionItemArt id={d.id} compact={compact} />
            <div>
              {!casualReceipt && <span className="x2-eyebrow x2-rarity">{d.duplicate ? t('Duplicate', 'Дубликат') : t('New gear', 'Новое снаряжение')}</span>}
              {d.protection==='apparel' && <span className="x2-small" data-testid="wx-apparel-protection">
                {t('Filled a missing outfit slot', 'Заполнен недостающий слот комплекта')}
              </span>}
              <strong style={{ display: 'block', fontSize: casualReceipt ? 17 : 15 }}>{casualReceipt ? archiveModelName(t, d.id, true).split(' · ')[0] : archiveModelName(t, d.id, true)}</strong>
              {casualReceipt
                ? <span className="cn-item-pills"><i data-grade={m.grade}>{(archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)))?nativeRarity(d.id)?.replace(/^./,c=>c.toUpperCase()):archiveRarityName(t, m.grade)}</i>{archive?.rarityPoolV1!==4&&(archive?.rarityPoolV1!==5&&(archive?.rarityPoolV1!==6&&archive?.rarityPoolV1!==7))&&<i>T{m.tier}</i>}</span>
                : <CollectionItemIdentity id={d.id} t={t} />}
              {!plain && !kitSource({ slot: m.slot, id: d.id }) && !(casualReceipt&&!ru&&careerWorldPage()&&gearArt(d.id)) && <span className="x2-small">{casualReceipt&&!ru?'Shared gear illustration':t('Slot icon', 'Значок слота')} </span>}
              {c && ordinary && <span className="x2-small" data-testid="pv-receipt-ordinary-scope">
                {(archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)))?'Gear points · ordinary Live':t('Ordinary Live · upgrades & outfit', 'Обычный Live · улучшения и комплект')}
              </span>}
              {c ? (casualReceipt
                ? <VisualStatChips c={c} ru={ru} signed={signed} />
                : action && c.verdict === 'equipped'
                  ? <span role="status" data-testid="px-equipped"><GearDeltaLine plain={plain} c={c} ru={ru} t={t} signed={signed} /></span>
                  : <GearDeltaLine plain={plain} c={c} ru={ru} t={t} signed={signed} />) : (
                <span className="x2-small" data-testid="wx-duplicate-note" data-merge={event?.kind}>
                  {masteryText ?? (receipt.masteryChest ? t('Exact copy counted toward the next level if below maximum', 'Точная копия учитывается для улучшения до максимума') : equipped[m.slot] === d.id ? t('Already owned · equipped', 'Уже есть · надето') : t('Already owned', 'Уже есть в коллекции'))}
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
