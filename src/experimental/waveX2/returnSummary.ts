import { arenaWinTourTestRoute } from '../careerWorld/arenaWinTourTest';
import { ratingTest, roadTest } from '../careerWorld/ratingTest';
import { alphaTest, worldRatingProfile } from '../careerWorld/alphaTest';
import { returnStreakTest } from '../careerWorld/returnStreak';
import { formatCashCents } from '../../core/economy/ledger';
import { AXES } from '../v10c/development';
import { ATHLETE_RANKS, PARTNER_RANK_NAMES, partnerFirstName } from './careerLegacy';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { athleteLevel, earnedSp, permanentRank, type RpgState } from '../../lib/legacies/progression';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { careerMilestones } from './careerMilestones';
import { peakMastery } from '../peakMastery/peakMastery';

/** Milestone titles by id, for the return line. */
export const milestoneTitles = (state: DeltaState, rpg: RpgState | undefined, inc: IncState | undefined) =>
  new Map(careerMilestones(state, rpg, inc).map(m => [m.id, m.title] as const));

/**
 * Presentation memory only: what the player last saw of this career, kept in this browser. It never feeds
 * settlement, rewards or saves; a missing or unreadable snapshot simply shows no summary.
 */
export type ReturnSnapshot = Readonly<{
  v: 1; at: number; id: string;
  sets: number; wins: number; cleared: number; medals: number;
  xp: number; level: number; points: number;
  axes: readonly number[]; ranks: readonly number[];
  fans: number; owned: number; home: number;
  /** Selected partner and their growth rank (0–4). Optional: older snapshots simply show no partner line. */
  partner?: string; partnerRank?: number;
  /** Earned career milestone ids. Optional: older snapshots simply show no milestone line. */
  milestones?: readonly string[];
  /** RPG3 only: comparable, monotone earned ranks and constructed wings. Presentation memory only. */
  peakProgress?: { tiers: readonly number[]; wings: number };
  /** Career World TEST only: the home bank and the finished home drills when the career was last seen. */
  bank?: number; drills?: number;
  /** Last observed active exercise, presentation cache only; absent in older observations. */
  training?: string;
}>;

const RANK_AXES = ['power', 'agility', 'control', 'endurance'] as const;
export const RETURN_AWAY_MS = 15 * 60_000;
export type ReturnSlot = 'seen' | 'session';
/** 'seen' follows every saved change; 'session' is the career as it stood when the current session began. */
export const returnSnapshotKey = (id: string, slot: ReturnSlot = 'seen',lawTest=arenaWinTourTestRoute(),rated=ratingTest(),road=roadTest(),alpha=alphaTest(),world=worldRatingProfile()) => `padel:return-summary-v1:${alpha?(world==='comparable-fair'?'world-comparable-rating-test-v4:':world==='comparable-explicit'?'world-comparable-rating-test-v3:':world==='comparable-smooth'?'world-comparable-rating-test-v2:':world==='comparable'?'world-comparable-rating-test:':world?'world-rating-test:':'unified-alpha-test:'):lawTest?'arena-win-tour-test:':road?'pre-crown-test:':rated?'rating-test:':returnStreakTest()?'return-test:':''}${slot}:${id}`;

export function returnSnapshot(id: string, at: number, state: DeltaState, rpg: RpgState | undefined, inc: IncState | undefined): ReturnSnapshot {
  const peak = peakMastery(state, inc);
  return { v: 1, at, id, sets: state.matchSeq, wins: state.wins, cleared: state.cleared, medals: state.arenaMedals?.length ?? 0,
    xp: rpg?.xp ?? 0, level: rpg ? athleteLevel(rpg) : 0, points: rpg ? earnedSp(rpg) : 0,
    axes: AXES.map(axis => state.athlete.axes[axis]), ranks: rpg ? RANK_AXES.map(axis => permanentRank(rpg, axis)) : [],
    fans: inc?.fans ?? 0, owned: new Set(state.archive?.owned ?? []).size, home: inc?.tier ?? 0,
    ...(PARTNERS_CATALOG[state.athlete.selectedPartnerId]
      ? { partner: state.athlete.selectedPartnerId, partnerRank: getPartnerGrowth(state.athlete, state.athlete.selectedPartnerId).rank } : {}),
    milestones: careerMilestones(state, rpg, inc).map(m => m.id),
    ...(state.livingV1?.now ? {training:state.livingV1.now.drill} : {}),
    ...(inc?.world ? { bank: inc.bankCents, drills: Object.values(inc.world.drills).reduce((a, b) => a + b, 0) } : {}),
    ...(peak ? {peakProgress:{tiers:peak.axes.map(a=>a.tier),wings:inc?.legacyWings ?? 0}} : {}) };
}

