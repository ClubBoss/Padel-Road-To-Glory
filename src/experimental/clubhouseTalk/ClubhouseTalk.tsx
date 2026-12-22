import { useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { SchoolDrill, type SchoolDrillBridge } from '../livingWorld7/SchoolDrillAction';
import type { DeltaArenaEvent, DeltaState } from '../w19/deltaEngine';
import { PLAN_LABELS } from '../waveX2/LivingPlans';
import { ARENA_NAMES, type T } from '../waveX2/waveX2Model';
import { X3PairArt } from '../waveX3/X3PairArt';
import { verifiedSetExperience } from './setExperience';
import { clubhouseTalk, readAnswered, writeAnswered, type TalkAction, type TalkMoment, type TalkReply } from './talkModel';
import './clubhouseTalk.css';

/** Existing, separately guarded routes. A missing route only hides its button. */
export interface TalkRoutes {
  namespace: string;
  live?: LiveMatchRecord;
  nextRival?: string;
  /** The career's latest earned-set credit, used to authenticate `live` exactly like rematch scouting. */
  credit?: string;
  /** Existing result-counter preparation: same credited rival, the suggested plan. */
  counter?: (rival: string, plan: MatchPlan, keyboard: boolean) => void;
  canRematch?: (rival: string) => boolean;
  rematch?: (rival: string, keyboard: boolean) => void;
  plan?: (plan: MatchPlan, keyboard: boolean) => void;
  matchday?: (keyboard: boolean) => void;
  partners?: (keyboard: boolean) => void;
  schoolDrills?: SchoolDrillBridge;
  cup?: (event: DeltaArenaEvent, keyboard: boolean) => void;
  tours?: (keyboard: boolean) => void;
}

function Face({ moment }: { moment: TalkMoment }) {
  if (moment.speaker.pair) return <X3PairArt name={moment.speaker.name} variant="chip" />;
  return moment.speaker.src
    ? <img className="ct-face" src={moment.speaker.src} alt="" decoding="async" />
    : <span className="ct-face" aria-hidden="true">{moment.speaker.name[0]}</span>;
}

function Action({ action, routes, ru, t }: { action: TalkAction; routes: TalkRoutes; ru: boolean; t: T }) {
  const press = (run: (keyboard: boolean) => void) => (event: React.MouseEvent) => run(event.detail === 0);
  if (action.kind === 'rematch' && routes.rematch && routes.canRematch?.(action.rival))
    return <button type="button" className="x2-btn is-small ct-action" data-testid="ct-action-rematch"
      onClick={press(keyboard => routes.rematch!(action.rival, keyboard))}>{t(`Prepare a set vs ${action.rival}`, `Подготовить сет против ${action.rival}`)}</button>;
  if (action.kind === 'plan' && routes.plan)
    return <button type="button" className="x2-btn is-small ct-action" data-testid="ct-action-plan"
      onClick={press(keyboard => routes.plan!(action.plan, keyboard))}>{t('Prepare with', 'Подготовка:')} {PLAN_LABELS[ru ? 'ru' : 'en'][action.plan]}</button>;
  if (action.kind === 'matchday' && routes.matchday)
    return <button type="button" className="x2-btn is-small ct-action" data-testid="ct-action-matchday"
      onClick={press(routes.matchday)}>{t('To Matchday', 'К матчу')}</button>;
  if (action.kind === 'partners' && routes.partners)
    return <button type="button" className="x2-btn is-small ct-action" data-testid="ct-action-partners"
      onClick={press(routes.partners)}>{t('Open partners', 'Открыть напарников')}</button>;
  if (action.kind === 'counter' && routes.counter)
    return <button type="button" className="x2-btn is-small ct-action" data-testid="ct-action-counter"
      onClick={press(keyboard => routes.counter!(action.rival, action.plan, keyboard))}>
      {t(`Prepare ${PLAN_LABELS.en[action.plan]} vs ${action.rival}`, `Подготовить «${PLAN_LABELS.ru[action.plan]}» против ${action.rival}`)}</button>;
  if (action.kind === 'cup' && routes.cup)
    return <button type="button" className="x2-btn is-small ct-action" data-testid="ct-action-cup"
      onClick={press(keyboard => routes.cup!(action.event, keyboard))}>{t('Prepare:', 'Подготовка:')} {ARENA_NAMES[ru ? 'ru' : 'en'][action.event]}</button>;
  if (action.kind === 'tours' && routes.tours)
    return <button type="button" className="x2-btn is-small ct-action" data-testid="ct-action-tours"
      onClick={press(routes.tours)}>{t('Open Arena tours', 'Открыть туры Арены')}</button>;
  if (action.kind === 'school' && routes.schoolDrills) {
    const offer = routes.schoolDrills.offer(action.school);
    if (offer) return <SchoolDrill offer={offer} ru={ru} t={t} returnToMatch={routes.schoolDrills.returnToMatch} />;
  }
  return null;
}

/** One voluntary conversation at a time; answered talks give way to the next. */
export function ClubhouseTalk({ state, ru, t, routes }: { state: DeltaState; ru: boolean; t: T; routes: TalkRoutes }) {
  const career = String(state.athlete.createdAtMs);
  const experience = useMemo(() => verifiedSetExperience(state, routes.live, routes.credit), [state, routes.live, routes.credit]);
  const moments = useMemo(() => clubhouseTalk(state, ru, { live: routes.live, nextRival: routes.nextRival, experience }),
    [state, ru, routes.live, routes.nextRival, experience]);
  const [answered, setAnswered] = useState(() => readAnswered(routes.namespace, career));
  const [open, setOpen] = useState<{ id: string; reply: TalkReply }>();
  const fresh = moments.filter(moment => moment.id === open?.id || !answered.includes(moment.id));
  const moment = fresh.find(m => m.id === open?.id) ?? fresh[0];
  if (!moment) return null;
  const reply = open?.id === moment.id ? open.reply : undefined;
  const remaining = fresh.filter(m => m.id !== moment.id).length;

  const answer = (choice: TalkReply) => {
    const next = [...answered.filter(id => id !== moment.id), moment.id];
    writeAnswered(routes.namespace, career, next);
    setAnswered(next);
    setOpen({ id: moment.id, reply: choice });
  };

  return (
    <section className="ct-talk" aria-label={t('At the club', 'В клубе')} data-testid="ct-talk" data-kind={moment.kind}>
      <header className="ct-head">
        <MessageCircle size={16} aria-hidden="true" />
        <span>{t('At the club', 'В клубе')}</span>
        {remaining > 0 && <small>{t(`${remaining} more`, `ещё ${remaining}`)}</small>}
      </header>
      <div className="ct-speaker">
        <Face moment={moment} />
        <div>
          <strong>{moment.speaker.name}</strong>
          <small>{moment.speaker.role}</small>
        </div>
      </div>
      <p className="ct-situation">{moment.situation}</p>
      <p className="ct-line" data-testid="ct-line">{moment.line}</p>
      {moment.recorded && <p className="ct-recorded" data-testid="ct-recorded">{moment.recorded}</p>}
      {reply ? (
        <div className="ct-answer" data-testid="ct-answer">
          <p className="ct-you">{t('You', 'Вы')}: {reply.label}</p>
          <p className="ct-line"><b>{reply.by}:</b> {reply.answer}</p>
          <div className="ct-actions">
            {reply.action && <Action action={reply.action} routes={routes} ru={ru} t={t} />}
            <button type="button" className="x2-btn is-small is-quiet ct-next" data-testid="ct-next"
              onClick={() => setOpen(undefined)}>
              {remaining > 0 ? t('Next conversation', 'Следующий разговор') : t('Done', 'Готово')}
            </button>
          </div>
        </div>
      ) : (
        <div className="ct-replies" role="group" aria-label={t('Your reply', 'Ваш ответ')}>
          {moment.replies.map(choice => (
            <button key={choice.id} type="button" className="x2-btn is-small ct-reply" data-testid={`ct-reply-${choice.id}`}
              onClick={() => answer(choice)}>{choice.label}</button>
          ))}
        </div>
      )}
      <small className="ct-note">{t('Optional conversation · from your recorded career · no rewards',
        'Необязательный разговор · по вашей карьере · без наград')}</small>
    </section>
  );
}
