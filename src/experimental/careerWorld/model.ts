import {taskPPEligibleFact} from './taskPPTest';
import { rememberNetTime, type NetTime } from './netTime';
import { rememberDiagnosis } from './matchDiagnosis';
import { rememberGrown, rememberLuck, validGrown, type GrownRow } from './growthShot';
import type { OwnLuck } from '../livePractice/simulation';
import { rememberMoments, validMoments, type MomentRow, type Peaks, type Streak } from './moments';
import { DUO_ROWS, rememberDuo, type DuoLog } from '../longTerm/personalRank';
import type { MatchScoreState } from '../../core/match/contracts';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { LivePoint } from '../livePractice/liveObjectives';
import { hasRankedCupMark } from '../longTerm/rankedCupMark';
import type { RankedCupV1 } from '../longTerm/rankedCup';
import { hasRankedEventMark } from '../longTerm/rankedEventMark';
import { DIVISION_WINS, divisionWins, type RankedWorldV1 } from '../longTerm/rankedWorld';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { isGround, type Ground } from '../livePractice/ground';
import type { CallPairV1 } from '../longTerm/callPair';
import { settleCrown, validCrown, type Crown } from './crown';
import { settleGuest, validGuests, type Guests } from './guests';
import { isGuestId } from '../longTerm/callPair';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, DELTA_ARENA_RIVALS, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { settleDeal, validDeals, validThings, type Deals, type Things } from './life';
import { closedGap } from './moments';
import { lostLead, remember, slumpAfter, validSaid, voiceFor, type Said } from './voices';
import { LESSONS, lessonById, lessonOpen, type LessonId } from './lessons';
import { validReturnStreak, type ReturnStreak } from './returnStreak';
import { dailyDay, dailyOpen, readCourtFacts, rollDaily, settleDaily, validDaily, validWeeklyReturn, type WeeklyReturn, type CourtFacts, type DailyBlock } from './daily';
import { rivalKey, worldIdOf } from './rivalIdentity';
import { advanceSportMastery, markKinds, sportMasteryEnrolled, validSportMastery, type SportMastery, type MasteryKind } from './sportMastery';

/**
 * Career World TEST. One isolated block (`inc.world`) that remembers what the career used to forget: how each set
 * against each pair went, when titles were won, what training changed on court and which mentor lesson is being worked on.
 *
 * It is written once per settled set from the verified Live record or the saved Quick receipt. Nothing here pays Cash,
 * XP, PP, SP, fans or renown, opens an event, or touches the match engine, opponents, prices or case odds.
 */
