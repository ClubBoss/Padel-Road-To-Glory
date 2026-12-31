import { Footprints, Target, Zap } from 'lucide-react';
import { kitItems,displayKitPoints } from '../bplus/kitPoints';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { displayGearPoints } from './statPointsDisplay';
import { archiveBonus } from '../bplus/archive';
import { DELTA_AXES, effectiveAxes, type DeltaState } from '../w19/deltaEngine';
import { gearValue, signedGear } from './gearCompare';
import { AXIS, type T } from './waveX2Model';

const icons = { power: Zap, agility: Footprints, control: Target };

/** Gear is the archive's actual contribution, not the difference from base:
 * that difference can include preparation in a restored career. */
export function AthleteRibbon({state, ru, t}: {state: DeltaState; ru: boolean; t: T}) {
  if((state.archive?.rarityPoolV1===4||(state.archive?.rarityPoolV1===5||(state.archive?.rarityPoolV1===6||state.archive?.rarityPoolV1===7)))){
    const items=kitItems(state.archive),gear=displayKitPoints(items),fourGear=(state.archive.rarityPoolV1===5||(state.archive.rarityPoolV1===6||state.archive.rarityPoolV1===7));
    return <table className="px-axes x2-num" data-testid="wx-stat-ribbon" aria-label="Body base ranks and gear points"><thead><tr><th>Alex</th>{DELTA_AXES.map(a=><th key={a} scope="col">{AXIS.en[a]}</th>)}{fourGear&&<th scope="col">Endurance</th>}</tr></thead><tbody><tr><th scope="row">Base rank</th>{DELTA_AXES.map(a=><td key={a}>{state.athlete.axes[a]}</td>)}{fourGear&&<td>—</td>}</tr><tr><th scope="row">Gear points</th>{DELTA_AXES.map(a=><td key={a}>+{displayGearPoints(gear[a],state.archive)}</td>)}{fourGear&&<td>+{integerPoolEndurancePoints(items)}</td>}</tr></tbody></table>;
  }
  const total = effectiveAxes(state);
  const base = state.athlete.axes;
  const gear = archiveBonus(state.archive?.equipped ?? {});
  const extra = DELTA_AXES.map(a => Number((total[a] - Math.round((base[a] + gear[a]) * 100) / 100).toFixed(2)));
  return (
    <table className="px-axes x2-num" data-testid="wx-stat-ribbon" aria-label={t('Alex · attributes', 'Алекс · характеристики')}>
      <thead><tr>
        <th>Alex</th>
        {DELTA_AXES.map(a => {
          const Icon = icons[a];
          return <th scope="col" key={a}><Icon aria-hidden="true" size={13}/> {AXIS[ru ? 'ru' : 'en'][a]}</th>;
        })}
      </tr></thead>
      <tbody>
        <tr><th scope="row">{t('Base','База')}</th>{DELTA_AXES.map(a => <td key={a}>{gearValue(base[a])}</td>)}</tr>
        <tr><th scope="row">{t('Gear','Экип.')}</th>{DELTA_AXES.map(a => <td className={gear[a] ? 'px-gain' : ''} key={a}>{signedGear(gearValue(gear[a]))}</td>)}</tr>
        {extra.some(Boolean) && <tr><th scope="row">{t('Other','Ещё')}</th>{extra.map((n, i) => <td key={DELTA_AXES[i]}>{signedGear(n)}</td>)}</tr>}
      </tbody>
      <tfoot><tr><th scope="row">{t('Total','Итог')}</th>{DELTA_AXES.map(a => <td key={a}>{gearValue(total[a])}</td>)}</tr></tfoot>
    </table>
  );
}
