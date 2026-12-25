import { getCourtCalibration, projectCourtToStage, type StageRect } from '../integratedMatch/courtProjection';
import type { MatchRenderFrame, RendererOptions } from '../integratedMatch/PadelMatchRenderer';
import type { CrowdReaction } from '../../adapters/audio/crowdSound';
import type { Athlete, PracticeEvent } from '../livePractice/simulation';
import type { Team } from '../livePractice/ball';

/**
 * What makes a point on the Career World court worth watching: spectators behind the glass, a camera that goes to the pair
 * that won, hits that look as hard as they were. Drawing and scheduling only: it reads recorded events, and neither the
 * ticks of a point nor its input or result ever depend on it.
 */
export const POWER_SPEED = 24, SPEED_TAG = 27;
/** A long rally, about one point in four of a mature career. */
export const LONG_RALLY = 12;
const FRAMING = 'Cplus';
const STOP_MS = 85, PUNCH_MS = 260, TAG_MS = 950, EASE_IN_MS = 420, EASE_OUT_MS = 380, MAX_BITS = 90;

export interface PointEnd {
  readonly winner: Team; readonly fault: boolean; readonly key: boolean; readonly game: boolean; readonly set: boolean; readonly hits: number;
}
/** How loudly the audience answers. A service fault is met with silence. Good play by the rivals gets polite applause. */
export function crowdReaction(end: PointEnd): CrowdReaction | undefined {
  if (end.fault) return undefined;
  if (end.winner === 'far') return end.set || end.hits >= LONG_RALLY ? 'warm' : 'polite';
  return end.set || (end.key && end.game) ? 'big' : end.key || end.game || end.hits >= LONG_RALLY ? 'warm' : 'polite';
}
/** How close the camera goes after a point. 1 is the ordinary view of the whole court. */
export const endZoom = (end: PointEnd): number => end.fault ? 1 : end.set ? 1.42 : end.key || end.game ? 1.32 : 1.2;

export interface Camera { readonly zoom: number; readonly x: number; readonly y: number }
const STILL: Camera = { zoom: 1, x: 0, y: 0 };
/** Keep `focus` as near to the middle, or to `level` of the height, as the picture allows: the edge of the drawn court never comes into view. */
export function frameOn(focus: { x: number; y: number }, zoom: number, width: number, height: number, level = .5): Camera {
  const keep = (at: number, size: number, share: number) => Math.min(0, Math.max(size - size * zoom, size * share - at * zoom));
  return { zoom, x: keep(focus.x, width, .5), y: keep(focus.y, height, level) };
}

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; color: string; ground: boolean; paper: boolean }
interface Hit { x: number; y: number; z: number; age: number; power: number; kmh?: number}
interface Ripple { x: number; y: number; z: number; age: number; side: boolean }

// Spectators: 24 x 34 cells, the grain of the players' own drawing, in three poses. Muted clothes: never the yellow of the
// ball or the kits of the four players.
const CELL = 2.05, COLS = 24, ROWS = 34, HEAD = 14;
const SKIN = [['#d9a077', '#b77d58'], ['#a96f4a', '#855335'], ['#e6b58f', '#c48f6b'], ['#7d4f36', '#5f3a27']] as const;
const HAIR = ['#2a1d1a', '#5a3825', '#8a6a42', '#3b3b46', '#94908a'];
const SHIRT = [['#6d7f9c', '#526280'], ['#8c6a86', '#6c4f68'], ['#5f8a74', '#476a59'], ['#a07a5d', '#7d5d45'], ['#8a8f98', '#696e78'], ['#9c5f5f', '#794646'], ['#546a92', '#3f5174']] as const;
type Pose = 'watch' | 'clap' | 'cheer';
const POSES: readonly Pose[] = ['watch', 'clap', 'cheer'];
const LOOKS = 9;
/** Seats behind the far glass by club. Fewer people watch a first match in the municipal hall than a night in the arena. */
export const CROWD: readonly (readonly [front: number, back: number])[] = [[10, 0], [11, 6], [12, 10], [14, 13]];

