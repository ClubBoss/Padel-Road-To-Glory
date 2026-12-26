import { careerWorldPage } from '../careerWorld/flag';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { angleAccess, netRushAccess, techniqueTier, type RpgState } from '../../lib/legacies/progression';
import { readOpponentPolicyV1 } from '../livePractice/opponentPolicyV1';
import type { livePairPlan } from './livePairPlan';
import type { T } from './waveX2Model';

type PairPlan = NonNullable<ReturnType<typeof livePairPlan>>;

/** A rally to look for in ordered ordinary opponent policy data, never a predicted outcome. */
export function rivalPolicyRallyRead(plan: MatchPlan, policy: unknown, t: T): string | undefined {
  const pair = readOpponentPolicyV1(policy)?.far;
  if (pair && (pair[0] !== 'all_rounder' || pair[1] !== 'all_rounder')) {
    const hasLob = pair.includes('lob_specialist');
    const hasNet = pair.includes('net_attacker');
    const hasPower = pair.includes('power_finisher');
    const hasGlass = pair.includes('defensive_retriever');
    const hasControl = pair.includes('control_player');

    if (plan === 'net_pressure') {
      if (hasLob && hasGlass) return t(
        'Watch the first lob: holding the net invites their deep lob, and expect deep glass recoveries.',
        'Следите за первой свечой: выход к сетке провоцирует их глубокую свечу, а сзади они глубоко возвращают от стекла.',
      );
      if (hasLob && hasControl) return t(
        'Watch the first lob: rushing the net draws pressure lobs, and high balls come back as deep bandejas.',
        'Следите за первой свечой: давление у сетки вызывает свечи, а высокие мячи они возвращают глубокой бандехой.',
      );
      if (hasNet && hasPower) return t(
        'Tight net duels feed their front-corner volleys — keep balls low so they cannot finish overhead with a smash.',
        'Борьба у сетки открывает им короткие углы с лёта — держите мяч низко, чтобы не дать завершить смэшем.',
      );
      if (hasPower) return t(
        'Coming forward speeds up the exchange; watch for deep volleys and smashes on any short lob.',
        'Выход вперёд ускоряет розыгрыш — следите за глубокими ударами с лёта и смэшем по короткой свече.',
      );
      if (hasNet) return t(
        'Both pairs contest the net — watch their sharp front-corner volleys when space opens.',
        'Обе пары борются за сетку — следите за их резкими короткими ударами с лёта в передние углы.',
      );
    }
    if (plan === 'patient_defense') {
      if (hasNet && hasPower) return t(
        'Defending deep buys time against front-corner volleys, but short lobs still invite a finishing smash.',
        'Игра в глубине сдерживает короткие удары с лёта, но короткая свеча откроет им смэш.',
      );
      if (hasLob && hasGlass) return t(
        'Both pairs tend to play deeper. Patient rallies test their glass retrievals without giving an easy lob target.',
        'Обе пары чаще играют в глубине. Терпеливые розыгрыши проверяют их игру от стекла и не дают лёгкой свечи.',
      );
      if (hasControl) return t(
        'Staying deep turns rallies into placement duels — look for the short ball before moving up together.',
        'Защита превращает розыгрыш в борьбу за точность — ждите короткого мяча, чтобы выйти вперёд вдвоём.',
      );
    }
    if (plan === 'balanced') {
      if (hasLob && hasGlass) return t(
        'Pick your moments to move forward: rush too early and they lob deep, stay too passive and they reset off glass.',
        'Выбирайте момент для выхода к сетке: ранний накат встречают свечой, а паузу — глубоким возвратом от стекла.',
      );
      if (hasNet && hasPower) return t(
        'Keep rallies out of their hitting zone — short angles open front-corner volleys and high balls invite smashes.',
        'Не отдавайте удобную высоту: короткий угол откроет удар с лёта, а высокий мяч — смэш.',
      );
      if (hasLob && hasControl) return t(
        'Mix depth cleanly so you do not give away easy lobs at the net or let them dictate with deep bandejas.',
        'Чередуйте глубину, чтобы не подставляться под свечу у сетки и не отдавать контроль их бандехам.',
      );
      if (hasPower && hasControl) return t(
        'Expect patient deep corners until one loose high ball gives their finisher a clean smash window.',
        'Ждите терпеливых глубоких углов до первого удобного высокого мяча под их завершающий смэш.',
      );
    }
  }
}

export function rivalOpeningComparison(current: MatchPlan, policy: unknown, t: T, unavailable?: MatchPlan) {
  const currentCue = rivalPolicyRallyRead(current,policy,t);
  if (!currentCue) return;
  const alternates: readonly MatchPlan[] = current === 'net_pressure' ? ['patient_defense','balanced']
    : current === 'patient_defense' ? ['net_pressure','balanced'] : ['net_pressure','patient_defense'];
  for (const plan of alternates) {
    if (plan === unavailable) continue;
    const cue = rivalPolicyRallyRead(plan,policy,t);
    if (cue && cue !== currentCue) return {plan,cue};
  }
}

/** Keep the generic read when no authoritative ordinary role cue applies. */
export function matchupRead(plan: MatchPlan, rival: PairPlan['rivalStyle'], t: T, policy?: unknown) {
  const cue = rivalPolicyRallyRead(plan,policy,t);
  if (cue) return cue;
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

/** Read the equipped technique and the eligible contact family. The current
 * plan changes positioning, not eligibility, inputs or guaranteed activation. */
export function equippedTechniqueRead(plan: MatchPlan, rpg: RpgState, t: T) {
  const rush = rpg.activeNetRush && rpg.learnedNetRush && netRushAccess(rpg);
  const angle = rpg.activeAngle && rpg.learnedAngle && angleAccess(rpg);
  if (rush && (plan === 'net_pressure' || !angle)) {
    const rank = techniqueTier(rpg, 'rush');
    const level = rank === 3 ? 'III' : rank === 2 ? 'II' : 'I';
    const opening = plan === 'patient_defense'
      ? t('A deeper start leaves more court to cover before the volley. ', 'Из глубины до удара с лёта нужно покрыть больше корта. ')
      : '';
    // Career World courts play the wide technique law: the ball goes deep, whatever the rank.
    const contact = careerWorldPage()
      ? 'Net Rush drives deep into the open corner while your rivals are off the net.' // English only for now.
      : rank === 1
      ? t('Net Rush can use a comfortable volley for a short corner.', 'Приём может направить удобный удар с лёта в короткий угол.')
      : t('Look for a short corner on a volley, or after the back glass only while both rivals stay back.',
          'Ищите короткий угол с лёта, а после заднего стекла — только если оба соперника остались в глубине.');
    return {name: t(`Net Rush ${level}`, `Атака у сетки ${level}`), cue: `${opening}${contact}`};
  }
  if (angle) return {
    name: t('Soft Angle', 'Мягкий угол'),
    cue: t('Look for a prepared short cross-court volley near the net; the technique can shorten that shot.',
      'У сетки ищите подготовленный короткий диагональный удар с лёта: приём может укоротить такой удар.'),
  };
}
