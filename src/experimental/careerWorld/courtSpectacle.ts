import { getCourtCalibration, projectCourtToStage, type StageRect } from '../integratedMatch/courtProjection';
import type { MatchRenderFrame, RendererOptions } from '../integratedMatch/PadelMatchRenderer';
import type { CrowdReaction } from '../../adapters/audio/crowdSound';
import type { Athlete, PracticeEvent } from '../livePractice/simulation';
import { CourtGait } from './courtGait';
import { CourtWindup } from './courtWindup';
import type { Team } from '../livePractice/ball';
import { ballRadius } from '../integratedMatch/ballDepth';
import type { GrowthTrace } from './growthShot';
import { force, SMASH, STRONG, TRAIL, weightOf, type Weight } from './hitWeight';
import { ducksInStands } from './duckFans';
import type { ContactQuality } from './matchFeel';
import { ELEMENT_LOOK, strokeElement, type CourtElement } from './courtElements';
import { BANNER_HIGH, bannerCloth, bannerSpots, bannerWidth, courtFame, seatsFor } from './courtFame';

/**
 * What makes a point on the Career World court worth watching: spectators behind the glass, a camera that goes to the pair
 * that won, hits that look as hard as they were. Drawing and scheduling only: it reads recorded events, and neither the
 * ticks of a point nor its input or result ever depend on it.
 */
export const POWER_SPEED = STRONG, SPEED_TAG = SMASH;
/** A long rally, about one point in four of a mature career. */
export const LONG_RALLY = 12, EPIC_RALLY = 24;
const FRAMING = 'Cplus';
const STOP_MS = 85, SMASH_STOP_MS = 115, PUNCH_MS = 260, TAP_MS = 190, NET_MS = 620, FLASH_MS = 430, TAG_MS = 950, EASE_IN_MS = 420, EASE_OUT_MS = 380, MAX_BITS = 90, MARK_MS = 620, BOUNCE_MS = 750, QUALITY_MS = 800;
/** A new title: how long paper falls, how soon the trophy comes down, its height in the picture of a 390 px phone. */
const TITLE_MS = 6000, TITLE_BITS = 190, TROPHY_AT = 420, TROPHY_IN = 760, TROPHY_SIZE = 74;
/** The two ways of a ball after a point: when they start, how long they take, where the net stops the worse one. */
const GROWN_AT = 350, GROWN_MS = 800, NET_HIT = .6;

export interface PointEnd {
  readonly winner: Team; readonly fault: boolean; readonly key: boolean; readonly game: boolean; readonly set: boolean; readonly hits: number;
  /** The picture of the new title this set has just won. */ readonly title?: string;
}
/** How loudly the audience answers. A service fault is met with silence. Good play by the rivals gets polite applause. */
export function crowdReaction(end: PointEnd): CrowdReaction | undefined {
  if (end.fault) return undefined;
  if (end.winner === 'far') return end.set || end.hits >= LONG_RALLY ? 'warm' : 'polite';
  if (end.title) return 'roar';
  return end.set || (end.key && end.game) || end.hits >= EPIC_RALLY ? 'big' : end.key || end.game || end.hits >= LONG_RALLY ? 'warm' : 'polite';
}
/** How close the camera goes after a point. 1 is the ordinary view of the whole court. */
export const endZoom = (end: PointEnd): number => end.fault ? 1 : end.set ? 1.42 : end.key || end.game || end.hits >= EPIC_RALLY ? 1.32 : 1.2;

export interface Camera { readonly zoom: number; readonly x: number; readonly y: number }
const STILL: Camera = { zoom: 1, x: 0, y: 0 };
/** Keep `focus` as near to the middle, or to `level` of the height, as the picture allows: the edge of the drawn court never comes into view. */
export function frameOn(focus: { x: number; y: number }, zoom: number, width: number, height: number, level = .5): Camera {
  const keep = (at: number, size: number, share: number) => Math.min(0, Math.max(size - size * zoom, size * share - at * zoom));
  return { zoom, x: keep(focus.x, width, .5), y: keep(focus.y, height, level) };
}

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; color: string; ground: boolean; paper: boolean; /** Pull of the ground, 1 when absent. */ fall?: number }
interface Hit { x: number; y: number; z: number; age: number; power: number; kmh?: number; smash?: boolean }
/** A light touch of the racket on any returned ball, larger with its speed and tinted by volley/lob readability. */
interface Tap { x: number; y: number; z: number; age: number; power: number; kind: 'volley' | 'lob' | 'bandeja' | 'glass' | 'plain' }
/** Where a ball with an element left the racket or came down. */
interface Mark { x: number; y: number; z: number; age: number; element: CourtElement; floor: boolean }
interface Ripple { x: number; y: number; z: number; age: number; side: boolean; power: number }

// Spectators are pictures: public/assets/career-art/crowd/1.webp ... 9.webp, one person each in three poses side by side. A new
// picture under the same name replaces a person and nothing here changes. Brief: docs/court-spectacle.md.
const CELL = 2.05, COLS = 24, ROWS = 34, HEAD = 16, SHARP = 4;
const POSES = 3, LOOKS = 9;
export const CROWD_ART: readonly string[] = Array.from({ length: LOOKS }, (_, i) => `/assets/career-art/crowd/${i + 1}.webp`);
/** Seats behind the far glass by club. Fewer people watch a first match in the municipal hall than a night in the arena. */
export const CROWD: readonly (readonly [front: number, back: number])[] = [[10, 0], [11, 6], [12, 10], [14, 13]];

/** The empty rows above every head. */
const HEADROOM = 5;
/** A rubber duck on a head, in cells of the spectators: x, y, width, height. */
const DUCK_CELLS: readonly (readonly [number, number, number, number, string])[] = [[0, 3, 8, 3, '#ffd33d'], [1, 6, 6, 1, '#e0a51d'], [1, 0, 4, 4, '#ffd33d'], [-1, 2, 2, 1, '#ff8a3d'], [2, 1, 1, 1, '#2b2020']];