export type SetScore = readonly [seq: number, won: 0 | 1, gamesFor: number, gamesAgainst: number];
export type RivalMemory = {
  first: SetScore; last: SetScore;
  /** Consecutive wins (positive) or losses (negative) up to `last`. */
  run: number;
  /** The clearest win and the heaviest loss; the earliest one is kept on a tie. */
  best?: SetScore; worst?: SetScore;
  /** The closest loss of the losing run that is still open; the earliest one on a tie. A win ends the run and takes it away. */ near?: SetScore;
  /** The win that ended the longest losing run of two or more, with the length of that run. */
  broke?: readonly [seq: number, losses: number];
  /** Sets won and lost per plan, when the plan stayed the same for the whole set. */
  plans: Partial<Record<MatchPlan, readonly [won: number, lost: number]>>;
  /** Sets won against them at each club, counted from the first set with a club court (ground.ts). */ at?: Partial<Record<Ground, number>>;
};
export type TitleMemory = readonly [id: string, seq: number, rival: string, gamesFor: number, gamesAgainst: number];
/** What the athlete personally did in one Live set, with the attribute values it was played at. */
export type FormRow = readonly [seq: number, strokes: number, stretched: number, errors: number, speedSum: number, power: number, agility: number, control: number];
export type DrillChoice = readonly [axis: PrimaryAxisId, long: 0 | 1];
export type Guide = Readonly<{ story?: number; seen?: readonly string[]; all?: true }>;
export type WorldBlock = {
  v: 1; seq: number;
  /** First set of each new calendar day: any set's date can be read from it. Days since the epoch. */
  days: (readonly [seq: number, day: number])[];
  rivals: Record<string, RivalMemory>;
  titles: TitleMemory[];
  lessons: (readonly [id: LessonId, seq: number])[];
  active?: { id: LessonId; marks: string[] };
  /** The goal the player chose for the career. A preference only; unknown values are ignored. */
  ambition?: string;
  /** What the player has already been shown: chapters read, sections looked at, or everything open at once. View only. */
  guide?: Guide;
  /** Who the player's partner was when a title was won. Titles from before this field stay without one. */
  mates?: Record<string, string>;
  /** Memorable sets with each partner. Older careers start remembering from here. */
  pairs?: Record<string, PairMemory>;
  /** Who played beside the player in ranked events, so that each keeps their own ranking points. */
  duos?: DuoLog;
  /** Record runs, leads taken and gaps closed, see moments.ts. Absent on careers from before these fields. */
  moments?: MomentRow[];
  streak?: Streak;
  peaks?: Peaks;
  /** Attributes drilled at home since the last settled set. */
  drilled: PrimaryAxisId[];
  /** Home drills finished in this career. */
  drills: Record<PrimaryAxisId, number>;
  form: FormRow[];
  /** Lifetime earned Cash after each of the last sets, for an honest average. */
  earned: number[];
  /** Only on a fresh unified Career World save; no backlog is legal in this profile. */
  singleDrillOnly?: true;
  queue: DrillChoice[];
  lastDrill?: DrillChoice;
  /** Who won each point of the last set, for the picture on Result. */
  path?: SetPath;
  /** Sponsor contracts and things for the home, see life.ts. Absent until the first one is taken. */
  deals?: Deals;
  things?: Things;
  /** Who came for the Crown and who holds it, see crown.ts. Absent until the first call is played. */
  crown?: Crown;
  /** Evenings with old friends after the Crown, see guests.ts. */
  guests?: Guests;
  /** Losses in a row over all pairs, counted from the first set with this field. */
  slump?: number;
  /** What somebody said about the last set, see voices.ts. */
  said?: Said;
  /** The athlete of the last sets on court, see growthShot.ts. Absent until the first one after this field appeared. */
  grown?: readonly GrownRow[];
  /** Today's tasks and the week's, see daily.ts. Absent until they open. */
  daily?: DailyBlock;
  /** Ordinary career activity, starting only from verified future sets. Old saves may omit it. */
  weeklyActivityV1?: WeeklyReturn;
  /** Return record belongs either to the isolated TEST or an enrolled fresh ordinary career. */
  returnStreakV1?: ReturnStreak;
  /** New ordinary enrollment only, written at creation, never inferred on reload/import. */
  returnStreakEnrolledV1?: 1;
  /** Recognition-only D02 track; only a verified settled set may write marks. */
  sportMasteryV1?: SportMastery;
};
/** A set worth remembering with one partner. */
export type PairSet = readonly [seq: number, rival: string, won: 0 | 1, gamesFor: number, gamesAgainst: number];
/** `first` exists only when the career really saw the first set together; `close` is the narrowest win. */
export type PairMemory = Readonly<{ first?: PairSet; close?: PairSet }>;
/** `a` is a point for the player's pair, `b` for the rivals, `/` closes a game. */
export type SetPath = readonly [seq: number, points: string];
export const FORM_ROWS = 40, EARNED_ROWS = 11;
export const freshWorldBlock = (d?: DeltaState): WorldBlock =>
  ({ v: 1, seq: d?.matchSeq ?? 0, days: [], rivals: {}, titles: [], lessons: [], drilled: [], drills: { power: 0, agility: 0, control: 0 }, form: [], earned: d ? [d.athlete.economy.lifetimeEarnedCents] : [], queue: [] });

export type SetFact = Readonly<{
  seq: number; live: boolean; rival: string; won: boolean; gamesFor: number; gamesAgainst: number;
  champion: boolean; event?: DeltaArenaEvent; ranked: boolean; veteran: boolean; /** Memory key, only when it is not the shown name (rivalIdentity.ts). */ key?: string;
  plan?: MatchPlan; side?: 'left' | 'right'; partner?: string; /** The club court of the set, after the Crown. */ ground?: Ground; /** A pair of the world that came for the Crown. */ call?: CallPairV1;
}>;
export type SettledResult = { source: string; record?: LiveMatchRecord };
type Host = Readonly<{ delta: DeltaState; rankedCupV1?: RankedCupV1; rankedWorldV1?: RankedWorldV1; result?: SettledResult | null }>;
const PLAN_OF = { attacking: 'net_pressure', defensive: 'patient_defense', balanced: 'balanced' } as const;
const games = (a: number, b: number, won: boolean) => Number.isSafeInteger(a) && Number.isSafeInteger(b) && a >= 0 && b >= 0 && a <= 99 && b <= 99 && (won ? a > b : b > a);

