/**
 * Headless motion-continuity and occlusion probe for the live match renderer.
 *
 * Plays fixed Auto points through the real kernel (LiveMatchRecorder seeds), builds
 * the same practice frames the live view builds, and runs PadelMatchRenderer layout
 * against prebaked sprite METADATA (no pixels). Per tick it measures:
 *  - footJumpPx: change in the drawn feet relative to the recorded feet between
 *    consecutive ticks (presentation-induced foot slide; 0 when no reach step);
 *  - gripJumpPx at a pose (frame) change, relative to the recorded feet;
 *  - contact residual: racket sweet spot to ball at the kernel impact tick;
 *  - occlusion: how the ball is ordered against its striker near contact, and how
 *    often the translucent "ball through the face" overlay is drawn.
 *
 * CLI: scripts/qa/motion-continuity.ts. Gate: motionProbe.test.ts.
 */
import manifestJson from '../../assets/integrated-match/prebaked/manifest.json';
import { createArchiveCareer } from '../v10g/sportFirst';
import { sportingSetupFromCareer } from '../livePractice/sportingSetup';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { LocomotionTracker, resolveAll } from '../livePractice/locomotion';
import { practiceFrame, type ContactEvent } from '../livePractice/practiceFrame';
import { PadelMatchRenderer } from './PadelMatchRenderer';
import { computeCourtStageRect, projectCourtToStage, type StageRect } from './courtProjection';
import { DEFAULT_HERO_EQUIPMENT } from './contract';
import type { PadelSpritePack, ProcessedSprite } from './spriteAtlas';

export interface MotionProbeOptions {
  visualMode?: 'premium-v1';
  readonly attempts?: number;
  readonly width?: number;
  readonly height?: number;
  /** kit:attempt:actor:fromTick:toTick — prints a per-tick trace for one actor. */
  readonly trace?: string;
  readonly log?: (line: string) => void;
  /** Include every contact's residual vector, ball height and sprite. */
  readonly details?: boolean;
}

/** Test and QA support only: never imported by the app. */
export function runMotionProbe(opts: MotionProbeOptions = {}) {
const ATTEMPTS = opts.attempts ?? 8;
const WIDTH = opts.width ?? 393;
const HEIGHT = opts.height ?? 560;
const TRACE = opts.trace?.split(':');

// ---------- metadata-only sprite pack from the prebaked manifest ----------
type Rec = Record<string, { frames: string[]; status: string; contactProgress: number; wristArcRad: number }>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const manifest = manifestJson as any;
const stubCanvas = {} as HTMLCanvasElement;
const spriteCache = new Map<string, ProcessedSprite>();
const sprite = (id: string): ProcessedSprite => {
  let s = spriteCache.get(id);
  if (!s) {
    const { atlas: _a, x: _x, y: _y, tw: _tw, th: _th, ...meta } = manifest.frames[id];
    s = { ...meta, canvas: stubCanvas } as ProcessedSprite;
    spriteCache.set(id, s);
  }
  return s;
};
const bank = (rec: Rec) => Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, {
  frames: v.frames.map(sprite), status: v.status, contactProgress: v.contactProgress, wristArcRad: v.wristArcRad,
}]));
const L = manifest.layout;
const mapObj = <T, U>(o: Record<string, T>, f: (v: T) => U) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
const pack = {
  courtImage: { naturalWidth: manifest.court.w, naturalHeight: manifest.court.h },
  alexByJersey: mapObj(L.alexByJersey as Record<string, Record<string, Rec>>, (bands) => mapObj(bands, bank)),
  alexFrontHero: sprite(L.alexFrontHero),
  mateo: bank(L.mateo), mia: bank(L.mia), leo: bank(L.leo), nora: bank(L.nora), sam: bank(L.sam),
  rackets: mapObj(L.rackets as Record<string, Record<string, { upright: string; angled: string }>>,
    (grips) => mapObj(grips, (r) => ({ upright: sprite(r.upright), angled: sprite(r.angled) }))),
  coverage: L.coverage,
  ready: true,
} as unknown as PadelSpritePack;

// ---------- no-op 2D context ----------
const noop = () => undefined;
const ctx = new Proxy({} as Record<string | symbol, unknown>, {
  get(target, prop) {
    if (prop in target) return target[prop];
    if (prop === 'createRadialGradient' || prop === 'createLinearGradient') return () => ({ addColorStop: noop });
    if (prop === 'measureText') return () => ({ width: 24 });
    return noop;
  },
  set(target, prop, value) { target[prop] = value; return true; },
}) as unknown as CanvasRenderingContext2D;