export function readReturnSnapshot(store: Pick<Storage, 'getItem'> | undefined, id: string, slot: ReturnSlot = 'seen'): ReturnSnapshot | undefined {
  try {
    const raw = store?.getItem(returnSnapshotKey(id, slot));
    const x = raw ? JSON.parse(raw) as ReturnSnapshot : undefined;
    const n = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
    return x && x.v === 1 && x.id === id && n(x.at) && n(x.sets) && n(x.wins) && n(x.cleared) && n(x.medals) && n(x.xp) &&
      n(x.level) && n(x.points) && n(x.fans) && n(x.owned) && n(x.home) && Array.isArray(x.axes) && x.axes.every(n) &&
      Array.isArray(x.ranks) && x.ranks.every(n) &&
      (x.training === undefined || typeof x.training === 'string') && (x.bank === undefined || n(x.bank)) && (x.drills === undefined || n(x.drills)) &&
      (x.partner === undefined || typeof x.partner === 'string') &&
      (x.peakProgress === undefined || (x.peakProgress && Array.isArray(x.peakProgress.tiers) && x.peakProgress.tiers.length === AXES.length &&
      x.peakProgress.tiers.every(v=>n(v)&&v<=10) && n(x.peakProgress.wings) && x.peakProgress.wings<=2)) &&
      (x.milestones === undefined || (Array.isArray(x.milestones) && x.milestones.every(m => typeof m === 'string'))) && (x.partnerRank === undefined || (n(x.partnerRank) && x.partnerRank <= 4)) ? x : undefined;
  } catch { return undefined; }
}

export function writeReturnSnapshot(store: Pick<Storage, 'setItem'> | undefined, snap: ReturnSnapshot, slot: ReturnSlot = 'seen') {
  try { store?.setItem(returnSnapshotKey(snap.id, slot), JSON.stringify(snap)); } catch { /* presentation only */ }
}

export type ReturnLine = Readonly<{ id: string; en: string; ru: string; /** The figure alone, for a tile. */ value?: string }>;
const AXIS_NAME = { power: ['Power', 'Сила'], agility: ['Agility', 'Ловкость'], control: ['Control', 'Контроль'], endurance: ['Endurance', 'Выносливость'] } as const;