/** The set that was just settled, from its own saved evidence. Undefined when that evidence is missing or is another set's. */
export function settledFact(h: Host): SetFact | undefined {
  const { delta, result } = h, slot = `${delta.athlete.createdAtMs}:delta:${delta.matchSeq}`;
  const record = result?.source === 'live' ? result.record : undefined;
  if (record && record.setup.seq === delta.matchSeq && record.setup.seed === slot) {
    const { setup, outcome } = record, cup = DELTA_ARENA_EVENTS.find(e => DELTA_ARENA_RIVALS[e].name === setup.rivalName), won = outcome.winner === 'near', a = outcome.finalScore.gamesPlayer, b = outcome.finalScore.gamesOpponent;
    if (!games(a, b, won)) return undefined;
    const key = rivalKey(delta, setup.rivalName, worldIdOf(setup));
    return { seq: setup.seq, live: true, rival: setup.rivalName, ...(key === setup.rivalName ? {} : { key }), won, gamesFor: a, gamesAgainst: b, champion: setup.champion,
      ranked: hasRankedCupMark(setup) || hasRankedEventMark(setup), veteran: Boolean(setup.clubRevisitV1), partner: setup.partnerId,
      ...(cup && setup.champion && setup.frontierIndex === 3 ? { event: cup } : {}),
      ...(record.changeover ? {} : { plan: PLAN_OF[setup.styles.near] }), ...(setup.courtSideV1 ? { side: setup.courtSideV1 } : {}), ...(isGround(setup.groundV1) ? { ground: setup.groundV1 } : {}), ...(setup.callV1 && !setup.rankedEventV1 ? { call: setup.callV1 } : {}) };
  }
  if (result?.source === 'live') return undefined; // Never substitute a Quick receipt for an unbound Live result.
  const last = delta.last;
  if (!last || last.match.seed !== slot) return undefined;
  const m = last.match, won = m.winner === 'player_pair', a = m.finalScore.gamesPlayer, b = m.finalScore.gamesOpponent;
  if (!games(a, b, won)) return undefined;
  const partner = Object.values(PARTNERS_CATALOG).find(p => p.name === m.partnerName)?.id;
  return { seq: delta.matchSeq, live: false, rival: m.opponentName, won, gamesFor: a, gamesAgainst: b, champion: last.champion, ranked: false, veteran: false,
    ...(last.arenaEvent ? { event: last.arenaEvent } : {}), ...(partner ? { partner } : {}), ...(m.tacticalShift && m.tacticalShift !== (m.plan ?? 'balanced') ? {} : { plan: m.plan ?? 'balanced' }) };
}

export type SetForm = Readonly<{ strokes: number; stretched: number; errors: number; winners: number; speedSum: number }>;
/** The sport kernel's own line for a stretched shot. */
const FULL_STRETCH = .7;
/** The athlete's own actions in a verified Live set. The partner and the opponents are never counted as theirs. */
export function readSetForm(points: readonly LivePoint[]): SetForm {
  let strokes = 0, stretched = 0, errors = 0, winners = 0, speed = 0;
  for (const point of points) for (const e of point.events) {
    if (e.kind === 'stroke' && e.actor === 'alex') { strokes++; speed += e.speed; if (e.stretch >= FULL_STRETCH) stretched++; }
    else if (e.kind === 'point' && e.terminal?.actor === 'alex') {
      if (e.terminal.kind === 'winner') winners++;
      else if (e.terminal.kind !== 'service_fault') errors++;
    }
  }
  return { strokes, stretched, errors, winners, speedSum: Math.round(speed * 10) };
}
type Scored = Readonly<{ ours: boolean; games: number }>;
const pathOf = (points: readonly Scored[]) => points.map((p, i) => `${p.ours ? 'a' : 'b'}${p.games > (points[i - 1]?.games ?? 0) ? '/' : ''}`).join('');
export const isPath = (s: unknown): s is string => typeof s === 'string' && s.length <= 300 && /^([ab]+\/)+$/.test(s);
/** A game goes to whoever won its last point. */
export const pathGames = (path: string): string[] => path.split('/').filter(Boolean);
const paths = new WeakMap<LiveMatchRecord, string>();
function setPath(h: Host, fact: SetFact): SetPath | undefined {
  const path = fact.live ? h.result?.record && paths.get(h.result.record)
    : pathOf((h.delta.last?.match.events ?? []).map(e => ({ ours: e.winningPair === 'player_pair', games: e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent })));
  if (!isPath(path)) return undefined;
  const won = pathGames(path).map(g => g.at(-1) === 'a');
  return won.filter(Boolean).length === fact.gamesFor && won.filter(w => !w).length === fact.gamesAgainst ? [fact.seq, path] : undefined;
}
/** Point events exist only inside the settlement that verified them, so they are handed over by record identity. */
const forms = new WeakMap<LiveMatchRecord, SetForm>(), courts = new WeakMap<LiveMatchRecord, CourtFacts>();
const masteryProof = new WeakMap<LiveMatchRecord, readonly MasteryKind[]>();
export const rememberSetForm = (record: LiveMatchRecord, points: readonly LivePoint[]) => {
  forms.set(record, readSetForm(points));
  courts.set(record, readCourtFacts(points));
  masteryProof.set(record, markKinds(points));
  rememberNetTime(record.matchId, points as readonly (LivePoint & { net?: NetTime })[]);
  rememberDiagnosis(record, points as readonly (LivePoint & { net?: NetTime })[]);
  rememberLuck(record.matchId, (points as readonly (LivePoint & { luck?: readonly OwnLuck[] })[]).flatMap(p => p.luck ?? []));
  paths.set(record, pathOf((points as readonly (LivePoint & { scoreAfter?: MatchScoreState })[]).map(p => ({ ours: p.result.winner === 'near', games: (p.scoreAfter?.gamesPlayer ?? 0) + (p.scoreAfter?.gamesOpponent ?? 0) }))));
};

