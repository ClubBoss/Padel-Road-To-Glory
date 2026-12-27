import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { advanceBall, type Ball, type Contact, type Position } from './ball';
import { reachOf, speedOf, STEP, type Athlete, type PracticePoint } from './simulation';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';

export type FlightVariant = 'current' | 'comet' | 'forecast';
export function flightReadOptions(q: URLSearchParams, localCareer: boolean) {
  const one = (key: string) => localCareer && q.getAll(key).length === 1 ? q.get(key) : null;
  const v = one('flightRead');
  return { flight: (v === 'forecast' || v === 'comet' ? v : 'current') as FlightVariant, range: one('aimRead') === 'range' };
}
const xyz = ({x,y,z}: Position): Position => ({x,y,z});
const contactPosition = (e: Contact) => ({x:e.x, y:e.surface==='floor' ? COURT_WORLD.BALL_RADIUS : e.y,z:e.z});

/** A partial flight from the ball already in play. At the first possible return we
 * stop short, rather than read AI intent or promise a bounce a volley can prevent. */
export function firstLeg(ball: Readonly<Ball>, athletes: readonly Athlete[]): Position[] {
  const probe = {...ball}, path = [xyz(ball)];
  const receivers = athletes.filter(a=>a.team!==ball.hitter).map(a=>({x:a.x,z:a.z,reach:reachOf(a),speed:Math.max(speedOf(a),Math.hypot(a.vx,a.vz))}));
  for (let i=1; i<=144; i++) {
    let impact: Contact | undefined;
    const finish = advanceBall(probe, STEP, e=>{impact ??= e;});
    const renderPoint = impact ? contactPosition(impact) : probe;
    if (receivers.some(a=>Math.hypot(a.x-renderPoint.x,a.z-renderPoint.z)<=a.reach+a.speed*i*STEP)) break;
    if (impact || finish) { if (impact) path.push(renderPoint); break; }
    if (i%5===0) path.push(xyz(probe));
  }
  return path;
}

/** Observed tick samples only. A surface adds the actual corner; a racket
 * contact starts a different stroke. The newest sample is always the ball. */
export class FlightReading {
  private owner?: Readonly<PracticePoint>;
  private index = 0;
  private active = false;
  private first = false;
  private samples: Position[] = [];
  private sampleTick = -1;
  observe(p: Readonly<PracticePoint>) {
    if (this.owner!==p || p.tick<this.sampleTick) {
      this.owner=p; this.index=0; this.active=this.first=false; this.samples=[]; this.sampleTick=-1;
    }
    if (p.ready || p.result) {
      this.index=p.events.length; this.active=this.first=false; this.samples=[]; return;
    }
    for (;this.index<p.events.length;this.index++) {
      const e=p.events[this.index]!;
      if (e.kind==='stroke') { this.samples=[xyz(e)]; this.active=this.first=true; this.sampleTick=e.tick; }
      else if (e.kind==='surface' && this.active) { this.samples.unshift(contactPosition(e)); this.first=false; this.sampleTick=e.tick; }
    }
    if (this.active && p.tick-this.sampleTick>=3) { this.samples.unshift(xyz(p.ball)); this.sampleTick=p.tick; }
    // Bounded 1.8 s history at 60 Hz; old strikes can never bleed across a return.
    if (this.samples.length>36) this.samples.length=36;
  }
  history(p: Readonly<PracticePoint>) {
    if (!this.active || this.owner!==p || p.result || p.ready) return [];
    const last=this.samples[0];
    return last?.x===p.ball.x && last.y===p.ball.y && last.z===p.ball.z ? this.samples : [xyz(p.ball),...this.samples];
  }
  prediction(p: Readonly<PracticePoint>) { return this.first && this.owner===p && !p.result && !p.ready ? firstLeg(p.ball,p.athletes) : []; }
  dress(frame: MatchRenderFrame, p: Readonly<PracticePoint>, variant: FlightVariant): MatchRenderFrame {
    if (variant==='current') return frame;
    const pts=variant==='comet'?this.history(p):this.prediction(p);
    return { ...frame, flightRead:variant, projectedFlightGuide:variant==='forecast'?true:undefined, depthSortedFlight:true,
      floorBounces:variant==='forecast' ? frame.floorBounces?.filter(b=>b.kind!=='landing') : frame.floorBounces, ball:{ ...frame.ball, trail:pts.map(v=>({mode:'world-3d' as const,...v})),
        trailColor:variant==='forecast'?'#b0ebe0':frame.ball.trailColor } };
  }
}

type Preview = NonNullable<MatchRenderFrame['aimPreview']>;
/** The last actually displayed intent dissolves briefly after its own impact.
 * It is never replaced by the sampled landing; the new ball draws immediately. */
export class RangeHandoff {
  private last?: { point: Readonly<PracticePoint>; tick:number; aim:Preview };
  apply(p: Readonly<PracticePoint>, aim: Preview | undefined, reduced: boolean): Preview | undefined {
    if (p.ready || p.result || aim?.targetOnly) { this.last=undefined;return aim; }
    if (aim?.spread) {
      const out={...aim,rangeOnly:true as const};
      this.last={point:p,tick:p.tick,aim:out};return out;
    }
    const last=this.last;
    if (!reduced && last?.point===p && p.tick-last.tick<=14) {
      for(let i=p.events.length-1;i>=0;i--){
        const e=p.events[i]!;
        if(e.tick<last.tick)break;
        if(e.kind==='whiff')break;
        if(e.kind==='stroke'){
          const age=p.tick-e.tick;
          if(e.actor==='alex' && e.requested && e.tick-last.tick<=6 && age<8)
            return {...last.aim,rangeOpacity:1-(age+1)/8};
          break;
        }
      }
    }
    this.last=undefined;
    // A held direction without verified scatter does not earn an exact reticle.
    return aim ? {...aim,rangeOnly:true} : undefined;
  }
}
