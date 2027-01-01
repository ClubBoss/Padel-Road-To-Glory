import { pairsOf } from '../liveSettlement/threePairRoster';
import { drillOf, LIVING_CAP, livingLevel } from '../livingHome/rules';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { LAW_STYLES, planFit, type PlanFit } from '../livePractice/courtLaw';
import type { Style } from '../livePractice/simulation';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { previouslyMetVeterans } from '../road8/clubRevisit';
import { careerPartnerEligible } from '../v10d/career';
import { AXES } from '../v10c/development';
import { DELTA_ARENA_EVENTS, deltaTourAllowedPlans, canPlayChampion, type DeltaState } from '../w19/deltaEngine';
import { selectable } from '../waveX2/careerLegacy';
import { matchIntent, type MatchChoice, type NextMatch } from '../waveX2/waveX2Model';
import { lessonById, type Lesson, type LessonId, type Pair } from './lessons';
import { isGuestId } from '../longTerm/callPair';
import { bestPlan, formValue, pathGames, type FormRow, type SetFact, type WorldBlock } from './model';
import { AXIS_NAME, factText, PLAN_NAME, rivalGap, ruCount } from './view';

/**
 * Turns a mentor lesson into the things to do for it, and a lost set into facts and one next attempt.
 * Read-only: every `Fix` names an action the career already has. Nothing here starts a match, completes a lesson,
 * pays anything or changes a sporting value.
 */
export type Fix = Readonly<{ do: 'plan'; plan: MatchPlan } | { do: 'side'; side: 'left' | 'right' } | { do: 'partner'; id: string; met: boolean }
  | { do: 'drill'; axis: PrimaryAxisId } | { do: 'practice' } | { do: 'choose'; choice: MatchChoice } | { do: 'revisit' } | { do: 'cups' }>;
/** `wait` is a condition already under way, such as the drill that is running. */
export type Need = Readonly<{ id: 'plan' | 'side' | 'partner' | 'drill' | 'rival' | 'stage' | 'live'; ok: boolean; wait?: true; label: Pair; plan?: MatchPlan; fix?: Fix }>;
/** What Matchday is set to right now. */
export type Setup = Readonly<{ plan: MatchPlan; side?: 'left' | 'right'; rival?: string; partner: string; stage: boolean; live: boolean; veteran: boolean }>;

type Asks = Readonly<{ plan?: MatchPlan | 'new'; drill?: PrimaryAxisId; partner?: true; side?: true; stage?: true; live?: true; revisit?: true; lostRun?: 1 | 2; freshRival?: true }>;
const D = 'patient_defense', N = 'net_pressure';
const ASKS: Readonly<Record<LessonId, Asks>> = {
  'tide-1': { plan: D }, 'tide-2': { lostRun: 1 }, 'tide-3': { revisit: true, live: true }, 'tide-4': { live: true }, 'tide-5': { plan: D }, 'tide-6': { plan: D, stage: true },
  'slipstream-1': { partner: true }, 'slipstream-2': { side: true, live: true }, 'slipstream-3': { drill: 'agility' }, 'slipstream-4': { live: true }, 'slipstream-5': { partner: true }, 'slipstream-6': { freshRival: true },
  'kiln-1': { plan: N }, 'kiln-2': {}, 'kiln-3': { drill: 'power', plan: N }, 'kiln-4': { live: true }, 'kiln-5': { plan: N }, 'kiln-6': { plan: N, stage: true },
  'bedrock-1': {}, 'bedrock-2': { plan: 'new' }, 'bedrock-3': { stage: true }, 'bedrock-4': { lostRun: 2 }, 'bedrock-5': { stage: true, freshRival: true }, 'bedrock-6': {},
};
/** Lessons that count wins in a row. */
const RUNS: readonly LessonId[] = ['tide-5', 'kiln-5', 'slipstream-6', 'bedrock-6'];
const PLANS: readonly MatchPlan[] = ['balanced', N, D];
const PARTNERS = ['partner_mateo', 'partner_sofia', 'partner_lucas'] as const;
export const partnerName = (id: string): string => PARTNERS_CATALOG[id]?.name.split(' ')[0] ?? id;

