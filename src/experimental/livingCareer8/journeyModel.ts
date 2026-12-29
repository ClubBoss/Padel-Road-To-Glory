import { pairsOf } from '../liveSettlement/threePairRoster';
import { careerWorldPage } from '../careerWorld/flag';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { recordedSets, type SetRecord } from '../livingWorld7/worldModel';
import { cleanSweep } from '../livingWorld7/seasonModel';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, DELTA_ARENA_EVENTS, type DeltaState } from '../w19/deltaEngine';
import { ARENA_NAMES, livingArenaAvailable, matchIntent, rematchSelection, titleProgress, venueName, type MatchChoice } from '../waveX2/waveX2Model';
import { careerMilestones, PAIR_WIN_RUNGS, PARTNER_SET_RUNGS, winsWord } from './lifeModel';

/**
 * Long-term journey (career8, dedicated Closed Alpha only): the same athlete's career read as
 * stages with a few reachable goals each. Read only. Goals come from systems the game already
 * has (title gate, recorded head-to-heads, partner duo ranks, Arena cups, settled-set counts);
 * they add no reward, currency, XP or eligibility. An action is offered only when the existing
 * match intent already reports that exact set as live, so no competition gate is bypassed.
 */
type Tr = (en: string, ru: string) => string;
const tr = (ru: boolean): Tr => (en, r) => ru ? r : en;

export type StageId = 'opening' | 'rising' | 'contender' | 'champion' | 'legend';
export interface CareerStage { id: StageId; label: string; line: string; step: number; steps: number }

const cupsWon = (state: DeltaState) => DELTA_ARENA_EVENTS.filter(event => state.arenaMedals?.includes(event)).length;
const valid = (state: DeltaState) => Number.isInteger(state.cleared) && state.cleared >= 0 && state.cleared <= FRONTIERS.length &&
  Number.isSafeInteger(state.wins) && state.wins >= 0 && Number.isSafeInteger(state.matchSeq) && state.matchSeq >= 0;

/** Where this career stands, named from earned titles and cups only. */
export function careerStage(state: DeltaState, ru: boolean): CareerStage | undefined {
  if (!valid(state)) return undefined;
  const t = tr(ru);
  const n = FRONTIERS.length;
  const venue = state.cleared < n ? venueName(FRONTIERS[state.cleared]!.name, ru) : '';
  if (state.cleared === n) {
    const cups = cupsWon(state);
    return cups >= DELTA_ARENA_EVENTS.length
      ? { id: 'legend', step: 5, steps: 5, label: t('Legend era', 'Эпоха легенды'),
        line: t('Every club title and every Arena cup. The record keeps growing.', 'Все клубные титулы и все кубки Арены. Летопись продолжается.') }
      : { id: 'champion', step: 4, steps: 5, label: t('Champion era', 'Эпоха чемпиона'),
        line: t(`All ${n} club titles won. The Arena and your rivals remain.`, `Все ${n} клубных титула взяты. Впереди Арена и соперники.`) };
  }
  if (state.cleared === n - 1) return { id: 'contender', step: 3, steps: 5, label: t('Crown contender', 'Претендент на корону'),
    line: t(`${venue}: one title from the Crown.`, `${venue}: один титул до короны.`) };
  if (state.cleared > 0) return { id: 'rising', step: 2, steps: 5, label: t('Rising on the circuit', 'Подъём по кругу'),
    line: t(`${venue} · club titles ${state.cleared}/${n}.`, `${venue} · клубных титулов ${state.cleared}/${n}.`) };
  return { id: 'opening', step: 1, steps: 5, label: t('Early career', 'Начало карьеры'),
    line: state.wins > 0 ? t(`${venue}: you have earned a place. Now the title.`, `${venue}: место в клубе заработано. Дальше титул.`)
      : t(`${venue}: earn your place with a first win.`, `${venue}: заработайте место первой победой.`) };
}

export type GoalKind = 'title' | 'rival' | 'partner' | 'cup' | 'ladder';
export interface JourneyGoal {
  kind: GoalKind;
  title: string;
  detail: string;
  /** Steps still needed; used only to order goals by how close they are. */
  remaining: number;
  progress?: { value: number; max: number };
  /** Present only when the existing match intent reports this exact set as live. */
  pick?: MatchChoice;
  /** A title set that also answers a champion pair who beat you before. */
  rematch?: boolean;
}