const margin = (s: SetScore) => s[2] - s[3];
export function rememberRival(old: RivalMemory | undefined, f: SetFact): RivalMemory {
  const now: SetScore = [f.seq, f.won ? 1 : 0, f.gamesFor, f.gamesAgainst], run = old?.run ?? 0;
  const next: RivalMemory = { first: old?.first ?? now, last: now, run: f.won ? Math.max(0, run) + 1 : Math.min(0, run) - 1, plans: { ...old?.plans } };
  const best = f.won && (!old?.best || margin(now) > margin(old.best)) ? now : old?.best;
  const worst = !f.won && (!old?.worst || margin(now) < margin(old.worst)) ? now : old?.worst;
  const near = f.won ? undefined : !old?.near || margin(now) > margin(old.near) ? now : old.near;
  const broke = f.won && run <= -2 && -run > (old?.broke?.[1] ?? 0) ? [f.seq, -run] as const : old?.broke;
  if (f.plan) { const [w, l] = next.plans[f.plan] ?? [0, 0]; next.plans[f.plan] = f.won ? [w + 1, l] : [w, l + 1]; }
  const at = f.won && f.ground !== undefined ? { ...old?.at, [f.ground]: (old?.at?.[f.ground] ?? 0) + 1 } : old?.at;
  return { ...next, ...(at ? { at } : {}), ...(best ? { best } : {}), ...(worst ? { worst } : {}), ...(near ? { near } : {}), ...(broke ? { broke } : {}) };
}

export function rememberPair(old: WorldBlock['pairs'], f: SetFact, first: boolean): Record<string, PairMemory> {
  const pairs = old ?? {}, who = f.partner!, was = Object.hasOwn(pairs, who) ? pairs[who]! : {}, now: PairSet = [f.seq, f.rival, f.won ? 1 : 0, f.gamesFor, f.gamesAgainst];
  const close = f.won && (!was.close || now[3] - now[4] < was.close[3] - was.close[4]) ? now : was.close;
  return { ...pairs, [who]: { ...was, ...(first && !was.first ? { first: now } : {}), ...(close ? { close } : {}) } };
}

type PriorCounters = Readonly<{ matchSeq: number; cleared: number; medals?: number }>;
/** A missing journal entry is not evidence of a new trophy. Only the just-settled change can date it. */
function firstTitleHere(h: Host, f: SetFact, prior?: PriorCounters): string | undefined {
  if (!f.won || !prior || prior.matchSeq !== f.seq - 1) return;
  const d = h.delta, record = f.live ? h.result?.record : undefined;
  if (f.champion && !f.ranked && !f.veteran && d.cleared === prior.cleared + 1 && FRONTIERS[prior.cleared] &&
      (record ? record.setup.frontierIndex === prior.cleared : d.last?.advanced === true)) return `club-${prior.cleared}`;
  if (f.event && f.champion && prior.medals !== undefined && d.arenaMedals?.length === prior.medals + 1 &&
      d.arenaMedals.at(-1) === f.event) return `medal-${f.event}`;
  const div = record?.setup.rankedEventV1?.div;
  // The set that carries the pair out of a division of the World League.
  if (record && div) { const event = h.rankedWorldV1 && [h.rankedWorldV1.active, h.rankedWorldV1.completed.at(-1)].find(e => e?.legs.at(-1)?.matchId === record.matchId);
    return event && divisionWins(h.rankedWorldV1, div) === DIVISION_WINS[div] ? `league-${div}` : undefined; }
  const mark = record?.setup.rankedCupEventV1, completed = h.rankedCupV1?.completed;
  if (!record || mark?.leg !== 1 || !completed) return;
  const event = completed.at(-1), final = event?.legs[1];
  if (event?.ordinal !== mark.ordinal || event.legs.length !== 2 || !event.legs[0]?.won || !final?.won ||
      final.seq !== f.seq || final.matchId !== record.matchId || final.setupDigest !== record.setupDigest ||
      final.rivalId !== mark.rivalId || final.gamesFor !== f.gamesFor || final.gamesAgainst !== f.gamesAgainst) return;
  const tier = event.tier ?? 'open';
  if (!completed.some(e => e.ordinal < event.ordinal && (e.tier ?? 'open') === tier && e.legs.length === 2 && e.legs.every(l => l.won)))
    return `cup-${tier}`;
}

