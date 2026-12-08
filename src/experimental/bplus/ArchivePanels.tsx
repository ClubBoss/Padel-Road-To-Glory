import { useState } from 'react';
import { Footprints, Shirt, Watch, Grip, Scissors } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { FrameArt } from '../v10b/EquipmentPanels';
import type { DeltaState } from '../w19/deltaEngine';
import {
  ARCHIVE_SLOTS, ARCHIVE_TIERS, archiveModel, archivePrice, archivePurchaseAllowed, archiveTarget, archiveTier,
  buyArchiveCase, equipArchiveModel, type ArchiveCase, type ArchiveRequest, type ArchiveSlot, type ArchiveTier,
} from './archive';

type Translate = (en: string, ru: string) => string;
const localize = (t: Translate, pair: readonly [string, string]) => t(pair[0], pair[1]);
interface PanelProps {
  state: DeltaState;
  active: boolean;
  action: (change: (s: DeltaState) => DeltaState) => Promise<void>;
  t: Translate;
}
const control = 'padel-control min-h-[44px] px-2';
const slots = {
  racket: ['Racket', 'Ракетка'], shoes: ['Shoes', 'Кроссовки'], jersey: ['Jersey', 'Футболка'],
  shorts: ['Shorts', 'Шорты'], overgrip: ['Overgrip', 'Обмотка'], wristband: ['Wristband', 'Напульсник'],
} as const;
const grades = {
  common: ['Common', 'Обычная'], rare: ['Rare', 'Редкая'], epic: ['Epic', 'Эпическая'], legendary: ['Legendary', 'Легендарная'],
} as const;
const icons = { shoes: Footprints, jersey: Shirt, shorts: Scissors, overgrip: Grip, wristband: Watch };
const tierLabel = (t: Translate, tier: number) => t('Tier', 'Уровень') + ' ' + tier;
const modelName = (t: Translate, id: ArchiveCase['draws'][number]['id']) => {
  const item = archiveModel(id);
  return localize(t, slots[item.slot]) + ' · ' + localize(t, grades[item.grade]) + ' · ' + tierLabel(t, item.tier);
};

function ArchiveArt({ slot }: { slot: ArchiveSlot }) {
  if (slot === 'racket') return <FrameArt item="club-drive" className="!size-8"/>;
  const Icon = icons[slot];
  return <Icon size={24} aria-hidden="true"/>;
}

export function ArchiveReceipt({ receipt, t }: { receipt: ArchiveCase; t: Translate }) {
  return <section className="padel-inset rounded-lg p-2 text-sm" data-testid="archive-receipt">
    <h3 className="font-semibold">{receipt.kind === 'earned' ? t('Earned case', 'Заработанный кейс') :
      receipt.kind === 'focus' ? t('Focus case', 'Целевой кейс') : t('Sport case', 'Спортивный кейс')} · {tierLabel(t, receipt.tier)}</h3>
    <ul>{receipt.draws.map((item, index) => <li key={index}>
      {modelName(t, item.id)} · {item.duplicate ? t('Duplicate', 'Дубликат') : t('Added to collection', 'Добавлено в коллекцию')}
      {item.protection === 'focus' && ' · ' + t('Focus guarantee', 'Целевая гарантия')}
    </li>)}</ul>
    <p>{receipt.ppHalf > 0 ? '+' : ''}{receipt.ppHalf / 2} PP
      {receipt.cashCents > 0 && ' · +' + formatCashCents(receipt.cashCents) + ' ' + t('for duplicates', 'за дубликаты')}</p>
  </section>;
}