function paintCrowd(): HTMLCanvasElement | undefined {
  const sheet = document.createElement('canvas');
  sheet.width = LOOKS * COLS; sheet.height = POSES.length * ROWS;
  const c = sheet.getContext('2d');
  if (!c) return undefined;
  // Each person twice: first a cell larger in dark, which leaves an outline like the players have, then in colour.
  for (const outline of [true, false]) for (let look = 0; look < LOOKS; look++) for (const [row, pose] of POSES.entries()) {
    const px = (x: number, y: number, w: number, h: number, color: string) => { const o = Number(outline); c.fillStyle = outline ? '#161a24' : color;
      c.fillRect(look * COLS + x - o, row * ROWS + Math.max(0, y - o), w + 2 * o, Math.min(h + 2 * o, ROWS - Math.max(0, y - o))); };
    const [skin, shade] = SKIN[look % SKIN.length]!, hair = HAIR[look * 2 % HAIR.length]!, [shirt, fold] = SHIRT[look % SHIRT.length]!;
    px(8, 27, 8, 7, '#2c3342'); // trousers
    px(7, 15, 10, 12, shirt); px(6, 16, 12, 9, shirt); px(14, 16, 4, 11, fold); px(8, 22, 5, 1, fold);
    if (look % 3 === 0) px(11, 15, 2, 12, '#d8d3c6'); // open jacket
    px(10, 12, 4, 4, shade); px(8, 5, 8, 7, skin); px(9, 12, 6, 1, skin); px(14, 6, 2, 6, shade); // neck, face
    px(10, 8, 1, 1, '#2b2020'); px(13, 8, 1, 1, '#2b2020'); px(11, 10, 2, 1, shade);
    px(8, 3, 8, 3, hair); px(9, 2, 6, 1, hair); px(7, 4, 1, 4, hair); px(16, 4, 1, 4, hair);
    if (look % 3 === 1) { px(6, 5, 2, 11, hair); px(16, 5, 2, 11, hair); } // long hair
    if (look % 4 === 3) { px(8, 2, 8, 3, '#b8b2a4'); px(6, 5, 11, 1, '#8f897c'); } // cap
    if (pose === 'watch') { px(4, 17, 2, 8, shirt); px(18, 17, 2, 8, fold); px(4, 25, 2, 2, skin); px(18, 25, 2, 2, shade); }
    if (pose === 'clap') { px(5, 17, 2, 5, shirt); px(17, 17, 2, 5, fold); px(6, 20, 4, 2, shirt); px(14, 20, 4, 2, fold); px(10, 18, 4, 4, skin); px(12, 18, 1, 4, shade); }
    if (pose === 'cheer') { px(4, 7, 2, 11, shirt); px(18, 7, 2, 11, fold); px(4, 3, 2, 4, skin); px(18, 3, 2, 4, shade); px(10, 10, 4, 2, '#5a2a26'); }
  }
  // Dusk behind the glass: the audience stays behind the players in brightness as well as in depth.
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(20, 34, 52, .16)'; c.fillRect(0, 0, sheet.width, sheet.height);
  return sheet;
}

/** The far glass on the hall artwork (896 x 1200, the same in all four halls): its inside and the posts in front of the crowd. */
const GLASS = { left: 226, right: 670, top: 381, floor: 467 }, POSTS = [306, 397, 498, 588] as const;

export class CourtSpectacle {
  private bits: Bit[] = [];
  private hits: Hit[] = [];
  private ripples: Ripple[] = [];
  private stop = 0; private punch = 1e9; private punchPower = 0;
  private clock = 0;
  private ended?: PointEnd & { age: number };
  private camera: Camera = STILL; private from: Camera = STILL; private away = 1e9;
  private speeds = new Map<string, { vx: number; vz: number }>();
  private seed = 1;
  private sheet?: HTMLCanvasElement | null;
  private look = 0;
  private tension?: number;
  private server?: { x: number; y: number };
  private flight = 0;

  constructor(private readonly club: number) {}

  /** A new point: the camera returns, what is in the air finishes on its own. Before a point that decides, it leans in to the server. */
  begin(key = false): void {
    this.ended = undefined; this.tension = key ? 0 : undefined; this.stop = 0; this.flight = 0;
    this.from = this.camera; this.away = 0;
    this.speeds.clear(); this.server = undefined;
  }