const livePick = (state: DeltaState, pick: MatchChoice) =>
  !state.draft && !state.tour?.active && matchIntent(state, pick)?.live === true ? pick : undefined;

/** Before the Crown: a live club set. After it: the existing after-Crown rematch route for a Crown-club pair. */
const openPick = (state: DeltaState, name: string): MatchChoice | undefined => {
  const pick: MatchChoice = { kind: 'ordinary', name };
  if (state.cleared < FRONTIERS.length) return livePick(state, pick);
  return !state.draft && !state.tour?.active && matchIntent(state, pick) && rematchSelection(state, { rival: name }, true) ? pick : undefined;
};

function titleGoal(state: DeltaState, t: Tr, ru: boolean): JourneyGoal | undefined {
  if (state.cleared >= FRONTIERS.length) return undefined;
  const venue = venueName(FRONTIERS[state.cleared]!.name, ru);
  const p = titleProgress(state);
  if (p.ready && canPlayChampion(state)) {
    const champion = FRONTIERS[state.cleared]!.champion.name;
    const r = recordedSets(state, champion);
    if (r && r.lost > r.won) return { kind: 'title', remaining: 0, rematch: true,
      title: t(`Answer ${champion} in the title set`, `Ответить ${champion} в титульном сете`),
      detail: t(`They lead ${r.lost}–${r.won} · open now`, `Они ведут ${r.lost}–${r.won} · открыт сейчас`),
      pick: livePick(state, { kind: 'title' }) };
    return { kind: 'title', remaining: 0,
      title: t(`${venue} title set`, `Титульный сет: ${venue}`), detail: t('Open now', 'Открыт сейчас'),
      pick: livePick(state, { kind: 'title' }) };
  }
  // Any club win counts, so Play already serves this goal; the rival goal carries the one specific action.
  return { kind: 'title', remaining: p.needed - p.wins, progress: { value: p.wins, max: p.needed },
    title: t(`Open the ${venue} title set`, `Открыть титульный сет: ${venue}`),
    detail: t(`Club wins ${p.wins}/${p.needed}`, `Побед в клубе ${p.wins}/${p.needed}`) };
}

export type RivalAngle = 'answer' | 'decider' | 'first' | 'defend' | 'rung';
export interface FeaturedRival { name: string; angle: RivalAngle; record?: SetRecord; target?: number; pick: MatchChoice }

/**
 * The one rematch that means most right now, among pairs the current club already offers as a
 * live set: a pair that has your number, then a level rivalry, then a first meeting, then a lead
 * to defend. After the Crown, the nearest recorded-wins rung against a Crown-club pair.
 */
export function featuredRival(state: DeltaState): FeaturedRival | undefined {
  if (!valid(state) || state.draft || state.tour?.active) return undefined;
  const club = FRONTIERS[Math.min(state.cleared, FRONTIERS.length - 1)]!;
  const rows = (state.cleared < FRONTIERS.length ? pairsOf(state, state.cleared) : club.ordinaryRivals).flatMap(p => {
    const pick = openPick(state, p.name);
    return pick ? [{ name: p.name, record: recordedSets(state, p.name), pick }] : [];
  });
  if (!rows.length) return undefined;
  if (state.cleared === FRONTIERS.length) {
    const rung = rows.map(r => ({ ...r, target: PAIR_WIN_RUNGS.find(x => x > (r.record?.won ?? 0)) }))
      .filter(r => r.target !== undefined)
      .sort((a, b) => (a.target! - (a.record?.won ?? 0)) - (b.target! - (b.record?.won ?? 0)) || (b.record?.lost ?? 0) - (a.record?.lost ?? 0))[0];
    return rung ? { name: rung.name, angle: 'rung', record: rung.record, target: rung.target, pick: rung.pick } : undefined;
  }
  const behind = rows.filter(r => r.record && r.record.lost > r.record.won)
    .sort((a, b) => (b.record!.lost - b.record!.won) - (a.record!.lost - a.record!.won))[0];
  if (behind) return { name: behind.name, angle: 'answer', record: behind.record, pick: behind.pick };
  const level = rows.find(r => r.record && r.record.played > 1 && r.record.won === r.record.lost);
  if (level) return { name: level.name, angle: 'decider', record: level.record, pick: level.pick };
  const unmet = rows.find(r => !r.record);
  if (unmet) return { name: unmet.name, angle: 'first', pick: unmet.pick };
  const lead = rows.filter(r => r.record).sort((a, b) => (a.record!.won - a.record!.lost) - (b.record!.won - b.record!.lost))[0];
  return lead ? { name: lead.name, angle: 'defend', record: lead.record, pick: lead.pick } : undefined;
}