/** The big set the career can enter today: the club title, an Arena cup, or the ranked events after the Crown. */
export function stageFix(d: DeltaState): Fix | undefined {
  if (selectable(d, { kind: 'title' })) return { do: 'choose', choice: { kind: 'title' } };
  const event = DELTA_ARENA_EVENTS.find(e => !d.arenaMedals?.includes(e)) ?? DELTA_ARENA_EVENTS[0]!;
  return selectable(d, { kind: 'cup', event }) ? { do: 'choose', choice: { kind: 'cup', event } } : d.cleared >= 4 && !d.tour?.active ? { do: 'cups' } : undefined;
}
/** The way to one exact pair: this club's ordinary set, its title set, or a return to an earlier club. */
function rivalFix(d: DeltaState, name: string, setup: Setup | undefined): Fix | undefined {
  if (setup?.rival === name) return undefined;
  const ordinary: MatchChoice = { kind: 'ordinary', name }, title: MatchChoice = { kind: 'title' };
  if (selectable(d, ordinary)) return { do: 'choose', choice: ordinary };
  if (selectable(d, title) && matchIntent(d, title)?.rivalName === name) return { do: 'choose', choice: title };
  return previouslyMetVeterans(d).some(p => p.rival === name) && d.cleared >= 4 ? { do: 'revisit' } : undefined;
}
/** Names the career can play now, those the player already faces first. */
const reachable = (d: DeltaState, world: WorldBlock) => Object.keys(world.rivals).filter(name => rivalFix(d, name, undefined));

