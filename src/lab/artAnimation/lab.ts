/* Premium Art & Animation Lab — standalone harness. Not imported by the game.
 * Draws ONLY existing accepted C+ bitmaps (public/assets/hybrid-art) + procedural motion from ./index. */
import {
  ballSettle, cameraPushAt, composePose, easeInOutSine, emit, frameFor, hitStopMs, idleBreath, lerp, mulberry32,
  pickLoserReaction, pickWinnerReaction, planClosure, reactionPose, runCycle, selectEffect, stepParticles, strokePose, timeScaleAt,
  alphaOf, CONTACT_AT, IDENTITY_POSE,
} from './index';
import type {ClosurePlan, Particle, PoseTransform, PointEnding, SpriteFrame, StrokeKind, Temperament, ReactionKind, EffectKind} from './index';

const BASE = '../../assets/hybrid-art/';
const W = 600, H = 660;
type Who = 'alex' | 'mateo' | 'leo' | 'mia';
const FILES: Record<Who, Partial<Record<SpriteFrame, string>>> = {
  alex: {ready: 'alex-rear-ready', runA: 'alex-rear-runA', runB: 'alex-rear-runB', forehand: 'alex-rear-forehand', celebrate: 'alex-front-celebrate'},
  mateo: {ready: 'mateo-rear-ready', runA: 'mateo-rear-runA', runB: 'mateo-rear-runB', forehand: 'mateo-rear-forehand', backhand: 'mateo-rear-backhand', celebrate: 'alex-front-celebrate'},
  leo: {ready: 'leo-front-ready', runA: 'leo-front-runA', forehand: 'leo-front-forehand', backhand: 'leo-front-backhand'},
  mia: {ready: 'mia-front-ready', runA: 'mia-front-runA', forehand: 'mia-front-forehand'},
};
const imgs = new Map<string, HTMLImageElement>();
let court: HTMLImageElement;
function load(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
export async function ready(): Promise<void> {
  court = await load(BASE + 'municipal-court.webp');
  const names = new Set<string>();
  Object.values(FILES).forEach((m) => Object.values(m).forEach((n) => n && names.add(n)));
  await Promise.all([...names].map(async (n) => imgs.set(n, await load(BASE + n + '.png'))));
}
function sprite(who: Who, f: SpriteFrame): HTMLImageElement {
  const n = FILES[who][f] ?? FILES[who].ready!;
  return imgs.get(n)!;
}

interface Actor {
  id: string; who: Who; near: boolean; temperament: Temperament;
  pos(ts: number): {x: number; y: number; speed: number};
  strokes: {kind: StrokeKind; t0: number; len: number; side: 1 | -1}[];
}
interface Scenario {
  id: string; title: string; ending: PointEnding; contact: number; decisiveKind: 'smash' | 'glass' | 'ordinary' | 'recovery';
  winner: string; loser: string; cause: 'outplayed' | 'own_error'; matchPoint?: boolean;
  actors: Actor[];
  ball(ts: number): {x: number; y: number; z: number} | null;
  /** ground-contact moment (scenario time) for the chalk/dust puff */
  land?: {t: number; x: number; y: number};
  net?: {t: number; x: number};
  score: [string, string];
}

const still = (x: number, y: number) => (_ts?: number) => ({x, y, speed: 0});
const move = (x0: number, y0: number, x1: number, y1: number, a: number, b: number) => (ts: number) => {
  const u = Math.min(1, Math.max(0, (ts - a) / (b - a)));
  const e = easeInOutSine(u);
  return {x: lerp(x0, x1, e), y: lerp(y0, y1, e), speed: u > 0 && u < 1 ? 1 : 0};
};
function flight(p0: [number, number, number], p1: [number, number, number], a: number, b: number, lift = 0) {
  return (ts: number) => {
    const u = (ts - a) / (b - a);
    return {x: lerp(p0[0], p1[0], u), y: lerp(p0[1], p1[1], u), z: lerp(p0[2], p1[2], u) + 4 * lift * u * (1 - u)};
  };
}

// ---------------- scenarios ----------------
const SMASH: Scenario = {
  id: 'smash', title: 'Smash winner → natural closure', ending: 'smash_winner', contact: 1.07, decisiveKind: 'smash',
  winner: 'alex', loser: 'leo', cause: 'outplayed', score: ['15', '0'],
  actors: [
    {id: 'alex', who: 'alex', near: true, temperament: 'fiery', pos: (ts) => move(300, 548, 312, 520, 0, 0.8)(ts), strokes: [{kind: 'smash', t0: 0.78, len: 0.6, side: 1}]},
    {id: 'leo', who: 'leo', near: false, temperament: 'composed', pos: (ts) => ts < 1.1 ? still(300, 232)(ts) : move(300, 232, 232, 262, 1.1, 1.55)(ts), strokes: [{kind: 'forehand', t0: 1.5, len: 0.55, side: -1}]},
  ],
  ball(ts) {
    if (ts < 0) return null;
    if (ts <= 1.07) return flight([300, 236, 40], [312, 478, 118], 0, 1.07, 150)(ts);
    if (ts <= 1.47) return flight([312, 478, 118], [214, 268, 0], 1.07, 1.47, -12)(ts);
    const s = ballSettle(ts - 1.47, 150, 30);
    const k = s.roll / 150; // along landing→glass direction (clamped at back glass)
    const y = Math.max(194, 268 - 74 * k * 0.9), x = 214 - 30 * k * 0.9;
    return {x, y, z: s.height};
  },
  land: {t: 1.47, x: 214, y: 268},
};
const GLASS: Scenario = {
  id: 'glass', title: 'Glass scramble → net error', ending: 'error_net', contact: 1.62, decisiveKind: 'recovery',
  winner: 'leo', loser: 'mateo', cause: 'own_error', score: ['0', '15'],
  actors: [
    {id: 'mateo', who: 'mateo', near: true, temperament: 'playful', pos: (ts) => move(380, 540, 262, 558, 0.5, 1.45)(ts), strokes: [{kind: 'glass_recover', t0: 1.3, len: 0.6, side: -1}]},
    {id: 'leo', who: 'leo', near: false, temperament: 'stoic', pos: still(300, 236), strokes: []},
  ],
  ball(ts) {
    if (ts < 0) return null;
    if (ts <= 0.5) return flight([310, 250, 50], [452, 585, 70], 0, 0.5, 60)(ts); // bounce → near-side glass
    if (ts <= 1.62) return flight([452, 585, 70], [262, 548, 48], 0.5, 1.62, 28)(ts);
    if (ts <= 2.05) return flight([262, 548, 48], [300, 372, 30], 1.62, 2.05, 0)(ts); // dies in net
    const s = ballSettle(ts - 2.05, 12, 6); return {x: 300, y: 374 + Math.min(10, s.roll * 0.4), z: Math.max(0, 28 * Math.exp(-(ts - 2.05) * 9)) * 0 + s.height};
  },
  net: {t: 2.05, x: 300},
};
const GALLERY_T: {who: Who; t: Temperament; x: number; y: number}[] = [
  {who: 'alex', t: 'composed', x: 120, y: 430}, {who: 'mateo', t: 'fiery', x: 245, y: 430}, {who: 'leo', t: 'playful', x: 360, y: 430}, {who: 'mia', t: 'stoic', x: 480, y: 430},
];
const GALLERY: Scenario = {
  id: 'reactions', title: 'Reaction kit (4 temperaments × win/lose)', ending: 'winner_floor', contact: 0.2, decisiveKind: 'ordinary',
  winner: 'alex', loser: 'leo', cause: 'own_error', score: ['—', '—'],
  actors: GALLERY_T.map((g, i) => ({id: g.who, who: g.who, near: i < 2, temperament: g.t, pos: still(g.x, g.y), strokes: []})),
  ball: () => null,
};
export const SCENARIOS = [SMASH, GLASS, GALLERY];

// ------------- time warp (hit-stop + bounded slow-mo), precomputed deterministic -------------
function buildWarp(sc: Scenario, plan: ClosurePlan, mode: string, reduced: boolean) {
  const stop = mode === 'baseline' ? 0 : hitStopMs(sc.decisiveKind === 'smash' ? 'smash' : 'forehand', {decisive: sc.decisiveKind === 'smash' || sc.decisiveKind === 'glass', reduced}) / 1000;
  const dt = 1 / 240, table: number[] = []; // real t → scenario ts
  let ts = 0;
  for (let r = 0; r < 14; r += dt) {
    table.push(ts);
    const sinceContact = ts - sc.contact;
    if (mode !== 'baseline' && sinceContact >= 0 && sinceContact < stop) { ts += 0; } // freeze via accumulated real time
    const scale = mode === 'baseline' ? 1 : timeScaleAt(plan, Math.max(0, sinceContact - stop));
    const frozen = mode !== 'baseline' && sinceContact >= 0 && table.filter((v) => Math.abs(v - sc.contact) < dt * 0.5).length * dt < stop;
    if (!frozen) ts += dt * scale;
  }
  return (t: number) => table[Math.min(table.length - 1, Math.max(0, Math.round(t / dt)))];
}

interface Opts {mode: 'lab' | 'baseline'; reduced: boolean; seed: number; debug: boolean}
const warps = new Map<string, (t: number) => number>();

function drawActor(ctx: CanvasRenderingContext2D, a: Actor, ts: number, sc: Scenario, plan: ClosurePlan, o: Opts, time: number, react: {winner: boolean; loser: boolean}) {
  const p = a.pos(ts);
  const scale = a.near ? 0.9 : 0.62 + (p.y - 200) / 1400;
  const stroke = a.strokes.find((s) => ts >= s.t0 && ts <= s.t0 + s.len);
  const st = stroke ? (ts - stroke.t0) / stroke.len : undefined;
  let pose: PoseTransform = idleBreath(time, a.id.length);
  let frame: SpriteFrame = 'ready';
  const sinceContact = ts - sc.contact;
  const reactStart = plan.beats.find((b) => b.id === 'reaction')!.start;
  const isW = a.id === sc.winner, isL = a.id === sc.loser;
  const reacting = o.mode !== 'baseline' && sinceContact >= reactStart && (isW || isL);
  if (reacting) {
    const plan2 = isW ? pickWinnerReaction(a.temperament, {bigPoint: !!sc.matchPoint || sc.decisiveKind === 'smash'}) : pickLoserReaction(a.temperament, sc.cause);
    const local = sinceContact - reactStart - plan2.delay;
    if (local >= 0) { pose = composePose(pose, reactionPose(plan2.kind as ReactionKind, local, plan2.duration)); frame = plan2.frame === 'celebrate' && sprite(a.who, 'celebrate') ? 'celebrate' : 'ready'; }
    if (isW && local >= 0 && plan2.emote === 'spark') { react.winner = true; }
  } else if (o.mode === 'baseline' && isW && sinceContact > 0.9) {
    frame = 'ready'; // baseline: no reaction, snap to idle
  }
  if (!reacting || frame === 'ready') {
    if (stroke && st !== undefined) {
      pose = composePose(pose, strokePose(stroke.kind, o.mode === 'baseline' ? Math.min(1, st) : st, stroke.side));
      frame = frameFor({moving: false, stridePhase: 0, stroke: stroke.kind, strokeT: st});
    } else if (p.speed > 0) {
      const ph = ts * 2.4;
      pose = composePose(pose, runCycle(ph, 0.9));
      frame = frameFor({moving: true, stridePhase: ph});
    }
  }
  const img = sprite(a.who, frame);
  const w = img.width * scale, h = img.height * scale;
  // shadow
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(8,16,32,0.34)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.38 * pose.shadow, 4.5 * scale * pose.shadow, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(pose.dx * scale, pose.dy * scale);
  ctx.rotate(pose.rot);
  ctx.scale(pose.scaleX, pose.scaleY);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
  if (reacting && o.mode !== 'baseline') {
    const plan2 = isW ? pickWinnerReaction(a.temperament, {}) : pickLoserReaction(a.temperament, sc.cause);
    const local = sinceContact - reactStart - plan2.delay;
    if (local > 0.1 && local < plan2.duration && plan2.emote) drawEmote(ctx, plan2.emote, p.x + w * 0.32, p.y - h - 4, local);
  }
}
function drawEmote(ctx: CanvasRenderingContext2D, e: string, x: number, y: number, t: number) {
  const glyph = {star: '★', sweat: '💧', spark: '✦', dots: '…'}[e] ?? '';
  ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t * 0.9); ctx.font = 'bold 15px system-ui'; ctx.fillStyle = e === 'star' || e === 'spark' ? '#FFE5A3' : '#CFF3FF';
  ctx.strokeStyle = 'rgba(10,20,40,.7)'; ctx.lineWidth = 3; ctx.strokeText(glyph, x, y - t * 14); ctx.fillText(glyph, x, y - t * 14); ctx.restore();
}
function drawParticles(ctx: CanvasRenderingContext2D, ps: Particle[]) {
  for (const p of ps) {
    const a = alphaOf(p); if (a <= 0) continue;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.fillStyle = p.color;
    if (p.kind === 'ring') { ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * (0.4 + 0.6 * (p.age / p.life)) * 1.6, p.size * 0.45 * (0.4 + 0.6 * (p.age / p.life)) * 1.6, 0, 0, Math.PI * 2); ctx.stroke(); }
    else if (p.kind === 'streak') { ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09); ctx.stroke(); }
    else ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), Math.ceil(p.size), Math.ceil(p.size));
    ctx.restore();
  }
}