export function ArchiveLocker({ state, action, active, t }: PanelProps) {
  const archive = state.archive!;
  const [tier, setTier] = useState<ArchiveTier | 0>(0);
  const filtered = archive.owned.filter(id => !tier || archiveModel(id).tier === tier);
  return <section className="padel-panel rounded-xl p-3 flex flex-col gap-3" data-testid="archive-locker">
    <h2 className="font-bold">{t('Equipment', 'Экипировка')}</h2>
    <ul className="grid grid-cols-2 gap-2">
      {ARCHIVE_SLOTS.map(slot => {
        const id = archive.equipped[slot];
        return <li key={slot} className="padel-inset rounded-lg p-2 text-sm"><ArchiveArt slot={slot}/>
          <strong>{localize(t, slots[slot])}</strong>
          <p>{id ? localize(t, grades[archiveModel(id).grade]) + ' · ' + tierLabel(t, archiveModel(id).tier) : t('Starter kit', 'Стартовый комплект')}</p>
        </li>;
      })}
    </ul>
    <h3 className="font-semibold">{t('Collection', 'Коллекция')} · {archive.owned.length}</h3>
    <label>
      <span className="sr-only">{t('Collection tier', 'Уровень предметов коллекции')}</span>
      <select className={control} value={tier} onChange={e => setTier(Number(e.target.value) as ArchiveTier | 0)}>
        <option value={0}>{t('All tiers', 'Все уровни')}</option>
        {ARCHIVE_TIERS.map(value => <option key={value} value={value}>{tierLabel(t, value)}</option>)}
      </select>
    </label>
    {state.draft && <p>{t('Finish the saved set to change equipment.', 'Завершите сохранённый сет, чтобы сменить экипировку.')}</p>}
    {filtered.length === 0 && <p>{t('No models collected here yet.', 'Здесь пока нет предметов коллекции.')}</p>}
    <ul className="flex flex-col gap-2">
      {filtered.map(id => {
        const model = archiveModel(id);
        const current = archive.equipped[model.slot];
        const previous = current ? archiveModel(current).bonus : { power: 0, agility: 0, control: 0 };
        const equipped = current === id;
        const delta = (axis: keyof typeof previous) => {
          const value = Math.round((model.bonus[axis] - previous[axis]) * 100) / 100;
          return (value > 0 ? '+' : '') + value;
        };
        return <li key={id} className="padel-inset rounded-lg p-2 text-sm">
          <strong>{modelName(t, id)}</strong>
          {equipped ? <p>{t('Equipped', 'Экипировано')}</p> : <>
            <p>{t('Power', 'Сила')} {delta('power')} · {t('Agility', 'Ловкость')} {delta('agility')} · {t('Control', 'Контроль')} {delta('control')}</p>
            <button type="button" className={control} aria-label={t('Equip', 'Экипировать') + ' ' + modelName(t, id)}
              disabled={!active || Boolean(state.draft)} onClick={() => void action(s => equipArchiveModel(s, id, archive.revision))}>
              {t('Equip', 'Экипировать')}
            </button>
          </>}
        </li>;
      })}
    </ul>
  </section>;
}