  private random(): number { return (this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0) / 0x100000000; }
  private throwBits(count: number, make: () => Omit<Bit, 'age'>): void {
    for (let i = 0; i < count && this.bits.length < MAX_BITS; i++) this.bits.push({ ...make(), age: 0 });
  }

  /** One recorded event. `calm`: reduced motion or an accelerated pace, where only the flight itself is shown. */
  event(e: PracticeEvent, calm: boolean): void {
    if (e.kind === 'serve' && this.tension !== undefined) { this.tension = undefined; this.from = this.camera; this.away = 0; }
    if (e.kind === 'stroke') {
      this.flight = e.incoming > 0 ? e.speed : 0;
      if (calm || e.incoming <= 0 || e.speed <= POWER_SPEED) return;
      const power = Math.min(1, (e.speed - POWER_SPEED) / 9);
      this.hits.push({ x: e.x, y: e.y, z: e.z, age: 0, power, ...(e.speed > SPEED_TAG ? { kmh: Math.round(e.speed * 3.6) } : {}) });
      if (this.hits.length > 2) this.hits.shift();
      this.stop = e.speed > SPEED_TAG ? STOP_MS : 0;
      this.punch = 0; this.punchPower = 0.45 + 0.55 * power;
      this.throwBits(7 + Math.round(power * 6), () => { const a = this.random() * Math.PI * 2, v = 2.4 + this.random() * 4;
        return { x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, vz: 0, life: 260 + this.random() * 180, size: 1.6, color: this.random() < .5 ? '#ffd9a0' : '#ff9957', ground: false, paper: false }; });
    } else if (e.kind === 'surface' && !calm) {
      if (e.surface === 'floor') {
        const hard = this.flight > POWER_SPEED;
        this.throwBits(hard ? 12 : 4, () => { const a = this.random() * Math.PI * 2, v = (hard ? 1.6 : .7) * (.5 + this.random());
          return { x: e.x, y: .03, z: e.z, vx: Math.cos(a) * v, vy: (hard ? 2.6 : 1.3) * (.4 + this.random() * .6), vz: Math.sin(a) * v, life: hard ? 520 : 340, size: hard ? 2 : 1.4, color: this.random() < .6 ? '#8fd0e4' : '#d9cfae', ground: true, paper: false }; });
      } else if (e.surface === 'glass') {
        this.ripples.push({ x: e.x, y: e.y, z: e.z, age: 0, side: e.wall === 'side_left' || e.wall === 'side_right' });
        if (this.ripples.length > 3) this.ripples.shift();
      }
    }
  }

  /** Sand of the turf under a hard stop or a sharp turn. Once per tick, from recorded movement. */
  feet(athletes: readonly Pick<Athlete, 'id' | 'x' | 'z' | 'vx' | 'vz'>[], calm: boolean): void {
    for (const a of athletes) {
      const last = this.speeds.get(a.id);
      this.speeds.set(a.id, { vx: a.vx, vz: a.vz });
      if (calm || !last || Math.hypot(last.vx, last.vz) < 2.6 || Math.hypot(a.vx - last.vx, a.vz - last.vz) < .3 || this.random() > .4) continue;
      this.throwBits(2, () => ({ x: a.x + (this.random() - .5) * .3, y: .02, z: a.z, vx: last.vx * .25 + (this.random() - .5), vy: .7 + this.random() * .7, vz: last.vz * .25, life: 330, size: 1.6, color: '#d9cfae', ground: true, paper: false }));
    }
  }

  end(end: PointEnd, calm: boolean): void {
    this.ended = { ...end, age: 0 }; this.from = this.camera; this.stop = 0;
    if (calm || end.winner !== 'near' || end.fault || !(end.set || end.game)) return;
    const colors = ['#ffd447', '#7fe0cf', '#ff9957', '#f4f1e4', '#8fb8ff'];
    this.throwBits(end.set ? 70 : 26, () => ({ x: (this.random() - .5) * 9, y: 3.6 + this.random() * 2.6, z: 1 + this.random() * 7, vx: (this.random() - .5) * 1.4, vy: -.2 - this.random() * .8, vz: 0,
      life: 2000 + this.random() * 1400, size: 4, color: colors[Math.floor(this.random() * colors.length)]!, ground: false, paper: true }));
  }

