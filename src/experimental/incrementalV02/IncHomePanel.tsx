import {trainingBlocksContent} from '../livingHome/activity';
import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { homeEvolution } from '../waveX2/HomeEvolution';
import { mobileRoomThumbnail } from '../waveX2/mobileRoomThumbnail';
import { trainerPreview } from '../livingHome/trainerPreview';
import { LIVING_CAP } from '../livingHome/rules';
import { homeBenefitText } from '../careerReputation/model';
import { useCollectionMastery } from '../collectionMastery/context';
import { PrimeOrDone } from '../longTerm/PrimeCadence';
import { originalPassiveIncome } from '../economyPilot/profileMarker';
import { evenHomeFunding } from './homeFunding';
import { PEAK_ROMAN, peakMastery } from '../peakMastery/peakMastery';
import { TwoDrillPlan, type DrillPlanTarget } from './HomeDrillItinerary';
import { ArrowUpRight, ChevronDown, Coins, Star, Users, Video } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import type { PrimaryAxisId } from '../../core/types';
import { formatCashCents, formatCompactCashCents } from '../../core/economy/ledger';
import type { EffortCurve } from '../v10c/development';
import { incomeRate, nextIncomeRate, type DeltaState } from '../w19/deltaEngine';
import { crownMasteryEnabled } from '../livingWorld7/crownMastery';
import { usesTitleSeries } from '../v10d/career';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { matchIntent, titleProgress, type MatchChoice } from '../waveX2/waveX2Model';
import { careerLevel, careerXpThreshold, famePermille, LEGACY_XP_THRESHOLDS, isMilestone, nextMilestone, TRACKS, type Track } from './economy';
import {
  allAtTierMax, audienceCentsH, bankHours, clipFans, configOf, contentBlocked, moveQuote, quote, sponsorCentsH, trackLevel, trackYield,
  collectable, homeRankProject, passiveCapacity, uniqueMilestones, INC_VERSION_V2, type HomeRankProject, type IncOp, type IncState, wingQuote } from './state';
import { movePrice, tierCap, tierStart } from './economy';
import { choiceCopy } from './choiceCopy';
import { planBankInvestment, recentCollectedRankProject, type BankInvestment } from './bankInvestment';
import { fundedBankReviewSection, openFundedBankReview } from './fundedBankReview';
import { inc2EcoV2Enabled } from './flag';
import { AXES, effortProgress, homeEffort, HOME_MS, DEVELOPMENT_CAP } from '../v10c/development';
import { EARTH_EFFORT } from '../liveSettlement/candidateCareer';
import { athleteLevel as longAthleteLevel, hasLongAthlete, LONG_ATHLETE_THRESHOLDS, nextAthletePointXp, nextAthleteXp, remainingSp, type RpgState } from '../../lib/legacies/progression';
import { trainingBonus } from './economy';
import './incV02.css';
import { unifiedAlphaVisualWorldEnabled } from '../visualWorld/visualWorldAssets';
import { GymActivityReceipt, GymProgressScene, ICONS as GYM_ICONS } from './GymProgressScene';
import { careerWorldPage } from '../careerWorld/flag';

export interface IncrementalProp { inc: IncState; cashCents: number; act: (op: IncOp) => unknown; careerXp?: number; curve?: EffortCurve;
  /** The saved athlete, when the caller has it: Long Athlete careers keep levelling and earn points at 12, 25 and 45. */
  rpg?: RpgState }
type T = (en: string, ru: string) => string;
const LONG_LEVEL_OF = (xp: number) => LONG_ATHLETE_THRESHOLDS.indexOf(xp) + 1;

export const HOME_NAMES = {
  en: ['Borrowed Room', 'Shared Flat', 'Club Studio', 'Court Loft', 'Coach House', 'Training Villa', 'Academy Wing', 'Champions Estate'],
  ru: ['Снятая комната', 'Комната с соседом', 'Клубная студия', 'Лофт у корта', 'Дом тренера', 'Тренировочная вилла', 'Крыло академии', 'Усадьба чемпиона'],
} as const;

export const mult = (permille: number) => '×' + (permille / 1000).toFixed(2).replace(/\.?0+$/, '');

function trackCopy(t: T, k: Track) {
  return {
    power: [t('Power trainer', 'Тренажёр силы'), t('Power drill effort', 'Усилие в тренировке силы')],
    agility: [t('Agility trainer', 'Тренажёр ловкости'), t('Agility drill effort', 'Усилие в тренировке ловкости')],
    control: [t('Control trainer', 'Тренажёр контроля'), t('Control drill effort', 'Усилие в тренировке контроля')],
    endurance: [t('Endurance trainer', 'Тренажёр выносливости'), t('Endurance session effort', 'Усилие в занятии выносливостью')],
    computer: [t('Computer', 'Компьютер'), t('Fans per clip', 'Фанаты за ролик')],
  }[k];
}

function gainLine(inc: IncState, t: T): string | null {
  const g = inc.last;
  if (!g) return null;
  switch (g.kind) {
    case 'drill': return t(`Drill done: +${g.base} effort, +${g.bonus} from your ${trackCopy(t, g.track)[0].toLowerCase()}`, `Тренировка: +${g.base} усилия и ещё +${g.bonus} от тренажёра`);
    case 'content': return t(`Clip posted: +${g.fans} fans`, `Ролик вышел: +${g.fans} фанатов`);
    case 'match': return t(`Match: +${g.fans} fans`, `Матч: +${g.fans} фанатов`);
    case 'buy': return t(`${trackCopy(t, g.track)[0]} level ${g.level} for ${formatCashCents(g.cost)}`, `${trackCopy(t, g.track)[0]}: уровень ${g.level} за ${formatCashCents(g.cost)}`);
    case 'move': return t(`Moved home. Every trainer keeps its bonus.`, `Переезд готов. Все тренажёры сохранили бонус.`);
    case 'collect': return t(`Collected ${formatCashCents(g.cents)}`, `Собрано ${formatCashCents(g.cents)}`);
    case 'recovered': return g.levelsKept
      ? t('Home gym data was repaired. Your trainers and fans are kept.', 'Данные зала восстановлены. Тренажёры и фанаты сохранены.')
      : g.refundCents > 0
        ? t(`Home gym data was damaged. ${formatCashCents(g.refundCents)} spent on trainers is back in your cash.`, `Данные зала повреждены. ${formatCashCents(g.refundCents)}, потраченные на тренажёры, вернулись в кассу.`)
        : t('Home gym data was damaged and reset. Your career is untouched.', 'Данные зала повреждены и сброшены. Карьера не затронута.');
  }
  return null;
}

export function fundedHomeRepeatEnabled(search: string, pathname: string): boolean {
  return inc2EcoV2Enabled(search, pathname) && new URLSearchParams(search).get('lifeB') === '1';
}

/** Only offer the shortcut for an actual saved trainer credit and idle, still trainable axis. */
export function fundedHomeRepeatAxis(inc: IncState, state: DeltaState): PrimaryAxisId | undefined {
  const receipt = inc.last;
  if (inc.version !== INC_VERSION_V2 || !state.development || contentBlocked({delta:state, inc}) ||
      inc.content || state.tour?.active || receipt?.kind !== 'drill' || !Number.isSafeInteger(receipt.bonus) || receipt.bonus <= 0) return;
  return AXES.find(axis => axis === receipt.track && state.athlete.axes[axis] < DEVELOPMENT_CAP &&
    inc.bonusEffort[axis] >= receipt.bonus && trackLevel(inc, axis) > 1);
}

type SponsorMatchGoal = Readonly<{
  pick: MatchChoice; rival: string; now: number; next: number;
} & ({ kind: 'first-win' | 'title-series' | 'title-win' } | { kind: 'qualify'; remaining: number })>;

/** Preview only: settlement owns income, and the choice must still be Live when clicked. */
export function sponsorMatchGoal(state: DeltaState): SponsorMatchGoal | undefined {
  if (state.draft || state.trialPartner || state.tour?.active || state.cleared >= FRONTIERS.length ||
      !state.world?.functional || state.archive?.mode !== 'sport-stable') return;
  const now = sponsorCentsH(state);
  const next = nextIncomeRate(state);
  if (next === null || next <= now) return;
  const title = titleProgress(state);
  const intended = matchIntent(state);
  if (!intended?.live || intended.arenaEvent || intended.elite) return;
  if (title.ready && state.wins === 0) return;
  const pick: MatchChoice | undefined = title.ready
    ? { kind: 'title' } : intended.ordinaryName ? { kind: 'ordinary', name: intended.ordinaryName } : undefined;
  if (!pick) return;
  const exact = matchIntent(state, pick);
  if (!exact?.live || exact.rivalName !== intended.rivalName || exact.champion !== (pick.kind === 'title') ||
      exact.arenaEvent || exact.elite) return;
  const base = { pick, rival: exact.rivalName, now, next };
  if (state.wins === 0) return { ...base, kind: 'first-win' };
  if (!title.ready) return { ...base, kind: 'qualify', remaining: title.needed - title.wins };
  return { ...base, kind: usesTitleSeries(state) && state.world.series.won === 0 ? 'title-series' : 'title-win' };
}