/** One sheet of everybody. A person whose file is missing leaves an empty seat; the match never waits for the pictures. */
function crowdSheet(): HTMLCanvasElement | undefined {
  const sheet = document.createElement('canvas');
  sheet.width = LOOKS * COLS * SHARP; sheet.height = POSES * ROWS * SHARP;
  const c = sheet.getContext('2d');
  if (!c) return undefined;
  c.imageSmoothingQuality = 'high';
  for (const [look, src] of CROWD_ART.entries()) {
    const art = new Image();
    art.onload = () => {
      const w = art.naturalWidth / POSES, x = look * COLS * SHARP;
      for (let pose = 0; pose < POSES; pose++) c.drawImage(art, pose * w, 0, w, art.naturalHeight, x, pose * ROWS * SHARP, COLS * SHARP, ROWS * SHARP);
      // Dusk behind the glass: the audience stays behind the players in brightness as well as in depth.
      c.save(); c.beginPath(); c.rect(x, 0, COLS * SHARP, sheet.height); c.clip();
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(20, 34, 52, .16)'; c.fillRect(x, 0, COLS * SHARP, sheet.height); c.restore();
    };
    art.src = src;
  }
  return sheet;
}

let loadedSheet: HTMLCanvasElement | null | undefined;

/** The far glass on the hall artwork (896 x 1200, the same in all four halls): its inside and the posts in front of the crowd. */
const GLASS = { left: 226, right: 670, top: 381, floor: 467 }, POSTS = [306, 397, 498, 588] as const;

export class CourtSpectacle {
  private bits: Bit[] = [];
  private hits: Hit[] = [];
  private quality?: { x: number; y: number; z: number; age: number; word: ContactQuality; still: boolean };
  private ripples: Ripple[] = [];
  private marks: Mark[] = [];
  /** Element of the ball in flight: `full` after a technique, otherwise only the tint of the hero's own stroke. */
  private charged?: { element: CourtElement; full: boolean; due: number };
  /** Where the hero aimed the ball that is in the air now. */
  private aimed?: { x: number; z: number };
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
  private flight = 0; private landed = 0;
  private trophy?: HTMLImageElement; private paperDue = 0; private papers = false;
  private readonly gait = new CourtGait();
  private readonly windup = new CourtWindup();
  private readonly steps = new Map<string, { x: number; z: number }>();

  /** Where the ball touched the floor: the depth of a shot stays readable for a moment. */
  private bounces: { x: number; z: number; age: number; power: number }[] = [];
  private taps: Tap[] = [];
  /** The net where the ball ran into it, still swinging. */
  private netHit?: { x: number; age: number; power: number };
  private signature?: 'smash' | 'bandeja' | 'lob' | 'glass';
  private rally = 0; private heavy: Weight = 'plain'; private kept = 1; private lobActive = false;

  /** A stroke of the finished point and the miss it would have been some sets ago. */
  private grown?: GrowthTrace & { age: number };

  constructor(private readonly club: number, private readonly own?: CourtElement, private readonly enhanced = false) {}

  /** A new point: the camera returns, what is in the air finishes on its own. Before a point that decides, it leans in to the server. */
  begin(key = false): void {
    this.trophy = undefined; this.papers = false; this.aimed = undefined; this.grown = undefined;
    this.ended = undefined; this.tension = key ? 0 : undefined; this.stop = 0; this.flight = 0; this.charged = undefined;
    this.rally = 0; this.signature = undefined; this.heavy = 'plain'; this.netHit = undefined; this.taps = []; this.lobActive = false; this.quality = undefined;
    this.from = this.camera; this.away = 0;
    this.speeds.clear(); this.gait.reset(); this.windup.reset(); this.steps.clear(); this.server = undefined;
  }

  private random(): number { return (this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0) / 0x100000000; }
  private throwBits(count: number, make: () => Omit<Bit, 'age'>, most = MAX_BITS): void {
    for (let i = 0; i < count && this.bits.length < most; i++) this.bits.push({ ...make(), age: 0 });
  }

  /** One recorded event. `calm`: reduced motion or an accelerated pace, where only the flight itself is shown. */
  event(e: PracticeEvent, calm: boolean): void {
    if (e.kind === 'serve' && this.tension !== undefined) { this.tension = undefined; this.from = this.camera; this.away = 0; }
    if (e.kind === 'stroke') {
      this.flight = e.incoming > 0 ? e.speed : 0;
      this.signature = e.incoming <= 0 ? undefined : e.offGlass ? 'glass'
        : e.action === 'smash' || e.action === 'bandeja' || e.action === 'lob' ? e.action : undefined;
      this.rally++; this.kept = 1; this.heavy = e.incoming > 0 ? weightOf(e.speed, e.action) : 'plain';
      const tapKind = this.enhanced && e.offGlass ? 'glass' : e.action === 'lob' ? 'lob'
        : this.enhanced && e.action === 'bandeja' ? 'bandeja'
        : e.action === 'volley_fh' || e.action === 'volley_bh' ? 'volley' : 'plain';
      this.lobActive = e.action === 'lob';
      if (!calm && e.incoming > 0) this.taps = [{ x: e.x, y: e.y, z: e.z, age: 0, power: force(e.speed), kind: tapKind }];
      this.aimed = e.actor === 'alex' && e.target && e.resolved && e.resolved !== 'auto' ? { x: e.target.x, z: e.target.z } : undefined;
      const played = strokeElement(e), element = played ?? (e.actor === 'alex' && e.incoming > 0 ? this.own : undefined);
      this.charged = element && { element, full: Boolean(played), due: 0 };
      if (played && !calm) this.mark(e, played, false);
      if (calm || e.incoming <= 0 || e.speed <= POWER_SPEED) return;
      const power = Math.min(1, (e.speed - POWER_SPEED) / 9);
      const smash = this.heavy === 'smash';
      this.hits.push({ x: e.x, y: e.y, z: e.z, age: 0, power, ...(smash ? { smash } : {}), ...(e.speed > SPEED_TAG ? { kmh: Math.round(e.speed * 3.6) } : {}) });
      if (this.hits.length > 2) this.hits.shift();
      this.stop = smash ? SMASH_STOP_MS : e.speed > SPEED_TAG ? STOP_MS : 0;
      this.punch = 0; this.punchPower = smash ? .8 + .5 * power : 0.4 + 0.4 * power;
      this.throwBits(7 + Math.round(power * 6), () => { const a = this.random() * Math.PI * 2, v = 2.4 + this.random() * 4;
        return { x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, vz: 0, life: 260 + this.random() * 180, size: 1.6, color: this.pick(element ? ELEMENT_LOOK[element].bits : ['#ffd9a0', '#ff9957']), ground: false, paper: false }; });
    } else if (e.kind === 'surface' && e.surface === 'floor') { this.aimed = undefined; this.lobActive = false; this.bounces.push({ x: e.x, z: e.z, age: 0, power: force(this.flight * this.kept) }); if (this.bounces.length > 2) this.bounces.shift(); }
    if (e.kind === 'surface') { this.landed = this.flight * this.kept; this.kept *= .72; }
    if (e.kind === 'surface' && !calm) {
      if (e.surface === 'floor') {
        if (this.charged?.full) { this.mark(e, this.charged.element, true); this.charged.full = false; }
        const hard = this.landed > POWER_SPEED;
        this.throwBits(hard ? 12 : 4, () => { const a = this.random() * Math.PI * 2, v = (hard ? 1.6 : .7) * (.5 + this.random());
          return { x: e.x, y: .03, z: e.z, vx: Math.cos(a) * v, vy: (hard ? 2.6 : 1.3) * (.4 + this.random() * .6), vz: Math.sin(a) * v, life: hard ? 520 : 340, size: hard ? 2 : 1.4, color: this.random() < .6 ? '#8fd0e4' : '#d9cfae', ground: true, paper: false }; });
      } else if (e.surface === 'glass') {
        this.ripples.push({ x: e.x, y: e.y, z: e.z, age: 0, side: e.wall === 'side_left' || e.wall === 'side_right', power: force(this.landed) });
        if (this.ripples.length > 3) this.ripples.shift();
        // A smash into the glass shakes the picture a little, less than the hit itself.
        if (this.landed > 20 && this.punch >= PUNCH_MS) { this.punch = 0; this.punchPower = .5; }
      } else if (e.surface === 'net') this.netHit = { x: e.x, age: 0, power: .45 + .55 * force(this.landed) };
    }
  }