const COURT_FIRST_SCALE = 1.07;
function courtFirstStage(width: number, height: number, base: StageRect): StageRect {
  if (base.x > 0.5) return base;
  const w = base.width * COURT_FIRST_SCALE;
  const h = base.height * COURT_FIRST_SCALE;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}
const stage = courtFirstStage(WIDTH, HEIGHT, computeCourtStageRect(WIDTH, HEIGHT, 'Cplus'));

// ---------- instrumentation ----------
type Layout = {
  actor: { id: string; action: string; identity: string; team: string; position: { x: number; z: number; jumpY: number }; strike?: { ticksToImpact: number; madeContact: boolean; z: number } };
  foot: { x: number; y: number }; handX: number; handY: number; sweetSpotX: number; sweetSpotY: number;
  depth: number; racketDepth: number; reachWeight: number; sprite: ProcessedSprite;
};
const renderer = new PadelMatchRenderer();
const r = renderer as unknown as Record<string, (...a: unknown[]) => unknown>;
let drawn: Array<{ kind: 'athlete'; layout: Layout } | { kind: 'ball' } | { kind: 'ghost'; id: string }> = [];
const origAthlete = r.drawAthleteLayout!.bind(renderer);
r.drawAthleteLayout = (c: unknown, l: unknown, o: unknown) => { drawn.push({ kind: 'athlete', layout: l as Layout }); return origAthlete(c, l, o); };
const origBall = r.renderBallAndTrail!.bind(renderer);
r.renderBallAndTrail = (...a: unknown[]) => { drawn.push({ kind: 'ball' }); return origBall(...a); };
if (r.renderBallThroughFace) {
  const origGhost = r.renderBallThroughFace.bind(renderer);
  r.renderBallThroughFace = (...a: unknown[]) => { drawn.push({ kind: 'ghost', id: '' }); return origGhost(...a); };
}

const quantile = (xs: number[], q: number) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))]!;
};
const median = (xs: number[]) => quantile(xs, 0.5);
const round = (v: number) => Math.round(v * 10) / 10;

interface FootEvent { kit: string; attempt: number; tick: number; actor: string; action: string; prevAction: string; frameChange: boolean; jumpPx: number }
const footJumps: number[] = [];
const footEvents: FootEvent[] = [];
const gripPoseJumps: number[] = [];
const residualsByGroup = new Map<string, number[]>();
const contactDetails: Array<Record<string, unknown>> = [];
const occlusion = { nearContactFrames: 0, ballBehindBody: 0, ballInFront: 0, ghostFrames: 0, ballBehindButDrawnFront: 0, ballFrontButDrawnBehind: 0 };
let strokes = 0;
let frames = 0;

const kits = [
  { name: 'starter', equipment: DEFAULT_HERO_EQUIPMENT },
  { name: 'fallback', equipment: { ...DEFAULT_HERO_EQUIPMENT, jersey: 'backyard', wristband: 'teal' } },
];
const NAMES = { alex: 'Alex', mateo: 'Mateo', mia: 'Mia', leo: 'Leo' };

