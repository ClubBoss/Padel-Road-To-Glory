import { ChevronDown } from 'lucide-react';
import { careerWorldPage } from '../careerWorld/flag';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { racketRoleName, archiveIdentityName, archiveModelName, archiveSeriesName, archiveRarityName } from '../bplus/archiveLabels';
import { racketRoleOf, archiveModel, type ArchiveLoadout, type ArchiveSlot } from '../bplus/archive';
import { buildEquipmentCoverageReport, mapNativeArchiveToEquipmentLoadout, type SlotRenderMode } from '../integratedMatch/contract';
import { DELTA_AXES } from '../w19/deltaEngine';
import { gearValue, SLOT } from './gearCompare';
import { KitIcon } from './PlaytestKit';
import { AXIS, type T } from './waveX2Model';
import './equippedKitSpotlight.css';
import { CollectionItemArt, CollectionItemIdentity } from './CollectionItemIdentity';

// Only glance labels are rounded. The exact base value remains available on tap.
export const compactGearBonus = (n:number) => n<0.1 && n>0 ? '+<0.1' : `${Math.abs(n-Math.round(n*10)/10)>1e-9?'≈':''}+${Math.round(n*10)/10}`;

export function EquippedKitSpotlight({ slot, id, mode, ru, t, compact = false, compareCount=0, onCompare, onOpenCases }: {
  slot: ArchiveSlot;
  id: ArchiveLoadout[ArchiveSlot];
  mode?: SlotRenderMode;
  compact?:boolean;
  compareCount?:number; onCompare?:(keyboard:boolean)=>void; onOpenCases?:()=>void;
  ru: boolean;
  t: T;
}) {
  const premium = usePremiumVisualPilot();
  const lang = ru ? 'ru' : 'en';
  const item = id ? archiveModel(id) : undefined;
  const role=id && racketRoleOf(id);
  const bonuses = item ? DELTA_AXES.filter(axis => item.bonus[axis] > 0) : [];
  const exact = item && <dl className="club-worn-bonuses equipped-kit-bonuses"
      aria-label={t('Bonuses from this equipped item', 'Бонусы надетого предмета')}>
      {bonuses.map(axis => <div key={axis}><dt>{AXIS[lang][axis]}</dt><dd>+{gearValue(item.bonus[axis])}</dd></div>)}
    </dl>;
  const honesty = <p className="x2-small" data-testid="wx-slot-honesty">{role ? (role==='drive' ? t('Diamond · power first.', 'Ромб · акцент на силе.') : t('Round · control first.', 'Круг · акцент на контроле.')) : mode === 'authored_geometry'
        ? t('Racket shape is shown on court.', 'На корте видна форма ракетки.')
        : mode === 'palette_layer'
          ? t('Equipment color is shown on court.', 'На корте виден цвет экипировки.')
          : mode === 'fallback_base'
            ? t('The court uses a shared model.', 'На корте используется общая модель.')
            : mode === 'unsupported'
              ? t('Stats only. The court keeps its base look.', 'Только характеристики. Вид на корте не меняется.')
              : t('No court preview for this slot.', 'Нет предпросмотра этого слота на корте.')}</p>;
  return <div className="club-worn-item equipped-kit-spotlight" data-testid="equipped-kit-spotlight" data-grade={item?.grade} data-empty={!item || undefined}>
    {compact&&compareCount>0&&onCompare ? <button type="button" className="cn-compare-owned-art" data-testid="cn-compare-owned" aria-label={`Compare ${compareCount} owned ${compareCount===1?'option':'options'} for ${SLOT.en[slot]}`} onClick={e=>onCompare(e.detail===0)}>
      <span className="equipped-kit-art" aria-hidden="true">{id ? <CollectionItemArt id={id} /> : <KitIcon slot={slot} />}</span><span>Compare{compareCount>1?` ${compareCount}`:''}</span>
    </button> : <div className="equipped-kit-art" aria-hidden="true">{id ? <CollectionItemArt id={id} /> : <KitIcon slot={slot} />}</div>}
    <div className="equipped-kit-detail">
      <span className="x2-eyebrow">{SLOT[lang][slot]} · {t('equipped', 'надето')}</span>
      <h3 className="x2-h3 x2-rarity">{item && premium
        ? `${archiveSeriesName(t,item.tier)} ${archiveIdentityName(t,item.grade)}${role ? racketRoleName(t, role) : ''}`
        : id ? archiveModelName(t, id, true) : t('Starter kit', 'Стартовый комплект')}</h3>
      {item && premium
        ? <span className="pv-worn-tier">{compact ? <>
            <i className="cn-rarity-pill" data-grade={item.grade}>{archiveRarityName(t,item.grade)}</i>
            <i className="cn-tier-pill">Tier {item.tier}</i>
            {role && <i className="cn-role-pill">{role==='drive'?'Diamond · Power':'Round · Control'}</i>}
          </> : <>{t('Tier', careerWorldPage() ? 'Уровень' : 'Тир')} {item.tier} · <span className={`x2-r-${item.grade}`}>{archiveRarityName(t,item.grade)}</span></>}</span>
        : id && <CollectionItemIdentity id={id} t={t} />}
      {!compact && honesty}
      {compact && !item && <div className="cn-starter-slot-cta" data-testid="cn-starter-slot-cta">
        <span className="x2-small">Base starter {SLOT.en[slot].toLowerCase()} · no gear bonuses yet.</span>
        {onOpenCases && <button type="button" className="x2-btn is-small cn-starter-cases-btn" data-testid="cn-starter-open-cases" onClick={onOpenCases}>Find gear in Cases</button>}
      </div>}
      {compact && item && bonuses.length>0 && <details className="cn-worn-details" data-testid="cn-worn-details">
        <summary aria-label="Base item bonuses; open exact values"><span className="cn-bonus-glance">{bonuses.map(axis=><span key={axis}><small>{AXIS[lang][axis]}</small><b>{compactGearBonus(item.bonus[axis])}</b></span>)}</span><ChevronDown size={15} aria-hidden="true" /></summary>
        <div className="cn-exact-bonus"><small>Exact base bonuses</small>{exact}{honesty}</div>
      </details>}
      {compact && (!item || bonuses.length===0) && <div className="cw-sr">{honesty}</div>}
    </div>
    {!compact && item && bonuses.length>0 && exact}
  </div>;
}