/** Truthful differences between an earlier snapshot and the saved career now, biggest milestones first. */
export function returnLines(prev: ReturnSnapshot, now: ReturnSnapshot, titles?: ReadonlyMap<string, readonly [string, string]>): ReturnLine[] {
  const lines: ReturnLine[] = [];
  // A milestone earned since then leads: it is the career moment, the counters below are its detail.
  if (prev.milestones && now.milestones && titles) {
    const before = new Set(prev.milestones);
    // Only stable earned facts qualify. A current ranking, partnership
    // rank or lead may change and reappear; legacy lead/crack IDs were not
    // chronological evidence. Old snapshots never tracked rival-win IDs, so
    // don't report retroactive novelty on their first return.
    const comparableRivals = prev.wins === 0 || prev.milestones.some(id => id.startsWith('rival-win-'));
    const newlyEarned = (id: string) => {
      if(id.startsWith('rival-win-')) return comparableRivals && now.wins > prev.wins;
      const peak = /^peak-(power|agility|control)-(\d+)$/.exec(id);
      const wing = /^legacy-wing-([12])$/.exec(id);
      const collection = /^(basic-[1-4]|series-[1-4]-(common|rare|epic|legendary))$/.test(id);
      if(collection) return Boolean(prev.peakProgress && now.peakProgress && now.owned>prev.owned);
      // Only compare snapshots that actually tracked RPG3 progression; older
      // snapshots cannot establish novelty. Current specialty is not permanent.
      if(peak || wing) {
        if(!prev.peakProgress || !now.peakProgress) return false;
        if(wing) return Number(wing[1])>prev.peakProgress.wings && Number(wing[1])<=now.peakProgress.wings;
        const axis=AXES.indexOf(peak![1] as typeof AXES[number]), tier=Number(peak![2]);
        return tier>prev.peakProgress.tiers[axis]! && tier===now.peakProgress.tiers[axis];
      }
      return /^(title-|sweep-|medal-|mastery-|tour-|elite-|gear-)/.test(id) ||
        ['first-win','crown','defence','legend'].includes(id);
    };
    const fresh = now.milestones.filter(id => !before.has(id) && titles.has(id) && newlyEarned(id));
    if (fresh.length) {
      const named = fresh.slice(0, 2).map(id => titles.get(id)!);
      const more = fresh.length - named.length;
      lines.push({ id: 'milestones', en: `New milestone: ${named.map(x => x[0]).join(' · ')}${more ? ` · +${more} more` : ''}`,
        ru: `Новая веха: ${named.map(x => x[1]).join(' · ')}${more ? ` · ещё ${more}` : ''}` });
    }
  }
  const sets = now.sets - prev.sets, wins = now.wins - prev.wins;
  if (now.cleared > prev.cleared) lines.push({ id: 'titles', en: `+${now.cleared - prev.cleared} club title${now.cleared - prev.cleared === 1 ? '' : 's'}`,
    ru: `+${now.cleared - prev.cleared} титул клуба` });
  if (now.medals > prev.medals) lines.push({ id: 'medals', en: `+${now.medals - prev.medals} Arena medal${now.medals - prev.medals === 1 ? '' : 's'}`, ru: `+${now.medals - prev.medals} медаль Арены` });
  if (sets > 0 && wins >= 0 && wins <= sets) lines.push({ id: 'sets', en: `${sets} set${sets === 1 ? '' : 's'} played, ${wins} won`, ru: `Сыграно сетов: ${sets}, побед: ${wins}` });
  const rankOf = (level: number) => [...ATHLETE_RANKS].reverse().find(rank => rank.level <= level);
  const newRank = rankOf(now.level);
  if (now.level > prev.level && now.xp > prev.xp && newRank && newRank !== rankOf(prev.level))
    lines.push({ id: 'rank', en: `Athlete rank now: ${newRank.name[0]}`, ru: `Текущий ранг атлета: ${newRank.name[1]}` });
  if (now.level > prev.level) lines.push({ id: 'level', en: `Athlete level ${prev.level} → ${now.level}`, ru: `Уровень атлета ${prev.level} → ${now.level}` });
  if (now.points > prev.points) lines.push({ id: 'points', en: `+${now.points - prev.points} skill point${now.points - prev.points === 1 ? '' : 's'}`, ru: `+${now.points - prev.points} очко развития` });
  AXES.forEach((axis, i) => {
    const a = prev.axes[i], b = now.axes[i];
    if (a !== undefined && b !== undefined && b > a) lines.push({ id: `axis-${axis}`, en: `${AXIS_NAME[axis][0]} ${a} → ${b} from training`, ru: `${AXIS_NAME[axis][1]} ${a} → ${b} после тренировки` });
  });
  RANK_AXES.forEach((axis, i) => {
    const a = prev.ranks[i], b = now.ranks[i];
    if (a !== undefined && b !== undefined && b > a) lines.push({ id: `rank-${axis}`, en: `${AXIS_NAME[axis][0]} rank ${a} → ${b}`, ru: `${AXIS_NAME[axis][1]}: ранг ${a} → ${b}` });
  });
  if (now.owned > prev.owned) lines.push({ id: 'items', en: `+${now.owned - prev.owned} new item${now.owned - prev.owned === 1 ? '' : 's'} in the collection`, ru: `Новых вещей в коллекции: ${now.owned - prev.owned}` });
  if (now.fans > prev.fans) lines.push({ id: 'fans', en: `+${now.fans - prev.fans} fans`, ru: `+${now.fans - prev.fans} фанатов`, value: `+${now.fans - prev.fans}` });
  if (now.home > prev.home) lines.push({ id: 'home', en: 'Moved to a new home', ru: 'Переезд в новый дом' });
  if (now.partner && now.partner === prev.partner && now.partnerRank !== undefined && prev.partnerRank !== undefined &&
      now.partnerRank > prev.partnerRank) {
    const name = partnerFirstName(now.partner), rank = PARTNER_RANK_NAMES[now.partnerRank]!;
    lines.push({ id: 'partner', en: `${name} and you are now a ${rank[0]}: stronger together on court`,
      ru: `Вы с ${name} теперь «${rank[1]}»: вместе сильнее на корте` });
  }
  return lines;
}