/** Everything the lesson asks for before the set, in the order it is done. Conditions decided on court are not listed. */
export function lessonNeeds(id: LessonId, d: DeltaState, world: WorldBlock, setup?: Setup): Need[] {
  const asks = ASKS[id], marks = world.active?.id === id ? world.active.marks : [], out: Need[] = [];
  if (asks.drill) {
    const axis = asks.drill, home = d.development?.home, running = home?.axis === axis || Boolean(drillOf(d.livingV1?.now?.drill)?.axes.includes(axis)), busy = Boolean(home || d.training || d.development?.coach);
    out.push({ id: 'drill', ok: world.drilled.includes(axis), label: [`${AXIS_NAME[axis][0]} drill`, `Тренировка: ${AXIS_NAME[axis][1]}`],
      ...(world.drilled.includes(axis) ? {} : running ? { wait: true as const } : busy ? {} : { fix: { do: 'drill', axis } as const }) });
  }
  if (asks.partner) {
    const left = PARTNERS.filter(p => !marks.includes(p)), here = setup?.partner ?? d.athlete.selectedPartnerId, next = left.includes(here as never) ? undefined : left.find(p => d.athlete.story.pairHistory?.[p]?.played) ?? left.find(p => careerPartnerEligible(d, p));
    const who = partnerName(next ?? here);
    out.push({ id: 'partner', ok: !next, label: [`Partner: ${who}`, `В паре: ${who}`], ...(next ? { fix: { do: 'partner', id: next, met: Boolean(d.athlete.story.pairHistory?.[next]?.played) } } : {}) });
  }
  if (asks.lostRun) {
    const need = asks.lostRun, owed = Object.entries(world.rivals).filter(([, m]) => m.run <= -need).sort((a, b) => b[1].last[0] - a[1].last[0]).map(([name]) => name);
    const here = Boolean(setup?.rival && owed.includes(setup.rival)), name = here ? setup!.rival! : owed.find(n => rivalFix(d, n, setup)), fix = name && !here ? rivalFix(d, name, setup) : undefined;
    out.push({ id: 'rival', ok: here, label: name ? [`Rematch: ${name}`, `Реванш: ${name}`] : need === 2 ? ['No pair leads you by two now', 'Сейчас никто не выигрывал у вас дважды подряд'] : ['No open defeat now', 'Сейчас нет неотвеченных поражений'], ...(fix ? { fix } : {}) });
  } else if (asks.freshRival && !asks.stage) {
    const here = Boolean(setup?.rival && !marks.includes(setup.rival)), name = here ? setup!.rival! : reachable(d, world).find(n => !marks.includes(n)), fix = name && !here ? rivalFix(d, name, setup) : undefined;
    out.push({ id: 'rival', ok: here, label: name ? [`A new pair: ${name}`, `Новая пара: ${name}`] : ['A pair not beaten in this run', 'Пара, которой ещё не было в серии'], ...(fix ? { fix } : {}) });
  }
  if (asks.revisit) out.push({ id: 'rival', ok: Boolean(setup?.veteran && !marks.includes(setup.rival ?? '')), label: ['A pair from an earlier club', 'Пара из прежнего клуба'], ...(setup?.veteran ? {} : { fix: { do: 'revisit' } }) });
  if (asks.stage) { const fix = stageFix(d); out.push({ id: 'stage', ok: Boolean(setup?.stage), label: fix || setup?.stage ? ['Title, cup or ranked set', 'Титул, кубок или рейтинг'] : ['Win ordinary sets to open the title', 'Победы в клубе откроют титульный сет'], ...(fix && !setup?.stage ? { fix } : {}) }); }
  if (asks.plan) {
    const want = asks.plan === 'new' ? (setup && !marks.includes(setup.plan) ? setup.plan : PLANS.find(p => !marks.includes(p)) ?? 'balanced') : asks.plan;
    out.push({ id: 'plan', plan: want, ok: setup?.plan === want, label: [`Plan: ${PLAN_NAME[want][0]}`, `План: ${PLAN_NAME[want][1]}`], ...(setup?.plan === want ? {} : { fix: { do: 'plan', plan: want } }) });
  }
  if (asks.side) {
    const want = (['left', 'right'] as const).find(s => !marks.includes(s)) ?? 'left', ok = Boolean(setup?.side && !marks.includes(setup.side));
    out.push({ id: 'side', ok, label: ok && setup!.side !== want || want === 'right' ? ['Right side', 'Сторона: справа'] : ['Left side', 'Сторона: слева'], ...(ok ? {} : { fix: { do: 'side', side: want } }) });
  }
  if (asks.live && setup && !asks.revisit) out.push({ id: 'live', ok: setup.live, label: ['Set on court', 'Сет в Live'], ...(setup.live || d.cleared < 4 ? {} : { fix: { do: 'revisit' } }) });
  return out;
}
/** A lesson that asks for a plan, a side or a partner says nothing before a club title set: there the player chooses freely. It still counts if the
 * player does it. Lessons about big sets stay, and after the last club, where cups are everyday sets, so do all of them. */
export const lessonWaits = (id: LessonId, d: DeltaState, setup: Setup | undefined): boolean =>
  Boolean(setup?.stage && d.cleared < FRONTIERS.length && !ASKS[id].stage && (ASKS[id].plan || ASKS[id].side || ASKS[id].partner));
/** A Styles tour takes every plan once. When the lesson's plan is used up there, the lesson waits for the end of the tour, and the card says so. */
export const tourHoldsLesson = (id: LessonId, d: DeltaState): boolean => {
  const want = ASKS[id].plan, active = d.tour?.active;
  return Boolean(active?.format === 'styles' && want && want !== 'new' && !DELTA_ARENA_EVENTS.some(e => !active.rounds.some(r => r.event === e) && deltaTourAllowedPlans(d.tour!,e,d.archive?.arenaWinTourTestV1===1).includes(want)));
};
/** A lesson that counts sets in a row lost its run in this set. */
export const runLost = (world: WorldBlock, fact: SetFact | undefined): boolean => {
  const active = world.active, lesson = active && lessonById(active.id);
  return Boolean(fact && !fact.won && lesson?.id === 'tide-5' && !active!.marks.length && ASKS[lesson.id].plan === fact.plan);
};
/** The first thing to do from the mentor's card: finish the drill first, otherwise go and set the match up. */
export function lessonStart(needs: readonly Need[]): Readonly<{ kind: 'drill'; axis: PrimaryAxisId } | { kind: 'wait' } | { kind: 'match' }> {
  const drill = needs.find(n => n.id === 'drill' && !n.ok);
  return drill?.fix?.do === 'drill' ? { kind: 'drill', axis: drill.fix.axis } : drill?.wait ? { kind: 'wait' } : { kind: 'match' };
}