for (const kit of kits) {
  const state = createArchiveCareer(1_800_000_000_000, 'sport-stable');
  const recorder = new LiveMatchRecorder(sportingSetupFromCareer(state, 'balanced')!);
  for (let attempt = 0; attempt < ATTEMPTS && !recorder.finished; attempt += 1) {
    const point = recorder.newPoint();
    const tracker = new LocomotionTracker(opts.visualMode === 'premium-v1');
    const prev = new Map<string, { offX: number; offY: number; relHX: number; relHY: number; frame: ProcessedSprite; action: string }>();
    while (!point.result && point.tick < 6000) {
      point.step(null);
      const contacts = point.events.filter((e): e is ContactEvent => e.kind === 'surface');
      const exhibition = kit.name === 'starter' ? undefined : { names: NAMES, equipment: kit.equipment };
      const frame = practiceFrame(point, attempt, pack, contacts, 'en', resolveAll(tracker, point), tracker.ballTrail(point), 'landing', exhibition, opts.visualMode);
      drawn = [];
      renderer.render(ctx, frame, pack, WIDTH, HEIGHT, stage, { locale: 'en', reducedMotion: false, showContactOverlay: false, elapsedSec: point.tick / 60 });
      frames += 1;
      const ballIndex = drawn.findIndex((d) => d.kind === 'ball');
      const ghost = drawn.some((d) => d.kind === 'ghost');
      const ballScreen = projectCourtToStage(point.ball.x, point.ball.y, point.ball.z, stage, 'Cplus');
      for (const [i, d] of drawn.entries()) {
        if (d.kind !== 'athlete') continue;
        const l = d.layout;
        const a = l.actor;
        const rec = projectCourtToStage(a.position.x, a.position.jumpY, a.position.z, stage, 'Cplus');
        const offX = l.foot.x - rec.x;
        const offY = l.foot.y - rec.y;
        const relHX = l.handX - rec.x;
        const relHY = l.handY - rec.y;
        const p = prev.get(a.id);
        if (p) {
          const jump = Math.hypot(offX - p.offX, offY - p.offY);
          footJumps.push(jump);
          const frameChange = p.frame !== l.sprite;
          footEvents.push({ kit: kit.name, attempt, tick: point.tick, actor: a.id, action: a.action, prevAction: p.action, frameChange, jumpPx: round(jump) });
          if (frameChange) gripPoseJumps.push(Math.hypot(relHX - p.relHX, relHY - p.relHY));
        }
        prev.set(a.id, { offX, offY, relHX, relHY, frame: l.sprite, action: a.action });
        if (TRACE && TRACE[0] === kit.name && Number(TRACE[1]) === attempt && TRACE[2] === a.id &&
          point.tick >= Number(TRACE[3]) && point.tick <= Number(TRACE[4])) {
          opts.log?.(JSON.stringify({ tick: point.tick, action: a.action, t: a.strike?.ticksToImpact, mc: a.strike?.madeContact,
            off: [round(offX), round(offY)], hand: [round(relHX), round(relHY)], w: round(l.reachWeight * 100) / 100,
            pos: [Math.round(a.position.x * 100) / 100, Math.round(a.position.z * 100) / 100] }));
        }

        // Contact residual at the kernel impact tick.
        const s = a.strike;
        if (s && s.madeContact && s.ticksToImpact === 0) {
          strokes += 1;
          const res = Math.hypot(l.sweetSpotX - ballScreen.x, l.sweetSpotY - ballScreen.y);
          const group = `${a.action}:${a.team}`;
          residualsByGroup.set(group, [...(residualsByGroup.get(group) ?? []), res]);
          if (opts.details) contactDetails.push({ group, res: round(res), dx: round(ballScreen.x - l.sweetSpotX), dy: round(ballScreen.y - l.sweetSpotY),
            ballH: round(point.ball.y * 100) / 100, sprite: (l as unknown as { sprite: string }).sprite, w: round(l.reachWeight * 100) / 100 });
        }
        // Occlusion near contact (striker within 2 ticks of impact and ball near the racket).
        if (s && Math.abs(s.ticksToImpact) <= 2 && ballIndex >= 0 &&
          Math.hypot(ballScreen.x - l.sweetSpotX, ballScreen.y - l.sweetSpotY) < 40) {
          occlusion.nearContactFrames += 1;
          const ballBehind = point.ball.z * (a.team === 'near' ? 1 : -1) < a.position.z * (a.team === 'near' ? 1 : -1);
          // Camera is on the near side (+z): larger z is closer to the camera.
          const ballCloser = point.ball.z > a.position.z;
          const drawnInFront = ballIndex > i;
          if (ballCloser) occlusion.ballInFront += 1; else occlusion.ballBehindBody += 1;
          if (!ballCloser && drawnInFront) occlusion.ballBehindButDrawnFront += 1;
          if (ballCloser && !drawnInFront) occlusion.ballFrontButDrawnBehind += 1;
          void ballBehind;
        }
      }
      if (ghost) occlusion.ghostFrames += 1;
    }
    recorder.complete(point);
  }
}

const groups = Object.fromEntries([...residualsByGroup.entries()].sort().map(([k, v]) => [k, { n: v.length, median: round(median(v)), p90: round(quantile(v, 0.9)), max: round(Math.max(...v)) }]));
const all = [...residualsByGroup.values()].flat();
const worst = [...footEvents].sort((a, b) => b.jumpPx - a.jumpPx).slice(0, 12);
const summary = {
  width: WIDTH, height: HEIGHT, attemptsPerKit: ATTEMPTS, frames, strokes,
  footJumpPx: { p95: round(quantile(footJumps, 0.95)), p99: round(quantile(footJumps, 0.99)), max: round(Math.max(0, ...footJumps)), over8: footJumps.filter((v) => v > 8).length },
  gripJumpAtPoseChangePx: { n: gripPoseJumps.length, median: round(median(gripPoseJumps)), p95: round(quantile(gripPoseJumps, 0.95)), max: round(Math.max(0, ...gripPoseJumps)) },
  contactResidualPx: { n: all.length, median: round(median(all)), p90: round(quantile(all, 0.9)), max: round(Math.max(0, ...all)) },
  contactByGroup: groups,
  occlusion,
  worstFootJumps: worst,
};
return opts.details ? { ...summary, contactDetails } : summary;
}