  /** Share of real time the point advances at: a breath at the moment of a very hard hit. The ticks are the same ones. */
  pace(): number { return this.stop > 0 ? .12 : 1; }
  /** Something still moves although the sporting picture stands still. */
  get moving(): boolean { return this.tension !== undefined || Boolean(this.ended && this.ended.age < 5000) || this.away < EASE_OUT_MS || this.bits.length > 0 || this.hits.length > 0 || this.ripples.length > 0 || this.punch < PUNCH_MS; }

  advance(ms: number): void {
    if (this.tension !== undefined && this.away >= EASE_OUT_MS) this.tension += ms;
    this.clock += ms; this.away += ms; this.punch += ms;
    this.stop = Math.max(0, this.stop - ms);
    if (this.ended) this.ended.age += ms;
    const dt = ms / 1000;
    for (const b of this.bits) {
      b.age += ms;
      if (b.paper) { b.vy += (-1.5 - b.vy) * dt * 2; b.x += Math.sin(b.age / 210 + b.life) * dt * .8; } else b.vy -= 9.8 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < .01 && (b.ground || b.paper)) { b.y = .01; b.vx = b.vy = b.vz = 0; }
    }
    this.bits = this.bits.filter(b => b.age < b.life);
    for (const list of [this.hits, this.ripples]) for (const h of list) h.age += ms;
    this.hits = this.hits.filter(h => h.age < TAG_MS);
    this.ripples = this.ripples.filter(r => r.age < 420);
  }

  /** The view for this frame. Whole court while the ball is in play, apart from a short knock of a hard hit. */
  view(frame: Pick<MatchRenderFrame, 'actors' | 'readyServer'>, stage: StageRect, width: number, height: number, calm: boolean): Camera {
    if (calm) return this.camera = STILL;
    if (this.ended) {
      const zoom = endZoom(this.ended), pair = frame.actors.filter(a => a.team === this.ended!.winner);
      let x = 0, y = 0;
      for (const a of pair) if (a.position.mode === 'world-3d') { const p = projectCourtToStage(a.position.x, .9, a.position.z, stage, FRAMING); x += p.x / pair.length; y += p.y / pair.length; }
      // Both winners stay in the picture: a pair that stands wide apart gets a wider view.
      const spread = Math.max(0, ...pair.map(a => a.position.mode === 'world-3d' ? Math.abs(projectCourtToStage(a.position.x, 0, a.position.z, stage, FRAMING).x - x) : 0));
      const fit = Math.max(1, Math.min(zoom, width / 2 / (spread + width * .13)));
      const to = frameOn({ x, y }, fit, width, height, this.ended.set ? .3 : .5), t = ease(this.ended.age / EASE_IN_MS);
      return this.camera = { zoom: this.from.zoom + (to.zoom - this.from.zoom) * t, x: this.from.x + (to.x - this.from.x) * t, y: this.from.y + (to.y - this.from.y) * t };
    }
    if (this.away < EASE_OUT_MS && this.from.zoom > 1) {
      const t = 1 - ease(this.away / EASE_OUT_MS);
      return this.camera = { zoom: 1 + (this.from.zoom - 1) * t, x: this.from.x * t, y: this.from.y * t };
    }
    if (this.tension !== undefined) {
      const server = frame.actors.find(a => a.id === frame.readyServer?.server)?.position;
      if (server?.mode === 'world-3d') this.server = projectCourtToStage(server.x, .9, server.z, stage, FRAMING);
      if (!this.server) return this.camera = STILL;
      return this.camera = frameOn(this.server, 1 + .09 * ease(this.tension / 1100), width, height);
    }
    if (this.punch < PUNCH_MS) {
      const left = (1 - this.punch / PUNCH_MS) ** 2 * this.punchPower, zoom = 1 + .022 * left, slack = (zoom - 1) / 2;
      const shake = (n: number) => 1 + .9 * Math.sin(this.punch / n);
      return this.camera = { zoom, x: -width * slack * shake(17), y: -height * slack * shake(13) };
    }
    return this.camera = STILL;
  }

  /** The frame with a wider trail for a hard hit, a jump under a smash and winners who jump for joy. */
  dress(frame: MatchRenderFrame, calm: boolean): MatchRenderFrame {
    const trailWeight = this.flight > POWER_SPEED ? 1.9 : 1.3, joy = this.ended && !this.ended.fault ? this.ended : undefined;
    const hop = (index: number) => {
      if (calm || !joy || joy.age < 240) return 0;
      const jumps = joy.set ? 6 : joy.key || joy.game ? 4 : 2, at = (joy.age - 240 - index * 90) / 330;
      return at < 0 || at > jumps ? 0 : Math.abs(Math.sin(at * Math.PI)) * (joy.set ? .34 : .22);
    };
    let winner = 0;
    return { ...frame, trailWeight, actors: joy && !calm ? frame.actors.map(a => a.team !== joy.winner || a.action !== 'celebrate' || a.position.mode !== 'world-3d' ? a
      : { ...a, position: { ...a.position, jumpY: hop(winner++) } }) : frame.actors };
  }

  layers(frame: MatchRenderFrame, calm: boolean): NonNullable<RendererOptions['spectacle']> {
    return {
      backdrop: (ctx, stage, court) => this.drawCrowd(ctx, stage, court, frame, calm),
      ground: (ctx, stage) => this.drawBits(ctx, stage, true),
      air: (ctx, stage) => { this.drawRipples(ctx, stage, calm); this.drawBits(ctx, stage, false); this.drawHits(ctx, stage); },
    };
  }

  private drawCrowd(ctx: CanvasRenderingContext2D, stage: StageRect, court: HTMLImageElement, frame: MatchRenderFrame, calm: boolean): void {
    if (this.sheet === undefined) this.sheet = paintCrowd() ?? null;
    if (!this.sheet) return;
    const { crop } = getCourtCalibration(FRAMING), kx = stage.width / (896 * crop.width), ky = stage.height / (1200 * crop.height);
    const X = (raw: number) => stage.x + (raw - 896 * crop.left) * kx, Y = (raw: number) => stage.y + (raw - 1200 * crop.top) * ky;
    const [front, back] = CROWD[this.club] ?? CROWD[0]!, ball = frame.ball.position;
    // Heads follow the ball, as they do along any court.
    const side = ball.mode === 'world-3d' && frame.ball.visible ? Math.max(-1, Math.min(1, ball.x / 2.5)) : 0;
    this.look += (side - this.look) * .12;
    const end = this.ended && !this.ended.fault ? this.ended : undefined, reaction = end && crowdReaction(end);
    const until = reaction === 'big' ? 2800 : reaction === 'warm' ? 1800 : reaction ? 1100 : 0;
    ctx.save();
    ctx.beginPath(); ctx.rect(X(GLASS.left), Y(GLASS.top), (GLASS.right - GLASS.left) * kx, (GLASS.floor - GLASS.top) * ky); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    for (const [count, lift, dim] of [[back, 20, .72], [front, 0, 1]] as const) {
      ctx.globalAlpha = dim;
      for (let i = 0; i < count; i++) {
        const n = i * 7 + (lift ? 3 : 0) + this.club * 5, shift = ((n * 37) % 11 - 5) * 1.3;
        const at = GLASS.left + (i + .5) * (GLASS.right - GLASS.left) / count + shift;
        const busy = Boolean(end && end.age > 120 + (n * 53) % 260 && end.age < until + (n * 29) % 300);
        const beat = Math.floor((this.clock + n * 61) / 130) % 2;
        const cheers = busy && (reaction === 'big' || (reaction === 'warm' && n % 3 === 0));
        const pose = cheers ? 2 : busy && (calm || beat) ? 1 : 0;
        const bob = calm ? 0 : cheers ? beat * 5 : (Math.floor((this.clock + n * 400) / 900) % 2) * 1.2;
        const top = GLASS.floor - ROWS * CELL + 4 - lift - bob, look = n % LOOKS, w = COLS * CELL, turn = calm ? 0 : Math.round(this.look * 1.4) * 1.5;
        // Body, then the head turned by a cell towards the ball.
        const headCells = pose === 2 ? 0 : HEAD;
        if (headCells) ctx.drawImage(this.sheet, look * COLS, pose * ROWS, COLS, headCells, X(at - w / 2 + turn), Y(top), w * kx, headCells * CELL * ky + .5);
        ctx.drawImage(this.sheet, look * COLS, pose * ROWS + headCells, COLS, ROWS - headCells, X(at - w / 2), Y(top + headCells * CELL), w * kx, (ROWS - headCells) * CELL * ky);
      }
    }
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
    for (const post of POSTS) ctx.drawImage(court, post - 5, GLASS.top, 10, GLASS.floor - GLASS.top, X(post - 5), Y(GLASS.top), 10 * kx, (GLASS.floor - GLASS.top) * ky);
  }

  private drawBits(ctx: CanvasRenderingContext2D, stage: StageRect, ground: boolean): void {
    if (!this.bits.length) return;
    ctx.save();
    for (const b of this.bits) {
      if (b.ground !== ground) continue;
      const p = projectCourtToStage(b.x, b.y, b.z, stage, FRAMING), s = Math.max(1, b.size * p.scale * stage.width / 390);
      ctx.globalAlpha = Math.min(1, (1 - b.age / b.life) * 1.8);
      ctx.fillStyle = b.color;
      const flat = b.paper ? Math.abs(Math.cos(b.age / 130 + b.life)) * .8 + .2 : 1;
      ctx.fillRect(p.x - s / 2, p.y - s * flat / 2, s, s * flat);
    }
    ctx.restore();
  }

  private drawRipples(ctx: CanvasRenderingContext2D, stage: StageRect, calm: boolean): void {
    if (calm) return;
    for (const r of this.ripples) {
      const p = projectCourtToStage(r.x, r.y, r.z, stage, FRAMING), t = r.age / 420, size = stage.width * .085 * p.scale;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = '#d6f6ff';
      for (const lag of [0, .28]) {
        const k = t - lag;
        if (k <= 0) continue;
        ctx.globalAlpha = Math.max(0, 1 - k * 1.25) * .75;
        ctx.lineWidth = 2.2 * (1 - k) + .4;
        ctx.beginPath(); ctx.ellipse(0, 0, size * k * (r.side ? .42 : 1), size * k, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawHits(ctx: CanvasRenderingContext2D, stage: StageRect): void {
    for (const h of this.hits) {
      const p = projectCourtToStage(h.x, h.y, h.z, stage, FRAMING), unit = stage.width / 390;
      ctx.save();
      if (h.age < 240) {
        const t = h.age / 240, inner = (8 + 16 * t) * unit, outer = inner + (13 + 13 * h.power) * (1 - t) * unit;
        ctx.strokeStyle = '#ffb46b'; ctx.lineCap = 'round'; ctx.lineWidth = 2.6 * (1 - t) + .6; ctx.globalAlpha = 1 - t * t;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .3, c = Math.cos(a), s = Math.sin(a); ctx.moveTo(p.x + c * inner, p.y + s * inner); ctx.lineTo(p.x + c * outer, p.y + s * outer); }
        ctx.stroke();
      }
      if (h.kmh) {
        const t = h.age / TAG_MS, text = String(h.kmh), grow = 1 + .5 * (1 - Math.min(1, h.age / 130)), size = 21 * unit * grow;
        const x = Math.min(stage.x + stage.width - 48 * unit, Math.max(stage.x + 48 * unit, p.x + (h.x < 0 ? 40 : -40) * unit));
        const y = p.y - (20 + 16 * ease(t)) * unit;
        ctx.globalAlpha = Math.min(1, (1 - t) * 3.2);
        ctx.font = `800 ${size}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
        ctx.strokeStyle = '#1a1420'; ctx.lineWidth = 4.5 * unit; ctx.fillStyle = '#ffcf6b';
        ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
        ctx.font = `700 ${9.5 * unit}px system-ui, sans-serif`; ctx.lineWidth = 3 * unit; ctx.fillStyle = '#f4f1e4';
        ctx.strokeText('km/h', x, y + 11 * unit); ctx.fillText('km/h', x, y + 11 * unit);
      }
      ctx.restore();
    }
  }
}