/** Binding to the newest earned milestone proves the step after Live as well
 * as Quick: Live deliberately has no DeltaState.last practice receipt. */
export function earnedSponsorStep(state: DeltaState) {
  const {last,archive,world}=state;
  if (!world?.functional || archive?.mode !== 'sport-stable' || state.matchSeq < 1 ||
      (last && (last.match.winner !== 'player_pair' || last.arenaEvent || last.arenaElite))) return;
  const kind = state.wins === 1 && state.cleared === 0 && !last?.champion ? 'first-win'
    : state.cleared > 0 && (!last || (last.champion && last.advanced)) ? 'club-title' : undefined;
  if (!kind) return;
  const id = kind === 'first-win' ? 'milestone:first-win' : `milestone:title:${state.cleared}`;
  if (!archive.cases.some(c => c.kind === 'earned' && c.seq === state.matchSeq && c.milestone === id)) return;
  const rival = last?.match.opponentName ?? (kind === 'club-title' ? FRONTIERS[state.cleared - 1]?.champion.name
    : Object.entries(world.rivals).find(([,record]) => record.won === 1)?.[0]);
  const before = sponsorCentsH(kind === 'first-win' ? {...state,wins:0} : {...state,cleared:state.cleared - 1});
  const after = sponsorCentsH(state);
  if (after > before) return {kind,rival,before,after};
}

export function homeMoveFunding(state: DeltaState, inc: IncState, price: number | null) {
  const inWallet = price === null ? 0 : Math.max(0, price - state.athlete.economy.cashCents);
  if (!inWallet) return;
  const bank = collectable(inc, state);
  return { inWallet, collectable: bank, afterCollect: Math.max(0, inWallet - bank) };
}

type SponsorMatch = { goal: SponsorMatchGoal; open: (keyboard: boolean) => void };

function SponsorMatchOffer({ target, t }: { target: SponsorMatch; t: T }) {
  const { goal } = target;
  const rate = `${formatCashCents(goal.now)} → ${formatCashCents(goal.next)}/${t('h', 'ч')}`;
  const step = {
    'first-win': t('Your first win starts the sponsor contract.', 'Первая победа откроет контракт спонсора.'),
    qualify: goal.kind === 'qualify' ? t(
      `${goal.remaining} more club ${goal.remaining === 1 ? 'win' : 'wins'} to qualify for the title. The contract rises after winning the title.`,
      `Чтобы сыграть за титул, ещё нужно побед: ${goal.remaining}. Контракт вырастет после победы за титул.`,
    ) : '',
    'title-series': t('Continue the title series. The contract rises only when you win the title.', 'Продолжите титульную серию. Контракт вырастет только после победы в серии.'),
    'title-win': t('Win this set to earn the title and raise the contract.', 'Победа в этом сете принесёт титул и повысит контракт.'),
  }[goal.kind];
  return <div className="inc2-row">
    <div>
      <strong>{t('Sponsor contract', 'Контракт спонсора')} · <span className="x2-num">{rate}</span></strong>
      <small className="x2-small" id="inc2-sponsor-match-note">{' '}{step}</small>
      <button type="button" className="x2-btn is-quiet" style={{ minHeight:44 }} data-testid="inc2-sponsor-match"
        aria-describedby="inc2-sponsor-match-note" onClick={event => target.open(event.detail === 0)}>
        {goal.pick.kind === 'title'
          ? t(`Prepare title match · ${goal.rival}`, `Подготовить матч за титул · ${goal.rival}`)
          : t(`Prepare ${goal.rival}`, `К матчу: ${goal.rival}`)}
      </button>
    </div>
  </div>;
}

type FundedRepeat = { rival: string; start: (axis: PrimaryAxisId, keyboard: boolean) => Promise<boolean> };

function FundedHomeRepeat({ axis, target, t }: { axis: PrimaryAxisId; target: FundedRepeat; t: T }) {
  const issuing = useRef(false);
  const [status, setStatus] = useState<'saving' | 'retry'>();
  function request(keyboard: boolean) {
    if (issuing.current) return;
    issuing.current = true;
    setStatus('saving');
    void (async () => {
      try { setStatus(await target.start(axis, keyboard) ? undefined : 'retry'); }
      catch { setStatus('retry'); }
      finally { issuing.current = false; }
    })();
  }
  const seconds = HOME_MS / 1000;
  const label = {
    power:t(`Start ${seconds}s Power drill`, `Начать тренировку силы на ${seconds} с`),
    agility:t(`Start ${seconds}s Agility drill`, `Начать тренировку ловкости на ${seconds} с`),
    control:t(`Start ${seconds}s Control drill`, `Начать тренировку контроля на ${seconds} с`),
  }[axis];
  return <div className="inc2-row">
    <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="inc2-funded-repeat"
      aria-describedby="inc2-funded-repeat-match" aria-disabled={status === 'saving'}
      onClick={event => request(event.detail === 0)}>
      {status === 'saving' ? t('Saving drill…', 'Сохраняем тренировку…') : label}
    </button>
    <small id="inc2-funded-repeat-match">{t(`Setup stays: ${target.rival}`, `Подготовка сохранится: ${target.rival}`)}</small>
    {status === 'retry' && <small role="status">{t('Drill did not start. Try again.', 'Не удалось начать тренировку. Попробуйте снова.')}</small>}
  </div>;
}

function CollectBank({ prop, state, plan, disabled, available, compact, t }: {
  prop: IncrementalProp; state: DeltaState; plan?: BankInvestment; disabled: boolean; available: number;
  compact: (cents: number) => string; t: T;
}) {
  const issuing = useRef(false);
  const [pending, setPending] = useState(false);
  const [requested, setRequested] = useState<BankInvestment>();
  const review = !pending && !disabled && requested ? fundedBankReviewSection(requested, prop.inc, state) : undefined;
  const collect = <button type="button" className="x2-btn is-gold is-small inc2-bank" data-testid="inc2-collect"
    disabled={disabled || available < 1} title={formatCashCents(available)} aria-disabled={pending || undefined}
    aria-describedby={plan ? 'inc2-bank-investment-note' : undefined}
    aria-label={pending ? t('Collecting income', 'Собираем доход')
      : t(`Collect ${formatCashCents(available)} of passive income`, `Собрать ${formatCashCents(available)} пассивного дохода`)}
    onClick={() => {
      if (issuing.current || disabled || available < 1) return;
      issuing.current = true;
      setPending(true);
      setRequested(plan);
      void Promise.resolve().then(() => prop.act({op:'collect'})).then(applied => {
        if (!applied) setRequested(undefined);
      }, () => setRequested(undefined)).finally(() => {
        issuing.current = false;
        setPending(false);
      });
    }}>
    <Coins size={14} aria-hidden="true" />
    {pending ? t('Collecting…', 'Собираем…') : <span className="x2-num">+{compact(available)}</span>}
  </button>;
  if (!review) return collect;
  return <div className="inc2-row">
    {collect}
    <button type="button" className="x2-btn is-quiet is-small" data-testid="inc2-funded-bank-review"
      onClick={event => {
        const panel = event.currentTarget.closest<HTMLElement>('.inc2');
        if (panel) openFundedBankReview(panel,review,event.detail === 0);
      }}>
      {review === 'inc2-move-row' ? t('Review funded move', 'Посмотреть переезд') : t('Review funded trainer', 'Посмотреть тренажёр')}
    </button>
  </div>;
}

