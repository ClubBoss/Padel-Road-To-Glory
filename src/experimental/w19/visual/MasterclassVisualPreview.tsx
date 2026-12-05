import { RallyCourt } from '../../../ui/components/RallyCourt';
import { MasterclassResourceStrip, MasterclassGoalRibbon } from './MasterclassHud';
import { MasterclassRewardFeedback } from './MasterclassRewardFeedback';
import type { CompetitionTier } from '../../../core/match/competitionLadder';

// Isolated presentation harness; intentionally not routed or attached to a save.
// All values are explicitly sample fixtures, not game rewards or state.
export function MasterclassVisualPreview({ russian = false, tier = 'local', reducedMotion = true }: {
  russian?: boolean; tier?: CompetitionTier; reducedMotion?: boolean;
}) {
  const t = (en: string, ru: string) => russian ? ru : en;
  return <section className="mx-auto max-w-[460px] bg-[#15232b] text-[#f9e8cb] p-3 flex flex-col gap-3" data-testid="masterclass-preview">
    <p className="text-xs font-bold text-[#e4bb7a]">{t('Visual sample — not a career','Визуальный пример — не карьера')}</p>
    <MasterclassResourceStrip cashLabel={t('Cash','Деньги')} cash="$185" xpLabel={t('XP','Опыт')} xp={20}/>
    <MasterclassGoalRibbon label={t('Current goal','Текущая цель')}>{t('Win your first doubles set','Выиграйте первый парный сет')}</MasterclassGoalRibbon>
    <RallyCourt leftName="Alex" rightName="Mateo" rivalNames={['Mia','Leo']} playerSide="left" tier={tier} kitStage={tier === 'champion' ? 3 : tier === 'regional' ? 2 : 1} reducedMotion={reducedMotion} deltaPresentation/>
    <MasterclassRewardFeedback tone="routine" reducedMotion={reducedMotion}>{t('Sample: +24 development XP','Пример: +24 XP развития')}</MasterclassRewardFeedback>
    <MasterclassRewardFeedback tone="milestone" reducedMotion={reducedMotion}>{t('Sample: title earned','Пример: титул завоёван')}</MasterclassRewardFeedback>
  </section>;
}