export function ArchiveShop({ state, action, active, t }: PanelProps) {
  const archive = state.archive!;

  let latest: ArchiveCase | undefined;
  for (const entry of archive.cases) if (entry.kind !== 'earned') latest = entry;
  return <section className="padel-panel rounded-xl p-3 flex flex-col gap-3" data-testid="archive-shop">
    <h2 className="font-bold">{t('Equipment shop', 'Магазин экипировки')} · B+</h2>
    <p>{t('Earned PP', 'Заработанные PP')}: <strong>{archive.ppHalf / 2}</strong> · {t('Sets toward next PP award', 'Сеты до следующей награды PP')} {state.matchSeq % 8}/8</p>
    {state.draft && <p>{t('Finish the saved set to buy a case.', 'Завершите сохранённый сет, чтобы купить кейс.')}</p>}
    {ARCHIVE_TIERS.map(tier => <details key={tier} className="padel-inset rounded-lg p-2" open={tier === archiveTier(state.cleared) || undefined}>
      <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">
        {tierLabel(t, tier)}{tier > archiveTier(state.cleared) && ' · ' + t('Locked by title', 'Откроется после титула')}
      </summary>
      {tier > archiveTier(state.cleared) ? <p>{t('Win the prior tier title to open this shop.', 'Выиграйте титул предыдущего уровня, чтобы открыть этот магазин.')}</p> : <>
        <p>{t('Sport · one draw','Спортивный · один предмет')} · {archivePrice(tier, { kind: 'sport' })} PP</p>
        <button type="button" className={control} disabled={!active || !archivePurchaseAllowed(state, tier, { kind: 'sport' }, archive.revision)}
          onClick={() => void action(s => buyArchiveCase(s, tier, { kind: 'sport' }, archive.revision))}>
          {t('Buy & open Sport', 'Купить и открыть спортивный')}
        </button>
        {archive.mode === 'focus' && <FocusOffer state={state} tier={tier} active={active} t={t}
          choose={request => void action(s => buyArchiveCase(s, tier, request, archive.revision))}/>}
        <p className="mt-2 text-xs">{tier < 3 ? t('Base draw: Common 80%, Rare 19%, Epic 1%.', 'Базовые шансы: обычная 80%, редкая 19%, эпическая 1%.') :
          t('Base draw: Common 79%, Rare 19%, Epic 1%, Legendary 1%.', 'Базовые шансы: обычная 79%, редкая 19%, эпическая 1%, легендарная 1%.')}</p>
        <p className="text-xs">{t('Duplicate protection: a duplicate non-Legendary first draw may fill a missing slot; after two all-duplicate cases in this tier it may award an unowned non-Legendary model.', 'Защита: дубликат первого предмета ниже легендарного может заполнить пустую ячейку; после двух кейсов только с дубликатами на этом уровне может выпасть новый предмет ниже легендарного.')}</p>
      </>}
    </details>)}
    {latest && <div role="status"><ArchiveReceipt receipt={latest} t={t}/></div>}
  </section>;
}

function FocusOffer({ state, tier, active, t, choose }: Omit<PanelProps, 'action'> & { tier: ArchiveTier; choose: (request: ArchiveRequest) => void }) {
  const archive = state.archive!;
  const [slot, setSlot] = useState<ArchiveSlot>('racket');
  const request = { kind: 'focus', slot } as const;
  const target = archiveTarget(tier, slot);
  const owned = archive.owned.includes(target);
  const misses = archive.focus[target] ?? 0;
  return <div className="mt-2 border-t border-white/15 pt-2">
    <p>{t('Focus · ordinary draw + Rare or higher in a chosen slot','Целевой · обычный предмет и редкий или выше в выбранной ячейке')} · {archivePrice(tier, request)} PP</p>
    <label className="flex flex-wrap items-center gap-2">{t('Focus slot', 'Целевая ячейка')}
      <select className={control} value={slot} onChange={e => setSlot(e.target.value as ArchiveSlot)}>
        {ARCHIVE_SLOTS.map(value => <option key={value} value={value}>{localize(t, slots[value])}</option>)}
      </select>
    </label>
    <p className="text-xs">{owned ? t('This tier’s target is already collected.', 'Целевой предмет этого уровня уже в коллекции.') :
      t('Declared target: ', 'Целевой предмет: ') + modelName(t, target) + ' · ' + misses + '/2 ' +
      t('misses before the next Focus second-draw guarantee', 'промахов до гарантии во втором розыгрыше')}</p>
    <p className="text-xs">{tier < 3 ? t('Natural second draw: Rare 85%, Epic 15%.', 'Второй розыгрыш: редкая 85%, эпическая 15%.') :
      t('Natural second draw: Rare 85%, Epic 14%, Legendary 1%.', 'Второй розыгрыш: редкая 85%, эпическая 14%, легендарная 1%.')}</p>
    <button type="button" className={control} disabled={!active || !archivePurchaseAllowed(state, tier, request, archive.revision)}
      onClick={() => choose(request)}>{t('Buy & open Focus', 'Купить и открыть целевой')}</button>
  </div>;
}
