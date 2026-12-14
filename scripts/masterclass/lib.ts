// Sporting engine diagnostic harness (read-only, external to the repo). Imports the exported c4df4a4 source tree; changes nothing in it.
// Live execution = the /playtest scale PHYSICAL_POWER_V1_SCALE (physical-v1 earned->build map, racket-power-v1 execution).
import { stageSetup, STAGE_IDS, type StageId } from '../../src/experimental/livePractice/careerSetup';
import { PHYSICAL_POWER_V1_SCALE, setupBuilds, type SportingSetup, type ScaleId } from '../../src/experimental/livePractice/sportingSetup';
import { LIMITS, LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';
import { KERNEL, FATIGUE_METERS, type PracticePoint, type Styles } from '../../src/experimental/livePractice/simulation';
import { physicalAxisV1 } from '../../src/experimental/livePractice/physicalV1';
export { stageSetup, STAGE_IDS, physicalAxisV1, KERNEL, PHYSICAL_POWER_V1_SCALE, setupBuilds, FATIGUE_METERS, LIMITS };
export type { StageId, SportingSetup, ScaleId, Styles };
export type Axes = { power: number; agility: number; control: number };
export const AX = ['power', 'agility', 'control'] as const;
/** Exact inverse of physical-v1 (earned that maps to build b). Same helper as scripts/wave5/lib.ts. */
export const invA = (b: number) => -12 * Math.log(1 - (Math.min(9.999, Math.max(1, b)) - 1) / 9);
export const lifted = (e: Axes, d: Partial<Axes>): Axes => Object.fromEntries(AX.map(a => [a, invA(physicalAxisV1(e[a]) + (d[a] ?? 0))])) as Axes;
export const mean = (a: number[]) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
export const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
export const q = (a: number[], p: number) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]!; };
export function paired(a: number[], b: number[]) { const d = a.map((x, i) => x - b[i]!).filter(Number.isFinite); const m = mean(d), s = sd(d) / Math.sqrt(d.length); return { n: d.length, d: +m.toFixed(4), lo: +(m - 1.96 * s).toFixed(4), hi: +(m + 1.96 * s).toFixed(4) }; }

export interface PointRow {
  ticks: number; rallySec: number; strokes: number; winner: 'near' | 'far'; reason: string; terminal?: string; termTeam?: string; termActor?: string; termAction?: string;
  travel: Record<string, number>; maxExertion: number;
  alex: { contacts: number; speed: number[]; stretch: number[]; recovery: number[]; actions: Record<string, number>; glass: number; glassReturned: number };
  opp: { near: number; far: number; nearConv: number; farConv: number };
  glassEpisodes: { team: string; actor: string; returned: boolean; pointWonByStriker: boolean }[];
}
const OVERHEAD = new Set(['smash', 'bandeja']);
export function pointRow(point: PracticePoint): PointRow {
  const strokes = point.events.filter((e): e is Extract<typeof point.events[number], { kind: 'stroke' }> => e.kind === 'stroke');
  const res = point.result!;
  const pe = point.events.find(e => e.kind === 'point') as any;
  const team = (id: string) => (id === 'alex' || id === 'mateo') ? 'near' : 'far';
  const travel: Record<string, number> = {};
  let maxEx = 0;
  for (const a of point.athletes) { travel[a.id] = +a.travel.toFixed(2); maxEx = Math.max(maxEx, Math.min(1, a.travel / FATIGUE_METERS)); }
  const alex = { contacts: 0, speed: [] as number[], stretch: [] as number[], recovery: [] as number[], actions: {} as Record<string, number>, glass: 0, glassReturned: 0 };
  const opp = { near: 0, far: 0, nearConv: 0, farConv: 0 };
  const glassEpisodes: PointRow['glassEpisodes'] = [];
  strokes.forEach((s, i) => {
    if (s.reach === 0) return; // serve
    const t = team(s.actor);
    const isLast = i === strokes.length - 1;
    const returned = !isLast || pe?.terminal?.kind === 'winner';
    if (s.actor === 'alex') {
      alex.contacts++; alex.speed.push(s.speed); alex.stretch.push(s.stretch); if (s.recoveryTicks !== undefined) alex.recovery.push(s.recoveryTicks);
      alex.actions[s.action] = (alex.actions[s.action] ?? 0) + 1;
      if (s.offGlass) { alex.glass++; if (returned) alex.glassReturned++; }
    }
    if (s.offGlass) glassEpisodes.push({ team: t, actor: s.actor, returned, pointWonByStriker: res.winner === t });
    // Finishing opportunity: an overhead contact, or a volley struck inside 4 m of the net.
    const opportunity = OVERHEAD.has(s.action) || ((s.action === 'volley_fh' || s.action === 'volley_bh') && Math.abs(s.z) < 4);
    if (opportunity) {
      (opp as any)[t]++;
      // Converted: this team wins the point within its next two strokes (this one or its next).
      const later = strokes.slice(i + 1).filter(x => team(x.actor) === t).length;
      if (res.winner === t && later <= 1) (opp as any)[t + 'Conv']++;
    }
  });
  (alex as any).whiffs = point.events.filter(e => e.kind === 'whiff' && e.actor === 'alex').length;
  return { ticks: point.tick, rallySec: +(point.tick / 60).toFixed(3), strokes: strokes.length, winner: res.winner, reason: res.reason,
    terminal: pe?.terminal?.kind, termTeam: pe?.terminal?.team, termActor: pe?.terminal?.actor, termAction: pe?.terminal?.action,
    travel, maxExertion: +maxEx.toFixed(3), alex, opp, glassEpisodes };
}