function rivalGoal(state: DeltaState, t: Tr): JourneyGoal | undefined {
  const f = featuredRival(state);
  if (!f) return undefined;
  const r = f.record;
  switch (f.angle) {
    case 'answer': return { kind: 'rival', pick: f.pick, remaining: r!.lost - r!.won,
      title: t(`Answer ${f.name}`, `Ответить ${f.name}`), detail: t(`They lead ${r!.lost}–${r!.won}`, `Они ведут ${r!.lost}–${r!.won}`) };
    case 'decider': return { kind: 'rival', pick: f.pick, remaining: 1,
      title: t(`Break the tie with ${f.name}`, `Разорвать ничью с ${f.name}`), detail: t(`Level at ${r!.won}–${r!.lost}`, `Счёт равный: ${r!.won}–${r!.lost}`) };
    case 'first': return { kind: 'rival', pick: f.pick, remaining: 1,
      title: t(`Meet ${f.name}`, `Матч с парой ${f.name}`), detail: t('No recorded sets yet', 'Пока нет учтённых сетов') };
    case 'defend': return { kind: 'rival', pick: f.pick, remaining: 1,
      title: t(`Defend your lead over ${f.name}`, `Удержать преимущество над ${f.name}`), detail: t(`You lead ${r!.won}–${r!.lost}`, `Вы ведёте ${r!.won}–${r!.lost}`) };
    case 'rung': {
      const won = r?.won ?? 0;
      return { kind: 'rival', pick: f.pick, remaining: f.target! - won, progress: { value: won, max: f.target! },
        title: t(`${f.target} ${winsWord(f.target!, false)} over ${f.name}`, `${f.target} ${winsWord(f.target!, true)} над ${f.name}`),
        detail: r ? t(`Recorded ${r.won}–${r.lost}`, `Учтено ${r.won}–${r.lost}`) : t('No recorded sets yet', 'Пока нет учтённых сетов') };
    }
  }
}


const ROLE: Record<string, [string, string]> = {
  power_attacker: ['Power attacker', 'Атакующий'],
  mobile_defender: ['Mobile defender', 'Подвижный защитник'],
  technical_controller: ['Technical controller', 'Техничный контролёр'],
};
const DUO_RANK: ReadonlyArray<[string, string]> = [
  ['New duo', 'Новая пара'], ['Synced pair', 'Сыгранная пара'], ['Trusted duo', 'Надёжная пара'],
  ['Circuit tandem', 'Тандем круга'], ['Championship pair', 'Чемпионская пара'],
];

export interface PartnerIdentity {
  id: string; name: string; nickname?: string; role?: string;
  rank: number; rankLabel: string; played: number; wins: number;
  next?: { label: string; played: number; wins: number; chemistry: number; needPlayed: number; needWins: number; needChemistry: number };
}

/** The selected partner as a teammate: who they are, the duo rank you built and the next rank. */
const NICKNAME_RU: Readonly<Record<string, string>> = { Hammer: 'Молот', 'The Wall': 'Стена', Maestro: 'Маэстро' };
export function partnerIdentity(state: DeltaState, ru: boolean): PartnerIdentity | undefined {
  const id = state.athlete?.selectedPartnerId;
  const partner = id ? PARTNERS_CATALOG[id] : undefined;
  if (!id || !partner) return undefined;
  const g = getPartnerGrowth(state.athlete, id);
  const pick = (pair: readonly [string, string]) => ru ? pair[1] : pair[0];
  return {
    id, name: partner.name, nickname: ru && careerWorldPage() ? NICKNAME_RU[partner.nickname ?? ''] ?? partner.nickname : partner.nickname, role: ROLE[partner.archetype] && pick(ROLE[partner.archetype]!),
    rank: g.rank, rankLabel: pick(DUO_RANK[g.rank]!), played: g.played, wins: g.wins,
    next: g.nextMilestone ? { label: pick(DUO_RANK[g.rank + 1]!), played: g.played, wins: g.wins, chemistry: g.chemistry,
      needPlayed: g.nextMilestone.played, needWins: g.nextMilestone.wins, needChemistry: g.nextMilestone.chemistry } : undefined,
  };
}