  /** Match Feel TEST: how comfortably Alex met this ball, by the racket for a moment. */
  contact(e: Readonly<{ x: number; y: number; z: number }>, word: ContactQuality | undefined, still: boolean): void {
    this.quality = word && { x: e.x, y: e.y, z: e.z, age: 0, word, still };
  }

  /** Who turns for the coming ball. Once per tick. */
  prepare(point: Parameters<CourtWindup['advance']>[0]): void { this.windup.advance(point); }

  /** Sand of the turf under a hard stop or a sharp turn. Once per tick, from recorded movement. */
  feet(athletes: readonly Pick<Athlete, 'id' | 'x' | 'z' | 'vx' | 'vz'>[], calm: boolean): void {
    for (const a of athletes) {
      const last = this.speeds.get(a.id);
      this.speeds.set(a.id, { vx: a.vx, vz: a.vz });
      if (calm || !last || Math.hypot(last.vx, last.vz) < 2.6 || Math.hypot(a.vx - last.vx, a.vz - last.vz) < .3 || this.random() > .4) continue;
      this.throwBits(2, () => ({ x: a.x + (this.random() - .5) * .3, y: .02, z: a.z, vx: last.vx * .25 + (this.random() - .5), vy: .7 + this.random() * .7, vz: last.vz * .25, life: 330, size: 1.6, color: '#d9cfae', ground: true, paper: false }));
    }
  }

  /** A new title is being celebrated: shown in full at any pace of the match. */
  get grand(): boolean { return Boolean(this.ended?.title); }

  end(end: PointEnd, calm: boolean): void {
    this.trophy = undefined; this.paperDue = 0; this.papers = false;
    if (end.title && end.winner === 'near') { this.trophy = new Image(); this.trophy.src = end.title; }
    this.ended = { ...end, age: 0 }; this.from = this.camera; this.stop = 0;
    if (calm || end.winner !== 'near' || end.fault || !(end.set || end.game)) return;
    this.papers = this.grand;
    this.paper(end.set ? 70 : 26);
  }

  /** After `end`: draws the ball as it went and as it would have gone. */
  compare(shot: GrowthTrace): void { this.grown = { ...shot, age: 0 }; }

  private paper(count: number): void {
    const gold = this.grand, colors = gold ? ['#ffd447', '#ffe89a', '#f6b73c', '#f4f1e4', '#7fe0cf'] : ['#ffd447', '#7fe0cf', '#ff9957', '#f4f1e4', '#8fb8ff'];
    this.throwBits(count, () => ({ x: (this.random() - .5) * 9, y: 3.6 + this.random() * 2.6, z: 1 + this.random() * 7, vx: (this.random() - .5) * 1.4, vy: -.2 - this.random() * .8, vz: 0,
      life: 2000 + this.random() * 1400, size: 4, color: colors[Math.floor(this.random() * colors.length)]!, ground: false, paper: true }), gold ? TITLE_BITS : MAX_BITS);
  }

  /** Share of real time the point advances at: a breath at the moment of a very hard hit. The ticks are the same ones. */
  pace(): number { return this.stop > 0 ? .12 : 1; }
  /** Something still moves although the sporting picture stands still. */
  get moving(): boolean { return this.tension !== undefined || Boolean(this.ended && this.ended.age < (this.grand ? TITLE_MS + 2000 : 5000)) || this.away < EASE_OUT_MS || Boolean(this.quality) || this.bits.length > 0 || this.hits.length > 0 || this.ripples.length > 0 || this.marks.length > 0 || this.punch < PUNCH_MS; }