/** How the set slipped, counted from its own points. */
export function slipped(path: string | undefined): Pair | undefined {
  if (!path) return undefined;
  const games = pathGames(path), won = games.map(g => g.at(-1) === 'a');
  let ours = 0, theirs = 0, best: readonly [number, number] | undefined, run = 0;
  won.forEach(w => { if (w) ours++; else theirs++; if (ours > 1 && ours > theirs && (!best || ours - theirs >= best[0] - best[1])) best = [ours, theirs]; });
  for (let i = won.length - 1; i >= 0 && !won[i]; i--) run++;
  if (best && run >= 2) return [`You led ${best[0]}:${best[1]}, then lost ${run} games in a row`, `Вы вели ${best[0]}:${best[1]}, затем отдали ${ruCount(run, 'гейм', 'гейма', 'геймов')} подряд`];
  const lost = games.filter((_, i) => !won[i]), close = lost.filter(g => [...g].filter(p => p === 'a').length >= 3).length;
  return close ? [`${close} of ${lost.length} lost games went to the last points`, `Проигранных геймов, где всё решили последние мячи: ${close} из ${lost.length}`] : undefined;
}
/** The attribute whose court fact fell furthest below the athlete's own recent level, with both numbers. Live sets only. */
export function weakestFact(world: WorldBlock, seq: number): Readonly<{ axis: PrimaryAxisId; now: number; usual: number }> | undefined {
  const at = world.form.findIndex(r => r[0] === seq), row: FormRow | undefined = world.form[at], before = world.form.slice(Math.max(0, at - 10), Math.max(0, at));
  if (!row || before.length < 2) return undefined;
  return AXES.flatMap(axis => { const now = formValue([row], axis), usual = formValue(before, axis); return now === undefined || !usual ? [] : [{ axis, now, usual, drop: (usual - now) / usual }]; })
    .filter(x => x.drop >= .05).sort((a, b) => b.drop - a.drop).map(({ axis, now, usual }) => ({ axis, now, usual }))[0];
}
export type Advice = Readonly<{ id: 'plan'; plan: MatchPlan; why: Pair; choice?: MatchChoice } | { id: 'pair'; rival: string; why: Pair; choice: MatchChoice } | { id: 'drill'; axis: PrimaryAxisId; why: Pair }>;
export type LossRead = Readonly<{ facts: readonly Pair[]; advice: readonly Advice[]; lesson?: Readonly<{ lesson: Lesson; note: Pair }> }>;
const STYLE_OF: Readonly<Record<MatchPlan, Style>> = { balanced: 'balanced', [N]: 'attacking', [D]: 'defensive' };
const ANSWER: Readonly<Record<Style, Pair>> = { attacking: ['They rush the net: stay deep and lob', 'Против них ещё не пробовали'], defensive: ['They sit deep: take the net early', 'Против них ещё не пробовали'], balanced: ['They hold the middle: play it even', 'Против них ещё не пробовали'] };
/** The next plan to try against a pair: the one that answers its style first, and never one its style beats. A pair without a known style keeps the usual order. */
export function planToTry(rival: string, used: MatchPlan, tried: Readonly<Partial<Record<MatchPlan, unknown>>> | undefined): { plan: MatchPlan; why: Pair } | undefined {
  const far = Object.hasOwn(LAW_STYLES, rival) ? LAW_STYLES[rival] : undefined, fit = (p: MatchPlan): PlanFit => far ? planFit(STYLE_OF[p], far) : 0;
  const plan = PLANS.filter(p => p !== used && !tried?.[p] && fit(p) >= 0).sort((a, b) => fit(b) - fit(a))[0];
  return plan && { plan, why: far && fit(plan) > 0 ? ANSWER[far] : ['Not tried against them yet', 'Против них ещё не пробовали'] };
}
/** From this many losses in a row to an ordinary pair, another pair of the club is offered beside the rematch. */
export const OTHER_PAIR_RUN = 2;
/** The pair of the same club the player does best against, once one pair has beaten them several times in a row: any win counts for the title set. */
export function otherPair(d: DeltaState, world: WorldBlock | undefined, rival: string | undefined): Extract<Advice, { id: 'pair' }> | undefined {
  const pairs = pairsOf(d, d.cleared).map(p => p.name), runOf = (name: string) => world && Object.hasOwn(world.rivals, name) ? world.rivals[name]!.run : 0;
  if (!rival || !pairs.includes(rival) || runOf(rival) > -OTHER_PAIR_RUN) return undefined;
  const name = pairs.filter(p => p !== rival && runOf(p) > runOf(rival) && selectable(d, { kind: 'ordinary', name: p })).sort((a, b) => runOf(b) - runOf(a))[0];
  return name ? { id: 'pair', rival: name, choice: { kind: 'ordinary', name }, why: ['A win here counts for the title set too', 'Победа здесь тоже засчитывается'] } : undefined;
}
/** Promote the existing club-pair advice only for the ordinary set actually queued on Home.
 * A title, active tournament or partner trial keeps its own existing preparation. */
