import { bestCollectionTier, collectionPlan, desiredSportCaseChance } from './collectionPlan';
import { archiveFamilyId, archiveModel, archiveTier, racketRoleOf, type ArchiveTier, type ModelId } from './archive';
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
      : t('complete: copies upgrade items', 'собрана: дубликаты идут в слияние')}
    {plan.basicMissing.length > 0 && ' · ' + t(`Basic ${6 - plan.basicMissing.length}/6`, `базовая ${6 - plan.basicMissing.length}/6`)}
    {tier < archiveTier(state.cleared) && ' · ' + t('copies upgrade this earlier series only', 'дубликаты здесь усиливают слияние только этого уровня')}
  </p>;
}

/** Quote for the selected model, next ordinary Sport case only. Neither a
 * guaranteed delivery promise nor a description of a targeted Merge purchase. */
export function CollectionDesiredChance({state,id,t,ru,quoteCompact=false}: {state: DeltaState;id:ModelId;t:Translate;ru:boolean;quoteCompact?:boolean}) {
  const archive=state.archive, model=archiveModel(id);
  if(!archive||!model||model.tier>archiveTier(state.cleared)||archive.owned.includes(id))return null;
  const chance=desiredSportCaseChance(archive,id), plan=collectionPlan(state).find(p=>p.tier===model.tier);
  if(!chance||!plan)return null;
  const percent=(value:number)=>value.toLocaleString(ru?'ru-RU':'en-US',{maximumFractionDigits:2})+'%';
  let specific:string;
  switch(chance.kind){
    case 'nominal': specific=t(`This model: about ${percent(chance.percent)}`,`Эта модель: около ${percent(chance.percent)}`);break;
    // Truncate: a repeating nominal percentage must not inflate a lower bound.
    case 'lower-bound': {
      const lower=percent(Math.floor(chance.percent*100)/100);
      specific=t(`This model: at least ${lower} from natural rolls`,`Эта модель: не менее ${lower} при обычном выпадении`);break;
    }
    case 'priority': specific=t(quoteCompact?'Wardrobe priority in the next case':'This piece has wardrobe priority in the next case','Эта вещь в приоритете следующего кейса');break;
    case 'unavailable': specific=chance.reason==='legendary'
      ? t('Not in the next case: Legendary guarantee takes priority','Не в следующем кейсе: приоритет у гарантии Legendary')
      : t('Not in the next case: another clothing piece has priority','Не в следующем кейсе: приоритет у другой вещи');break;
    case 'protected': specific=t(quoteCompact?'Discovery protection · exact chance not quoted':'Discovery protection affects this model; exact chance not quoted','Защита коллекции влияет на выпадение; точный шанс не указан');break;
  }
  const shapes=racketRoleOf(id)&&chance.kind==='nominal' ? desiredSportCaseChance(archive,archiveFamilyId(id)) : undefined;
  const newChance=plan.newChanceUnderOne?t('under 1%','меньше 1%'):plan.newChance===0?'0%':t(`at least ${plan.newChance}%`,`не менее ${plan.newChance}%`);
  return <div className="x2-small" data-testid="wx-col-desired-chance" data-chance-kind={chance.kind}>
    {!quoteCompact&&<span style={{display:'block'}}>{t('Next regular Sport case','Следующий обычный спорт-кейс')}</span>}
    <strong>{specific}</strong>{shapes?.kind==='nominal'&&<span> · {t(`Either shape: about ${percent(shapes.percent)}`,`Любая форма: около ${percent(shapes.percent)}`)}</span>}
    <span style={{display:'block'}}>{t('Any new item:','Любая новая вещь:')} {quoteCompact?<b>{newChance}</b>:newChance}{!quoteCompact&&` · ${plan.price} PP`}</span>
  </div>;
}
