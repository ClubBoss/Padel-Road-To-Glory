import type { MatchPlan } from '../../core/match/rallyTrace';
import type { livePairPlan } from './livePairPlan';
import type { T } from './waveX2Model';

type PairPlan = NonNullable<ReturnType<typeof livePairPlan>>;

/** A rally to look for, not a recommendation or a predicted point outcome. */
export function matchupRead(plan: MatchPlan, rival: PairPlan['rivalStyle'], t: T) {
  if (plan === 'net_pressure') {
    if (rival === 'defensive') return t('Watch the first lob: can your pair hold the net without leaving the back open?', 'Следите за первой свечой: удержит ли пара сетку, не оставляя заднюю линию открытой?');
    if (rival === 'attacking') return t('Both pairs look to come forward. Watch who takes the middle when space gets tight.', 'Обе пары идут вперёд. Смотрите, кто забирает центр, когда места мало.');
    return t('Watch what their pair does after your first move forward: do they stay back or follow you in?', 'После первого выхода к сетке смотрите: соперники останутся сзади или тоже выйдут вперёд?');
  }
  if (plan === 'patient_defense') {
    if (rival === 'attacking') return t('Watch the first volley against you: can your pair cover the middle and still reach the glass?', 'На первом ударе соперников с лёта смотрите, успевает ли ваша пара закрыть центр и сыграть у стекла.');
    if (rival === 'defensive') return t('Both pairs tend to play deeper. Watch for the first short ball that lets either pair move forward.', 'Обе пары чаще играют в глубине. Следите за первым коротким мячом, который позволит выйти вперёд.');
    return t('When your pair stays deep, watch whether they approach together or leave one player back.', 'Когда ваша пара остаётся сзади, смотрите: соперники выходят вперёд вместе или оставляют одного сзади?');
  }
  if (rival === 'attacking') return t('As they come forward, watch for the moment your pair can move up together.', 'Когда соперники выходят вперёд, ищите момент, чтобы подняться к сетке вместе.');
  if (rival === 'defensive') return t('They tend to play deeper; watch which short ball lets both of you move up without splitting.', 'Они чаще играют в глубине. Смотрите, какой короткий мяч позволит выйти вперёд обоим, не разрывая пару.');
  return t('When your pair changes depth, watch how their pair answers and whether you keep the middle covered.', 'Когда вы меняете глубину, следите за ответом соперников и за тем, остаётся ли центр закрытым.');
}