export function ordinaryHomeRecovery(d: DeltaState, world: WorldBlock|undefined, primary: NextMatch|null|undefined) {
  if (!primary?.live || primary.champion || primary.arenaEvent || primary.call || primary.list !== undefined ||
      primary.ordinaryName !== primary.rivalName || d.draft || d.tour?.active || d.trialPartner ||
      d.cleared >= FRONTIERS.length || canPlayChampion(d)) return;
  const pair=otherPair(d,world,primary.rivalName);
  if (!pair) return;
  const intent=matchIntent(d,pair.choice);
  return intent?.live && !intent.champion && intent.ordinaryName===pair.rival ? pair : undefined;
}
/** A lost set, read from its own record: up to two facts, up to two things to change, and where the chosen lesson stands. */
export function readLoss(d: DeltaState, world: WorldBlock, fact: SetFact, direction: readonly PrimaryAxisId[] = []): LossRead | undefined {
  if (fact.won || world.seq !== fact.seq) return undefined;
  const facts: Pair[] = [], advice: Advice[] = [], known = fact.key ?? fact.rival, memory = Object.hasOwn(world.rivals, known) ? world.rivals[known] : undefined;
  const slip = slipped(world.path?.[0] === fact.seq ? world.path[1] : undefined), weak = weakestFact(world, fact.seq);
  if (slip) facts.push(slip);
  if (weak) { const now = factText(weak.axis, weak.now), was = factText(weak.axis, weak.usual); facts.push([`${cap(now[0])} (your usual: ${number(was[0])})`, `${cap(now[1])} (обычно ${number(was[1])})`]); }
  // Another plan: the one that worked, or the one this pair has not seen after two losses on the same one.
  const best = bestPlan(memory), used = fact.plan, [, lost = 0] = used ? memory?.plans[used] ?? [] : [], untried = used && lost >= 2 ? planToTry(fact.rival, used, memory?.plans) : undefined;
  const title: MatchChoice = { kind: 'title' }, ordinary: MatchChoice = { kind: 'ordinary', name: fact.rival };
  const choice: MatchChoice | undefined = fact.call ? isGuestId(fact.call.id) ? undefined : { kind: 'call' } : selectable(d, ordinary) ? ordinary : fact.champion && !fact.event && selectable(d, title) && matchIntent(d, title)?.rivalName === fact.rival ? title : undefined;
  if (best && best.plan !== used) advice.push({ id: 'plan', plan: best.plan, why: [`${best.won}–${best.lost} against them on this plan`, `С этим планом против них ${best.won}–${best.lost}`], ...(choice ? { choice } : {}) });
  else if (untried) advice.push({ id: 'plan', ...untried, ...(choice ? { choice } : {}) });
  // A drill for the fact that fell, else for the attribute where the pair is ahead; the chosen direction wins a tie.
  const canTrain = (axis: PrimaryAxisId) => d.livingV1 ? livingLevel(d, axis) < LIVING_CAP : d.athlete.axes[axis] < 30;
  if (!d.development?.home && !d.training && !d.development?.coach) {
    const gap = rivalGap(d, fact.rival), own = AXES.find(a => direction.includes(a) && canTrain(a) && gap && gap.theirs - gap.yours <= 1);
    const axis = (weak?.axis && canTrain(weak.axis) ? weak.axis : undefined) ?? own ?? (gap?.axis && canTrain(gap.axis) ? gap.axis : undefined);
    if (axis && canTrain(axis)) advice.push({ id: 'drill', axis, why: weak?.axis === axis ? ['Training suggestion · This is what fell in the set', 'Именно это просело в сете'] : axis === own ? ['Training suggestion · Your chosen direction', 'Ваше направление'] : ['Optional training · Base stats, not why you lost', 'Они тренировали это больше'] });
  }
  const other = otherPair(d, world, fact.champion || fact.event ? undefined : fact.rival);
  if (other) advice.push(other);
  const active = world.active && lessonById(world.active.id);
  const kept = world.active?.marks.length ?? 0;
  const note: Pair | undefined = !active ? undefined : RUNS.includes(active.id) ? ['The run starts again from the next win', 'Серия начнётся заново со следующей победы'] : kept ? [`Lesson continues: ${kept} of ${active.need} stays counted`, `Урок продолжается: зачтено ${kept} из ${active.need}`]
    : ['Lesson still open: it needs a win. Nothing is lost.', 'Урок открыт: для него нужна победа. Ничего не потеряно.'];
  return facts.length || advice.length || note ? { facts, advice, ...(active && note ? { lesson: { lesson: active, note } } : {}) } : undefined;
}
/** Continue the same optional Result counter suggestion on Home and Matchday.
 * Only a settled, repeated loss to the current eligible title pair qualifies. */