export function render(canvas: HTMLCanvasElement, scId: string, tReal: number, opts: Partial<Opts> = {}): void {
  const o: Opts = {mode: 'lab', reduced: false, seed: 1, debug: false, ...opts};
  const sc = SCENARIOS.find((s) => s.id === scId) ?? SCENARIOS[0];
  const ctx = canvas.getContext('2d')!;
  canvas.width = W; canvas.height = H;
  const baseline = o.mode === 'baseline';
  const plan = planClosure(sc.ending, {matchPoint: sc.matchPoint, reduced: o.reduced, hitStopMs: baseline ? 0 : hitStopMs(sc.decisiveKind === 'smash' ? 'smash' : 'forehand', {decisive: true, reduced: o.reduced})});
  const key = `${sc.id}|${o.mode}|${o.reduced}`;
  if (!warps.has(key)) warps.set(key, buildWarp(sc, plan, o.mode, o.reduced));
  const gallery = sc.id === 'reactions';
  const ts = gallery ? 0 : warps.get(key)!(tReal);
  const since = ts - sc.contact;
  const push = baseline || gallery ? 0 : cameraPushAt(plan, Math.max(0, since));
  const focus = sc.land ?? sc.net ?? {x: 300, y: 330};
  ctx.save();
  const z = 1 + 0.12 * push;
  ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-lerp(W / 2, (focus as {x: number}).x, 0.5), -lerp(H / 2, ((focus as {y?: number}).y ?? 330), 0.5));
  ctx.drawImage(court, 0, 0, W, H);

  const react = {winner: false, loser: false};
  const actors = [...sc.actors].sort((a, b) => a.pos(ts).y - b.pos(ts).y);
  const ball = sc.ball(ts);
  // gallery drives reaction clock from real time
  const gsc: Scenario = gallery ? {...sc, contact: -10} : sc;
  actors.forEach((a) => {
    if (gallery) {
      const idx = GALLERY_T.findIndex((g) => g.who === a.id);
      const win = (idx % 2) === 0;
      const loop = tReal % 3.2;
      const plan2 = win ? pickWinnerReaction(a.temperament, {bigPoint: true}) : pickLoserReaction(a.temperament, 'own_error');
      const kind = win ? plan2 : plan2;
      const local = loop - 0.2 - kind.delay;
      const p = a.pos(0); const scale = a.near ? 0.9 : 0.72;
      const frame: SpriteFrame = local >= 0 && kind.frame === 'celebrate' && sprite(a.who, 'celebrate') ? 'celebrate' : 'ready';
      const pose = composePose(idleBreath(tReal, idx), local >= 0 ? reactionPose(kind.kind, local, kind.duration) : IDENTITY_POSE);
      const img = sprite(a.who, frame); const w = img.width * scale, h = img.height * scale;
      ctx.save(); ctx.translate(p.x, p.y); ctx.fillStyle = 'rgba(8,16,32,.34)'; ctx.beginPath(); ctx.ellipse(0, 0, w * .38 * pose.shadow, 4 * pose.shadow, 0, 0, Math.PI * 2); ctx.fill();
      ctx.translate(pose.dx, pose.dy); ctx.rotate(pose.rot); ctx.scale(pose.scaleX, pose.scaleY); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, -w / 2, -h, w, h); ctx.restore();
      ctx.fillStyle = '#fff'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`${a.temperament} · ${win ? 'win' : 'lose'}`, p.x, p.y + 16); ctx.fillText(kind.kind, p.x, p.y + 29);
      if (local > 0.1 && local < kind.duration && kind.emote) drawEmote(ctx, kind.emote, p.x + w * .32, p.y - h - 4, local);
    } else drawActor(ctx, a, ts, gsc, plan, o, tReal, react);
  });

  // ball + settle shadow + trail
  const drawBall = (b: {x: number; y: number; z: number}, tt: number) => {
    const sq = sc.land && tt >= sc.land.t && tt < sc.land.t + 0.06 ? 0.7 : 1;
    ctx.fillStyle = 'rgba(8,16,32,.35)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 4.6 * Math.max(0.55, 1 - b.z / 260), 2 * Math.max(0.55, 1 - b.z / 260), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E8F25A'; ctx.strokeStyle = 'rgba(30,40,10,.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(b.x, b.y - b.z - 3, 5.6 / Math.sqrt(sq), 5.6 * sq, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  if (ball) {
    for (let i = 5; i >= 1; i--) {
      const tb = sc.ball(ts - i * 0.025); if (!tb || ts - i * 0.025 < 0 || (since > 0.45 && !baseline && false)) continue;
      const fast = ts < (sc.land?.t ?? sc.net?.t ?? 9) + 0.02;
      if (!fast) break;
      ctx.globalAlpha = 0.09 * (6 - i); ctx.fillStyle = '#E8F25A'; ctx.beginPath(); ctx.arc(tb.x, tb.y - tb.z - 3, 3.2 - i * 0.28, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
    drawBall(ball, ts);
  }
  // spectacle: deterministic replay of emitters up to ts (stateless render)
  if (!baseline && !gallery) {
    let ps: Particle[] = [];
    const fire = (kind: EffectKind | null, at: number, x: number, y: number, sd: number) => {
      if (!kind || ts < at) return;
      const e = emit(kind, x, y, o.seed * 1000 + sd);
      let live = e, tt = 0; const dt = 1 / 60;
      while (tt + dt <= ts - at) { live = stepParticles(live, dt); tt += dt; }
      ps = ps.concat(live);
    };
    const budget = {rallyCount: 0, sinceLast: 9};
    if (sc.decisiveKind === 'smash') fire(selectEffect({kind: 'smash', decisive: true, reduced: o.reduced, budget}), sc.contact, 312, 478 - 118 - 3, 1);
    if (sc.land) fire(selectEffect({kind: 'ordinary', decisive: true, reduced: o.reduced, budget: {rallyCount: 1, sinceLast: 0.5}}), sc.land.t, sc.land.x, sc.land.y, 2);
    if (sc.net && !o.reduced) fire('net_ripple', sc.net.t, sc.net.x, sc.net.t ? 366 : 366, 3);
    if (sc.decisiveKind === 'recovery') fire(selectEffect({kind: 'recovery', decisive: false, reduced: o.reduced, budget}), sc.contact, 262, 548 - 70, 4);
    drawParticles(ctx, ps);
  }
  ctx.restore();

  // scoreboard (changes only after closure beat in lab mode; snaps at contact in baseline)
  if (!gallery) {
    const when = baseline ? sc.contact : sc.contact + plan.scoreAt;
    const shown = ts >= when ? sc.score : ['0', '0'];
    ctx.fillStyle = 'rgba(10,20,36,.82)'; ctx.fillRect(10, 10, 112, 40);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'left'; ctx.fillText(`${shown[0]} – ${shown[1]}`, 20, 38);
    if (ts >= when && ts < when + 0.5 && !baseline) { ctx.strokeStyle = '#FFE5A3'; ctx.globalAlpha = 1 - (ts - when) / 0.5; ctx.strokeRect(9, 9, 114, 42); ctx.globalAlpha = 1; }
  }
  ctx.fillStyle = 'rgba(10,20,36,.7)'; ctx.fillRect(0, H - 22, W, 22); ctx.fillStyle = '#fff'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`${sc.title} · ${baseline ? 'BASELINE (snap)' : 'LAB'}${o.reduced ? ' · reduced motion' : ''} · t=${tReal.toFixed(2)}s`, 8, H - 7);
  void mulberry32; void CONTACT_AT;
}
export const duration = (scId: string): number => scId === 'reactions' ? 6.4 : 5.2;