/** Records the set just settled, once. Later calls for the same set change nothing. */
export function settleWorld(h: Host, world: WorldBlock, renownRank: number, prior?: PriorCounters): WorldBlock {
  const d = h.delta;
  if (d.matchSeq <= world.seq) return world;
  const earned = [...world.earned, d.athlete.economy.lifetimeEarnedCents].slice(-EARNED_ROWS);
  const day = Math.max(world.days.at(-1)?.[1] ?? 0, Math.floor(d.clockMs / 86_400_000));
  const days = world.days.at(-1)?.[1] === day ? world.days : [...world.days, [d.matchSeq, day] as const];
  const { path: _old, said, ...kept } = world, fact = settledFact(h), path = fact && setPath(h, fact), deals = settleDeal(world.deals, d.matchSeq, fact, d.archive?.comparableEconomyV1?.v!==3||Boolean(fact?.live&&h.result?.record?.setup.comparableRankedV1===1));
  let next: WorldBlock = { ...kept, seq: d.matchSeq, days, earned, drilled: [], ...(path ? { path } : {}), ...(deals ? { deals } : {}) };
  if (!fact) return next;
  // Everything the career remembers about this opponent goes under its key; the Crown and old friends already go by id.
  const known: SetFact = fact.key === undefined ? fact : { ...fact, rival: fact.key };
  const before = Object.hasOwn(world.rivals, known.rival) ? world.rivals[known.rival] : undefined;
  next = { ...next, rivals: { ...world.rivals, [known.rival]: rememberRival(before, known) } };
  const crown = settleCrown(world, fact, String(d.athlete.createdAtMs));
  if (crown) next = { ...next, crown };
  const guests = settleGuest(world, fact);
  if (guests) next = { ...next, guests };
  const form = h.result?.record ? forms.get(h.result.record) : undefined;
  // Mark only the exact current verified competitive Live set, not a replay, a
  // reconstructed history or a career not enrolled at creation. Each BO3 leg settles as its
  // own sequence; there is no separate final-completion increment.
  if (sportMasteryEnrolled(d) && fact.live && !fact.veteran && world.seq === fact.seq - 1 && h.result?.record && !d.sportResearch && !d.trialPartner) {
    const proof = masteryProof.get(h.result.record);
    const mastery = proof && advanceSportMastery(world.sportMasteryV1, fact.seq, proof);
    if (mastery) next = { ...next, sportMasteryV1: mastery };
  }
  next = { ...next, ...rememberMoments(world, known, d, path?.[1], form) };
  const met = d.world?.rivals && Object.hasOwn(d.world.rivals, known.rival) ? d.world.rivals[known.rival]!.played : 0;
  const title = firstTitleHere(h, fact, prior);
  // An old friend has the last word of the evening.
  const voice = fact.call && isGuestId(fact.call.id) ? undefined : voiceFor(known, { rival: before, slump: world.slump ?? 0, run: world.streak?.[0] ?? 0, ...(said ? { said } : {}) }, { met, gap: path && fact.won ? closedGap(path[1]) : 0, lead: path && !fact.won ? lostLead(path[1]) : 0,
    crown: Boolean(title && !world.titles.some(t => t[0] === title) && fact.partner), together: fact.partner ? d.athlete.story.pairHistory?.[fact.partner]?.played ?? 0 : 0 });
  next = { ...next, slump: slumpAfter(world, fact.won), ...(voice ? { said: remember(fact.seq, voice) } : {}) };
  if (title && !world.titles.some(t => t[0] === title))
    next = { ...next, titles: [...world.titles, [title, fact.seq, known.rival, fact.gamesFor, fact.gamesAgainst]], ...(fact.partner ? { mates: { ...world.mates, [title]: fact.partner } } : {}) };
  if (fact.partner) next = { ...next, pairs: rememberPair(world.pairs, known, d.athlete.story.pairHistory?.[fact.partner]?.played === 1) };
  if (fact.ranked && fact.partner) next = { ...next, duos: rememberDuo(world.duos, d.athlete.story.pairHistory, fact.seq, fact.partner) };
  if (fact.live && form) {
    const a = d.athlete.axes;
    next = { ...next, form: [...world.form, [fact.seq, form.strokes, form.stretched, form.errors, form.speedSum, a.power, a.agility, a.control] as const].slice(-FORM_ROWS) };
  }
  const grown = fact.live && h.result?.record ? rememberGrown(world.grown, h.result.record.setup) : undefined;
  if (grown) next = { ...next, grown };
  // Today's tasks count the set as the career stood before it (daily.ts), so the tasks shown are the tasks counted.
  const identity = String(d.athlete.createdAtMs), tasks = { identity, seq: d.matchSeq - 1, cleared: prior?.cleared ?? d.cleared, rivals: world.rivals }, today = dailyDay(d.clockMs);
  if (dailyOpen(tasks)&&(d.archive?.comparableEconomyV1?.v!==3||taskPPEligibleFact(fact))) next = { ...next, daily: settleDaily(world.daily, tasks, today, { fact: known, ...(fact.live && form ? { form, court: courts.get(h.result!.record!)! } : {}), ...(path ? { path: path[1] } : {}) }) };
  else if (dailyOpen({ seq: d.matchSeq, cleared: d.cleared })) next = { ...next, daily: rollDaily(world.daily, { identity, seq: d.matchSeq, cleared: d.cleared, rivals: next.rivals }, today) };
  const active = world.active, lesson = active && lessonById(active.id);
  if (active && lesson && lessonOpen(lesson, d, world, renownRank)) {
    const marks = lesson.mark({ fact: known, before, drilled: world.drilled, form: fact.live ? form : undefined, marks: active.marks });
    if (marks.length >= lesson.need) { const { active: _done, ...rest } = next; next = { ...rest, lessons: [...world.lessons, [lesson.id, fact.seq] as const] }; }
    else if (marks !== active.marks) next = { ...next, active: { id: active.id, marks: [...marks] } };
  }
  return next;
}