export function titlePlanContinuity(d: DeltaState, world: WorldBlock | undefined, fact: SetFact | undefined, target: NextMatch | null | undefined, selected: MatchPlan) {
  if (!world || !fact?.live || fact.won || !fact.champion || fact.ranked || fact.veteran || fact.event || fact.call ||
      d.draft || d.tour?.active || d.trialPartner || d.sportResearch || d.cleared >= FRONTIERS.length ||
      fact.seq !== d.matchSeq || world.seq !== fact.seq || !target?.live || !target.champion || target.arenaEvent || target.call ||
      target.rivalName !== fact.rival || FRONTIERS[d.cleared]?.champion.name !== fact.rival) return;
  const memory = Object.hasOwn(world.rivals, fact.key ?? fact.rival) ? world.rivals[fact.key ?? fact.rival] : undefined;
  if (!memory || memory.run > -2 || memory.last[0] !== fact.seq || memory.last[1] !== 0 ||
      memory.last[2] !== fact.gamesFor || memory.last[3] !== fact.gamesAgainst) return;
  const advice = readLoss(d, world, fact)?.advice.find((a): a is Extract<Advice,{id:'plan'}> => a.id === 'plan');
  return advice?.choice?.kind === 'title' && advice.plan !== selected ? advice : undefined;
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const number = (x: string) => x.match(/\d+(%| km\/h| км\/ч)?/)?.[0] ?? x;
