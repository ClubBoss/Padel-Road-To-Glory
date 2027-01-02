import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import type { ReactNode } from 'react';
import type { OpponentPolicyV1 } from '../livePractice/opponentPolicyV1';
import { rivalOpeningComparison, rivalPolicyRallyRead } from '../waveX2/matchupRead';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { level, thresholds, type RpgState } from '../../lib/legacies/progression';
import { liveSpecializationOption } from '../talentV03/liveSpecialization';
import type { CrownDisciplineProof } from './crownDisciplines';
import { PLAN_LABELS } from '../waveX2/LivingPlans';
import type { T } from '../waveX2/waveX2Model';
import { X3PairArt } from '../waveX3/X3PairArt';
import { CROWN_SERIES_RIVALS } from './postCrownSeries';
import { suggestedCrownPlan, type CrownMastery, type CrownMasteryRound } from './crownMastery';

export function CrownMasteryCard({ notebook = false, book, available, ru, t, start, prepare, rivalPolicy, training, discipline }: {
  notebook?: boolean; book?: CrownMastery; available: boolean; ru: boolean; t: T; start: () => void;
  prepare: (rival: string, plan: MatchPlan, side: 'left' | 'right' | undefined, keyboard: boolean) => void;
  rivalPolicy?: (rival: string) => OpponentPolicyV1 | undefined;
  training?: { axis: (round:CrownMasteryRound) => 'agility'|'endurance'|undefined;
    open: (round:CrownMasteryRound, keyboard:boolean) => void };
  discipline?: {rpg:RpgState; prepare: (proof: CrownDisciplineProof, keyboard: boolean) => void;
    review: (keyboard: boolean) => void; airComparison?: ReactNode };
}) {
  const tactic = (plan: MatchPlan) => PLAN_LABELS[ru ? 'ru' : 'en'][plan];
  const complete = book?.rounds.length === 2;
  const compact = notebook && !ru;
  const order = compact ? [...CROWN_SERIES_RIVALS].sort((a,b) => Number(Boolean(book?.rounds.some(r => r.rival === a))) - Number(Boolean(book?.rounds.some(r => r.rival === b)))) : CROWN_SERIES_RIVALS;
  return <section className="x2-card" data-notebook={compact || undefined} data-testid="crown-mastery" aria-labelledby="crown-mastery-title">
    <p className="x2-eyebrow">{compact ? 'Optional · club challenge' : t('Optional · after four club titles', 'По желанию · после четырёх клубных титулов')}</p>
    <h3 id="crown-mastery-title" className="x2-h3">{t(arenaCopy('Crown Mastery'), 'Мастерство после Короны')}</h3>
    <p className="x2-small">{compact ? (complete ? 'Two winning setups saved.' : 'Win one Live set against each pair with different opening plans.') : complete
      ? t('Two rivals, two different plans. Reuse either winning setup in another Live set.',
        'Две пары, два плана. Любой победный план можно использовать в новом сете на корте.')
      : t('Beat both pairs on court, using a different opening plan for each. Each win saves its plan and receiving side. No extra rewards or tournament entry.',
        'Обыграйте обе пары на корте, начав с разными планами. Победа сохранит план и сторону приёма. Без дополнительных наград и допуска к турниру.')}</p>
    {compact && !book && <ul className="cn-folio-roster" aria-label="Challenge opponents">{order.map(name => <li key={name}><span className="cn-folio-face" aria-hidden="true"><X3PairArt name={name} /></span><strong>{name}</strong></li>)}</ul>}
    {book ? <>
      <p className="x2-small" role="status" data-testid="crown-mastery-progress">
        {t(`${book.rounds.length}/2 winning setups`, `Победные планы: ${book.rounds.length}/2`)}
      </p>
      <ul className="grid gap-3">
        {order.map(rival => {
          const won = book.rounds.find(round => round.rival === rival);
          const plan = won?.plan ?? suggestedCrownPlan(rival,book.rounds[0]?.plan);
          const policy = available ? rivalPolicy?.(rival) : undefined;
          const cue = rivalPolicyRallyRead(plan,policy,t);
          const comparison = rivalOpeningComparison(plan,policy,t,won ? undefined : book.rounds[0]?.plan);
          const drill=won && available ? training?.axis(won) : undefined;
          return <li key={rival} className="x2-inset">
            {compact && <span className="cn-folio-face" aria-hidden="true"><X3PairArt name={rival} /></span>}<strong>{rival}</strong>
            {won
              ? <p className="x2-small">{t(`Won with ${tactic(plan)} · ${won.side ? 'received ' + won.side : 'default side'}`,
                `Победный план: ${tactic(plan)} · ${won.side ? 'приём ' + (won.side === 'left' ? 'слева' : 'справа') : 'обычная сторона'}`)}</p>
              : cue && <p className="x2-small">{cue}</p>}
            {won && (won.angle > 0 || won.rush > 0) && <p className="x2-small">
              {t('Equipped for that set:', 'Оснащено в том сете:')}{' '}
              {[won.angle ? t(`Soft Angle ${won.angle}`, `Мягкий угол ${won.angle}`) : '',
                won.rush ? t(`Net Rush ${won.rush}`, `Рывок к сетке ${won.rush}`) : ''].filter(Boolean).join(' · ')}
            </p>}
            <button type="button" className="x2-btn" style={{minHeight:44}}
              data-testid="crown-mastery-prepare" data-rival={rival} disabled={!available}
              onClick={event => prepare(rival, plan, won?.side, event.detail === 0)}>
              {won ? (won.side ? t('Recall plan and side', 'Вернуть план и сторону') : t('Recall opening plan', 'Вернуть стартовый план'))
                : t(`Prepare · ${tactic(plan)}`, `Подготовка · ${tactic(plan)}`)}
            </button>
            {comparison && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
              data-testid="crown-mastery-compare-opening" data-rival={rival} data-plan={comparison.plan}
              onClick={event => prepare(rival, comparison.plan, won?.side, event.detail === 0)}>
              {t(`Compare opening · ${tactic(comparison.plan)}`, `Сравнить старт · ${tactic(comparison.plan)}`)}
            </button>}
            {won && drill && training && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
              data-testid="crown-mastery-train" data-rival={rival} data-axis={drill}
              onClick={event => training.open(won,event.detail===0)}>
              {drill==='agility' ? t('Review movement for this setup','Подготовка движения к этому сету')
                : t('Review endurance for this setup','Выносливость к этому сету')}
            </button>}
          </li>;
        })}
      </ul>
      {complete && discipline && <section className="mt-3" aria-label={t('Career specializations','Карьерные специализации')}>
        <h4 className="x2-h3">{t('Career specializations','Карьерные специализации')}</h4>
        {level(discipline.rpg) < thresholds.length ? <p className="x2-small">
          {t('At the existing level cap, prove an equipped Tier 2 technique in ordinary Live.',
            'На предельном уровне примените в обычном сете на корте оснащённый приём II ступени.')}
        </p> : <>
          <p className="x2-small">{t('Make a playable shot with the equipped technique in ordinary Live. Winning the set is not required.',
            'В обычном сете на корте сыграйте оснащённым приёмом так, чтобы мяч остался в игре. Победа не нужна.')}</p>
          <ul className="grid gap-3">
            {(['angle','rush'] as const).map(technique => {
              const label = technique === 'angle' ? t('Water · Soft Angle','Вода · Мягкий угол')
                : t('Air · Net Rush','Воздух · Рывок к сетке');
              const other = technique === 'angle' ? t('Net Rush','Рывок к сетке') : t('Soft Angle','Мягкий угол');
              const proof = book.disciplines?.find(candidate=>candidate.technique===technique);
              const option=liveSpecializationOption(discipline.rpg,technique,Boolean(proof));
              return <li key={technique} className="x2-inset" data-testid={`crown-discipline-${technique}`}>
                <strong>{label}</strong>
                {proof ? <>
                  <p className="x2-small">{t(
                    `Verified vs ${proof.rival}, point ${proof.point} · Tier ${proof.tier} · opening plan: ${tactic(proof.plan)}`,
                    `Подтверждено против ${proof.rival}, розыгрыш ${proof.point} · ступень ${proof.tier} · план: ${tactic(proof.plan)}`)}</p>
                  {option.status === 'ready' && option.releasesOther && <p className="x2-small">
                    {t(`Preparing this discipline stows ${other}. Both techniques remain learned. No extra point is spent.`,
                      `Подготовка снимет приём «${other}». Оба приёма останутся изученными. Дополнительное очко не расходуется.`)}
                  </p>}
                  {option.status === 'ready' || option.status === 'equipped'
                    ? <button className="x2-btn" style={{minHeight:44}} type="button" data-testid="crown-discipline-prepare"
                        data-technique={technique} disabled={!available}
                        onClick={event=>discipline.prepare(proof,event.detail===0)}>
                        {option.status === 'equipped' ? t('Recall this setup','Вернуть эту подготовку')
                          : t('Equip and recall setup','Оснастить и вернуть подготовку')}
                      </button>
                    : <p className="x2-small">{t('Review your current ranks and point budget before equipping.',
                      'Перед оснащением проверьте текущие ранги и доступные очки.')}</p>}
                  {technique==='rush' && discipline.airComparison}
                </> : <p className="x2-small">{t('Requires Tier 2 or 3 and a playable application on court.',
                  'Требуется II или III ступень и успешное применение на корте.')}</p>}
              </li>;
            })}
          </ul>
          <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="crown-discipline-review"
            disabled={!available} onClick={event=>discipline.review(event.detail===0)}>
            {t('Review ranks and techniques','К рангам и приёмам')}
          </button>
        </>}
      </section>}
    </> : <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="crown-mastery-start"
      disabled={!available} onClick={start}>{compact ? 'Start challenge' : t('Take on the challenge', 'Принять вызов')}</button>}
    {compact && <small>No extra rewards or tournament entry.</small>}
    {!available && <p className="x2-small">{t('Finish your current activity to prepare another set.',
      'Закончите текущее занятие, чтобы подготовить новый сет.')}</p>}
  </section>;
}
