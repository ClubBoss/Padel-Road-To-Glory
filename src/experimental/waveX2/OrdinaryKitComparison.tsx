import { DELTA_AXES } from '../w19/deltaEngine';
import { AXIS, type T } from './waveX2Model';
import { statPoints } from './statPointsDisplay';
import { gearValue, signedGear } from './gearCompare';
import type { kitFittingPreview } from './kitFitting';

/** A read-only, whole-kit projection reflecting upgrades and clothing synergy.
 * The ordinary match's law still decides when those extras apply. */
export function OrdinaryKitComparison({preview,ru,t,integerGear=false}: {
  integerGear?:boolean;
  preview: NonNullable<ReturnType<typeof kitFittingPreview>>; ru:boolean; t:T;
}) {
  const totals=preview.ordinary;
  if(!totals)return null;
  const value=(n:number)=>integerGear?statPoints(n):gearValue(n);
  return <div className="x2-small" data-testid="wx-fit-ordinary-comparison">
    <strong>{integerGear?'Gear points · worn → proposed':t('Eligible ordinary Live · worn → proposed','Допустимый обычный Live · надето → примерка')}</strong>
    <dl style={{display:'grid',gridTemplateColumns:totals.enduranceBefore===undefined?'repeat(3,minmax(0,1fr))':'repeat(2,minmax(0,1fr))',gap:4}}>
      {DELTA_AXES.map(axis=><div key={axis}><dt>{AXIS[ru?'ru':'en'][axis]}</dt><dd>{integerGear?value(totals.before[axis]):totals.before[axis]} → {integerGear?value(totals.projected[axis]):totals.projected[axis]} · {signedGear(value(totals.projected[axis]-totals.before[axis]))}</dd></div>)}
      {totals.enduranceBefore!==undefined&&totals.enduranceAfter!==undefined&&<div><dt>Endurance</dt><dd>{totals.enduranceBefore} → {totals.enduranceAfter} · {signedGear(totals.enduranceAfter-totals.enduranceBefore)}</dd></div>}
    </dl>
    <p>{integerGear?'These gear points include upgrades and apply in Live, including title sets. Quick uses its separate base rules.':t('Includes item upgrades and equipped outfit effects. Quick and title sets keep base gear bonuses.',
      'Учтены Merge и бонус надетого стиля. В быстрых и титульных сетах действуют базовые бонусы.')}</p>
  </div>;
}