/** The meter follows whichever requirement is furthest from done, so a full bar never hides the real blocker. */
const furthest = (parts: Array<[number, number]>) => {
  const [value, max] = parts.filter(([, m]) => m > 0).sort((a, b) => a[0] / a[1] - b[0] / b[1])[0] ?? [1, 1];
  return { value: Math.min(value, max), max };
};

function partnerGoal(state: DeltaState, t: Tr, ru: boolean): JourneyGoal | undefined {
  const p = partnerIdentity(state, ru);
  if (!p) return undefined;
  if (p.next) {
    const sets = Math.max(0, p.next.needPlayed - p.played);
    const wins = Math.max(0, p.next.needWins - p.wins);
    const parts = [t(`sets together ${Math.min(p.played, p.next.needPlayed)}/${p.next.needPlayed}`, `сетов вместе ${Math.min(p.played, p.next.needPlayed)}/${p.next.needPlayed}`)];
    if (p.next.needWins > 0) parts.push(t(`wins ${Math.min(p.wins, p.next.needWins)}/${p.next.needWins}`, `побед ${Math.min(p.wins, p.next.needWins)}/${p.next.needWins}`));
    parts.push(t(`chemistry ${Math.min(p.next.chemistry, p.next.needChemistry)}/${p.next.needChemistry}`, `сыгранность ${Math.min(p.next.chemistry, p.next.needChemistry)}/${p.next.needChemistry}`));
    const chem = Math.max(0, Math.ceil((p.next.needChemistry - p.next.chemistry) / 2));
    return { kind: 'partner', remaining: Math.max(sets, wins, chem, 1),
      title: t(`${p.next.label} with ${p.name}`, `${p.next.label} с ${p.name}`), detail: parts.join(' · '),
      progress: furthest([[p.played, p.next.needPlayed], [p.wins, p.next.needWins], [p.next.chemistry, p.next.needChemistry]]) };
  }
  const target = PARTNER_SET_RUNGS.find(r => r > p.played);
  return target ? { kind: 'partner', remaining: target - p.played, progress: { value: p.played, max: target },
    title: t(`${target} sets with ${p.name}`, `${target} сетов с ${p.name}`), detail: t(`${p.rankLabel} · together ${p.played}`, `${p.rankLabel} · вместе ${p.played}`) } : undefined;
}

function cupGoal(state: DeltaState, t: Tr, ru: boolean): JourneyGoal | undefined {
  if (state.cleared !== FRONTIERS.length || !livingArenaAvailable(state)) return undefined;
  const names = ARENA_NAMES[ru ? 'ru' : 'en'];
  const won = cupsWon(state);
  const open = DELTA_ARENA_EVENTS.find(e => !state.arenaMedals?.includes(e));
  if (open) return { kind: 'cup', remaining: 1, progress: { value: won, max: DELTA_ARENA_EVENTS.length },
    title: t(`Win the ${names[open]}`, `Взять ${names[open]}`), detail: t(`Arena cups ${won}/${DELTA_ARENA_EVENTS.length}`, `Кубки Арены ${won}/${DELTA_ARENA_EVENTS.length}`) };
  const mastered = state.arenaMastery?.length ?? 0;
  const objective = DELTA_ARENA_EVENTS.find(e => !state.arenaMastery?.includes(e));
  return objective ? { kind: 'cup', remaining: 1, progress: { value: mastered, max: DELTA_ARENA_EVENTS.length },
    title: t(`Cup objective: ${names[objective]}`, `Цель кубка: ${names[objective]}`), detail: t(`Objectives ${mastered}/${DELTA_ARENA_EVENTS.length}`, `Целей ${mastered}/${DELTA_ARENA_EVENTS.length}`) } : undefined;
}