type RankProjectReview = { rival: string; open: (axis: PrimaryAxisId, keyboard: boolean, committed?: DeltaState) => void };
/** RPG & Incremental 3.0 TEST: fund every trainer evenly in one tap, through exact-count existing buys. */
type Funded = readonly (readonly [track: Track, from: number, to: number])[];
/** Career World: what one tap of funding became, trainer by trainer; the ordinary receipt names only the last one bought. */
export function FundedTrainers({ levels }: { levels: Funded }) {
  return <ul className="inc2-funded" data-testid="inc2-funded" role="status">{levels.map(([track, from, to]) => {
    const Icon = GYM_ICONS[track];
    return <li key={track} aria-label={`${track} trainer, level ${from} to ${to}`}><Icon size={20} aria-hidden="true"/><b className="x2-num">{to}</b><small className="x2-num">+{to - from}</small></li>;
  })}</ul>;
}
function EvenFundingOffer({ inc, cashCents, act, disabled, t, compact, onFunded }: {
  onFunded: (levels: Funded) => void;
  inc: IncState; cashCents: number; act: IncrementalProp['act']; disabled: boolean; t: T; compact: (cents: number) => string;
}) {
  const [status, setStatus] = useState<'funding' | 'failed'>();
  const plan = evenHomeFunding(inc, cashCents);
  if (!plan) return null;
  const run = async () => {
    const before = TRACKS.map(track => [track, trackLevel(inc, track), trackLevel(inc, track) + (plan.counts[track] ?? 0)] as const).filter(([, from, to]) => to > from);
    setStatus('funding');
    for (const track of TRACKS) {
      const count = plan.counts[track];
      if (!count) continue;
      const applied = await Promise.resolve(act({ op: 'buy', track, count }));
      if (!applied) { setStatus('failed'); return; }
    }
    setStatus(undefined);
    onFunded(before);
  };
  return <div className="inc2-even-funding" data-testid="inc2-even-funding">
    <button type="button" disabled={disabled || status === 'funding'} onClick={() => void run()}>
      <img className="inc2-btn-icon" src="/assets/career-art/icons/home-weights.webp" alt="" width={28} height={28} />
      <span className="inc2-even-label">
        {status === 'funding' ? t('Funding…', 'Вкладываем…') : t(`+${plan.levels} trainer levels`, `+${plan.levels} ур. тренажёров`)}
      </span>
      <b className="inc2-even-cost x2-num">{compact(plan.cost)}</b>
    </button>
    <small>{status === 'failed' ? t('Stopped: nothing more was bought. Your Cash is unchanged from the last level.', 'Остановлено: дальше ничего не куплено. Деньги после последнего уровня не тронуты.')
      : plan.moveAfter ? t(`${compact(plan.left)} left · the next home is then affordable`, `останется ${compact(plan.left)} · затем хватит на переезд`)
      : t(`${compact(plan.left)} left · lowest trainers first, the same prices as one by one`, `останется ${compact(plan.left)} · сначала отстающие тренажёры, цены как по одному`)}</small>
  </div>;
}

/** RPG & Incremental 3.0 TEST: an optional Legacy Wing at the completed final home (raises the Peak ceiling). */
function LegacyWingOffer({ inc, cashCents, act, disabled, t, compact }: {
  inc: IncState; cashCents: number; act: IncrementalProp['act']; disabled: boolean; t: T; compact: (cents: number) => string;
}) {
  const [status, setStatus] = useState<'building' | 'failed'>();
  const cost = wingQuote(inc);
  if (cost === null) return null;
  const next = (inc.legacyWings ?? 0) + 1, tier = PEAK_ROMAN[7 + next]!;
  return <div className="inc2-even-funding inc2-legacy-wing" data-testid="inc2-legacy-wing">
    <button type="button" disabled={disabled || status === 'building' || cost > cashCents} onClick={() => {
      setStatus('building');
      void Promise.resolve(act({ op: 'wing' })).then(applied => setStatus(applied ? undefined : 'failed'), () => setStatus('failed'));
    }}>{t(`Build Legacy Wing ${next} for ${compact(cost)}`, `Построить крыло наследия ${next} за ${compact(cost)}`)}</button>
    <small>{status === 'failed' ? t('Not built: nothing was spent.', 'Не построено: ничего не потрачено.')
      : cost > cashCents ? t(`${compact(cost - cashCents)} more · raises Peak Mastery to tier ${tier}`, `ещё ${compact(cost - cashCents)} · мастерство пика до уровня ${tier}`)
      : t(`Raises Peak Mastery to tier ${tier} · optional, recognition only`, `Мастерство пика до уровня ${tier} · по желанию, только признание`)}</small>
  </div>;
}

function RankProjectOffer({ rankProject, rankProjectReview, collected, act, t, compact }: {
  rankProject: HomeRankProject; rankProjectReview?: RankProjectReview; collected?: number;
  act: IncrementalProp['act']; t: T; compact: (cents: number) => string;
}) {
  // Keep the pending guard in the opt-in component; the ordinary Home path does not use this hook.
  const rankBuyPending = useRef(false);
  const [choice, setChoice] = useState<'keep' | 'buying' | 'failed'>();
  return <section className="inc2-row" data-testid="inc2-rank-project"
        aria-label={t('Train for the next rank', 'Тренировка до следующего ранга')}>
        <div>
          <strong>{trackCopy(t,rankProject.track)[0]} · {t('Next rank', 'Следующий ранг')} {rankProject.rank+1}</strong>
          {collected !== undefined && <p className="x2-small" data-testid="inc2-collected-rank-project">{t(
            `Collected ${formatCashCents(collected)}. You now have ${formatCashCents(rankProject.cash)} Cash; the trainer just became affordable. No purchase yet.`,
            `Собрано ${formatCashCents(collected)}. Теперь у вас ${formatCashCents(rankProject.cash)}, и тренажёр стал доступен. Покупки ещё не было.`)}</p>}
          <p className="x2-small">{rankProjectReview ? t(
            `Choose how to train before ${rankProjectReview.rival}.`, `Выберите тренировку перед матчем против ${rankProjectReview.rival}.`)
            : t('You can play without training or buying.', 'Можно играть без тренировки и покупки.')}{' '}
            {t('Both routes use the same 60-second drills, started individually.', 'В обоих вариантах занятия по 60 секунд запускаются отдельно.')}</p>
          <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="inc2-rank-project-reserve"
            disabled={choice === 'buying'} onClick={event => {
              if (rankBuyPending.current) return;
              if (rankProjectReview) rankProjectReview.open(rankProject.track,event.detail === 0);
              else setChoice('keep');
            }}>{t(`Keep Cash · ${rankProject.keep} drills`, `Сохранить деньги · ${rankProject.keep} занятия`)}</button>
          <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="inc2-rank-project-buy"
            disabled={choice === 'buying'} onClick={event => {
              if (rankBuyPending.current) return;
              const keyboard = event.detail === 0;
              rankBuyPending.current=true;
              setChoice('buying');
              void Promise.resolve().then(() => act({op:'buy',track:rankProject.track,count:1,rankProject})).then(applied => {
                if (applied && typeof applied === 'object' && 'athlete' in applied) {
                  const committed = applied as DeltaState;
                  if (committed.txSeq === rankProject.tx+1 && committed.athlete.economy.cashCents === rankProject.cash-rankProject.cost) {
                    rankProjectReview?.open(rankProject.track, keyboard, committed);
                    setChoice(undefined);
                    return;
                  }
                }
                setChoice('failed');
              }, () => setChoice('failed')).finally(() => {rankBuyPending.current=false;});
            }}>{t(`Buy one level for ${compact(rankProject.cost)} · ${rankProject.invest} drills`,
              `Купить уровень за ${compact(rankProject.cost)} · занятий: ${rankProject.invest}`)}</button>
          {collected !== undefined && <small className="x2-small">{t(
            `After buying: ${formatCashCents(rankProject.cash-rankProject.cost)} Cash left.`,
            `После покупки останется ${formatCashCents(rankProject.cash-rankProject.cost)}.`)}</small>}
          {choice === 'keep' && <small role="status">{t('You kept all your Cash.', 'Все деньги сохранены.')}</small>}
          {choice === 'failed' && <small role="status">{t('Purchase not confirmed. Review the current quote.', 'Покупка не подтверждена. Проверьте актуальную цену.')}</small>}
        </div>
      </section>;
}

type IncHomePanelProps = {
  sponsorMatch?: SponsorMatch;
  rankProjectReview?: RankProjectReview;
  fundedRepeat?: FundedRepeat;
  drillPlan?: DrillPlanTarget;
  restoreDrillPlan?: { rival: string; open: () => void };
  lifestyleB?: boolean;
  movePreparation?: { rival: string; phase: 'hold' | 'moved'; open: (keyboard: boolean) => void; relocate: () => void };
  reviewTrainerDrill?: { axis: PrimaryAxisId; open: (keyboard: boolean) => void }; clubhouse?: boolean; earthActive?: boolean; earthCapped?: boolean; prop: IncrementalProp; state: DeltaState; ru: boolean; t: T; disabled: boolean };

export function IncHomePanel(props: IncHomePanelProps) {
  const collectionMastery = useCollectionMastery();
  const [funded, setFunded] = useState<Funded>();
  return <IncHomePanelContent {...props} funded={funded} onFunded={setFunded} compactGym={Boolean(props.clubhouse && collectionMastery?.variant === 2)} />;
}

