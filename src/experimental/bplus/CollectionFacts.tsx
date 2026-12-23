import { bestCollectionTier, collectionPlan } from './collectionPlan';
import { archiveTier, type ArchiveTier } from './archive';
import type { DeltaState } from '../w19/deltaEngine';

type Translate = (en: string, ru: string) => string;

export function CollectionFacts({ state, tier, t }: { state: DeltaState; tier: ArchiveTier; t: Translate }) {
  const plan = collectionPlan(state).find(x => x.tier === tier);
  if (!plan) return null;
  const best = bestCollectionTier(state)?.tier === tier && tier < archiveTier(state.cleared);
  return <p className="text-sm" data-testid={'archive-collection-facts-'+tier}>
    {best && <strong>{t('Best for the collection','Лучше всего для коллекции')} · </strong>}
    {t('Collection','Коллекция')} {plan.owned}/{plan.total} · {plan.owned < plan.total && plan.newChance === 100
      ? t("each case adds a model you don't own", 'каждый кейс даёт новую модель')
      : plan.owned < plan.total && plan.newChanceUnderOne
      ? t("under 1% chance of a model you don't own", 'шанс новой модели меньше 1%')
      : plan.owned < plan.total
      ? t(`at least ${plan.newChance}% chance of a model you don't own`, `шанс новой модели не меньше ${plan.newChance}%`)
      : t('complete: duplicates advance Merge', 'собрана: дубликаты идут в слияние')}
    {plan.basicMissing.length > 0 && ' · ' + t(`Basic ${6 - plan.basicMissing.length}/6`, `базовая ${6 - plan.basicMissing.length}/6`)}
    {tier < archiveTier(state.cleared) && ' · ' + t('duplicates here advance lower-tier Merge only', 'дубликаты здесь усиливают слияние только этого уровня')}
  </p>;
}