function ladderGoal(state: DeltaState, ru: boolean): JourneyGoal | undefined {
  const m = careerMilestones(state, ru).filter(x => x.target).sort((a, b) => (a.target! - a.value) - (b.target! - b.value))[0];
  return m ? { kind: 'ladder', remaining: m.target! - m.value, progress: { value: m.value, max: m.target! },
    title: ru ? `${m.title}: ${m.target}` : `${m.title}: ${m.target}`, detail: `${m.value}/${m.target}` } : undefined;
}

/**
 * Up to three goals within reach at this stage, nearest first. Before the Crown the title gate
 * leads; after it, rivalry rungs and cups. Distant counters appear only when nothing closer exists.
 */
export function journeyGoals(state: DeltaState, ru: boolean, limit = 3): JourneyGoal[] {
  if (!valid(state) || state.draft || state.tour?.active) return [];
  const t = tr(ru);
  const goals = [titleGoal(state, t, ru), rivalGoal(state, t), partnerGoal(state, t, ru), cupGoal(state, t, ru)]
    .filter((g): g is JourneyGoal => Boolean(g));
  if (goals.length < limit) { const ladder = ladderGoal(state, ru); if (ladder) goals.push(ladder); }
  const order: GoalKind[] = ['title', 'rival', 'cup', 'partner', 'ladder'];
  return goals.sort((a, b) => a.remaining - b.remaining || order.indexOf(a.kind) - order.indexOf(b.kind)).slice(0, limit);
}

export interface CareerRecords { beaten: number; met: number; total: number; sweeps: number; longest?: { name: string; played: number } }

/** Personal records from recorded sets across every club the career has reached. */
export function careerRecords(state: DeltaState): CareerRecords | undefined {
  if (!valid(state)) return undefined;
  const reached = FRONTIERS.slice(0, Math.min(FRONTIERS.length, state.cleared + 1));
  let beaten = 0; let met = 0; let total = 0; let longest: CareerRecords['longest'];
  for (const club of reached) for (const p of [...pairsOf(state, club.index), club.champion]) {
    total += 1;
    const r = recordedSets(state, p.name);
    if (!r) continue;
    met += 1;
    if (r.won > 0) beaten += 1;
    if (!longest || r.played > longest.played) longest = { name: p.name, played: r.played };
  }
  const sweeps = reached.filter((_, index) => cleanSweep(state, index)).length;
  return { beaten, met, total, sweeps, longest: longest && longest.played > 1 ? longest : undefined };
}

export interface Payoff { kind: 'title-answer' | 'crown' | 'title-reopen'; text: string }

/**
 * Setup and payoff around title sets, from the saved head-to-head only. A title won after earlier
 * title-set defeats names them; the Crown title names the whole road; a lost title set says how
 * the existing gate reopens it. Never claims more than the record holds.
 */
export function titlePayoff(state: DeltaState, rival: string, won: boolean, titleWon: boolean, ru: boolean): Payoff | undefined {
  if (!valid(state)) return undefined;
  const t = tr(ru);
  const r = recordedSets(state, rival);
  if (won && titleWon) {
    if (state.cleared === FRONTIERS.length) return { kind: 'crown', text: t(
      `${FRONTIERS.length} club titles in ${state.matchSeq} settled sets. The same athlete carries on.`,
      `${FRONTIERS.length} клубных титула за ${state.matchSeq} сыгранных сетов. Тот же спортсмен идёт дальше.`) };
    if (r && r.lost > 0) return { kind: 'title-answer', text: t(
      `${rival} won ${r.lost} title ${r.lost === 1 ? 'set' : 'sets'} before this one. This answer is yours.`,
      `До этого ${rival} взяли титульных сетов: ${r.lost}. Этот ответ за вами.`) };
    return undefined;
  }
  if (won || state.cleared >= FRONTIERS.length || FRONTIERS[state.cleared]!.champion.name !== rival) return undefined;
  const p = titleProgress(state);
  // While the title set stays open, the Result's next-goal line and Rematch already say so.
  if (p.ready) return undefined;
  return { kind: 'title-reopen', text: t(`The title is not decided. Club wins reopen the title set: ${p.wins}/${p.needed}.`,
    `Титул не решён. Победы в клубе снова откроют титульный сет: ${p.wins}/${p.needed}.`) };
}