export interface SetRow { win: number; games: [number, number]; scored: number; nearPts: number; attempts: number; ticks: number; overBudget: boolean; points: PointRow[]; setTravel: Record<string, number> }
/** Auto set through the real recorder (seeds, builds, serve order) on the playtest scale. Over-budget points (no result by 7200 ticks) are flagged, as the UI would stop with an error there. */
export function playSet(setup: SportingSetup, scale: ScaleId = PHYSICAL_POWER_V1_SCALE): SetRow {
  const rec = new LiveMatchRecorder(setup, scale);
  const points: PointRow[] = [];
  let ticks = 0, guard = 0;
  const setTravel: Record<string, number> = { alex: 0, mateo: 0, mia: 0, leo: 0 };
  while (!rec.finished && guard++ < 500) {
    const point = rec.newPoint();
    for (let t = 0; t < LIMITS.maxTicksPerAttempt && !point.result; t++) point.step(null, null, undefined); // pure Auto, as scripts/wave5 'idle'
    if (!point.result) return { win: NaN, games: [0, 0], scored: 0, nearPts: 0, attempts: rec.attempts.length, ticks, overBudget: true, points, setTravel };
    ticks += point.tick;
    const row = pointRow(point);
    for (const k in setTravel) setTravel[k] += row.travel[k] ?? 0;
    points.push(row);
    rec.complete(point);
  }
  const r = rec.build();
  const nearPts = rec.set.history.filter(p => p.winner === 'near').length;
  return { win: +(r.outcome.winner === 'near'), games: [r.outcome.finalScore.gamesPlayer, r.outcome.finalScore.gamesOpponent], scored: rec.set.history.length, nearPts,
    attempts: rec.attempts.length, ticks, overBudget: false, points, setTravel };
}
export function withAthletes(base: SportingSetup, tag: string, hero?: Axes, partner?: Axes, styles?: Styles): SportingSetup {
  const [h, p, a, b] = base.athletes;
  return { ...base, seed: base.seed + tag, ...(styles ? { styles } : {}),
    athletes: [hero ? { ...h, effective: hero } : h, partner ? { ...p, effective: partner } : p, a, b] } as SportingSetup;
}
