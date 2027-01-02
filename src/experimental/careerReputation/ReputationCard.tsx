import { arenaCopy, arenaPair } from '../careerWorld/alphaArenaLabels';
import { nextRaritySeries,RARITY_POOL_PRICE } from '../bplus/rarityPool';
import { useState, type CSSProperties } from 'react';
import { ChevronDown, Dumbbell, HeartHandshake, History, Medal, Star, Users } from 'lucide-react';
import type { IncOp, IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { matchIntent, type MatchChoice } from '../waveX2/waveX2Model';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { RANKS, STARTING_RANK, showcaseCrowd, careerEffects, careerView, deedById, effectLines, nextDeeds, nextProject, wantedSeries, type CupProgress, type Deed, type DeedStep, type Pair } from './model';
import { collectionPlan } from '../bplus/collectionPlan';
import { archiveModelName } from '../bplus/archiveLabels';
import './reputation.css';
import { freshFeats } from '../careerWorld/feats';
import '../careerWorld/careerWorld.css';

type T = (en: string, ru: string) => string;
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

const GRADE: Readonly<Record<string, Pair>> = { common: ['Common', 'обычная'], rare: ['Rare', 'редкая'], epic: ['Epic', 'эпическая'], legendary: ['Legendary', 'легендарная'] };
const en: T = a => a, russian: T = (_, b) => b;
/** The named item to look for and the exact lawful way to it: which case, its PP price, the balance and the published chance. */
function wantedPath(state: DeltaState) {
  if(state.archive?.rarityPoolV1===7){
    const wanted=nextRaritySeries(state.archive.owned);if(!wanted)return;
    const rarity=wanted.rarity[0]!.toUpperCase()+wanted.rarity.slice(1),pp=state.archive.ppHalf/2;
    const title=`Complete a ${rarity} six-piece series (${wanted.have}/6)`,path=`Collect a different ${rarity} item for each remaining slot · Sport case ${RARITY_POOL_PRICE} PP (${pp} available)`;
    return {have:wanted.have,title:[title,title] as Pair,path:[path,path] as Pair};
  }
  const wanted = wantedSeries(state), plan = wanted && collectionPlan(state).find(p => p.tier === wanted.tier);
  if (!wanted || !plan) return undefined;
  const pp = (state.archive?.ppHalf ?? 0) / 2, more = wanted.missing.length - 1, id = wanted.missing[0]!;
  const roleChoice = state.archive?.racketRolesV1 === 1 && id.split(':')[1] === 'racket';
  const wantedName = (t: T) => archiveModelName(t, id, true) + (roleChoice ? t(' (Drive or Precision)', ' (Drive или Precision)') : '');
  const chance = plan.newChanceUnderOne ? ['under 1%', 'меньше 1%'] : [`at least ${plan.newChance}%`, `не меньше ${plan.newChance}%`];
  return { have: wanted.have, title: [`Finish the tier ${wanted.tier} ${GRADE[wanted.grade]![0]} series (${wanted.have}/6)`, `Собрать серию уровня ${wanted.tier}: ${GRADE[wanted.grade]![1]} (${wanted.have}/6)`] as Pair,
    path: [`Wanted: ${wantedName(en)}${more ? ` and ${more} more` : ''} · tier ${wanted.tier} Sport case, ${plan.price} PP (you have ${pp}) · any new item: ${chance[0]}`,
      `Ищем: ${wantedName(russian)}${more ? ` и ещё ${more}` : ''} · спорт-кейс уровня ${wanted.tier}, ${plan.price} PP (у вас ${pp}) · любая новая вещь: ${chance[1]}`] as Pair };
}

/** An open deed as the existing next-goal row: it opens a screen that already exists and never starts a match. */
export function deedGoal(state: DeltaState, step: DeedStep, view: NonNullable<ReturnType<typeof careerView>>): HorizonGoal {
  const { deed } = step;
  const pick: MatchChoice | undefined = deed.event ? { kind: 'cup', event: deed.event } : deed.family === 'rivals' && deed.who ? { kind: 'ordinary', name: deed.who } : undefined;
  const choice = pick && !state.draft && !state.tour?.active && matchIntent(state, pick) ? pick : undefined;
  const route = deed.cup ? 'cup' : deed.family === 'collection' ? 'gear' : deed.family === 'home' || deed.family === 'clips' || deed.family === 'projects' ? 'home'
    : deed.family === 'tours' ? state.tour?.active ? 'match' : 'career' : deed.family === 'partners' && deed.who !== state.athlete.selectedPartnerId ? 'partner' : 'match';
  const left = view.next ? Math.max(0, view.next.need - view.points) : 0;
  const path = deed.id.startsWith('series') || deed.id.startsWith('items') ? wantedPath(state) : undefined, wanted = deed.id.startsWith('series') ? path : undefined;
  const reward: Pair = view.next ? [`+${deed.points} renown · ${left} to “${view.next.name[0]}” and a new career habit`, `+${deed.points} к известности · до «${view.next.name[1]}» и новой привычки: ${left}`]
    : [`+${deed.points} renown for your history`, `+${deed.points} к известности в вашей истории`];
  return { id: `deed-${deed.id}`, term: 'season', route, have: wanted ? wanted.have : step.have, need: wanted ? 6 : deed.need,
    title: wanted ? wanted.title : deed.need > 1 ? arenaPair([`${deed.title[0]} (${step.have}/${deed.need})`, `${deed.title[1]} (${step.have}/${deed.need})`]) : arenaPair(deed.title),
    ...(choice ? { choice } : {}),
    brings: path ? [`${path.path[0]} · ${reward[0]}`, `${path.path[1]} · ${reward[1]}`] : reward };
}
/** One next goal, not two lists: the club road leads until the Crown, afterwards the nearest deed does. */
export function withDeeds(goals: readonly HorizonGoal[], state: DeltaState, inc: IncState | undefined, cups?: CupProgress): readonly HorizonGoal[] {
  const view = inc && careerView(state, inc);
  if (!view) return goals;
  const deeds = nextDeeds(state, inc, cups).filter(s => s.deed.family !== 'clubs').slice(0, 4).map(step => deedGoal(state, step, view));
  // A cup, rival or partner that a deed already names would be the same goal twice.
  const named = new Set(deeds.flatMap(g => g.choice ? [JSON.stringify(g.choice)] : []));
  const rest = goals.filter(g => !g.choice || !named.has(JSON.stringify(g.choice)));
  return state.cleared >= 4 ? [...deeds.slice(0, 1), ...rest.filter(g => g.term === 'season').slice(0, 1), ...deeds.slice(1), ...rest.filter(g => g.term !== 'season')]
    : [...rest.slice(0, 1), ...deeds, ...rest.slice(1)];
}

function DeedMark({ deed }: { deed: Deed }) { return <b className="rep-points">+{deed.points}</b>; }

/** Home: who this athlete is known as, the open career choice, and the history behind it. */
export function ReputationCard({ state, inc, act, disabled, onAwards, t, ru, homeNoir = false }: {
  homeNoir?: boolean;
  /** Career World: opens the awards behind this rank. */ onAwards?: (keyboard: boolean) => void;
  state: DeltaState; inc: IncState | undefined; act?: (op: IncOp) => unknown; disabled: boolean; t: T; ru: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const view = inc && careerView(state, inc);
  if (!inc || !view) return null;
  const l = (p: Pair) => ru?p[1]:arenaCopy(p[0]);
  const { career, points, next, choice } = view;
  const run = (op: IncOp) => { setFailed(false); void Promise.resolve(act?.(op)).then(ok => { if (ok === false) setFailed(true); }, () => setFailed(true)); };
  const busy = disabled || !act || Boolean(state.draft);
  const project = nextProject(state, career);
  const effects = careerEffects(inc);
  const active = effectLines({ ...effects, crowd: effects.crowd + showcaseCrowd(inc, state.archive?.owned) });
  const cash = state.athlete.economy.cashCents;
  if (inc.world) return <section className="x2-card rep-card" data-testid="career-reputation" data-rank={view.rank}>
    <div className="cw-emblem"><span className="cw-ring" style={{ '--part': `${next ? Math.round((points - view.from) / (next.need - view.from) * 100) : 100}%` } as CSSProperties}><Star fill="currentColor" aria-hidden="true" /></span>
      <div><strong data-testid="career-reputation-name">{homeNoir && !ru && view.name === STARTING_RANK ? 'Local Newcomer' : l(view.name)}</strong>
        <span className="cw-pips" role="img" aria-label={t(`Reputation rank ${view.rank} of ${RANKS.length}`, `Ранг репутации ${view.rank} из ${RANKS.length}`)}>{RANKS.map((_, i) => <i key={i} data-on={i < view.rank || undefined} />)}</span>
        <small className="x2-num">{next ? `${points} / ${next.need}` : points}</small></div>
      {onAwards && <button type="button" className="cw-awards" data-testid="cw-open-awards" aria-label={t('All awards', 'Все награды')} onClick={e => onAwards(e.detail === 0)}><Medal size={24} aria-hidden="true" /></button>}</div>
    {choice && <div className="cw-perks" data-testid="career-reputation-choice" role="group" aria-label={t('Choose one habit for the whole career', 'Выберите одну привычку на всю карьеру')}>
      {choice.map((perk, i) => <button key={perk.id} type="button" data-testid={`career-perk-${perk.id}`} disabled={busy} onClick={() => run({ op: 'career-perk', id: perk.id })}>
        {i ? <Users size={30} strokeWidth={1.5} aria-hidden="true" /> : <Dumbbell size={30} strokeWidth={1.5} aria-hidden="true" />}<strong>{l(perk.name)}</strong><small>{effectLines(perk.effects).map(l).join(' · ')}</small></button>)}</div>}
    {failed && <p role="status" className="x2-small">{t('Not saved. Try again.', 'Не сохранено. Попробуйте ещё раз.')}</p>}
  </section>;
  return <section className="x2-card rep-card" data-testid="career-reputation" data-rank={view.rank}>
    <div className="rep-head">
      <Star size={20} aria-hidden="true" />
      <span><small className="x2-eyebrow">{t('Reputation', 'Репутация')}</small><strong data-testid="career-reputation-name">{l(view.name)}</strong></span>
      <b className="x2-num">{next ? `${points}/${next.need}` : points}</b>
    </div>
    {next && <progress max={next.need - view.from} value={points - view.from} aria-label={t(`Renown toward ${next.name[0]}`, `Известность до ранга «${next.name[1]}»`)} />}
    {choice && <div className="rep-choice" data-testid="career-reputation-choice" role="group" aria-label={t('Choose a career habit', 'Выберите привычку карьеры')}>
      <p><strong>{t('Choose one habit for the rest of the career', 'Выберите одну привычку на всю карьеру')}</strong></p>
      {choice.map(perk => <button key={perk.id} type="button" className="x2-btn is-quiet" data-testid={`career-perk-${perk.id}`} disabled={busy}
        onClick={() => run({ op: 'career-perk', id: perk.id })}><strong>{l(perk.name)}</strong><small>{effectLines(perk.effects).map(l).join(' · ')}</small></button>)}
    </div>}
    {!choice && next && <p className="x2-small">{t(`Next rank: ${next.name[0]}. It opens a choice of two habits.`, `Следующий ранг: «${next.name[1]}». Он откроет выбор из двух привычек.`)}</p>}
    {failed && <p role="status" className="x2-small">{t('Not saved. Try again.', 'Не сохранено. Попробуйте ещё раз.')}</p>}
    <details className="x2-details" data-testid="career-history">
      <summary><History size={15} aria-hidden="true" />{t(`Career history · ${career.log.length}`, `История карьеры · ${career.log.length}`)}<ChevronDown size={14} aria-hidden="true" /></summary>
      {active.length > 0 && <p className="x2-small" data-testid="career-effects"><strong>{t('Working for you:', 'Работает на вас:')}</strong> {active.map(l).join(' · ')}</p>}
      {career.log.length ? <ol className="rep-log">{[...career.log].reverse().map(([id, seq]) => { const deed = deedById(id)!; return <li key={id}>
        <small className="x2-num">{t(`Set ${seq}`, `Сет ${seq}`)}</small><span>{l(deed.title)}</span><DeedMark deed={deed} /></li>; })}</ol>
        : <p className="x2-small">{t('Your first set win starts it.', 'Начнётся с первой победы.')}</p>}
    </details>
    {project?.open && <div className="rep-project" data-testid="career-project">
      <HeartHandshake size={18} aria-hidden="true" />
      <span><strong>{l(project.title)}</strong><small>{t('+3 renown · +5% fans per set, forever', '+3 к известности · +5% фанатов за сет навсегда')}</small></span>
      <button type="button" className="x2-btn is-small is-quiet" data-testid="career-project-fund" disabled={busy || cash < project.cents}
        aria-label={t(`Fund: ${project.title[0]}, ${dollars(project.cents)}`, `Оплатить: ${project.title[1]}, ${dollars(project.cents)}`)}
        onClick={() => run({ op: 'career-project', number: project.number })}>{dollars(project.cents)}</button>
    </div>}
  </section>;
}

/** Result: what this set added to the career, and the one goal it leads to. A ranked cup already names its own next step. */
export function ResultReputation({ state, inc, ru, addedOnly = false, ownGoal = false }: { /** The player's own goal is already shown. */ ownGoal?: boolean; state: DeltaState; inc: IncState | undefined; ru: boolean; addedOnly?: boolean }) {
  const view = inc && careerView(state, inc);
  const played = inc?.world ? freshFeats(state, inc.world) : [];
  if (!view || (addedOnly && !view.fresh.length && !played.length)) return null;
  const l = (p: Pair) => ru?p[1]:arenaCopy(p[0]);
  const step = nextDeeds(state, inc).find(s => state.cleared >= 4 || s.deed.family === 'clubs' || s.deed.family === 'rivals');
  return <div className="rep-result" data-testid="result-reputation">
    {view.fresh.slice(0, 3).map(deed => <p key={deed.id} data-testid="result-deed"><Star size={14} aria-hidden="true" /><strong>{l(deed.title)}</strong><DeedMark deed={deed} /></p>)}
    {played.slice(0, 2).map(feat => <p key={feat.id} data-testid="result-feat"><Medal size={16} aria-hidden="true" /><strong>{feat.title[ru ? 1 : 0]}</strong></p>)}
    {inc.world ? view.choice ? <p data-testid="result-reputation-choice"><Star size={20} fill="currentColor" aria-hidden="true" /><strong>{l(view.name)}</strong><span className="cw-pips" role="img" aria-label={ru ? `Новый ранг репутации: ${view.rank}` : `New reputation rank: ${view.rank}`}>{RANKS.map((_, i) => <i key={i} data-on={i < view.rank || undefined} />)}</span></p>
      : !addedOnly && !ownGoal && step && <p data-testid="result-next-deed"><Star size={14} aria-hidden="true" /><span>{l(step.deed.title)}</span><span className="cw-bar" role="img" aria-label={`${step.have}/${step.deed.need}`} style={{ '--part': `${Math.round(step.have / step.deed.need * 100)}%` } as CSSProperties}><i /></span></p>
      : view.choice ? <p data-testid="result-reputation-choice"><strong>{ru ? `Репутация: «${view.name[1]}». На Главной ждёт выбор привычки.` : `Reputation: ${view.name[0]}. A career habit is waiting on Home.`}</strong></p>
      : !addedOnly && step && <p data-testid="result-next-deed"><span>{ru ? 'Дальше' : 'Next'} · <strong>{l(step.deed.title)}</strong>{step.deed.need > 1 && ` · ${step.have}/${step.deed.need}`}{view.next && ` · ${ru ? 'известность' : 'renown'} ${view.points}/${view.next.need}`}</span></p>}
  </div>;
}