// ---------- page wiring ----------
declare global { interface Window { __lab: {render: typeof render; ready: typeof ready; duration: typeof duration; scenarios: string[]} } }
window.__lab = {render, ready, duration, scenarios: SCENARIOS.map((s) => s.id)};
const q = new URLSearchParams(location.search);
const cv = document.getElementById('c') as HTMLCanvasElement | null;
if (cv && !q.has('manual')) {
  ready().then(() => {
    const sel = document.getElementById('sc') as HTMLSelectElement, mode = document.getElementById('mode') as HTMLSelectElement, red = document.getElementById('red') as HTMLInputElement;
    SCENARIOS.forEach((s) => sel.add(new Option(s.title, s.id)));
    sel.value = q.get('s') ?? 'smash'; mode.value = q.get('mode') ?? 'lab'; red.checked = q.get('reduced') === '1';
    let t0 = performance.now();
    [sel, mode, red].forEach((e) => e.addEventListener('change', () => { t0 = performance.now(); }));
    const loop = () => {
      const t = ((performance.now() - t0) / 1000) % (duration(sel.value) + 0.8);
      render(cv, sel.value, Math.min(t, duration(sel.value)), {mode: mode.value as 'lab' | 'baseline', reduced: red.checked});
      requestAnimationFrame(loop);
    };
    loop();
  });
}
