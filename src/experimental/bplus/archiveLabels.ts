import { rarityPoolModel } from './rarityPool';
import { ARCHIVE_SLOTS, ARCHIVE_GRADES, racketRoleOf, archiveModel, type ArchiveCase, type ArchiveTier } from './archive';

import { careerWorldPage } from '../careerWorld/flag';

// Lightweight shared presentation; importing a model name must not load legacy gear screens.
type Translate = (en: string, ru: string) => string;
export const localize = (t: Translate, pair: readonly [string, string]) => t(pair[0], pair[1]);
export const slots = {
  racket: ['Racket', 'Ракетка'], shoes: ['Shoes', 'Кроссовки'], jersey: ['Jersey', 'Футболка'],
  shorts: ['Shorts', 'Шорты'], overgrip: ['Overgrip', 'Обмотка'], wristband: ['Wristband', 'Напульсник'],
} as const;
export const grades = {
  common: ['Common', 'Обычная'], rare: ['Rare', 'Редкая'], epic: ['Epic', 'Эпическая'], legendary: ['Legendary', 'Легендарная'],
} as const;
export const tierLabel = (t: Translate, tier: number) => t('Tier', 'Уровень') + ' ' + tier;
export const series = { 1: ['Backyard', 'Задний двор'], 2: ['Northglass', 'Северное стекло'], 3: ['Saltline', 'Солтлайн'], 4: ['Crown', 'Корона'] } as const;
export const identity = { common: ['Rally', 'Ралли'], rare: ['Match', 'Матч'], epic: ['Pro', 'Про'], legendary: ['Signature', 'Сигнатура'] } as const;
/** Stable series (tier) and identity (grade) names, shared with the private Gear collection. */
export const archiveSeriesName = (t: Translate, tier: ArchiveTier) => localize(t, series[tier]);
export const archiveIdentityName = (t: Translate, grade: typeof ARCHIVE_GRADES[number]) => localize(t, identity[grade]);
export const archiveRarityName = (t: Translate, grade: typeof ARCHIVE_GRADES[number]) => localize(t, grades[grade]);
/** The racket's direction inside a name: a plain word in Career World, the older working name elsewhere. */
export const racketRoleName = (t: Translate, role: 'drive' | 'precision') =>
  careerWorldPage() ? ' · ' + (role === 'drive' ? t('Power', 'Сила') : t('Control', 'Контроль')) : role === 'drive' ? ' Drive' : ' Precision';
export const archiveModelName = (t: Translate, id: ArchiveCase['draws'][number]['id'], stable = false) => {
  const pool=rarityPoolModel(id);
  if(pool)return pool.role[0]!.toUpperCase()+pool.role.slice(1)+' '+slots[pool.slot][0]+' · '+pool.rarity[0]!.toUpperCase()+pool.rarity.slice(1);
  const item = archiveModel(id);
  const role = racketRoleOf(id);
  const slotName = localize(t, slots[item.slot]) + (role ? racketRoleName(t, role) : '');
  return (stable ? localize(t, series[item.tier]) + ' ' + localize(t, identity[item.grade]) + ' ' + slotName : slotName) + ' · ' + localize(t, grades[item.grade]) + ' · ' + tierLabel(t, item.tier);
};
/** Series, and grade with the racket's own direction, for places that already show the slot. */
export const archiveShortName = (t: Translate, id: ArchiveCase['draws'][number]['id']): readonly [string, string] => {
  const pool=rarityPoolModel(id);
  if(pool)return [pool.rarity[0]!.toUpperCase()+pool.rarity.slice(1),pool.role[0]!.toUpperCase()+pool.role.slice(1)];
  const item = archiveModel(id), role = racketRoleOf(id);
  return [localize(t, series[item.tier]), localize(t, identity[item.grade]) + (role ? ' · ' + (role === 'drive' ? t('Power', 'Сила') : t('Control', 'Контроль')) : '')];
};

// Presentation-only ownership projection; borrowed/equipped items never count independently.
export function basicCollectionSlots(owned: readonly ArchiveCase['draws'][number]['id'][], tier: ArchiveTier) {
  return ARCHIVE_SLOTS.filter(slot => owned.some(id => {
    const item = archiveModel(id);
    return item.tier === tier && item.slot === slot;
  }));
}

/** Localized display only; preserve the exact authority value for all calculations. */
export const displayMasteryRate = (rate:number, ru=false) =>
  rate.toLocaleString(ru?'ru-RU':'en-US',{maximumFractionDigits:1});