/** Starts or drops a lesson. One lesson at a time, always the player's choice, no penalty for changing it. */
export function chooseLesson(d: DeltaState, world: WorldBlock, id: string | null, renownRank: number): WorldBlock | null {
  if (id === null) { if (!world.active) return null; const { active: _drop, ...rest } = world; return rest; }
  const lesson = lessonById(id);
  if (!lesson || world.active?.id === id || !lessonOpen(lesson, d, world, renownRank)) return null;
  return { ...world, active: { id: lesson.id, marks: [] } };
}

/** What the player wants from this career. See ambition.ts for the goals behind each one. */
export type AmbitionId = `skill-${PrimaryAxisId}` | 'home' | 'project' | 'collection' | 'sport' | 'partner' | `rival:${string}` | `cup:${'open' | 'regional' | 'national' | 'world'}`;
const PLAIN: readonly string[] = ['skill-power', 'skill-agility', 'skill-control', 'home', 'project', 'collection', 'sport', 'partner'];
export const isAmbitionId = (id: unknown): id is AmbitionId => typeof id === 'string' && id.length <= 80 && (PLAIN.includes(id) || /^rival:.+$/.test(id) || /^cup:(open|regional|national|world)$/.test(id));
/** Saves, changes or drops the ambition. A rival must be one the career has met. */
export function chooseAmbition(world: WorldBlock, id: string | null): WorldBlock | null {
  if (id === null) { if (world.ambition === undefined) return null; const { ambition: _drop, ...rest } = world; return rest; }
  if (!isAmbitionId(id) || world.ambition === id || (id.startsWith('rival:') && !Object.hasOwn(world.rivals, id.slice(6)))) return null;
  return { ...world, ambition: id };
}

/** Remembers one thing the player has seen. A chapter count only grows; nothing here changes play. */
export type GuideNote = Readonly<{ story: number } | { seen: string } | { all: boolean }>;
/** Seven chapters of the first book and five of the second. */
const STORY_MAX = 12;
const FEATURE_ID = /^[a-z]{3,12}$/;
export const isGuideNote = (x: unknown): x is GuideNote => obj(x) && Object.keys(x).length === 1 && (int(x.story, 1, STORY_MAX) || (typeof x.seen === 'string' && FEATURE_ID.test(x.seen)) || typeof x.all === 'boolean');
export function rememberGuide(world: WorldBlock, note: GuideNote): WorldBlock | null {
  const was = world.guide ?? {};
  if ('story' in note) return note.story <= (was.story ?? 0) ? null : { ...world, guide: { ...was, story: note.story } };
  if ('seen' in note) return was.seen?.includes(note.seen) || (was.seen?.length ?? 0) >= SEEN_ROWS ? null : { ...world, guide: { ...was, seen: [...(was.seen ?? []), note.seen] } };
  if (note.all === Boolean(was.all)) return null;
  const { all: _all, ...rest } = was;
  return { ...world, guide: note.all ? { ...rest, all: true } : rest };
}
/** Eight sections and eighteen scenes of people, with room to spare. */
const SEEN_ROWS = 48;
const validGuide = (g: unknown) => obj(g) && (g.story === undefined || int(g.story, 1, STORY_MAX)) && (g.all === undefined || g.all === true) &&
  (g.seen === undefined || (Array.isArray(g.seen) && g.seen.length <= SEEN_ROWS && g.seen.every(x => typeof x === 'string' && FEATURE_ID.test(x)) && new Set(g.seen).size === g.seen.length));

const int = (n: unknown, lo = 0, hi = Number.MAX_SAFE_INTEGER): n is number => Number.isSafeInteger(n) && Number(n) >= lo && Number(n) <= hi;
const AXES: readonly string[] = ['power', 'agility', 'control'], PLANS: readonly string[] = ['balanced', 'net_pressure', 'patient_defense'];
const TITLE_ID = /^(club-[0-3]|medal-(glass|overhead|precision)|cup-(open|regional|national|world)|league-[1-3])$/;
const obj = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const name = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60;
export const isDrillChoice = (x: unknown): x is DrillChoice => Array.isArray(x) && x.length === 2 && AXES.includes(x[0] as string) && (x[1] === 0 || x[1] === 1);
export const MAX_QUEUE = 3;
/** A queue command: up to the three places plus the drill that starts at once. */
export const isDrillQueue = (x: unknown): x is DrillChoice[] => Array.isArray(x) && x.length <= MAX_QUEUE + 1 && x.every(isDrillChoice);