/** Pure view for the existing home action contract; the profile wrapper selects compact presentation. */
export function IncHomePanelContent({ prop, state, ru, t, disabled, earthActive, earthCapped, reviewTrainerDrill, movePreparation, fundedRepeat, drillPlan, restoreDrillPlan, rankProjectReview, sponsorMatch, lifestyleB = false, clubhouse = false, compactGym = false, funded, onFunded = () => {} }: IncHomePanelProps & { compactGym?: boolean; funded?: Funded; onFunded?: (levels: Funded) => void }) {
  const { inc, cashCents, act } = prop;
  const repeatAxis = clubhouse && fundedRepeat && !disabled && !earthActive ? fundedHomeRepeatAxis(inc, state) : undefined;
  const collectedChoice = clubhouse && lifestyleB && !earthActive && !disabled && typeof location !== 'undefined' &&
    crownMasteryEnabled(location.pathname,location.hostname,new URLSearchParams(location.search));
  const collectedRank = collectedChoice ? recentCollectedRankProject(inc,state) : undefined;
  const rankProject = collectedRank?.project ?? (clubhouse && rankProjectReview && !earthActive && !disabled
    ? AXES.map(axis => homeRankProject(state, inc, axis)).find(plan => plan !== undefined) : undefined);
  const c = configOf(inc);
  const cap = tierCap(c, inc.tier);
  const goal = tierStart(c, inc.tier) + cap + 1; // the level shown on a full trainer in this home
  const names = HOME_NAMES[ru ? 'ru' : 'en'];
  const move = moveQuote(inc);
  const ready = TRACKS.filter(k => inc.local[k] >= cap).length;
  const moveChoice = clubhouse && inc.version === 2;
  const hasNextHome = inc.tier + 1 < c.maxTiers;
  const lastTrack = moveChoice && hasNextHome && ready === TRACKS.length - 1 ? TRACKS.find(k => inc.local[k] < cap) : undefined;
  const busy = disabled || Boolean(state.draft);
  const showFunded = careerWorldPage() && funded && inc.last?.kind === 'buy' && funded.every(([track, , to]) => trackLevel(inc, track) === to);
  const funding = lifestyleB && moveChoice && !busy && !state.tour?.active ? homeMoveFunding(state, inc, move) : undefined;
  // Reputation is a sporting progression route, not a prerequisite for moving.
  const reputation = clubhouse && lifestyleB && inc.version === INC_VERSION_V2 &&
    state.world?.functional && state.archive?.mode === 'sport-stable';
  const liveSponsorGoal = reputation && !busy ? sponsorMatchGoal(state) : undefined;
  const sponsor = liveSponsorGoal && sponsorMatch &&
    JSON.stringify(liveSponsorGoal) === JSON.stringify(sponsorMatch.goal)
    ? <SponsorMatchOffer target={sponsorMatch} t={t}/> : null;
  const activeTraining = trainingBlocksContent({delta:state});
  const clipBlocked = earthActive || contentBlocked({ delta: state, inc });
  const available = collectable(inc, state);
  const aud = audienceCentsH(inc), spon = sponsorCentsH(state);
  const earnedSponsor = reputation && !busy && !state.tour?.active ? earnedSponsorStep(state) : undefined;
  const gain = gainLine(inc, t);
  const gymScene = clubhouse && unifiedAlphaVisualWorldEnabled();
  const milestones = uniqueMilestones(state);
  const repeats = inc.reputation?.repeatTitles ?? 0;
  const xp = prop.careerXp;
  const lvl = xp === undefined ? null : careerLevel(c, xp);
  const loc = ru ? 'ru' : 'en';
  const compact = (cents: number) => formatCompactCashCents(cents, loc);
  const computerFans = clipFans(inc, trackYield(inc, 'computer'), milestones);
  const clipReady = lifestyleB && moveChoice && state.matchSeq > 0 &&
    !busy && !clipBlocked && !inc.content && !state.tour?.active;
  const computerOne = quote(inc, cashCents, 'computer', 1);
  const fundedFans = clipFans(inc, computerOne.afterYield, milestones);
  const afterComputer = clipReady && inc.last?.kind === 'buy' && inc.last.track === 'computer' &&
    inc.last.level === trackLevel(inc, 'computer');
  const compareComputer = clipReady && !afterComputer && computerOne.count === 1 && fundedFans > computerFans;
  const clipDecision = compareComputer || afterComputer;
  const clipSeconds = c.contentMs / 1000;
  const bankPlan = lifestyleB && moveChoice && !busy && !earthActive
    ? planBankInvestment(inc,state,prop.curve,collectedChoice) : undefined;
  const bankTarget = bankPlan && (bankPlan.kind === 'move' ? names[inc.tier + 1] : trackCopy(t,bankPlan.track)[0]);
  // Read-only Clubhouse summary cues derived strictly from existing authority:
  // affordable trainer count (non-capped tracks only) and passive hourly rate.
  const enduranceAtCap = state.livingV1 ? state.livingV1.endurance.level >= LIVING_CAP : earthCapped;
  const affordableTracks = clubhouse && !busy ? TRACKS.filter(k => {
    if (inc.local[k] >= cap) return false;
    const isCapped = k === 'endurance' ? enduranceAtCap : k !== 'computer' && state.athlete.axes[k] >= DEVELOPMENT_CAP;
    if (isCapped && lastTrack !== k) return false;
    return quote(inc, cashCents, k, 1).count > 0;
  }).length : 0;
  // Isolated economy profiles: once every axis is capped, say why trainers still matter (the home, not rank).
  const athletePeak = state.archive?.economyPilotV1 === 1 && AXES.every(axis => state.athlete.axes[axis] >= DEVELOPMENT_CAP);
  const peakCap = peakMastery(state, inc)?.homeCap ?? null;
  const upgradesStatus = !clubhouse ? null
    : move !== null && move <= cashCents && !busy
      ? t('Move ready', 'Можно переехать')
      : affordableTracks > 0
        ? t(`${affordableTracks} affordable · ${ready}/5`, `Доступно: ${affordableTracks} · ${ready}/5`)
        : athletePeak && peakCap !== null
          ? t(`Peak Mastery · this home reaches ${PEAK_ROMAN[peakCap - 1]}`, `Мастерство пика · дом даёт ${PEAK_ROMAN[peakCap - 1]}`)
        : athletePeak
          ? hasNextHome ? t(`Athlete at peak · builds the home ${ready}/5`, `Атлет на пике · растёт дом ${ready}/5`)
            : t('Athlete at peak · final home', 'Атлет на пике · последний дом')
          : ready > 0 ? `${ready}/5` : null;
  const totalHourly = aud + spon;
  const figuresStatus = earnedSponsor
    ? t(`Sponsor now ${compact(earnedSponsor.after)}/h`, `Спонсор: ${compact(earnedSponsor.after)}/ч`)
    : clubhouse && (inc.fans > 0 || totalHourly > 0)
      ? `${inc.fans} ${t('fans', 'фан.')}${totalHourly > 0 ? ` · ${compact(totalHourly)}/${t('h', 'ч')}` : ''}`
      : null;
  // Only optional purchases move. Income, gains, recording and relocation
  // remain shown and use their existing authority.
  const compactTrainerCards = compactGym && !ru && careerWorldPage();
  const trainerChoices = (list: ReactNode) => clubhouse
    ? <details className="clubhouse-home-upgrades" data-testid="clubhouse-home-upgrades">
        <summary>
          <img className="inc2-sum-icon" src="/assets/career-art/icons/home-weights.webp" alt="" width={24} height={24} />
          <span>{t('Trainer upgrades', 'Улучшения тренажёров')}</span>
          {upgradesStatus && <small className="clubhouse-home-summary-cue x2-num" data-testid="inc2-upgrades-status">{upgradesStatus}</small>}
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        {gymScene && (compactTrainerCards
          ? <details className="inc2-gym-overview"><summary>Gym overview</summary><GymProgressScene inc={inc} t={t} /></details>
          : <GymProgressScene inc={inc} t={t} />)}
        {peakCap !== null && !busy && wingQuote(inc) !== null && <LegacyWingOffer inc={inc} cashCents={cashCents} act={act} disabled={disabled} t={t} compact={compact} />}
        {peakCap !== null && !busy && !fundingUpFront && <EvenFundingOffer inc={inc} cashCents={cashCents} act={act} disabled={disabled} t={t} compact={compact} onFunded={onFunded} />}
        {list}
      </details>
    : list;
  // 3.0 TEST: when two or more trainers are affordable, one visible tap funds them evenly (the same buys as one by one).
  const fundingUpFront = peakCap !== null && clubhouse && !busy && affordableTracks >= 2 && (evenHomeFunding(inc, cashCents)?.levels ?? 0) >= 2;
  const longAthlete = prop.rpg && hasLongAthlete(prop.rpg) ? prop.rpg : undefined;
  const athleteLevel = (inline: boolean) => longAthlete ? (() => {
    // Long Athlete: levels continue past 8 and three more points arrive at 12, 25 and 45.
    const level = longAthleteLevel(longAthlete), next = nextAthleteXp(longAthlete), point = nextAthletePointXp(longAthlete);
    const pointLevel = point === undefined ? undefined : longAthlete.xp < point ? LONG_LEVEL_OF(point) : undefined;
    return <small className={inline ? undefined : 'clubhouse-home-level'} data-testid="inc2-career-level" data-long-athlete="true">
      {inline && ' · '}{t(`Athlete Lv ${level}`, `Ур. атлета ${level}`)}
      {next !== undefined && <> <span className="x2-num">{longAthlete.xp}/{next} XP</span></>}
      {remainingSp(longAthlete) > 0 && pointLevel !== undefined
        ? <> · {t(`next skill point at Lv ${pointLevel}`, `следующее очко развития на ур. ${pointLevel}`)}</>
        : <PrimeOrDone rpg={longAthlete} atCap={next === undefined} t={t} />}
    </small>;
  })() : lvl !== null && xp !== undefined && (
    <small className={inline ? undefined : 'clubhouse-home-level'} data-testid="inc2-career-level">
      {inline && ' · '}{lvl >= LEGACY_XP_THRESHOLDS.length
        // Skill points stop at the last legacy threshold; higher display levels granted nothing.
        ? t(`Athlete Lv ${LEGACY_XP_THRESHOLDS.length} · all skill points earned`,
            `Ур. атлета ${LEGACY_XP_THRESHOLDS.length} · все очки развития получены`)
        : <>{t(`Athlete Lv ${lvl}`, `Ур. атлета ${lvl}`)} <span className="x2-num">{xp}/{careerXpThreshold(c, lvl + 1)} XP</span></>}
    </small>
  );
  const figures = <>
      <p className="inc2-income" data-testid="inc2-income">
        <Users size={14} aria-hidden="true" /> <b className="x2-num">{inc.fans}</b> {t('fans', 'фанатов')}
        <span title={`${formatCashCents(aud)}/${t('h', 'ч')}`}> · {t('audience', 'аудитория')} {compact(aud)}/{t('h', 'ч')}</span>
        {spon > 0 && <span title={`${formatCashCents(spon)}/${t('h', 'ч')}`}> · {t('sponsor', 'спонсор')} {compact(spon)}/{t('h', 'ч')}</span>}
        <small title={formatCashCents(passiveCapacity(inc, state))}> · {t('bank holds up to', 'копится до')} {compact(passiveCapacity(inc, state))} ({bankHours(inc)} {t('h', 'ч')})</small>
      </p>
      {/* The challenger and 3.0 profiles keep the original sponsor rates: never advertise the pilot's achievement bonus there. */}
      {c.homePilotV1 && state.cleared >= FRONTIERS.length && !originalPassiveIncome(state.archive) && <p className="x2-small" data-testid="inc2-pilot-sponsor">
        {t(arenaCopy('Post-Crown achievements'),'Достижения после Короны')} · <span className="x2-num">+{formatCashCents(spon - incomeRate(state))}/{t('h','ч')}</span>
        {' · '}{t('$12/h per distinct earned achievement, up to +$120/h. Same 8 h bank.',
          '$12/ч за каждое новое заслуженное достижение, до +$120/ч. Тот же банк на 8 ч.')}
      </p>}
      <p className="inc2-income" data-testid="inc2-fame">
        <Star size={14} aria-hidden="true" /> {t('Fame', 'Известность')} <b className="x2-num">{mult(famePermille(c, milestones))}</b>
        <small> · {state.archive?.incremental3V1 === 1 ? t(`from club titles and Arena medals: ${milestones}`, `за клубные титулы и медали Арены: ${milestones}`) : t(`${milestones} career milestones`, `вех карьеры: ${milestones}`)}</small>
        {repeats > 0 && <small> · {t(`${repeats} title defences`, `защит титула: ${repeats}`)}</small>}
        {!clubhouse && athleteLevel(true)}
      </p>
  </>;
  const earnedSponsorLine = earnedSponsor && <p className="inc2-income" data-testid="inc2-earned-sponsor-step">
    <strong>{earnedSponsor.kind === 'first-win'
      ? earnedSponsor.rival ? t(`First win vs ${earnedSponsor.rival}`, `Первая победа над ${earnedSponsor.rival}`)
        : t('First win','Первая победа')
      : earnedSponsor.rival ? t(`Club title vs ${earnedSponsor.rival}`, `Клубный титул в матче с ${earnedSponsor.rival}`)
        : t('Club title','Клубный титул')}</strong>
    {' · '}{t('Sponsor', 'Спонсор')} <span className="x2-num">
      {formatCashCents(earnedSponsor.before)} → {formatCashCents(earnedSponsor.after)}/{t('h', 'ч')}
    </span>.
  </p>;
  const nextSponsorRate=nextIncomeRate(state);
  const reputationPanel=reputation && <section className="inc2-row" data-testid="inc2-reputation"
    aria-label={t('Sporting reputation and sponsorship','Спортивная репутация и спонсор')}>
    <div>
      <strong>{t('Your sporting reputation','Ваша спортивная репутация')}</strong>
      {figures}
      {inc.fansFrom.matches+inc.fansFrom.content===inc.fans && <small className="x2-small" data-testid="inc2-fan-sources">
        {t(`${inc.fansFrom.matches} fans from sporting results · ${inc.fansFrom.content} from clips`,
          `Фанаты за спортивные результаты: ${inc.fansFrom.matches} · за ролики: ${inc.fansFrom.content}`)}
      </small>}
      <small className="x2-small" style={{display:'block'}}>
        {t('Fans grow audience income; sporting first win and club titles raise the sponsor contract. Fame from club titles and Arena medals improves clip reach.',
          'Фанаты растят доход от аудитории; первая победа и клубные титулы повышают контракт спонсора. Клубные титулы и медали Арены повышают известность и охват роликов.')}
      </small>
      {earnedSponsorLine}
      {sponsor || (nextSponsorRate!==null && nextSponsorRate>spon
        ? <small className="x2-small" data-testid="inc2-sponsor-next-rate" style={{display:'block'}}>
          {state.wins===0?t('First win','Первая победа'):t('Next club title','Следующий титул клуба')}
          {' · '}{formatCashCents(spon)} → {formatCashCents(nextSponsorRate)}/{t('h','ч')}
        </small>
        : nextSponsorRate===null && spon>0 && <small className="x2-small" data-testid="inc2-sponsor-cap" style={{display:'block'}}>
          {t('Champion sponsor contract reached. Sporting and audience progress continue.',
            'Достигнут контракт чемпиона. Спортивный рост и развитие аудитории продолжаются.')}
        </small>)}
    </div>
  </section>;
  // Keep actual development, collections, trainer quotes and moves in the
  // primary view. Detailed sponsorship and content choices are optional.
  const gymDisclosure = (id: string, label: string, status: string | null, content: ReactNode, icon?: string) =>
    <details className="clubhouse-home-upgrades" data-testid={id}>
      <summary>
        {icon && <img className="inc2-sum-icon" src={icon} alt="" width={24} height={24} />}
        <span>{label}</span>
        {status && <small className="clubhouse-home-summary-cue x2-num">{status}</small>}
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      {content}
    </details>;
  const computerClipChoice = clipDecision && <section data-testid="inc2-computer-clip-choice" aria-label={t('Computer and clips', 'Компьютер и ролики')}>

        <div className="inc2-row">
          <button type="button" className="x2-btn is-small" data-testid="inc2-clip"
            onClick={() => act({op:'content'})}>
            <Video size={14} aria-hidden="true" /> {afterComputer
              ? t(`Record with upgraded Computer · ${clipSeconds}s · +${computerFans} fans`,
                `Снять на улучшенном компьютере · ${clipSeconds} с · +${computerFans} фанатов`)
              : t(`Record · ${clipSeconds}s · +${computerFans} fans`, `Снять · ${clipSeconds} с · +${computerFans} фанатов`)}
            {compareComputer && <small>{t(`Keep ${formatCashCents(cashCents)}`, `Останется ${formatCashCents(cashCents)}`)}</small>}
          </button>
          {compareComputer && <button type="button" className="x2-btn is-small is-quiet" data-testid="inc2-buy-computer"
            aria-describedby="inc2-inline-computer-consequence" onClick={event => {
              const keyboard = event.detail === 0;
              void Promise.resolve(act({ op:'buy', track:'computer', count:1 })).then(saved => {
                if (saved && keyboard) requestAnimationFrame(() => {
                  document.querySelector<HTMLButtonElement>('[data-testid="inc2-computer-clip-choice"] [data-testid="inc2-clip"]')?.focus();
                });
              }, () => { /* The shared career action owns failure reporting. */ });
            }}>
            {t(`Buy Computer Lv ${computerOne.afterLevel} · ${formatCashCents(computerOne.cost)}`,
              `Купить компьютер ур. ${computerOne.afterLevel} · ${formatCashCents(computerOne.cost)}`)}
            <small id="inc2-inline-computer-consequence">{t(`+${fundedFans} fans per clip · ${formatCashCents(cashCents - computerOne.cost)} left`,
              `+${fundedFans} фанатов за ролик · останется ${formatCashCents(cashCents - computerOne.cost)}`)}</small>
          </button>}
        </div>
      </section>;
  const curHomePlate = clubhouse ? homeEvolution(inc.tier, c.maxTiers, ru)?.plate.src : undefined;
  const nextHomePlate = clubhouse && hasNextHome ? homeEvolution(inc.tier + 1, c.maxTiers, ru)?.plate.src : undefined;
  return (
    <section className="inc2" data-testid="inc2-panel" aria-label={t('Home gym', 'Домашний зал')}>
      <header className="inc2-head">
        <div className="inc2-head-home">
          {curHomePlate && <img className="inc2-home-thumb" src={mobileRoomThumbnail(curHomePlate)} alt="" width={44} height={44} />}
          <div>
            {clubhouse ? <>
              <strong className="inc2-home-name">{names[inc.tier] ?? names[0]}</strong>
              <span className="x2-eyebrow">{inc.tier + 1}/{c.maxTiers}</span>
              <h2 className="inc2-title">{t('Home gym', 'Домашний зал')}</h2>
            </> : <>
              <span className="x2-eyebrow">{t('Home gym', 'Домашний зал')} · {inc.tier + 1}/{c.maxTiers}</span>
              <h2 className="inc2-title">{names[inc.tier] ?? names[0]}</h2>
            </>}
          </div>
        </div>
        {lifestyleB && moveChoice ? <CollectBank prop={prop} state={state} plan={bankPlan} disabled={busy} available={available} compact={compact} t={t}/>
          : <button type="button" className="x2-btn is-gold is-small inc2-bank" data-testid="inc2-collect" disabled={busy || available < 1}
            onClick={() => act({ op: 'collect' })}
            title={formatCashCents(available)}
            aria-label={t(`Collect ${formatCashCents(available)} of passive income`, `Собрать ${formatCashCents(available)} пассивного дохода`)}>
            <Coins size={14} aria-hidden="true" /> <span className="x2-num">+{compact(available)}</span>
          </button>}
      </header>
      {rankProject && (rankProjectReview || collectedRank) && <RankProjectOffer
        key={`${rankProject.career}/${rankProject.tx}/${rankProject.track}`} rankProject={rankProject}
        collected={collectedRank?.cents} rankProjectReview={rankProjectReview} act={act} t={t} compact={compact} />}
      {bankPlan && bankTarget && <section data-testid="inc2-bank-investment" className="inc2-row" aria-label={t('Use earned income', 'Использовать накопленный доход')}>
        <small id="inc2-bank-investment-note">
          {t(`Already in the bank: ${formatCashCents(bankPlan.bank)}. Collect only. Buying is separate.`,
            `Уже накоплено: ${formatCashCents(bankPlan.bank)}. Сначала сбор. Покупка отдельно.`)}{' '}
          <strong>{bankTarget} · {formatCashCents(bankPlan.cost)}</strong>{'. '}
          {bankPlan.kind === 'trainer'
            ? t(`${bankPlan.keep} → ${bankPlan.invest} short drills to next rank.`, `До ранга: ${bankPlan.keep} → ${bankPlan.invest} коротких занятий.`)
            : t('Move opens higher upgrade levels.', 'Переезд откроет более высокие уровни улучшений.')}{' '}
          {t(`After collecting, you can also keep all ${formatCashCents(bankPlan.cash+bankPlan.bank)}.`,
            `После сбора можно сохранить все ${formatCashCents(bankPlan.cash+bankPlan.bank)}.`)}
        </small>
      </section>}
      {clubhouse ? athleteLevel(false) : figures}
      {showFunded ? <FundedTrainers levels={funded!} /> : gain && (gymScene ? <GymActivityReceipt inc={inc} state={state} t={t} summary={gain}
        homeName={names[inc.tier] ?? names[0]} earthCapped={earthCapped} /> : <p className="inc2-gain" key={JSON.stringify(inc.last)} role="status" data-testid="inc2-gain">
          <img className="inc2-sum-icon" src="/assets/career-art/icons/home-camera.webp" alt="" width={22} height={22} /><span>{gain}</span>
        </p>)}
      {!compactGym && reputationPanel}

      {repeatAxis && fundedRepeat && <FundedHomeRepeat key={`${state.athlete.createdAtMs}/${state.matchSeq}/${repeatAxis}/${fundedRepeat.rival}`}
        axis={repeatAxis} target={fundedRepeat} t={t} />}
      {lifestyleB && clubhouse && restoreDrillPlan && !earthActive &&
        <button type="button" className="x2-btn" style={{ minHeight: 44 }} data-testid="inc2-two-drills-restore"
          disabled={disabled} onClick={restoreDrillPlan.open}>
          {t(`Restore drill plan for ${restoreDrillPlan.rival}`, `Вернуть план тренировок перед матчем с ${restoreDrillPlan.rival}`)}
        </button>}
      {lifestyleB && clubhouse && drillPlan && !earthActive && <TwoDrillPlan
        key={drillPlan.namespace + drillPlan.key} target={drillPlan} state={state} disabled={disabled} t={t} />}

      {(!compactGym || !compareComputer || afterComputer) && computerClipChoice}

      {fundingUpFront && <EvenFundingOffer inc={inc} cashCents={cashCents} act={act} disabled={disabled} t={t} compact={compact} onFunded={onFunded} />}
      {trainerChoices(<ul className="inc2-tracks">
        {TRACKS.map(k => {
          const [name, benefit] = trackCopy(t, k);
          const lvl = trackLevel(inc, k), y = trackYield(inc, k);
          const one = quote(inc, cashCents, k, 1), max = quote(inc, cashCents, k, 'max');
          const full = inc.local[k] >= cap;
          const nextLvl = lvl + 1, ms = nextMilestone(c, lvl);
          const nextY = full ? null : quote(inc, Number.MAX_SAFE_INTEGER, k, 1).afterYield;
          const price = quote(inc, Number.MAX_SAFE_INTEGER, k, 1).cost;
          const capped = k === 'endurance' ? enduranceAtCap : k !== 'computer' && state.athlete.axes[k] >= DEVELOPMENT_CAP;
          const base = k === 'endurance' ? EARTH_EFFORT : k === 'computer' ? 0 : homeEffort(state, k);
          const perSession = (rate: number) => k === 'computer' ? clipFans(inc, rate, milestones) : base + trainingBonus(base, rate);
          const progress = prop.curve && !capped && k !== 'computer' && k !== 'endurance' && !clipBlocked
            ? effortProgress(state,k,prop.curve) : null;
          const sessions = (rate: number) => progress ? Math.ceil((progress.goal-progress.effort)/perSession(rate)) : 0;
          const maxRankPlan = clubhouse && inc.version === 2 && !busy && progress && progress.goal > progress.effort &&
            one.count === 1 && max.count >= 2
            ? { keep: sessions(y), one: sessions(one.afterYield), max: sessions(max.afterYield) } : undefined;
          const rankPlanId = maxRankPlan && !inc.world ? `inc2-rank-plan-${k}` : undefined;
          // Keep/buy/max are evaluated at the same current fan count, not a
          // promise about a clip that is already recording or the next match.
          const computerBudgetId = clubhouse && inc.version === 2 && k === 'computer' &&
            !busy && !clipBlocked && !inc.content && one.count === 1 && (!compareComputer || max.count >= 2)
            ? 'inc2-computer-budget' : undefined;
          const computerChoices = computerBudgetId ? [
            ...(!compareComputer ? [{ name: t('Buy 1', 'Купить 1'), fans: perSession(one.afterYield), remaining: cashCents - one.cost }] : []),
            ...(max.count >= 2 ? [{ name: t('Max', 'Макс.'), fans: perSession(max.afterYield), remaining: cashCents - max.cost }] : []),
          ] : [];
          // A capped attribute can still be the last property prerequisite;
          // investing is optional and does not increase the athlete's rank.
          const lastHomeGap = capped && lastTrack === k && !busy && one.count === 1 ? cap - inc.local[k] : undefined;
          const homeOnlyId = lastHomeGap ? `inc2-home-only-${k}` : undefined;
          const finalHomeCapId = moveChoice && !hasNextHome && capped ? `inc2-home-final-${k}` : undefined;
          const maxFinishesHome = !!lastHomeGap && max.count >= 2 && max.count === lastHomeGap;
          const nextHomePrice = lastHomeGap ? movePrice(c, inc.tier) : null;
          const moveAfterMax = nextHomePrice === null ? null : nextHomePrice - (cashCents - max.cost);
          const milestoneRate = c.milestones.find(([level]) => level === ms)?.[1];
          const postponed = (cost: number) => TRACKS.find(other => {
            if (k === other || (other === 'endurance' ? enduranceAtCap : other !== 'computer' && state.athlete.axes[other] >= DEVELOPMENT_CAP)) return false;
            const option = quote(inc, cashCents, other, 1);
            return option.count && option.cost > cashCents - cost;
          });
          const alternate = one.count > 0 && postponed(price);
          const maxAlternate = max.count >= 2 && postponed(max.cost);
          const packageCut = clubhouse && inc.version === 2 && !busy && !clipBlocked && !capped &&
            max.count >= 2 && !maxAlternate
            ? TRACKS.flatMap(other => {
                if (other === k || other === 'computer' ||
                    (other === 'endurance' ? enduranceAtCap : state.athlete.axes[other] >= DEVELOPMENT_CAP)) return [];
                const before = quote(inc, cashCents, other, 'max').count;
                const after = quote(inc, cashCents - max.cost, other, 'max').count;
                return after >= 1 && before - after >= 2 ? [{ other, before, after }] : [];
              }).sort((a, b) => (b.before - b.after) - (a.before - a.after))[0] : undefined;
          const trainerReserve = clubhouse && inc.version === 2 && !busy && k !== 'computer' && one.count === 1;
          const oneReserveId = trainerReserve ? `inc2-buy-reserve-${k}` : undefined;
          const maxReserveId = trainerReserve && max.count >= 2 ? `inc2-max-reserve-${k}` : undefined;
          const cashLeft = (cost: number) => {
            const amount = formatCashCents(cashCents - cost);
            return t(`${amount} left`, `останется ${amount}`);
          };
          const maxNote = maxAlternate || packageCut ? `inc2-max-tradeoff-${k}` : undefined;
          const purchaseNote = !full && (!one.count || alternate)
            ? maxAlternate && maxAlternate === alternate ? maxNote : `inc2-buy-note-${k}`
            : undefined;
          const trainerArt = k === 'computer'
            ? '/assets/career-art/icons/home-camera.webp'
            : `/assets/career-art/gym/${k}-${lvl >= 100 ? 3 : lvl >= 50 ? 2 : lvl >= 10 ? 1 : 0}.webp`;
          return (
            <li key={k} className={'inc2-track' + (full ? ' is-full' : '')} data-testid={`inc2-track-${k}`} data-compact-trainer={compactTrainerCards || undefined} tabIndex={gymScene || (moveChoice && lifestyleB) ? -1 : undefined}>
              <div className="inc2-track-top">
                <img className="inc2-track-art" src={trainerArt} alt="" width={36} height={36} loading="lazy" decoding="async" />
                <div className="inc2-track-name">
                  <b>{compactTrainerCards ? name.replace(/ trainer$/,'') : name}</b>
                  {!computerBudgetId && <small id={finalHomeCapId}>{capped ? finalHomeCapId
                    ? t('Buying cannot improve this capped attribute or unlock another home.',
                      'Покупка не повысит характеристику и не откроет новый дом.')
                    : t(...choiceCopy.capped) : compactTrainerCards && !state.livingV1 && k !== 'computer' ? <>
                    <span className="x2-num">+{perSession(y)}{nextY !== null && perSession(nextY) !== perSession(y) && <> → +{perSession(nextY)}</>}</span> effort/{k === 'endurance' ? 'session' : 'drill'}
                    {nextY !== null && perSession(nextY) === perSession(y) && ' · same next Lv'}
                    </> : !ru && state.livingV1 && k!=='computer' ? trainerPreview(k,y,nextY) : <>{benefit} <span className="x2-num">+{perSession(y)}</span>{nextY !== null && (compactGym && !ru && k !== 'computer' && perSession(nextY) === perSession(y) ? <span className="inc2-step-hint"> · unchanged next level</span> : <> → <span className={'x2-num' + (isMilestone(c, nextLvl) ? ' inc2-ms' : '')}>+{perSession(nextY)}</span></>)}</>}</small>}
                  {computerBudgetId && <small id={computerBudgetId} data-testid={computerBudgetId}>
                    {!compareComputer && t(`At ${inc.fans} fans: keep +${perSession(y)} per clip`, `При ${inc.fans} фанатах: без покупки +${perSession(y)} за ролик`)}
                    {computerChoices.map((choice, index) => <span key={choice.name}>{(!compareComputer || index > 0) && <br />}{choice.name} +{choice.fans} · {t(
                      `${formatCashCents(choice.remaining)} left`, `останется ${formatCashCents(choice.remaining)}`,
                    )}</span>)}
                  </small>}
                  {homeOnlyId && lastHomeGap && <small id={homeOnlyId} data-testid={homeOnlyId}>
                    {lastHomeGap === 1
                      ? t('Buy 1 finishes this home’s last upgrade. Moving still costs Cash.', 'Покупка 1 уровня завершит последнее улучшение. Переезд оплачивается отдельно.')
                      : t(`Buy 1: ${lastHomeGap - 1} level${lastHomeGap === 2 ? '' : 's'} still needed for this home.`,
                        `После покупки 1 уровня осталось для дома: ${lastHomeGap - 1}.`)}
                    {maxFinishesHome && <> {t('Max finishes this home’s last upgrade. Moving still costs Cash.', '«Макс.» завершит последнее улучшение. Переезд оплачивается отдельно.')}</>}
                    {maxFinishesHome && moveAfterMax !== null && <> {moveAfterMax > 0
                      ? t(`After Max, short ${formatCashCents(moveAfterMax)} for the move.`, `После «Макс.» на переезд не хватит ${formatCashCents(moveAfterMax)}.`)
                      : t('After Max, Cash still covers the move.', 'После «Макс.» денег на переезд хватит.')}</>}
                  </small>}
                  {maxRankPlan && !inc.world ? <small id={rankPlanId} data-testid={rankPlanId}>
                    {t(`60s drills to next rank: keep ${maxRankPlan.keep} · buy 1: ${maxRankPlan.one} · Max: ${maxRankPlan.max}`,
                      `Занятий по 60 с до ранга: без покупки ${maxRankPlan.keep} · купить 1: ${maxRankPlan.one} · макс.: ${maxRankPlan.max}`)}
                    {maxRankPlan.one === maxRankPlan.max && t('. Max saves no extra drill for this rank.', '. Макс. не быстрее покупки 1 уровня.')}
                  </small> : progress && nextY !== null && sessions(nextY) < sessions(y) && <small>
                    {t(...choiceCopy.shortDrills)}: {sessions(y)} → {sessions(nextY)}
                  </small>}
                </div>
                <span className="inc2-level x2-num" aria-label={t(`Level ${lvl}`, `Уровень ${lvl}`)}>{t('Lv', 'Ур')} {lvl}</span>
              </div>
              <div className="inc2-bar" aria-hidden="true"><span style={{ width: `${Math.round(100 * inc.local[k] / cap)}%` }} /></div>
              <div className="inc2-track-foot">
                <small className="inc2-note" id={purchaseNote}>{full ? t('Max for this home', 'Максимум для этого дома')
                  : !one.count ? <span title={formatCashCents(price - cashCents)}>{t(...choiceCopy.stillNeed)} {compact(price - cashCents)}</span>
                  : alternate && !inc.world ? <>{maxAlternate === alternate ? t(...choiceCopy.bothLater) : t(...choiceCopy.later)}: {trackCopy(t, alternate)[0]}</>
                  : ms && milestoneRate && !capped ? <><Star size={11} aria-hidden="true" /> {t(`Level ${ms}: ${mult(milestoneRate)} boost`, `Уровень ${ms}: буст ${mult(milestoneRate)}`)}</> : null}</small>
                {!full && <>
                  {(k !== 'computer' || !compareComputer) && <button type="button" className={`x2-btn is-small${compactTrainerCards && !busy && !capped && one.count === 1 && perSession(one.afterYield) > perSession(y) ? ' inc2-buy-primary' : ''}`} data-testid={`inc2-buy-${k}`} disabled={busy || one.count < 1}
                    aria-describedby={[purchaseNote, rankPlanId, computerBudgetId, homeOnlyId, finalHomeCapId, oneReserveId].filter(Boolean).join(' ') || undefined}
                    onClick={() => act({ op: 'buy', track: k, count: 1 })}
                    title={formatCashCents(price)}
                    aria-label={t(`Buy ${name} level ${nextLvl} for ${formatCashCents(price)}`, `Купить ${name}, уровень ${nextLvl}, за ${formatCashCents(price)}`)}>
                    <span className="x2-num">{compactTrainerCards && 'Buy · '}{compact(price)}</span>
                  </button>}
                  <button type="button" className="x2-btn is-small is-quiet" data-testid={`inc2-max-${k}`} disabled={busy || max.count < 2}
                    aria-describedby={[maxNote, rankPlanId, computerBudgetId, homeOnlyId, finalHomeCapId, maxReserveId].filter(Boolean).join(' ') || undefined}
                    onClick={() => act({ op: 'buy', track: k, count: max.count })}
                    title={formatCashCents(max.cost)}
                    aria-label={t(`Buy ${max.count} levels of ${name} for ${formatCashCents(max.cost)}`, `Купить ${max.count} ур. «${name}» за ${formatCashCents(max.cost)}`)}>
                    {t('Max', 'Макс')} ×{max.count}{max.count >= 2 && <small>{compact(max.cost)}</small>}
                  </button>
                </>}
                {(() => {
                  const tradeoffs = <>                {oneReserveId && <small className="inc2-max-tradeoff">
                  {t('Buy 1', 'Купить 1')}: <span id={oneReserveId}>{cashLeft(one.cost)}</span>
                  {maxReserveId && <> · {t('Max', 'Макс.')}: <span id={maxReserveId}>{cashLeft(max.cost)}</span></>}
                </small>}
                {maxAlternate && maxAlternate !== alternate && <small id={maxNote} className="inc2-max-tradeoff">{t(...choiceCopy.maxLater)}: {trackCopy(t, maxAlternate)[0]}</small>}
                {packageCut && <small id={maxNote} className="inc2-max-tradeoff">{
                  t(`After Max: ${trackCopy(t, packageCut.other)[0]} · ${packageCut.before} → ${packageCut.after} affordable levels`,
                    `После «Макс.»: ${trackCopy(t, packageCut.other)[0]} · доступно уровней: ${packageCut.before} → ${packageCut.after}`)
                }</small>}</>;
                  const hasTradeoffs = oneReserveId || (maxAlternate && maxAlternate !== alternate) || packageCut;
                  return compactTrainerCards
                    ? hasTradeoffs && <details className="inc2-trainer-tradeoffs"><summary>Budget details</summary>{tradeoffs}</details>
                    : tradeoffs;
                })()}
              </div>
              {moveChoice && !busy && reviewTrainerDrill?.axis === k &&
                <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
                  data-testid={`inc2-review-drill-${k}`} onClick={event => reviewTrainerDrill.open(event.detail === 0)}>
                  {t('Review 60s drill', 'Посмотреть тренировку на 60 с')}
                </button>}
            </li>
          );
        })}
      </ul>)}

      {activeTraining&&<p className="x2-small" data-testid="inc2-clip-training-block">Finish or stop training to record a clip.</p>}
      {!clipDecision && <div className="inc2-row">
        {inc.content
          ? <button type="button" className="x2-btn is-small is-quiet" data-testid="inc2-clip-cancel" disabled={busy} onClick={() => act({ op: 'cancel-content' })}>
              <Video size={14} aria-hidden="true" /> {clipBlocked ? t(...choiceCopy.pending) : t(`Recording · ${Math.ceil(inc.content.remainingMs / 1000)} s`, `Запись · ${Math.ceil(inc.content.remainingMs / 1000)} с`)} · {t(...choiceCopy.cancel)}
            </button>
          : <button type="button" className="x2-btn is-small inc2-clip-btn" data-testid="inc2-clip" disabled={busy || clipBlocked} onClick={() => act({ op: 'content' })}>
              {clubhouse
                ? <><img className="inc2-sum-icon" src="/assets/career-art/icons/home-camera.webp" alt="" width={24} height={24} /><span>{t('Record a clip', 'Снять ролик')}</span><small className="inc2-clip-pill">+{computerFans} {t('fans','фан.')} · {c.contentMs / 1000}{t('s', 'с')}</small></>
                : <><Video size={14} aria-hidden="true" /> {t('Record a clip', 'Снять ролик')} · {c.contentMs / 1000}{t('s', ' с')} · +{computerFans} {t('fans','фанатов')}</>}
            </button>}
      </div>}

      <div className={'inc2-move' + (move !== null ? ' is-ready' : '')} data-testid="inc2-move-row" tabIndex={moveChoice && lifestyleB ? -1 : undefined}>
        {move !== null
          ? <button type="button" className="x2-btn is-gold" data-testid="inc2-move" disabled={busy || move > cashCents} onClick={() => {
              if (moveChoice && movePreparation?.phase === 'hold') movePreparation.relocate();
              else act({ op: 'move' });
            }}
              title={formatCashCents(move)} aria-describedby={moveChoice ? 'inc2-move-decision' : undefined}
              aria-label={t(`Move to ${names[inc.tier + 1]} for ${formatCashCents(move)}`, `Переехать: ${names[inc.tier + 1]} за ${formatCashCents(move)}`)}>
              <ArrowUpRight size={14} aria-hidden="true" /> {names[inc.tier + 1]} · <span className="x2-num">{compact(move)}</span>
            </button>
          : !hasNextHome ? <small>{t('Final home', 'Последний дом')}</small>
            : clubhouse ? <div className="inc2-next-card">
                {nextHomePlate && <img className="inc2-home-thumb" src={mobileRoomThumbnail(nextHomePlate)} alt="" width={46} height={46} />}
                <div className="inc2-next-body">
                  <div className="inc2-next-top">
                    <strong>{names[inc.tier + 1]}</strong>
                    <span className="inc2-next-count x2-num">{ready}/5 · Lv {goal}</span>
                  </div>
                  <div className="inc2-bar" aria-hidden="true"><span style={{ width: `${Math.round((ready / 5) * 100)}%` }} /></div>
                  {inc.career && homeBenefitText(inc.tier + 1, ru) && <small className="inc2-next-perk" data-testid="inc2-move-benefit">{homeBenefitText(inc.tier + 1, ru)}</small>}
                </div>
              </div>
            : <small>{t(`Next home: ${names[inc.tier + 1]}. Bring all five ${moveChoice ? 'upgrades' : 'trainers'} to Lv ${goal} (${ready}/5 ready). Every bonus carries over.`,
                  `Следующий дом: ${names[inc.tier + 1]}. Доведите все пять ${moveChoice ? 'улучшений' : 'тренажёров'} до ур. ${goal} (готово ${ready}/5). Все бонусы сохранятся.`)}</small>}
        {!clubhouse && inc.career && hasNextHome && homeBenefitText(inc.tier + 1, ru) && <small data-testid="inc2-move-benefit">{t('It also brings, for good:', 'И навсегда даст:')} {homeBenefitText(inc.tier + 1, ru)}</small>}
        {lastTrack && <small data-testid="inc2-move-last-track">{
          t(`Still needed: ${trackCopy(t, lastTrack)[0]} (${cap - inc.local[lastTrack]} level${cap - inc.local[lastTrack] === 1 ? '' : 's'})`,
            `Осталось: ${trackCopy(t, lastTrack)[0]} · уровней: ${cap - inc.local[lastTrack]}`)
        }</small>}
        {allAtTierMax(inc) && move !== null && (moveChoice ? <small id="inc2-move-decision" data-testid="inc2-move-decision">
          {cashCents < move ? funding && funding.collectable > 0
            ? funding.afterCollect > 0 ? t(
              `Short by ${formatCashCents(funding.inWallet)} Cash · ${formatCashCents(funding.afterCollect)} still needed after collecting available income`,
              `Не хватает ${formatCashCents(funding.inWallet)} · после сбора доступного дохода не хватит ${formatCashCents(funding.afterCollect)}`,
            ) : t(
              `Short by ${formatCashCents(funding.inWallet)} Cash · ready after collecting available income`,
              `Не хватает ${formatCashCents(funding.inWallet)} · переезд доступен после сбора дохода`,
            )
            : t(`Short by ${formatCashCents(move - cashCents)} Cash`, `Не хватает ${formatCashCents(move - cashCents)}`)
            : t(`Move · ${formatCashCents(cashCents - move)} Cash left`, `После переезда · останется ${formatCashCents(cashCents - move)}`)}.{' '}
          {t('Trainer and Computer yields stay the same; higher upgrade levels open. Staying keeps your Cash.', 'Эффект тренажёров и компьютера сохранится, откроются новые уровни. Можно остаться и сохранить деньги.')}
          {state.draft && <> {t('Finish or cancel the prepared set to move.', 'Чтобы переехать, завершите или отмените подготовленный сет.')}</>}
        </small> : <small>{t('Every bonus carries over to the new home.', 'Все бонусы переедут вместе с вами.')}</small>)}
        {moveChoice && !busy && movePreparation && <button type="button" className="x2-btn is-quiet" style={{ minHeight: 44 }}
          data-testid="inc2-move-preparation" onClick={event => movePreparation.open(event.detail === 0)}>
          {movePreparation.phase === 'hold'
            ? t(`Keep Cash · review ${movePreparation.rival} setup`, `Сохранить деньги · к матчу: ${movePreparation.rival}`)
            : t(`New home · return to ${movePreparation.rival} setup`, `Новый дом · к матчу: ${movePreparation.rival}`)}
        </button>}
      </div>
      {compactGym && compareComputer && !afterComputer &&
        gymDisclosure('inc2-optional-computer', t('Computer and clips', 'Компьютер и ролики'), t(`+${computerFans} fans / clip`, `+${computerFans} фанатов / ролик`), computerClipChoice, '/assets/career-art/icons/home-camera.webp')}
      {compactGym && reputationPanel &&
        gymDisclosure('inc2-reputation-disclosure', t('Club reputation', 'Репутация клуба'), figuresStatus, reputationPanel, '/assets/career-art/icons/trophy-club-3.webp')}
      <p className="inc2-foot">{state.livingV1 ? 'Clips go on while the athlete trains and pause during matches.' : t('Effort shown per 60s session. Clips pause during training and matches.', 'Усилия указаны за 60 с. Во время тренировок и матчей запись на паузе.')}</p>
      {clubhouse && !reputation && <details className="clubhouse-home-upgrades clubhouse-home-figures" data-testid="clubhouse-home-figures">
        <summary>
          <span>{t('Club figures', 'Показатели клуба')}</span>
          {figuresStatus && <small className="clubhouse-home-summary-cue x2-num" data-testid="inc2-figures-status">{figuresStatus}</small>}
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div>
          {figures}
        </div>
      </details>}
    </section>
  );
}