/** Compare the exact equipped court-render channels, not the rarity or collection image. */
export function compareAppearanceNote(slot: ArchiveSlot, worn: ArchiveLoadout[ArchiveSlot], alternative: NonNullable<ArchiveLoadout[ArchiveSlot]>, t: T): string | undefined {
  const renderChannel = (id: ArchiveLoadout[ArchiveSlot]) =>
    buildEquipmentCoverageReport(mapNativeArchiveToEquipmentLoadout({[slot]: id})).find(row => row.channel === slot);
  const before = renderChannel(worn), after = renderChannel(alternative);
  return !before || !after ? undefined
    : after.renderMode === 'unsupported' ? t('Stats only; court appearance stays the same.', 'Только характеристики; вид на корте не изменится.')
      : before.visualId === after.visualId ? t('Same on-court appearance.', 'Вид на корте не изменится.')
      : slot==='racket' && (racketRoleOf(alternative) || (worn && racketRoleOf(worn))) ? t('Different shape on court.', 'На корте изменится форма ракетки.')
      : slot === 'racket' ? t('Racket shape changes; models can share a court sprite.', 'Форма ракетки изменится; у моделей может быть общий спрайт.')
        : t('Equipment color changes.', 'Цвет снаряжения изменится.');
}

/** Only shown for the one open compare: collection art, not a speculative avatar. */
export function KitComparisonStage({slot, worn, alternative, t, compact = false, wornMerge, alternativeMerge}: {
  slot: ArchiveSlot;
  worn?: ArchiveLoadout[ArchiveSlot];
  alternative: NonNullable<ArchiveLoadout[ArchiveSlot]>;
  t: T;
  compact?: boolean;
  wornMerge?:string; alternativeMerge?:string;
}) {
  const premium = usePremiumVisualPilot();
  const modelName = (id: NonNullable<ArchiveLoadout[ArchiveSlot]>) => {
    const item=archiveModel(id);
    const role=racketRoleOf(id);
    return premium ? `${archiveSeriesName(t,item.tier)} ${archiveIdentityName(t,item.grade)}${role ? racketRoleName(t, role) : ''}` : archiveModelName(t,id);
  };
  const appearance = compact ? undefined : compareAppearanceNote(slot, worn, alternative, t);
  const wornModel = worn ? archiveModel(worn) : undefined;
  const altModel = archiveModel(alternative);
  const wornGrade = wornModel?.grade;
  const altGrade = altModel.grade;
  return <section className="equipped-compare-stage" data-testid="wx-compare-kit-art"
    aria-label={t('Compare item appearances', 'Сравнение внешнего вида предметов')}>
    <figure className={`equipped-compare-plate is-worn${wornGrade ? ` x2-r-${wornGrade}` : ''}`}>
      <span>{compact ? t('Worn', 'Надето') : t('Worn now', 'Сейчас надето')}{compact&&wornMerge&&<b className="cn-model-merge"> · Merge {wornMerge}</b>}</span>
      <div className="equipped-kit-art" aria-hidden="true">{premium && worn ? <CollectionItemArt id={worn} compact /> : <KitIcon slot={slot} id={worn}/>}</div>
      <figcaption>{worn ? modelName(worn) : t('Starter kit','Стартовый комплект')}</figcaption>
      {compact && wornModel && <span className="cn-plate-pills"><i className="cn-rarity-pill" data-grade={wornModel.grade}>{archiveRarityName(t, wornModel.grade)}</i><i className="cn-tier-pill">T{wornModel.tier}</i></span>}
    </figure>
    <figure className={`equipped-compare-plate is-owned x2-r-${altGrade}`}>
      <span>{compact ? t('Switch to', 'Выбрано') : t('Owned alternative', 'В коллекции')}{compact&&alternativeMerge&&<b className="cn-model-merge"> · Merge {alternativeMerge}</b>}</span>
      <div className="equipped-kit-art" aria-hidden="true">{premium ? <CollectionItemArt id={alternative} compact /> : <KitIcon slot={slot} id={alternative}/>}</div>
      <figcaption>{modelName(alternative)}</figcaption>
      {compact && <span className="cn-plate-pills"><i className="cn-rarity-pill" data-grade={altModel.grade}>{archiveRarityName(t, altModel.grade)}</i><i className="cn-tier-pill">T{altModel.tier}</i></span>}
    </figure>
    {appearance && <small data-testid="wx-compare-new-live-look">{t('New Live set:', 'Следующий Live-сет:')} {appearance}</small>}
  </section>;
}