  advance(ms: number): void {
    if (this.tension !== undefined && this.away >= EASE_OUT_MS) this.tension += ms;
    this.clock += ms; this.away += ms; this.punch += ms;
    this.stop = Math.max(0, this.stop - ms);
    if (this.ended) this.ended.age += ms;
    if (this.grown) this.grown.age += ms;
    if (this.papers && this.ended && this.ended.age < TITLE_MS) { this.paperDue += ms; if (this.paperDue > 260) { this.paperDue = 0; this.paper(12); } }
    const dt = ms / 1000;
    for (const b of this.bits) {
      b.age += ms;
      if (b.paper) { b.vy += (-1.5 - b.vy) * dt * 2; b.x += Math.sin(b.age / 210 + b.life) * dt * .8; } else b.vy -= 9.8 * (b.fall ?? 1) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < .01 && (b.ground || b.paper)) { b.y = .01; b.vx = b.vy = b.vz = 0; }
    }
    this.bits = this.bits.filter(b => b.age < b.life);
    for (const list of [this.hits, this.ripples, this.marks, this.bounces, this.taps]) for (const h of list) h.age += ms;
    this.hits = this.hits.filter(h => h.age < TAG_MS);
    this.taps = this.taps.filter(t => t.age < TAP_MS);
    if (this.quality && (this.quality.age += ms) > QUALITY_MS) this.quality = undefined;
    if (this.netHit && (this.netHit.age += ms) > NET_MS) this.netHit = undefined;
    this.ripples = this.ripples.filter(r => r.age < 420);
    this.marks = this.marks.filter(m => m.age < MARK_MS);
    this.bounces = this.bounces.filter(b => b.age < BOUNCE_MS);
    if (this.charged) this.charged.due += dt * ELEMENT_LOOK[this.charged.element].rate;
  }

  /** The view for this frame. Whole court while the ball is in play, apart from a short knock of a hard hit. */
  view(frame: Pick<MatchRenderFrame, 'actors' | 'readyServer'>, stage: StageRect, width: number, height: number, calm: boolean): Camera {
    if (calm) return this.camera = STILL;
    if (this.ended) {
      const zoom = this.enhanced ? Math.min(endZoom(this.ended), width <= 360 ? 1.05 : 1.12) : endZoom(this.ended), pair = frame.actors.filter(a => a.team === this.ended!.winner);
      let x = 0, y = 0;
      for (const a of pair) if (a.position.mode === 'world-3d') { const p = projectCourtToStage(a.position.x, .9, a.position.z, stage, FRAMING); x += p.x / pair.length; y += p.y / pair.length; }
      // Both winners stay in the picture: a pair that stands wide apart gets a wider view.
      const spread = Math.max(0, ...pair.map(a => a.position.mode === 'world-3d' ? Math.abs(projectCourtToStage(a.position.x, 0, a.position.z, stage, FRAMING).x - x) : 0));
      const fit = Math.max(1, Math.min(zoom, width / 2 / (spread + width * .13)));
      const focused = frameOn({ x, y }, fit, width, height, this.enhanced ? .42 : this.ended.set ? .3 : .5);
      // Keep the stands at their resting height. Moving that band upward
      // puts faces behind the score and tactics even when they're on canvas.
      const { crop } = getCourtCalibration(FRAMING);
      const standY = stage.y + (GLASS.top / 1200 - crop.top) * stage.height / crop.height;
      const to = this.enhanced ? { ...focused, y: Math.max(focused.y, standY * (1 - fit)) } : focused;
      const t = ease(this.ended.age / EASE_IN_MS);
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
      return this.camera = frameOn(this.server, 1 + (this.enhanced ? .045 : .09) * ease(this.tension / 1100), width, height);
    }
    if (this.punch < PUNCH_MS) {
      const left = (1 - this.punch / PUNCH_MS) ** 2 * this.punchPower, zoom = 1 + .022 * left, slack = (zoom - 1) / 2;
      const shake = (n: number) => 1 + .9 * Math.sin(this.punch / n);
      return this.camera = { zoom, x: -width * slack * shake(17), y: -height * slack * shake(13) };
    }
    return this.camera = STILL;
  }

  /** The frame with a wider trail for a hard hit, real steps and winners who jump for joy. */
  dress(frame: MatchRenderFrame, calm: boolean): MatchRenderFrame {
    const trailWeight = TRAIL[this.heavy], joy = this.ended && !this.ended.fault ? this.ended : undefined;
    const hop = (index: number) => {
      if (calm || !joy || joy.age < 240) return 0;
      const jumps = joy.title ? 14 : joy.set ? 6 : joy.key || joy.game ? 4 : 2, at = (joy.age - 240 - index * 90) / 330;
      return at < 0 || at > jumps ? 0 : Math.abs(Math.sin(at * Math.PI)) * (joy.set ? .34 : .22);
    };
    let winner = 0;
    this.shed(frame, calm);
    const gait = this.gait.dress(frame.actors, this.clock, id => this.windup.side(id), id => this.windup.coming(id), id => this.steps.get(id), id => this.windup.lift(id));
    const actors = !this.enhanced || calm || frame.isHoldingPoint ? gait : gait.map(actor => {
      const tick = actor.strike?.ticksToImpact;
      if (actor.action !== 'smash' || !actor.strike?.madeContact || tick === undefined || tick >= -3 || tick <= -17 ||
          actor.position.mode !== 'world-3d') return actor;
      // Brief overhead extension after confirmed contact. The contact pose and ground shadow stay anchored.
      const lift = .24 * Math.sin(Math.PI * (-tick - 3) / 14);
      return { ...actor, position: { ...actor.position, jumpY: (actor.position.jumpY ?? 0) + lift } };
    });
    const ball = this.charged ? { ...frame.ball, trailColor: ELEMENT_LOOK[this.charged.element].trail } : frame.ball;
    const arc = this.ended ? undefined : this.windup.arc();
    // The trail of an earned element outranks the colour of the stroke: the player built it.
    const signature = this.enhanced && !this.charged ? this.signature : undefined;
    return { ...frame, ballDepth: true, ...(this.enhanced ? { enhancedCourtFeel: true, shotSignature: signature } as const : {}), ...(arc ? { a633Reach: calm ? { ...arc, flash: 0 } : arc } : {}), ball, trailWeight: this.charged?.full ? 2.2 : trailWeight, actors: joy && !calm ? actors.map(a => a.team !== joy.winner || a.action !== 'celebrate' || a.position.mode !== 'world-3d' ? a
      : { ...a, position: { ...a.position, jumpY: hop(winner++) } }) : actors };
  }

  layers(frame: MatchRenderFrame, calm: boolean, showPastAim = true): NonNullable<RendererOptions['spectacle']> {
    return {
      backdrop: (ctx, stage, court) => { this.drawCrowd(ctx, stage, court, frame, calm); this.drawAmbience(ctx, stage, calm); },
      ground: (ctx, stage) => { this.drawEndGlow(ctx, stage, calm); this.drawBounces(ctx, stage, calm); this.drawLobHalo(ctx, stage, frame, calm); if (showPastAim) this.drawAimed(ctx, stage); this.drawMarks(ctx, stage, true); this.drawBits(ctx, stage, true); },
      air: (ctx, stage) => { this.drawNet(ctx, stage); this.drawGrown(ctx, stage, calm); this.drawTaps(ctx, stage); this.drawRipples(ctx, stage, calm); this.drawMarks(ctx, stage, false); this.drawBits(ctx, stage, false); this.drawHits(ctx, stage); this.drawQuality(ctx, stage); this.drawTrophy(ctx, stage, frame, calm); },
      stepped: (id, x, z) => { this.steps.set(id, { x, z }); },
    };
  }

  private drawCrowd(ctx: CanvasRenderingContext2D, stage: StageRect, court: HTMLImageElement, frame: MatchRenderFrame, calm: boolean): void {
    // One sheet for every court: a replay opens with the stands already drawn.
    if (this.sheet === undefined) this.sheet = loadedSheet ??= crowdSheet() ?? null;
    if (!this.sheet) return;
    const { crop } = getCourtCalibration(FRAMING), kx = stage.width / (896 * crop.width), ky = stage.height / (1200 * crop.height);
    const X = (raw: number) => stage.x + (raw - 896 * crop.left) * kx, Y = (raw: number) => stage.y + (raw - 1200 * crop.top) * ky;
    const fame = courtFame(), name = this.enhanced ? fame.name.trim().split(/\s+/u)[0] ?? '' : fame.name;
    const [front, back] = seatsFor(CROWD[this.club] ?? CROWD[0]!, fame.level), ducks = ducksInStands(), ball = frame.ball.position;
    // Heads follow the ball, as they do along any court.
    const side = ball.mode === 'world-3d' && frame.ball.visible ? Math.max(-1, Math.min(1, ball.x / 2.5)) : 0;
    this.look += (side - this.look) * .12;
    const end = this.ended && !this.ended.fault ? this.ended : undefined, reaction = end && crowdReaction(end);
    const watching = this.enhanced && !calm && !this.ended && frame.ball.visible && !frame.isHoldingPoint;
    const attention = watching
      ? this.rally >= EPIC_RALLY ? 3 : this.rally >= LONG_RALLY ? 2 : 1
      : 0;
    const until = reaction === 'roar' ? TITLE_MS : reaction === 'big' ? 2800 : reaction === 'warm' ? 1800 : reaction ? 1100 : 0;
    ctx.save();
    ctx.beginPath(); ctx.rect(X(GLASS.left), Y(GLASS.top), (GLASS.right - GLASS.left) * kx, (GLASS.floor - GLASS.top) * ky); ctx.clip();
    ctx.imageSmoothingEnabled = true;
    for (const [count, lift, dim] of [[back, 20, .72], [front, 0, 1]] as const) {
      ctx.globalAlpha = dim;
      for (let i = 0; i < count; i++) {
        const n = i * 7 + (lift ? 3 : 0) + this.club * 5, shift = ((n * 37) % 11 - 5) * 1.3;
        const at = GLASS.left + (i + .5) * (GLASS.right - GLASS.left) / count + shift;
        const busy = Boolean(end && end.age > 120 + (n * 53) % 260 && end.age < until + (n * 29) % 300);
        const beat = Math.floor((this.clock + n * 61) / 130) % 2;
        const cheers = busy && (reaction === 'big' || reaction === 'roar' || (reaction === 'warm' && n % 3 === 0));
        // Front and back rows look around at different rates. A few spectators
        // lean forward for a moment, then settle back into their own seat.
        const leaning = attention > 0 && (n % 4 < attention) && Math.sin(this.clock / 620 + n * .78) > .15;
        const sway = watching ? Math.sin(this.clock / (460 + n % 5 * 82) + n * .91) : 0;
        const pose = cheers ? 2 : (busy && (calm || beat) || leaning) ? 1 : 0;
        const bob = calm ? 0 : cheers ? beat * 5 : watching ? (1 + sway) * (leaning ? 3.4 : 2.2) : (Math.floor((this.clock + n * 400) / 900) % 2) * 1.2;
        const top = GLASS.floor - ROWS * CELL + 4 - lift - bob, look = n % LOOKS, w = COLS * CELL, turn = calm ? 0 : Math.round(this.look * (watching ? 3.1 : 1.4) + sway * 1.75) * 1.5;
        // Body, then the head turned by a cell towards the ball.
        const headCells = pose === 2 ? 0 : HEAD;
        if (headCells) ctx.drawImage(this.sheet, look * COLS * SHARP, pose * ROWS * SHARP, COLS * SHARP, headCells * SHARP, X(at - w / 2 + turn), Y(top), w * kx, headCells * CELL * ky + .5);
        ctx.drawImage(this.sheet, look * COLS * SHARP, (pose * ROWS + headCells) * SHARP, COLS * SHARP, (ROWS - headCells) * SHARP, X(at - w / 2 + sway * 2.5), Y(top + headCells * CELL), w * kx, (ROWS - headCells) * CELL * ky);
        if (ducks && n % 3 === 1) for (const [x, y, dw, dh, color] of DUCK_CELLS) { ctx.fillStyle = color; ctx.fillRect(X(at + turn * +(pose !== 2) + (x - 4) * CELL), Y(top + (y + HEADROOM - 5) * CELL), dw * CELL * kx + .3, dh * CELL * ky + .3); }
      }
    }
    if (!this.enhanced && !calm && !end && this.rally >= LONG_RALLY) {
      // A long rally: somebody in the front row takes a picture now and then.
      const turn = Math.floor(this.clock / FLASH_MS), age = this.clock % FLASH_MS, i = (turn * 7 + 3) % front;
      if (age < 130) {
        const size = 10 * (1 - age / 130) + 3, cx = X(GLASS.left + (i + .5) * (GLASS.right - GLASS.left) / front), cy = Y(GLASS.floor - ROWS * CELL * .5);
        ctx.globalAlpha = 1 - age / 160; ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let a = 0; a < 8; a++) { const r = a % 2 ? size * .22 : size, w = a * Math.PI / 4; ctx.lineTo(cx + Math.cos(w) * r * kx * 1.6, cy + Math.sin(w) * r * kx * 1.6); }
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
    for (const post of POSTS) ctx.drawImage(court, post - 5, GLASS.top, 10, GLASS.floor - GLASS.top, X(post - 5), Y(GLASS.top), 10 * kx, (GLASS.floor - GLASS.top) * ky);
    // The player's own people hang the name low on the glass during play and lift it for a point won.
    const joy = end && end.winner === 'near' && reaction && end.age < until, wide = bannerWidth(name);
    for (const [i, at] of bannerSpots(name, fame.level, [GLASS.left, ...POSTS, GLASS.right]).entries()) {
      const cloth = bannerCloth(name, i), wave = calm ? 0 : Math.sin(this.clock / (joy ? 90 : 900) + i * 2) * (joy ? 3 : 1);
      if (cloth) ctx.drawImage(cloth, X(at - wide / 2), Y(GLASS.floor - BANNER_HIGH - 2 - (joy && !this.enhanced ? 44 : 0) + wave), wide * kx, BANNER_HIGH * ky);
    }
  }

  /** Subtle winning-side court floor celebration wash after a scored point (disabled in reduced motion). */
  private drawEndGlow(ctx: CanvasRenderingContext2D, stage: StageRect, calm: boolean): void {
    if (!this.enhanced || calm || !this.ended || this.ended.fault || this.ended.age > 1700) return;
    const t = this.ended.age / 1700;
    const alpha = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * (1 - t) * (this.ended.set ? 0.24 : 0.16);
    if (alpha <= 0.005) return;
    const near = this.ended.winner === 'near';
    const center = projectCourtToStage(0, 0, near ? 4.8 : -4.8, stage, FRAMING);
    const radius = stage.width * (near ? 0.44 : 0.34);
    const grad = ctx.createRadialGradient(center.x, center.y, radius * 0.08, center.x, center.y, radius);
    grad.addColorStop(0, near ? `rgba(124, 240, 212, ${alpha.toFixed(3)})` : `rgba(248, 162, 122, ${alpha.toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(stage.x, stage.y, stage.width, stage.height);
    ctx.restore();
  }

  /** Subtle hall spotlight warmth during deciding points or long rallies — ambience only, disabled in calm mode. */
  private drawAmbience(ctx: CanvasRenderingContext2D, stage: StageRect, calm: boolean): void {
    if (calm || this.ended) return;
    const stake = this.tension !== undefined ? .1 : 0;
    const epic = this.rally >= LONG_RALLY ? Math.min(.11, .05 + (this.rally - LONG_RALLY) * .005) : 0;
    const strength = Math.max(stake, epic);
    if (strength <= 0) return;
    const pulse = .85 + .15 * Math.sin(this.clock / 650);
    const cx = stage.x + stage.width * .5, cy = stage.y + stage.height * .48;
    const grad = ctx.createRadialGradient(cx, cy, stage.width * .32, cx, cy, stage.height * .7);
    grad.addColorStop(0, 'rgba(255, 226, 150, 0)');
    grad.addColorStop(1, `rgba(12, 18, 28, ${(strength * pulse).toFixed(3)})`);
    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(stage.x, stage.y, stage.width, stage.height);
    ctx.restore();
  }

  /** High-lob floor elevation halo: keeps deep high lobs instantly readable against the turf shadow. */
  private drawLobHalo(ctx: CanvasRenderingContext2D, stage: StageRect, frame: MatchRenderFrame, calm: boolean): void {
    if (calm || !this.lobActive || !frame.ball.visible || frame.ball.position.mode !== 'world-3d') return;
    const pos = frame.ball.position;
    if (pos.y < 1.95) return;
    const p = projectCourtToStage(pos.x, 0, pos.z, stage, FRAMING), r = ballRadius(stage, p.scale, 0);
    const loft = Math.min(1, (pos.y - 1.95) / 2.2);
    ctx.save();
    ctx.translate(p.x, p.y); ctx.scale(1, .44);
    ctx.strokeStyle = '#c8f1ff';
    ctx.globalAlpha = (.24 + .26 * loft) * (frame.ball.opacity ?? 1);
    ctx.lineWidth = Math.max(1, r * .28);
    ctx.beginPath(); ctx.arc(0, 0, r * (1.8 + 1.15 * loft), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /** A ring that opens flat on the turf and a spot that stays a little longer, both as large as that part of the court is near. */
  private drawBounces(ctx: CanvasRenderingContext2D, stage: StageRect, calm: boolean): void {
    for (const b of this.bounces) {
      const p = projectCourtToStage(b.x, 0, b.z, stage, FRAMING), r = ballRadius(stage, p.scale, 0), t = b.age / BOUNCE_MS, open = calm ? .6 : ease(Math.min(1, t * 1.8));
      ctx.save();
      ctx.translate(p.x, p.y); ctx.scale(1, .42);
      ctx.fillStyle = ctx.strokeStyle = '#f4fbe0';
      ctx.globalAlpha = .5 * (1 - t); ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = .85 * (1 - t) ** 1.5; ctx.lineWidth = r * .42 * (1 - .5 * t);
      ctx.beginPath(); ctx.arc(0, 0, r * (1.2 + (1.2 + 2.4 * b.power) * open), 0, Math.PI * 2); ctx.stroke();
      if (!calm && b.power > .55 && b.age < 380) {
        // A smash comes down hard: a second, wider ring.
        const k = b.age / 380; ctx.globalAlpha = (1 - k) * .7; ctx.lineWidth = r * .3 * (1 - k) + .4;
        ctx.beginPath(); ctx.arc(0, 0, r * (2 + 6.5 * ease(k)), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** The chosen place stays marked until the ball comes down. */
  private drawAimed(ctx: CanvasRenderingContext2D, stage: StageRect): void {
    if (!this.aimed || this.ended) return;
    const p = projectCourtToStage(this.aimed.x, 0, this.aimed.z, stage, FRAMING), unit = stage.width / 390 * p.scale;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.scale(1, .5);
    ctx.strokeStyle = '#ffe89a'; ctx.fillStyle = '#ffe89a'; ctx.lineWidth = 2.6 * unit; ctx.globalAlpha = .95;
    ctx.beginPath(); ctx.arc(0, 0, 13 * unit, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 3.4 * unit, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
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

  private pick(colors: readonly string[]): string { return colors[Math.floor(this.random() * colors.length)]!; }

  private mark(at: { x: number; y: number; z: number }, element: CourtElement, floor: boolean): void {
    this.marks.push({ x: at.x, y: floor ? 0 : at.y, z: at.z, age: 0, element, floor });
    if (this.marks.length > 3) this.marks.shift();
    const { bits, fall, life } = ELEMENT_LOOK[element];
    this.throwBits(floor ? 14 : 10, () => { const a = this.random() * Math.PI * 2, v = 1.2 + this.random() * 2.2;
      return { x: at.x, y: floor ? .05 : at.y, z: at.z, vx: Math.cos(a) * v, vy: floor ? 1.4 + this.random() * 1.8 : Math.sin(a) * v, vz: floor ? Math.sin(a) * v : 0, life: life * (.8 + this.random() * .5), size: 2.4, color: this.pick(bits), ground: false, paper: false, fall }; });
  }

  /** What a ball with an element leaves behind it on the way. */
  private shed(frame: MatchRenderFrame, calm: boolean): void {
    // A step behind the ball, so that the ball itself stays yellow and easy to follow.
    const c = this.charged;
    if (!c) return;
    const at = frame.ball.trail[2] ?? frame.ball.position;
    const count = Math.floor(c.due); c.due -= count;
    if (calm || !c.full || !frame.ball.visible || at.mode !== 'world-3d') return;
    const { bits, fall, life } = ELEMENT_LOOK[c.element];
    this.throwBits(Math.min(4, count), () => ({ x: at.x + (this.random() - .5) * .16, y: at.y + (this.random() - .5) * .16, z: at.z, vx: (this.random() - .5) * .9, vy: (this.random() - .3) * .9, vz: 0,
      life: life * (.7 + this.random() * .6), size: 2.3, color: this.pick(bits), ground: false, paper: false, fall }));
  }

  /** The sign of an element: a flame's rays, a gust's open arcs, a drop's rings, a cracked ring of earth. On the floor it lies flat. */
  private drawMarks(ctx: CanvasRenderingContext2D, stage: StageRect, floor: boolean): void {
    for (const m of this.marks) {
      if (m.floor !== floor) continue;
      const p = projectCourtToStage(m.x, m.y, m.z, stage, FRAMING), t = m.age / MARK_MS, r = (9 + 22 * ease(t * 1.5)) * p.scale * stage.width / 390;
      ctx.save();
      ctx.translate(p.x, p.y); if (floor) ctx.scale(1, .42);
      ctx.strokeStyle = ELEMENT_LOOK[m.element].trail; ctx.lineCap = 'round'; ctx.globalAlpha = (1 - t) ** 1.2; ctx.lineWidth = 3.4 * (1 - t) + .8;
      const arc = (radius: number, from: number, to: number) => { ctx.beginPath(); ctx.arc(0, 0, Math.max(.1, radius), from, to); ctx.stroke(); };
      if (m.element === 'fire') { ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9 + .2, c = Math.cos(a), s = Math.sin(a), far = r * (i % 2 ? 1.25 : .95); ctx.moveTo(c * r * .55, s * r * .55); ctx.lineTo(c * far, s * far); } ctx.stroke(); }
      else if (m.element === 'air') for (let i = 0; i < 3; i++) arc(r * (.6 + i * .28), t * 3 + i * 2.1, t * 3 + i * 2.1 + 1.9);
      else if (m.element === 'water') { arc(r, 0, Math.PI * 2); arc(r * .55, 0, Math.PI * 2); }
      else for (let i = 0; i < 6; i++) arc(r * (i % 2 ? 1 : .86), i * Math.PI / 3 + .1, i * Math.PI / 3 + .82);
      ctx.restore();
    }
  }

  /** Short marks at actual contact, drawn with a different profile for each stroke. */
  private drawTaps(ctx: CanvasRenderingContext2D, stage: StageRect): void {
    for (const h of this.taps) {
      const p = projectCourtToStage(h.x, h.y, h.z, stage, FRAMING), t = h.age / TAP_MS, unit = stage.width / 390 * p.scale;
      ctx.save();
      if (h.kind === 'volley') {
        ctx.strokeStyle = '#b9f7ef'; ctx.globalAlpha = (1 - t) * (.45 + .5 * h.power); ctx.lineWidth = (1.3 + 2.2 * h.power) * (1 - t * .65) * unit;
        ctx.beginPath(); ctx.arc(p.x, p.y, (6 + (7 + 12 * h.power) * ease(t)) * unit, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#eafffc'; ctx.globalAlpha = (1 - t) * .45;
        ctx.beginPath(); ctx.arc(p.x, p.y, (3.2 * (1 - t * .5)) * unit, 0, Math.PI * 2); ctx.fill();
      } else if (h.kind === 'lob') {
        ctx.strokeStyle = '#d6f3ff'; ctx.lineCap = 'round'; ctx.globalAlpha = (1 - t) * .65; ctx.lineWidth = (1.4 + 1.2 * h.power) * (1 - t * .5) * unit;
        const rad = (9 + 14 * ease(t)) * unit;
        ctx.beginPath(); ctx.arc(p.x, p.y - 3 * t * unit, rad, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      } else if (h.kind === 'bandeja' || h.kind === 'glass') {
        const slice = h.kind === 'bandeja', spread = (9 + 11 * ease(t)) * unit;
        ctx.strokeStyle = slice ? '#ffe8b2' : '#9ef9e1';
        ctx.lineCap = 'round';
        ctx.globalAlpha = (1 - t) * .83;
        ctx.lineWidth = (1.4 + h.power) * unit;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, spread, spread * (slice ? .26 : .64), 0, -.18 * Math.PI, 1.18 * Math.PI);
        if (!slice) {
          ctx.moveTo(p.x + spread * .67, p.y);
          ctx.ellipse(p.x, p.y, spread * .67, spread * .44, 0, 0, 2 * Math.PI);
        }
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#fff6d8'; ctx.globalAlpha = (1 - t) * (.25 + .6 * h.power); ctx.lineWidth = (.8 + 2.4 * h.power) * (1 - t * .7) * unit;
        ctx.beginPath(); ctx.arc(p.x, p.y, (8 + (6 + 16 * h.power) * ease(t)) * unit, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** The tape gives way where the ball ran into the net and swings back; the threads below swing with it. */
  private drawNet(ctx: CanvasRenderingContext2D, stage: StageRect): void {
    const n = this.netHit;
    if (!n) return;
    const t = n.age / NET_MS, swing = Math.cos(t * Math.PI * 5) * (1 - t) ** 1.6 * n.power * stage.width * .03;
    const left = projectCourtToStage(n.x - 1.8, .9, 0, stage, FRAMING).x, right = projectCourtToStage(n.x + 1.8, .9, 0, stage, FRAMING).x, shade = ctx.createLinearGradient(left, 0, right, 0);
    for (const [at, alpha] of [[0, 0], [.25, .9], [.75, .9], [1, 0]] as const) shade.addColorStop(at, `rgba(251, 248, 238, ${alpha})`);
    ctx.save();
    ctx.lineCap = 'round'; ctx.strokeStyle = shade;
    for (const [height, alpha, wide] of [[.9, 1, 2.6], [.66, .5, 1], [.45, .36, 1], [.24, .22, 1]] as const) {
      ctx.globalAlpha = alpha * (1 - t); ctx.lineWidth = wide * stage.width / 390;
      ctx.beginPath();
      for (let i = -12; i <= 12; i++) {
        const x = Math.max(-5, Math.min(5, n.x + i * .15)), p = projectCourtToStage(x, height, 0, stage, FRAMING), sag = Math.cos(i / 12 * Math.PI / 2) ** 2;
        if (i === -12) ctx.moveTo(p.x, p.y + swing * sag * height); else ctx.lineTo(p.x, p.y + swing * sag * height);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Today's ball in gold from the racket over the net, and beside it the pale one that would have died in the net. */
  private drawGrown(ctx: CanvasRenderingContext2D, stage: StageRect, calm: boolean): void {
    const g = this.grown;
    if (!g || g.age < GROWN_AT && !calm) return;
    const { at, end } = g, T = end.seconds, vy = (end.y - at.y + 4.905 * T * T) / T, unit = stage.width / 390, t = calm ? 1 : Math.min(1, (g.age - GROWN_AT) / GROWN_MS);
    const spot = (x: number, y: number, z: number) => projectCourtToStage(x, y, z, stage, FRAMING);
    const cross = at.z / (at.z - end.z), netX = at.x + (end.x - at.x) * cross;
    const good = (k: number) => spot(at.x + (end.x - at.x) * k, Math.max(.03, at.y + vy * T * k - 4.905 * (T * k) ** 2), at.z + (end.z - at.z) * k);
    const old = (k: number) => spot(at.x + (netX - at.x) * k, at.y + (NET_HIT - at.y) * k + .25 * Math.sin(k * Math.PI), at.z * (1 - k));
    const dots = (path: typeof good, count: number, upTo: number, color: string, size: number, alpha: number) => { for (let i = 1; i <= count; i++) { const k = i / count; if (k > upTo) break; const p = path(k);
      ctx.globalAlpha = alpha; ctx.fillStyle = '#1a1420'; ctx.beginPath(); ctx.arc(p.x, p.y, (size + 1.1) * unit * p.scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, size * unit * p.scale, 0, Math.PI * 2); ctx.fill(); } };
    ctx.save();
    dots(old, 7, Math.min(1, t * 1.6), '#ff8d78', 2.2, .8);
    dots(good, 16, t, '#ffd447', 3, 1);
    if (t * 1.6 >= 1) {
      const p = spot(netX, NET_HIT, 0), r = 5.5 * unit * p.scale;
      ctx.globalAlpha = 1; ctx.lineCap = 'round';
      for (const [color, wide] of [['#1a1420', 5], ['#ff8d78', 2.6]] as const) { ctx.strokeStyle = color; ctx.lineWidth = wide * unit; ctx.beginPath(); ctx.moveTo(p.x - r, p.y - r); ctx.lineTo(p.x + r, p.y + r); ctx.moveTo(p.x + r, p.y - r); ctx.lineTo(p.x - r, p.y + r); ctx.stroke(); }
    }
    ctx.restore();
  }

  private drawRipples(ctx: CanvasRenderingContext2D, stage: StageRect, calm: boolean): void {
    if (calm) return;
    for (const r of this.ripples) {
      const p = projectCourtToStage(r.x, r.y, r.z, stage, FRAMING), t = r.age / 420, size = stage.width * (.045 + .085 * r.power) * p.scale;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = '#d6f6ff';
      for (const lag of [0, .28]) {
        const k = t - lag;
        if (k <= 0) continue;
        ctx.globalAlpha = Math.max(0, 1 - k * 1.25) * (.45 + .5 * r.power);
        ctx.lineWidth = (1.2 + 2.2 * r.power) * (1 - k) + .4;
        ctx.beginPath(); ctx.ellipse(0, 0, size * k * (r.side ? .42 : 1), size * k, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** The new trophy comes down over the pair that won it and stays there, in slowly turning light. */
  private drawTrophy(ctx: CanvasRenderingContext2D, stage: StageRect, frame: MatchRenderFrame, calm: boolean): void {
    const art = this.trophy, age = this.ended?.age ?? 0;
    if (!art?.complete || !art.naturalWidth || age < TROPHY_AT) return;
    let x = 0, y = 0, n = 0;
    for (const a of frame.actors) if (a.team === 'near' && a.position.mode === 'world-3d') { const p = projectCourtToStage(a.position.x, 2.2, a.position.z, stage, FRAMING); x += p.x; y += p.y; n++; }
    if (!n) return;
    const unit = stage.width / 390, t = calm ? 1 : Math.min(1, (age - TROPHY_AT) / TROPHY_IN), size = TROPHY_SIZE * unit;
    // Falls, touches down with one small bounce.
    const fall = t < .7 ? 1 - (t / .7) ** 2 : Math.sin((t - .7) / .3 * Math.PI) * .09;
    const cx = x / n, cy = y / n - size * .95 - fall * 210 * unit + (calm || t < 1 ? 0 : Math.sin(this.clock / 420) * 2 * unit);
    ctx.save();
    ctx.translate(cx, cy);
    const glow = Math.max(0, (t - .7) / .3);
    if (glow > 0) {
      const turn = calm ? 0 : this.clock / 2600, far = size * 1.25;
      const light = ctx.createRadialGradient(0, 0, size * .2, 0, 0, far);
      light.addColorStop(0, 'rgba(255, 226, 140, .62)'); light.addColorStop(1, 'rgba(255, 226, 140, 0)');
      ctx.globalAlpha = glow; ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(0, 0, far * .8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = turn + i * Math.PI / 5; ctx.moveTo(0, 0); ctx.arc(0, 0, far, a, a + .24); ctx.closePath(); }
      ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const w = size * Math.min(1, art.naturalWidth / art.naturalHeight), h = size * Math.min(1, art.naturalHeight / art.naturalWidth);
    ctx.drawImage(art, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  /** Under the racket, so that it never meets the speed of a hard hit above it. */
  private drawQuality(ctx: CanvasRenderingContext2D, stage: StageRect): void {
    const q = this.quality;
    if (!q) return;
    const p = projectCourtToStage(q.x, q.y, q.z, stage, FRAMING), unit = stage.width / 390, t = q.age / QUALITY_MS;
    const x = Math.min(stage.x + stage.width - 52 * unit, Math.max(stage.x + 52 * unit, p.x)), y = p.y + (30 - (q.still ? 0 : 6 * ease(t))) * unit;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 3.2);
    ctx.font = `800 ${15 * unit}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1a1420'; ctx.lineWidth = 4 * unit; ctx.fillStyle = q.word === 'Clean' ? '#9ff0d0' : '#ffb46b';
    ctx.strokeText(q.word.toUpperCase(), x, y); ctx.fillText(q.word.toUpperCase(), x, y);
    ctx.restore();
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
      if (h.smash && h.age < 300) {
        // A smash alone: a white core that bursts into one wide ring.
        const t = h.age / 300;
        ctx.globalAlpha = Math.max(0, 1 - h.age / 130) * .6; ctx.fillStyle = '#fffdf0';
        ctx.beginPath(); ctx.arc(p.x, p.y, 15 * unit, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1 - t; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = (5 * (1 - t) + .6) * unit;
        ctx.beginPath(); ctx.arc(p.x, p.y, (12 + 44 * ease(t)) * unit, 0, Math.PI * 2); ctx.stroke();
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
