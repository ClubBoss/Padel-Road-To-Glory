import type { ReactNode } from 'react';
import { BASE_RACKET_V1, type LiveRacketVariantV1 } from '../bplus/racketChoiceV1';
import { racketDepthCopy } from './racketDepthCopy';
import { ARCHIVE_SLOTS, archiveModel, racketRoleOf, type ArchiveLoadout } from '../bplus/archive';
import { archiveModelName } from '../bplus/archiveLabels';
import { ItemPortrait } from '../bplus/ArtSlice';
import { AXIS, type T } from './waveX2Model';
import type { livePairPlan } from './livePairPlan';
import { statPoints } from './statPointsDisplay';
import { gearValue, SLOT } from './gearCompare';
import { KitIcon } from './PlaytestKit';
import { buildEquipmentCoverageReport, mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import './matchdayLiveKit.css';

const matchAxes = ['power', 'agility', 'control'] as const;

export function MatchdayLiveKit({ racket: equippedRacket, equipped, angle, build, ru, t, catalogArt, activeTuning, practice,integerGear=false }: {
  integerGear?: boolean;
  racket?: ArchiveLoadout['racket'];
  /** Fresh ordinary Live only; must not use mutable inventory for a saved set. */
  equipped?: ArchiveLoadout;
  catalogArt?: boolean;
  angle: boolean;
  activeTuning?: LiveRacketVariantV1;
  practice?: ReactNode;
  build?: NonNullable<ReturnType<typeof livePairPlan>>['build'];
  ru: boolean;
  t: T;
}) {
  const racket = equippedRacket && archiveModel(equippedRacket)?.slot === 'racket' ? equippedRacket : undefined;
  const tuning = racket === BASE_RACKET_V1 ? racketDepthCopy(activeTuning,t) : undefined;
  const tuningReadout = tuning && <small data-testid="wx-live-worn-racket-tuning">
    {tuning.name} · {tuning.trade}. {tuning.use}
  </small>;
  const lang = ru ? 'ru' : 'en';
  const labels = AXIS[lang];
  const coverage = equipped && buildEquipmentCoverageReport(mapNativeArchiveToEquipmentLoadout(equipped));
  const items = ARCHIVE_SLOTS.flatMap(slot => {
    const id = equipped?.[slot];
    if (!id || archiveModel(id)?.slot !== slot) return [];
    const mode = coverage?.find(channel => channel.channel === slot)?.renderMode;
    const role = slot==='racket' && racketRoleOf(id);
    const detail = role ? (role==='drive' ? t('Diamond · power', 'Ромб · сила') : t('Round · control', 'Круг · контроль')) : mode === 'authored_geometry' ? t('Shape on court', 'Форма на корте')
      : mode === 'palette_layer' ? t('Color on court', 'Цвет на корте')
        : mode === 'fallback_base' ? t('Shared court model', 'Общая модель на корте')
          : mode === 'unsupported' ? t('Stats only on court', 'На корте только характеристики') : undefined;
    return [{ slot, id, mode, detail }];
  });
  const describe = (values: NonNullable<typeof build>['worn'], gear=false) =>
    matchAxes.filter(axis => values[axis] > 0).map(axis => `${labels[axis]} +${integerGear&&gear?statPoints(values[axis]):gearValue(values[axis])}`).join(' · ');
  const worn = build&&[describe(build.worn,true),...(build.gearEndurance===undefined?[]:[`Endurance +${build.gearEndurance} (less fatigue)`])].filter(Boolean).join(' · ');
  const developed = build && describe(build.developed);
  if (!items.length && !racket && !angle && !worn && !developed && !build?.oneSet) return null;
  return (
    <details className="x2-small" data-testid="wx-live-kit">
      <summary style={{ minHeight: 44, alignContent: 'center', cursor: 'pointer' }}>
        {t('My Live setup', 'Моя подготовка к Live')}{angle && <> · {t('Soft Angle', 'Мягкий угол')}</>}
      </summary>
      {racket && !items.length && <div data-testid="wx-live-kit-racket" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
         {racketRoleOf(racket) ? <KitIcon slot="racket" id={racket}/> : <ItemPortrait slot="racket" id={racket} />}
        <span>{t('Racket equipped:', 'Выбранная ракетка:')} {archiveModelName(t, racket, true)}{tuningReadout}</span>
      </div>}
      {items.length > 0 && <ul className="matchday-live-worn-items" data-testid="wx-live-worn-items"
        aria-label={t('Items worn for this setup', 'Надетые предметы для этого сета')}>
        {items.map(({slot, id, mode, detail}) => <li key={slot} data-slot={slot} data-model={id}
          data-render-mode={mode} data-testid={slot === 'racket' ? 'wx-live-kit-racket' : undefined}>
          <span className="matchday-live-worn-icon" aria-hidden="true">
            <KitIcon slot={slot} id={id} catalogArt={catalogArt} fallback={<ItemPortrait slot={slot} id={id} />}/>
          </span>
          <span><small>{SLOT[lang][slot]}</small><strong>{archiveModelName(t, id, true)}</strong>
            {detail && <small>{detail}</small>}{slot === 'racket' && tuningReadout}</span>
        </li>)}
      </ul>}
      {tuning && practice}
      {worn && <p data-testid="wx-live-worn-input"><strong>{integerGear?'Gear points':t('Worn kit', 'Надетое снаряжение')}:</strong> {worn}</p>}
      {developed && <p data-testid="wx-live-developed-input"><strong>{t('Permanent development', 'Постоянное развитие')}:</strong> {developed}</p>}
      {build?.oneSet && <p data-testid="wx-live-one-set-input"><strong>{t('Next set only', 'Только на следующий сет')}:</strong> {labels[build.oneSet]}</p>}
      {angle && <p data-testid="wx-live-soft-angle">
        {t('With Soft Angle equipped, look for a short cross-court volley near the net. It can shorten that shot.',
          'С приёмом «Мягкий угол» ищите у сетки возможность для короткого диагонального удара с лёта. Приём может укоротить такой удар.')}
      </p>}
    </details>
  );
}
