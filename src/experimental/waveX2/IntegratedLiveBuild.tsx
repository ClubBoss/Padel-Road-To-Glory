import { ChevronDown } from 'lucide-react';
import { CONTROL_RACKET_V1, POWER_RACKET_V1, type RacketModelChoiceV1 } from '../bplus/racketChoiceV1';
import { staminaCareerBenefit } from './staminaCareerCopy';
import { angleAccess, netRushAccess, permanentRank, techniqueTier, type RpgState, type TechniqueId } from '../../lib/legacies/progression';
import type { T } from './waveX2Model';
import { d23RivalProfilePair } from '../livePractice/d23RivalAdapter';
import { racketDepthCopy } from './racketDepthCopy';

const tierSummary = (technique: TechniqueId, tier: 1 | 2 | 3, t: T) => technique === 'angle'
  ? [t('prepared short volleys near the net can aim closer', 'подготовленные короткие удары с лёта у сетки уходят ближе'),
    t('volleys aimed deep can also be angled short', 'удары с лёта в глубину тоже можно перевести в короткий угол'),
    t('also faster balls and wider stretches', 'также быстрые мячи и широкий вынос')][tier - 1]!
  : [t('unhurried Auto volleys can go to the short front corner', 'спокойные удары с лёта в Авто могут уйти в короткий угол'),
    t('also a drop off the back glass while both opponents stay back', 'также укороченный после стекла, пока оба соперника сзади'),
    t('also stretched volleys', 'также удары с лёта в выносе')][tier - 1]!;

/** What the next ordinary Live set will actually execute in the Integrated Sporting RPG candidate.
 * Read-only: every line mirrors the frozen preparation (applyRpg + preparedLiveSetup), never a promise of a win. */
/** Where the equipped techniques have contacts to act on against this named pair. It follows the kernel's
 * own preconditions (volleys at the net; off-glass drops only while both opponents stay back), never a result. */
export function techniqueRivalLine(rpg: RpgState, rivalName: string | undefined, t: T): string | undefined {
  const pair = rivalName ? d23RivalProfilePair(rivalName) : undefined;
  if (!pair) return;
  const rush = rpg.activeNetRush && rpg.learnedNetRush && netRushAccess(rpg);
  const angle = rpg.activeAngle && rpg.learnedAngle && angleAccess(rpg);
  if (!rush && !angle) return;
  const forward = pair.includes('net_attacker') || pair.includes('power_finisher');
  const back = pair.includes('defensive_retriever') || pair.includes('lob_specialist');
  const glassDrop = rush && techniqueTier(rpg, 'rush') >= 2;
  if (forward) return t(`Against ${rivalName}: they come forward, so your pair gets more volleys at the net for ${rush && angle ? 'both techniques' : rush ? 'Net Rush' : 'Soft Angle'}. Whether that wins points is not guaranteed.`,
    `Против ${rivalName}: соперники выходят вперёд, у вашей пары больше ударов с лёта у сетки для ${rush && angle ? 'обоих приёмов' : rush ? 'атаки у сетки' : '«Мягкого угла»'}. Выигрыш очков не гарантирован.`);
  if (back) return glassDrop
    ? t(`Against ${rivalName}: they often stay back. Fewer net volleys, but Net Rush mastery 2 can try the drop off the back glass.`,
      `Против ${rivalName}: соперники часто остаются сзади. Ударов у сетки меньше, но мастерство 2 атаки у сетки позволяет укороченный после стекла.`)
    : t(`Against ${rivalName}: they often stay back, so expect fewer volleys at the net where your techniques act.`,
      `Против ${rivalName}: соперники часто остаются сзади — ударов с лёта у сетки, где работают приёмы, будет меньше.`);
  return t(`Against ${rivalName}: a mixed pair. Your techniques act only where the court read finds a harder return.`,
    `Против ${rivalName}: смешанная пара. Приёмы срабатывают только там, где ответ соперникам становится труднее.`);
}

