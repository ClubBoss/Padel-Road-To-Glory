import { useId } from 'react';
import {
  availableSp, permanentRank, techniqueAccessV1, techniqueEquippedCountV1, techniqueEquippedV1, techniqueLearnedV1,
  type Axis, type RpgState,
} from '../../lib/legacies/progression';
import {
  TECHNIQUE_ACTIVE_CAP_V1, TECHNIQUE_IDS_V1, TECHNIQUE_REQUIREMENTS_V1,
  techniqueAdmittedV1, techniqueTierV1,
} from '../athleteMastery9/techniqueRegistryV1';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import {
  TalentBranchHeader, TalentBranchRail, TalentNodeCard,
  type TalentVisualFamily, type TalentVisualStatus,
} from '../rewardExperience/TalentTreePrimitives';
import { ordinaryTechniqueDescription, ordinaryTechniqueName } from './ordinaryTechniqueCopy';

const statNames: Record<Axis, readonly [string, string]> = {
  power: ['Power', 'Сила'], agility: ['Agility', 'Ловкость'],
  control: ['Control', 'Контроль'], endurance: ['Endurance', 'Выносливость'],
};

export function OrdinaryTechniqueTree({ rpg, ru, locked, act }: {
  rpg: RpgState; ru: boolean; locked: boolean; act: (action: CandidateAction) => void;
}) {
  const heading = useId();
  if (rpg.techniqueProfileV1 !== 'ordinary-techniques-v1') return null;

  const t = (en: string, local: string) => ru ? local : en;
  const free = availableSp(rpg);
  const used = techniqueEquippedCountV1(rpg);
  const witness = rpg.techniqueOrdinaryMatch && rpg.earnedSets.includes(rpg.techniqueOrdinaryMatch);
  const equippedNames = TECHNIQUE_IDS_V1.filter(id => techniqueAdmittedV1(id) && techniqueEquippedV1(rpg, id))
    .map(id => ordinaryTechniqueName(id, ru));

  return <section className="t3-live-choice" aria-labelledby={heading} data-testid="ordinary-technique-tree-v1">
    <TalentBranchHeader heading={heading} title={t('Athlete technique tree', 'Дерево приёмов спортсмена')}
      freePoints={free} equippedCount={used} maxSlots={TECHNIQUE_ACTIVE_CAP_V1} equippedNames={equippedNames} t={t}/>
    <p>{t('Finish an ordinary Live set and invest in permanent ranks to learn techniques. Equipment bonuses do not qualify.',
      'Сыграйте обычный Live-сет и вложитесь в постоянные ранги. Бонусы экипировки не открывают приёмы.')}</p>
    <p>{t('Learning is free. Equipping uses one point until you remove the technique. Auto may use an equipped technique when the shot fits; Manual choices stay yours.',
      'Само изучение бесплатно. Оснащённый приём занимает одно очко, пока вы не снимете его. Авто может применить приём в подходящей ситуации; в ручном режиме удар выбираете вы.')}</p>
    {locked && <p>{t('Techniques can be changed between sets when the career is ready.',
      'Приёмы можно менять между сетами, когда карьера готова к следующей игре.')}</p>}
    <TalentBranchRail label={t('Ordinary Live techniques', 'Приёмы для обычного Live')}>
      {TECHNIQUE_IDS_V1.map(id => {
        const copy = ordinaryTechniqueDescription(id, ru);
        const requirements = Object.entries(TECHNIQUE_REQUIREMENTS_V1[id]) as [Axis, number][];
        const family: TalentVisualFamily = requirements.length === 1 ? requirements[0]![0] : 'hybrid';
        const stats = requirements.map(([axis, needed]) => statNames[axis][ru ? 1 : 0] + ' ' + permanentRank(rpg, axis) + '/' + needed);
        const admitted = techniqueAdmittedV1(id);
        const access = admitted && techniqueAccessV1(rpg, id);
        const learned = admitted && techniqueLearnedV1(rpg, id);
        const equipped = learned && techniqueEquippedV1(rpg, id);
        const needsSlot = used >= TECHNIQUE_ACTIVE_CAP_V1;
        const status = !admitted ? 'planned' : !access ? 'locked' : equipped ? 'equipped' : !learned ? 'ready-to-learn'
          : needsSlot ? 'needs-slot' : free < 1 ? 'needs-point' : 'ready-to-equip';
        const tone: TalentVisualStatus = status === 'planned' || status === 'locked' ? 'locked'
          : status === 'equipped' ? 'equipped' : status === 'needs-slot' || status === 'needs-point' ? 'needs-point' : 'ready';
        const badge = status === 'planned' ? t('Not playable yet', 'Пока не в игре')
          : status === 'locked' ? t('Locked', 'Закрыт') : status === 'equipped' ? t('Equipped', 'Оснащён')
          : status === 'ready-to-learn' ? t('Ready to learn', 'Можно изучить')
          : status === 'needs-slot' ? t('No free slot', 'Нет свободного слота')
          : status === 'needs-point' ? t('Needs a point', 'Нужно очко') : t('Ready to equip', 'Можно оснастить');
        const tier = access ? (techniqueTierV1(id, axis => permanentRank(rpg, axis)) ?? 0) : 0;
        const action: CandidateAction | undefined = status === 'ready-to-learn' ? { type: 'learn-technique-v1', id }
          : status === 'equipped' || status === 'ready-to-equip' ? { type: 'toggle-technique-v1', id } : undefined;
        const actionLabel = status === 'ready-to-learn' ? t('Learn for free', 'Изучить бесплатно')
          : status === 'equipped' ? t('Unequip · return 1 point', 'Снять · вернуть 1 очко')
          : t('Equip · use 1 point', 'Оснастить · занять 1 очко');
        return <TalentNodeCard key={id} family={family} rawStatus={status} status={tone} tier={tier} maxTier={admitted ? 3 : 0}
          elementLabel={copy.family} statLabel={stats.join(' · ')} badgeLabel={badge} testId={'ordinary-technique-'+id}>
          <header><strong>{copy.name}</strong>{tier > 0 && <small>{t('Tier', 'Уровень')} {tier}/3</small>}</header>
          <p>{copy.contact}</p>
          {!admitted && <small>{t('Planned only. Does not change your game.', 'Пока только в плане. Не влияет на игру.')}</small>}
          {admitted && !witness && <small>{t('Complete one ordinary Live set first.', 'Сначала завершите обычный Live-сет.')}</small>}
          {action && <button className="t3-link-btn" type="button" disabled={locked} aria-label={copy.name + ': ' + actionLabel}
            data-testid={'ordinary-technique-'+id+'-action'} onClick={() => act(action)}>{actionLabel}</button>}
        </TalentNodeCard>;
      })}
    </TalentBranchRail>
  </section>;
}
