import { archiveBonus } from '../bplus/archive';
import { DELTA_AXES, type DeltaState } from '../w19/deltaEngine';
import { gearValue } from './gearCompare';
import { AXIS, type T } from './waveX2Model';

type Ranks = Partial<DeltaState['athlete']['axes']>;
const courtRole = {
  power: ['Shot pace', 'Скорость удара'],
  agility: ['Court coverage', 'Движение по корту'],
  control: ['Shot placement', 'Точность удара'],
} as const;

export function AthletePlayingProfile({state, ranks, ru, t, openTraining, openGear}: {
  state: DeltaState; ranks: Ranks; ru: boolean; t: T;
  openTraining?: () => void; openGear?: () => void;
}) {
  if (!state.archive) return null;
  const worn = archiveBonus(state.archive.equipped);
  return <details className="em2-progression" data-testid="wx-playing-profile">
    <summary>{t('How I play', 'Моя игра')}</summary>
    <p className="x2-small">{state.draft
      ? t('The prepared set keeps its saved setup. These are the inputs for a new Live setup.',
          'Подготовленный сет сохраняет свои настройки. Здесь параметры для новой подготовки к Live.')
      : t('Your inputs for a new Live setup, before tactics and match conditions.',
          'Ваши параметры для новой подготовки к Live, до учёта тактики и условий матча.')}</p>
    <table style={{width:'100%', tableLayout:'fixed', textAlign:'center'}} className="x2-small">
      <caption>{t('Arena Quick uses the base column', 'Быстрый сет Арены учитывает базу')}</caption>
      <thead><tr>
        <th scope="col">{t('On court','На корте')}</th>
        <th scope="col">{t('Base','База')}</th>
        <th scope="col">{t('Allocated','Развитие')}</th>
        <th scope="col">{t('Worn kit','Снаряж.')}</th>
      </tr></thead>
      <tbody>{DELTA_AXES.map(axis => <tr key={axis} data-testid={`wx-playing-profile-${axis}`}>
        <th scope="row">{AXIS[ru ? 'ru' : 'en'][axis]}<br/><small>{t(courtRole[axis][0], courtRole[axis][1])}</small></th>
        <td>{gearValue(state.athlete.axes[axis])}</td>
        <td>+{gearValue(ranks[axis] ?? 0)}</td>
        <td>+{gearValue(worn[axis])}</td>
      </tr>)}</tbody>
    </table>
    <p className="x2-small">{t(
      'Train to grow the base in both modes. Development points and worn kit are distinct Live inputs. Endurance trains separately; this comparison shows no Endurance modifier.',
      'Тренировки развивают базу для обоих режимов. Очки развития и надетое снаряжение учитываются отдельно в Live. Выносливость тренируется отдельно; здесь её модификатор не показан.',
    )}</p>
    {(openTraining || openGear) && <div className="x2-split">
      {openTraining && <button type="button" className="x2-btn" style={{minHeight:44}} onClick={openTraining}>{t('Open training','К тренировкам')}</button>}
      {openGear && <button type="button" className="x2-btn" style={{minHeight:44}} onClick={openGear}>{t('View gear','К снаряжению')}</button>}
    </div>}
  </details>;
}
