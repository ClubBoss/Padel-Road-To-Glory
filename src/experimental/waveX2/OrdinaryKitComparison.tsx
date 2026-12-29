import { DELTA_AXES } from '../w19/deltaEngine';
import { AXIS, type T } from './waveX2Model';
import { gearValue, signedGear } from './gearCompare';
import type { kitFittingPreview } from './kitFitting';

/** A read-only, whole-kit projection reflecting upgrades and clothing synergy.
 * The ordinary match's law still decides when those extras apply. */
export function OrdinaryKitComparison({preview,ru,t}: {
  preview: NonNullable<ReturnType<typeof kitFittingPreview>>; ru:boolean; t:T;
}) {
  const totals=preview.ordinary;
  if(!totals)return null;
  return <div className="x2-small" data-testid="wx-fit-ordinary-comparison">
    <strong>{t('Eligible ordinary Live · worn → proposed','Допустимый обычный Live · надето → примерка')}</strong>
    <dl style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
      {DELTA_AXES.map(axis=><div key={axis}><dt>{AXIS[ru?'ru':'en'][axis]}</dt><dd>{totals.before[axis]} → {totals.projected[axis]} · {signedGear(gearValue(totals.projected[axis]-totals.before[axis]))}</dd></div>)}
    </dl>
    <p>{t('Includes item upgrades and equipped outfit effects. Quick and title sets keep base gear bonuses.',
      'Учтены Merge и бонус надетого стиля. В быстрых и титульных сетах действуют базовые бонусы.')}</p>
  </div>;
}
