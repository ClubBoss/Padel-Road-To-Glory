import { ARCHIVE_GRADES, ARCHIVE_SLOTS, ARCHIVE_TIERS, archiveFamilyId, archiveModel, type ArchiveProgress } from './archive';
import { archiveModelName, archiveSeriesName, displayMasteryRate } from './archiveLabels';
import { EQUIPMENT_MASTERY_THRESHOLDS, masteryCopies, masteryLevel, masteryItemRate, masteryLoadoutBonus } from './equipmentMastery';

export function EquipmentMasteryPanel({archive,ru}:{archive:ArchiveProgress;ru:boolean}) {
  if(archive.equipmentMastery!==1) return null;
  const t=(en:string,rus:string)=>ru?rus:en;
  const gradeName={common:t('Common','Обычные'),rare:t('Rare','Редкие'),epic:t('Epic','Эпические'),legendary:t('Legendary','Легендарные')};
  const axes={power:t('Power','Сила'),agility:t('Agility','Ловкость'),control:t('Control','Контроль')};
  const progress=masteryCopies(archive.cases);
  const wornTotal=masteryLoadoutBonus(archive,archive.equipped,id=>archiveModel(id).bonus);
  return <details className="padel-panel rounded-xl p-3" data-testid="equipment-mastery">
    <summary>{archive.incremental3V1===1?t('Equipment upgrades','Мастерство экипировки · слияние'):t('Equipment Mastery (local test)','Мастерство экипировки (локальная проба)')}</summary>
    <p>{t('Each chest grants one item and Cash, with a chance of PP. An exact duplicate automatically upgrades that item over time. Past Cash payouts do not become copies.',
      'В каждом кейсе один предмет и деньги, иногда PP. Точный дубликат автоматически развивает этот предмет. Уже выплаченные деньги не превращаются в копии.')}</p>
    <p>{archive.outfitStyles===1
      ? t('Item upgrade bonuses apply to worn items in ordinary Live only. Four-piece outfit bonuses are separate.', 'Улучшения действуют только на надетые вещи в обычном Live. Бонусы комплекта из четырёх вещей учитываются отдельно.')
      : t('Bonuses apply to worn items in ordinary Live only. No full-set bonus.','Улучшения действуют только на надетые вещи в обычном Live. Бонуса за полный комплект нет.')}</p>
    <p data-testid="equipment-mastery-total">{t('Total worn upgrade bonus after rounding: ','Всего от улучшений надетых вещей после округления: ')}
      {(Object.keys(wornTotal) as (keyof typeof wornTotal)[]).filter(axis=>wornTotal[axis]>0).map(axis=>axes[axis]+' +'+(wornTotal[axis]/100).toLocaleString(ru?'ru-RU':'en-US')).join(' · ') || t('none','нет')}</p>
    <ul>{archive.owned.map(id=>{
      const copies=progress.get(id)??0,level=masteryLevel(copies);
      const next=level===5?10:EQUIPMENT_MASTERY_THRESHOLDS[level];
      const worn=archive.equipped[archiveModel(id).slot]===id;
      return <li key={id} className="py-2" data-testid={'equipment-mastery-item-'+id}>
        <strong>{archiveModelName(t,id,true)} · {t('Level','Уровень')} {t(String(level),['I','II','III','IV','V'][level-1]!)}</strong>
        {worn&&<span> · {t('Worn','Надето')}</span>}
        <p>{level<5?t(`${copies}/${next} exact duplicates toward the next level`,
          `${copies}/${next} точных дубликатов до следующего уровня`):t('Maximum level · extra copies do not add power','Максимальный уровень · лишние копии не усиливают предмет')}</p>
        {level>1&&<p>{t(`+${displayMasteryRate(masteryItemRate(archive,id,copies),ru)}% to this item’s existing bonuses, before rounding the worn kit`,
          `+${displayMasteryRate(masteryItemRate(archive,id,copies),ru)}% к бонусам предмета до округления надетого комплекта`)}</p>}
      </li>;
    })}</ul>
    <h3>{t('Collections','Коллекции')}</h3>
    {ARCHIVE_TIERS.map(tier=>ARCHIVE_GRADES.map(grade=>{
      const count=ARCHIVE_SLOTS.filter(slot=>archive.rarityOverlapV1===1 ? archive.owned.some(id=>archiveFamilyId(id)===`${tier}:${slot}:${grade}`) : archive.owned.includes(`${tier}:${slot}:${grade}`)).length;
      return count>0?<p key={tier+grade}>{archiveSeriesName(t,tier)} · {gradeName[grade]} · {count}/6{count===6?' · '+t('Collection complete','Коллекция собрана'):''}</p>:null;
    }))}
    <p>{t('Collections count distinct items, not item levels.','В коллекции считаются разные предметы, а не уровни улучшения.')}</p>
  </details>;
}
