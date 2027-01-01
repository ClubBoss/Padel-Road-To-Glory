import { rarityPoolModel } from '../bplus/rarityPool';
import { rarityItemArt } from './rarityItemArt';
import { EQUIPMENT_MASTERY_THRESHOLDS, MASTERY_ROMAN, masteryLevel, masteryItemRate } from '../bplus/equipmentMastery';
import { archiveIdentityName, archiveSeriesName, archiveRarityName, displayMasteryRate } from '../bplus/archiveLabels';
import { archiveModel, racketRoleOf, type ArchiveProgress, type ArchiveLoadout } from '../bplus/archive';
import { adjacentRarityReference } from './gearCompare';
import { careerWorldPage } from '../careerWorld/flag';
import { KitIcon } from './PlaytestKit';
import type { T } from './waveX2Model';
import './collectionItemIdentity.css';
import './raritySurface.css';

const RARITY_PLATE = {
  common: '/assets/unified-career/reward-common.webp',
  rare: '/assets/unified-career/reward-rare.webp',
  epic: '/assets/unified-career/reward-epic.webp',
  legendary: '/assets/unified-career/reward-legendary.webp',
} as const;

type ModelId = NonNullable<ArchiveLoadout[keyof ArchiveLoadout]>;

const GEMS = { common: 1, rare: 2, epic: 3, legendary: 4 } as const;
/** Career World: clear tier tag in the corner and rarity gems, so a picture alone tells two items of one slot apart without cryptic glyphs. */
function ItemMark({ tier, grade }: { tier: 1 | 2 | 3 | 4; grade: keyof typeof GEMS }) {
  return <><span className="alpha-item-series" data-series={tier} aria-hidden="true">T{tier}</span>
    <span className="alpha-item-gems" data-grade={grade}>{Array.from({ length: GEMS[grade] }, (_, i) => <span key={i} />)}</span></>;
}

export function CollectionItemArt({ id, compact = false }: { id: ModelId; compact?: boolean }) {
  const pool=rarityPoolModel(id);
  if(pool)return <span className={`alpha-item-frame rk-receipt-art${compact ? ' is-compact' : ''}`} data-rarity={pool.rarity} aria-hidden="true"><span className="alpha-item-icon"><img src={rarityItemArt(id)} alt="" decoding="async" draggable={false}/></span></span>;
  const model = archiveModel(id), world = careerWorldPage();
  return <span className={`alpha-item-frame${compact ? ' is-compact' : ''}`} data-grade={model.grade} aria-hidden="true">
    <img className="alpha-item-plate" src={RARITY_PLATE[model.grade]} alt="" decoding="async" draggable={false} />
    <span className="alpha-item-icon"><KitIcon slot={model.slot} id={model.id} /></span>
    {world && <ItemMark tier={model.tier} grade={model.grade} />}
  </span>;
}

export function CollectionItemIdentity({ id, t }: { id: ModelId; t: T }) {
  const pool=rarityPoolModel(id);
  if(pool)return <span className="alpha-item-identity" data-testid="alpha-item-identity"><span>{pool.role[0]!.toUpperCase()+pool.role.slice(1)}</span><span data-rarity={pool.rarity}>{pool.rarity[0]!.toUpperCase()+pool.rarity.slice(1)}</span></span>;
  const model = archiveModel(id);
  const role=racketRoleOf(id);
  return <span className="alpha-item-identity" data-testid="alpha-item-identity">
    {role ? <span>{role==='drive' ? t('Diamond · power', 'Ромб · сила') : t('Round · control', 'Круг · контроль')}</span> : <span>{archiveSeriesName(t, model.tier)}</span>}
    <span className={`x2-rarity x2-r-${model.grade}`}>{archiveIdentityName(t, model.grade)}</span>
  </span>;
}

export function AdjacentRarityLine({archive,id,copies,t}:{archive:ArchiveProgress;id:ModelId;copies:number;t:T}) {
  const ref=adjacentRarityReference(archive,id,copies);
  if(!ref) return null;
  const grade=archiveRarityName(t,archiveModel(ref.neighbor).grade);
  return <small data-testid="rarity-overlap-reference" data-reference={ref.neighbor}>
    {ref.remaining ? t(`At Level ${ref.level}, matches ${grade} Level 1 · ${ref.remaining} more exact ${ref.remaining===1?'copy':'copies'}.`,
      `На ${MASTERY_ROMAN[ref.level-1]} сравняется с «${grade} I» · осталось копий этой модели: ${ref.remaining}.`)
      : t(`This item already matches ${grade} Level 1.`,`Эта вещь уже на уровне «${grade} I».`)}
    {' '}{t('Item stats only, without set bonuses.','Только характеристики вещи, без бонуса комплекта.')}
  </small>;
}

export function CollectionItemMastery({ archive, id, copies, t, compact=false }: { archive: ArchiveProgress; id: ModelId; copies: number; t: T; compact?:boolean }) {
  const level = masteryLevel(copies);
  const rate = masteryItemRate(archive,id,copies);
  if(compact) {
    const next=level===5?undefined:EQUIPMENT_MASTERY_THRESHOLDS[level];
    const description=next===undefined?'Maximum level':`${copies}/${next} exact copies to Level ${level+1}`;
    return <div className="alpha-item-mastery x2-small cn-model-mastery" data-testid="alpha-item-mastery" data-level={level}>
      <strong>Level {level}</strong>
      <span data-testid="cn-model-copy-count">{description}</span>
      {next!==undefined&&<progress aria-label={description} value={copies} max={next}/>}
      <details className="cn-library-more" data-testid="cn-model-mastery-details"><summary>Exact upgrade benefits</summary>
        {rate>0&&<p>+{displayMasteryRate(rate)}% to this item's base bonuses in ordinary Live</p>}
        <p>{next===undefined?'Maximum level · extra copies add no power':`Next level: +${displayMasteryRate(masteryItemRate(archive,id,next))}% total · exact copies upgrade automatically`}</p>
        <AdjacentRarityLine archive={archive} id={id} copies={copies} t={t}/>
      </details>
    </div>;
  }
  return <div className="alpha-item-mastery x2-small" data-testid="alpha-item-mastery" data-level={level}>
    <strong>{t(`Item level ${level}`, `Уровень предмета ${MASTERY_ROMAN[level - 1]}`)}</strong>
    {rate > 0 && <span>{t(`+${displayMasteryRate(rate)}% to this item's base bonuses in ordinary Live`, `+${displayMasteryRate(rate,true)}% к базовым бонусам предмета в обычном Live`)}</span>}
    {level === 5 ? <span>{t('Maximum level · extra copies add no power', 'Максимальный уровень · лишние копии не усиливают предмет')}</span> : (() => {
      const start = EQUIPMENT_MASTERY_THRESHOLDS[level - 1]!;
      const threshold = EQUIPMENT_MASTERY_THRESHOLDS[level]!;
      const towards = copies - start;
      const required = threshold - start;
      const nextRate = masteryItemRate(archive,id,threshold);
      const label = t(`Level ${level+1}: ${towards}/${required} copies · +${displayMasteryRate(nextRate)}% total`,
        `Уровень ${MASTERY_ROMAN[level]}: копии ${towards}/${required} · всего +${displayMasteryRate(nextRate,true)}%`);
      return <><span>{label}</span><progress aria-label={label} value={towards} max={required} /></>;
    })()}
    <AdjacentRarityLine archive={archive} id={id} copies={copies} t={t} />
  </div>;
}