export function awayLabel(ms: number): readonly [string, string] {
  const min = Math.floor(ms / 60_000), h = Math.floor(min / 60), d = Math.floor(h / 24);
  return d >= 1 ? [`${d} day${d === 1 ? '' : 's'}`, `${d} дн.`] : h >= 1 ? [`${h} h ${min % 60} min`, `${h} ч ${min % 60} мин`] : [`${min} min`, `${min} мин`];
}

/** What happened by itself while nobody was looking: income added to the home bank and home drills that finished. */
export function awayLines(seen: ReturnSnapshot, now: ReturnSnapshot): ReturnLine[] {
  const cents = now.sets === seen.sets && seen.bank !== undefined && now.bank !== undefined ? now.bank - seen.bank : 0;
  const drills = seen.drills !== undefined && now.drills !== undefined ? now.drills - seen.drills : 0;
  return [...(cents >= 100 ? [{ id: 'income', en: `Earned while away: ${formatCashCents(cents)}`, ru: `Заработано без вас: ${formatCashCents(cents)}`, value: formatCashCents(cents) }] : []),
    ...(drills > 0 ? [{ id: 'drills', en: `Home drills finished: ${drills}`, ru: `Завершено тренировок: ${drills}`, value: `${drills}` }] : [])];
}

/** `seen` waits for the career clock to catch up with the return; only then is the absence settled and countable. */
export type ReturnSummary = Readonly<{ awayMs: number; lines: ReturnLine[]; seen?: ReturnSnapshot; at?: number; /** Cents the bank earned meanwhile. */ earned?: number }>;
export function settleAway(summary: ReturnSummary, clockMs: number, now: ReturnSnapshot, ended?: { drill:string; line:string }): ReturnSummary {
  if (!summary.seen || summary.at === undefined || clockMs < summary.at - 5_000) return summary;
  const earned = now.sets === summary.seen.sets ? Math.max(0, (now.bank ?? 0) - (summary.seen.bank ?? 0)) : 0;
  const observed = ended && !now.training && summary.seen.training === ended.drill && now.sets === summary.seen.sets;
  const lines = [...awayLines(summary.seen, now), ...summary.lines];
  return { awayMs: summary.awayMs, ...(earned ? { earned } : {}), lines: observed
    ? [{id:'training', en:ended.line, ru:ended.line}, ...lines.filter(l => l.id !== 'drills' && !l.id.startsWith('axis-'))] : lines };
}
/**
 * Start a new session after a long absence: report everything since the previous session began, then
 * remember the career as it stands now. Within RETURN_AWAY_MS nothing is reported or rewritten.
 */
export function beginReturnSession(store: Pick<Storage, 'getItem' | 'setItem'> | undefined, snap: ReturnSnapshot,
  titles?: ReadonlyMap<string, readonly [string, string]>): ReturnSummary | undefined {
  const seen = readReturnSnapshot(store, snap.id, 'seen');
  if (seen && snap.at - seen.at < RETURN_AWAY_MS) return undefined;
  const since = readReturnSnapshot(store, snap.id, 'session') ?? seen;
  writeReturnSnapshot(store, snap, 'session');
  writeReturnSnapshot(store, snap, 'seen');
  return seen && since ? { awayMs: snap.at - seen.at, lines: returnLines(since, snap, titles), ...(seen.bank === undefined ? {} : { seen, at: snap.at }) } : undefined;
}