export function validWorld(raw: unknown, matchSeq = Number.MAX_SAFE_INTEGER): raw is WorldBlock {
  if (!obj(raw) || raw.v !== 1 || !int(raw.seq, 0, matchSeq)) return false;
  const w = raw as unknown as WorldBlock, seqOk = (n: unknown) => int(n, 1, w.seq);
  const score = (s: unknown, won?: 0 | 1) => Array.isArray(s) && s.length === 4 && seqOk(s[0]) && (s[1] === 0 || s[1] === 1) && (won === undefined || s[1] === won) && games(s[2], s[3], s[1] === 1);
  const rising = (rows: readonly (readonly unknown[])[], at: number, strict: boolean) => rows.every((r, i) => i === 0 || (strict ? Number(r[at]) > Number(rows[i - 1]![at]) : Number(r[at]) >= Number(rows[i - 1]![at])));
  if (![w.days, w.titles, w.lessons, w.drilled, w.form, w.earned, w.queue].every(Array.isArray) || !obj(w.rivals) || !obj(w.drills) || !(['power', 'agility', 'control'] as const).every(a => int(w.drills[a]))) return false;
  if (w.singleDrillOnly !== undefined && (w.singleDrillOnly !== true || w.queue.length !== 0)) return false;
  if (!w.days.every(r => Array.isArray(r) && r.length === 2 && seqOk(r[0]) && int(r[1])) || !rising(w.days, 0, true) || !rising(w.days, 1, true)) return false;
  if (Object.keys(w.rivals).length > 200) return false;
  for (const [who, r] of Object.entries(w.rivals)) {
    if (!name(who) || !obj(r) || !score(r.first) || !score(r.last) || r.first[0] > r.last[0] || !Number.isSafeInteger(r.run) || r.run === 0 || (r.run > 0) !== (r.last[1] === 1) || Math.abs(r.run) > w.seq) return false;
    if ((r.best !== undefined && !score(r.best, 1)) || (r.worst !== undefined && !score(r.worst, 0)) || (r.near !== undefined && (!score(r.near, 0) || r.run > 0)) || !obj(r.plans)) return false;
    if (r.broke !== undefined && !(Array.isArray(r.broke) && r.broke.length === 2 && seqOk(r.broke[0]) && int(r.broke[1], 2))) return false;
    if (r.at !== undefined && !(obj(r.at) && Object.keys(r.at).length > 0 && Object.entries(r.at).every(([g, n]) => /^[0-3]$/.test(g) && int(n, 1, w.seq)))) return false;
    if (!Object.entries(r.plans).every(([p, v]) => PLANS.includes(p) && Array.isArray(v) && v.length === 2 && int(v[0]) && int(v[1]) && v[0] + v[1] > 0)) return false;
  }
  if (!w.titles.every(t => Array.isArray(t) && t.length === 5 && TITLE_ID.test(String(t[0])) && seqOk(t[1]) && name(t[2]) && games(t[3], t[4], true)) ||
    new Set(w.titles.map(t => t[0])).size !== w.titles.length || !rising(w.titles, 1, false)) return false;
  if (!w.lessons.every(l => Array.isArray(l) && l.length === 2 && lessonById(l[0]) && seqOk(l[1])) || new Set(w.lessons.map(l => l[0])).size !== w.lessons.length || !rising(w.lessons, 1, true)) return false;
  if (w.daily !== undefined && !validDaily(w.daily, w.seq)) return false;
  if (w.returnStreakEnrolledV1 !== undefined && (w.returnStreakEnrolledV1 !== 1 || w.returnStreakV1 === undefined)) return false;
  if (w.returnStreakV1 !== undefined && !validReturnStreak(w.returnStreakV1, w.seq)) return false;
  if (w.weeklyActivityV1 !== undefined && !validWeeklyReturn(w.weeklyActivityV1, w.seq)) return false;
  if (w.sportMasteryV1 !== undefined && !validSportMastery(w.sportMasteryV1, w.seq)) return false;
  if (w.ambition !== undefined && (typeof w.ambition !== 'string' || w.ambition.length > 80)) return false;
  if (!validMoments(w) || w.crown !== undefined && !validCrown(w.crown, w.seq) || w.guests !== undefined && !validGuests(w.guests, w.crown?.n ?? 0)) return false;
  if ((w.deals !== undefined && !validDeals(w.deals, w.seq)) || (w.things !== undefined && !validThings(w.things, w.deals))) return false;
  if ((w.slump !== undefined && !int(w.slump, 0, w.seq)) || (w.said !== undefined && !validSaid(w.said, w.seq))) return false;
  if (w.grown !== undefined && !validGrown(w.grown, w.seq)) return false;
  if (w.guide !== undefined && !validGuide(w.guide)) return false;
  if (w.duos !== undefined && (!Array.isArray(w.duos) || w.duos.length > DUO_ROWS || !w.duos.every(r => Array.isArray(r) && r.length === 2 && seqOk(r[0]) && name(r[1])) || !rising(w.duos, 0, true))) return false;
  const pairSet = (s: unknown, won?: 1) => s === undefined || Array.isArray(s) && s.length === 5 && name(s[1]) && score([s[0], s[2], s[3], s[4]], won);
  if (w.pairs !== undefined && (!obj(w.pairs) || !Object.entries(w.pairs).every(([who, p]) => Object.hasOwn(PARTNERS_CATALOG, who) && obj(p) && Object.keys(p).every(k => k === 'first' || k === 'close') && pairSet(p.first) && pairSet(p.close, 1)))) return false;
  if (w.mates !== undefined && (!obj(w.mates) || !Object.entries(w.mates).every(([id, who]) => TITLE_ID.test(id) && name(who)))) return false;
  if (w.active !== undefined) {
    const lesson = obj(w.active) ? lessonById(w.active.id) : undefined;
    if (!lesson || w.lessons.some(l => l[0] === lesson.id) || !Array.isArray(w.active.marks) || w.active.marks.length >= lesson.need || !w.active.marks.every(name)) return false;
  }
  return w.drilled.length <= 3 && new Set(w.drilled).size === w.drilled.length && w.drilled.every(a => AXES.includes(a)) &&
    w.form.length <= FORM_ROWS && w.form.every(r => Array.isArray(r) && r.length === 8 && seqOk(r[0]) && r.every(n => int(n))) && rising(w.form, 0, true) &&
    w.earned.length <= EARNED_ROWS && w.earned.every(n => int(n)) && w.earned.every((n, i) => i === 0 || n >= w.earned[i - 1]!) &&
    w.queue.length <= MAX_QUEUE && w.queue.every(isDrillChoice) && (w.lastDrill === undefined || isDrillChoice(w.lastDrill)) &&
    (w.path === undefined || Array.isArray(w.path) && w.path.length === 2 && seqOk(w.path[0]) && isPath(w.path[1]));
}

