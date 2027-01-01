import type { DeltaTourFormat } from '../w19/deltaEngine';
import type { T } from './waveX2Model';

export function tourFormatBrief(format: DeltaTourFormat, t: T, winOnly=false) {
  if(winOnly)return "Win three distinct cups. A loss ends this run; qualify again to re-enter.";
  return format === 'styles'
    ? t('Win each cup with a different plan. The featured cup excludes its usual plan; check which choices still count.',
        'Выиграйте по сету в каждом кубке, меняя план от кубка к кубку. В особом кубке привычный план не засчитывается. Проверяйте подходящие варианты.')
    : t('Win each cup and meet its own sporting objective. A win alone does not advance the tour.',
        'Выиграйте каждый кубок и выполните его игровую цель. Одной победы для продвижения в туре недостаточно.');
}