export function integratedLiveBuildLines(rpg: RpgState, racket: RacketModelChoiceV1 | undefined, t: T, rivalName?: string, staminaCareer = false): string[] {
  const lines: string[] = [];
  const racketDepth = racketDepthCopy(racket,t);
  if (racketDepth) lines.push(t(`Racket: ${racketDepth.name} (${racketDepth.trade}). ${racketDepth.use}`,
    `Ракетка: ${racketDepth.name} (${racketDepth.trade}). ${racketDepth.use}`));
  else if (racket === CONTROL_RACKET_V1) lines.push(t('Racket: Backyard Control (−0.20 Power, +0.20 Control)', 'Ракетка: Backyard Control (−0,20 силы, +0,20 контроля)'));
  else if (racket === POWER_RACKET_V1) lines.push(t('Racket: Backyard Power (+0.20 Power, −0.20 Control)', 'Ракетка: Backyard Power (+0,20 силы, −0,20 контроля)'));
  const angle = rpg.activeAngle && rpg.learnedAngle && angleAccess(rpg);
  const rush = rpg.activeNetRush && rpg.learnedNetRush && netRushAccess(rpg);
  if (angle) {
    const tier = techniqueTier(rpg, 'angle');
    lines.push(t(`Water · Soft Angle, mastery ${tier}/3: ${tierSummary('angle', tier, t)}`, `Вода · «Мягкий угол», мастерство ${tier}/3: ${tierSummary('angle', tier, t)}`));
  }
  if (rush) {
    const tier = techniqueTier(rpg, 'rush');
    lines.push(t(`Air · Net Rush, mastery ${tier}/3: ${tierSummary('rush', tier, t)}`, `Воздух · атака у сетки, мастерство ${tier}/3: ${tierSummary('rush', tier, t)}`));
  }
  const endurance = permanentRank(rpg, 'endurance');
  if (staminaCareer) lines.push(staminaCareerBenefit(t));
  else if (endurance > 0) lines.push(t(`Earth · Endurance ${endurance}: steadier stretched or off-glass returns late in long points (under evaluation)`,
    `Земля · Выносливость ${endurance}: ровнее трудные возвраты в конце долгих розыгрышей (эффект оценивается)`));
  const rival = techniqueRivalLine(rpg, rivalName, t);
  if (rival) lines.push(rival);
  return lines;
}

export function IntegratedLiveBuild({ rpg, racket, t, rivalName, staminaCareer = false, racketInKit = false }: { racketInKit?: boolean; staminaCareer?: boolean; rpg: RpgState; racket?: RacketModelChoiceV1; t: T; rivalName?: string }) {
  const lines = integratedLiveBuildLines(rpg, racket, t, rivalName, staminaCareer);
  const summaryTag = lines.length
    ? t(`${lines.length} active`, `Активно: ${lines.length}`)
    : t('Standard', 'Стандарт');
  const compact = rpg.athleteDevelopmentV1 === 3;
  const Surface = compact ? 'details' : 'section';
  return <Surface className={compact ? "x2-card x2-small ad-live-build-drawer" : "x2-card x2-small"} data-testid="wx-integrated-live-build" aria-label={t('Live build for this set', 'Сборка на этот Live-сет')}>
    {compact ? <summary className="ad-ledger-summary">
      <strong>{t('Live build for this set', 'Сборка на этот Live-сет')}</strong>
      <span className="ad-ledger-chips">
        <span className="ad-ledger-chip">{summaryTag}</span>
        <ChevronDown className="ad-ledger-chevron" size={15} aria-hidden="true" />
      </span>
    </summary> : <strong>{t('Live build for this set', 'Сборка на этот Live-сет')}</strong>}
    <div className="ad-ledger-body">
    {lines.length ? <ul>{lines.map(line => <li key={line}>{line}</li>)}</ul>
      : <p>{racketInKit ? t('No special techniques equipped. See My Live setup for the racket tuning.',
        'Особые приёмы не оснащены. Настройка ракетки указана в разделе подготовки к Live.') : t('Ordinary shots only. Learn and equip Soft Angle or Net Rush in Athlete, or choose your earned racket in Equipment.',
        'Только обычные удары. Изучите и оснастите «Мягкий угол» или атаку у сетки в разделе спортсмена, или выберите заработанную ракетку в экипировке.')}</p>}
    <p>{staminaCareer
      ? t('Manual still follows your shot choice. Fatigue affects execution in Auto and Manual. Quick and protected matches keep their usual rules.',
        'В ручном режиме удар по-прежнему выбираете вы. Усталость влияет на исполнение и в Авто, и в ручном режиме. Быстрые и защищённые матчи идут по обычным правилам.')
      : racketDepthCopy(racket,t)
      ? t('The racket does not choose a Manual shot for you. Quick and title sets use their usual rules.',
        'Ракетка не выбирает удар за вас в ручном режиме. Быстрые и титульные сеты идут по обычным правилам.')
      : t('Manual shots are never changed. Quick and title sets use their usual rules.', 'Ручные удары не меняются. Быстрые и титульные сеты идут по обычным правилам.')}</p>
    </div>
  </Surface>;
}