/** The calendar date a set was played, as recorded by this device's clock. */
export function setDay(world: WorldBlock, seq: number): Date | undefined {
  const row = [...world.days].reverse().find(r => r[0] <= seq);
  return row && new Date(row[1] * 86_400_000);
}
export const lessonsDone = (world: WorldBlock, mentor: number) => LESSONS.filter(l => l.mentor === mentor && world.lessons.some(([id]) => id === l.id)).length;
/** Average Cash earned per set over the last recorded sets, home income included. */
export const cashPerSet = (world: WorldBlock) => world.earned.length < 4 ? undefined : Math.round((world.earned.at(-1)! - world.earned[0]!) / (world.earned.length - 1));

/** The athlete's saved balance on each plan against one pair: a record, not a forecast. Home shows the same sets as one total. */
export function planRecord(world: WorldBlock, rival: string): readonly { plan: MatchPlan; won: number; lost: number }[] | undefined {
  const plans = Object.hasOwn(world.rivals, rival) ? world.rivals[rival]!.plans : undefined;
  return plans && (PLANS as readonly MatchPlan[]).map(plan => { const [won, lost] = plans[plan] ?? [0, 0]; return { plan, won, lost }; });
}

/** The plan that has worked best against this pair, once there is a real difference to speak of. */
export function bestPlan(memory: RivalMemory | undefined): { plan: MatchPlan; won: number; lost: number } | undefined {
  const rows = Object.entries(memory?.plans ?? {}).map(([plan, [won, lost]]) => ({ plan: plan as MatchPlan, won, lost, rate: won / (won + lost) })).filter(r => r.won + r.lost >= 2)
    .sort((a, b) => b.rate - a.rate || b.won + b.lost - a.won - a.lost);
  const [top, second] = rows;
  return top && top.rate > .5 && second && top.rate - second.rate >= .15 ? { plan: top.plan, won: top.won, lost: top.lost } : undefined;
}

export type Transfer = Readonly<{ axis: PrimaryAxisId; from: number; to: number; before: number; after: number; setsBefore: number; setsAfter: number }>;
const COLUMN = { power: 5, agility: 6, control: 7 } as const;
/** The court fact each attribute stands for: stroke speed in km/h, share of balls met without a full stretch, share of strokes without an error. */
export function formValue(rows: readonly FormRow[], axis: PrimaryAxisId): number | undefined {
  const sum = (i: 1 | 2 | 3 | 4) => rows.reduce((n, r) => n + r[i], 0), strokes = sum(1);
  if (!strokes) return undefined;
  return axis === 'power' ? sum(4) / 10 / strokes * 3.6 : axis === 'agility' ? (1 - sum(2) / strokes) * 100 : Math.max(0, 1 - sum(3) / strokes) * 100;
}
/** The latest attribute growth with Live sets on both sides of it: up to five before and up to five after. */
export function trainingTransfer(world: WorldBlock, only?: PrimaryAxisId): Transfer | undefined {
  const all = (['power', 'agility', 'control'] as const).filter(a => !only || a === only).flatMap(axis => {
    const col = COLUMN[axis], cut = world.form.reduce((at, r, i) => i > 0 && r[col] > world.form[i - 1]![col] ? i : at, -1);
    if (cut < 2 || world.form.length - cut < 2) return [];
    const old = world.form.slice(Math.max(0, cut - 5), cut), now = world.form.slice(cut, cut + 5), before = formValue(old, axis), after = formValue(now, axis);
    return before === undefined || after === undefined ? [] : [{ cut, axis, from: old.at(-1)![col], to: now[0]![col], before, after, setsBefore: old.length, setsAfter: now.length }];
  });
  return all.sort((a, b) => b.cut - a.cut)[0];
}
