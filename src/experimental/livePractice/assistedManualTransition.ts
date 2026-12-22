/** Isolated touch handoff TEST. Fixed simulation ticks are not changed. */
export const ASSIST_DURATION_MS=240;
export const ASSIST_MIN_RATE=.3;
/** TEST-only minimum continuous active accelerated Auto time before rearming. */
export const ASSIST_ACCELERATED_DWELL_SECONDS=.5;

// Integral of smoothstep easing, from the initial rate back to 1×.
function easedIntegral(ms:number) {
  const x=Math.max(0,Math.min(1,ms/ASSIST_DURATION_MS));
  return ASSIST_DURATION_MS*(ASSIST_MIN_RATE*x+(1-ASSIST_MIN_RATE)*(x*x*x-.5*x*x*x*x));
}

export class AssistedManualTransition {
  private consumed=false;
  private started?:number;
  private cancelled?:number;

  private acceleratedDwell=0;
  private acceleratedSeen=false;
  constructor(private readonly repeatedAccelerated=false) {}

  /** Observe bounded active Auto simulation wall-time, never a paused/ready/hidden interval. */
  observeAcceleratedAuto(seconds:number,eligible:boolean) {
    if(!this.repeatedAccelerated)return;
    if(!eligible||this.active) {this.interruptAutoDwell();return;}
    // The first RAF interval may have begun before the player selected fast Auto.
    if(!this.acceleratedSeen){this.acceleratedSeen=true;return;}
    if(Number.isFinite(seconds)&&seconds>0)
      this.acceleratedDwell=Math.min(ASSIST_ACCELERATED_DWELL_SECONDS,this.acceleratedDwell+Math.min(seconds,.1));
  }

  interruptAutoDwell(){this.acceleratedDwell=0;this.acceleratedSeen=false;}

  /** The existing first live handoff remains; a repeated TEST handoff requires
   * an actual fast-to-normal takeover after a fresh continuous Auto interval. */
  start(now:number,eligible:boolean,acceleratedTakeover=false):boolean {
    const rearmed=this.repeatedAccelerated&&acceleratedTakeover&&!this.active&&this.acceleratedDwell>=ASSIST_ACCELERATED_DWELL_SECONDS;
    this.interruptAutoDwell();
    if(!eligible||(this.consumed&&!rearmed)||!Number.isFinite(now))return false;
    this.consumed=true;this.started=now;this.cancelled=undefined;
    return true;
  }

  /** Cancellation ends the future pulse, but never re-arms this rally. */
  cancel(now:number) {
    this.interruptAutoDwell();
    if(this.started!==undefined)this.cancelled=Math.min(this.cancelled??Infinity,now);
  }

  get active():boolean{return this.started!==undefined&&this.cancelled===undefined;}

  resetRally() {this.interruptAutoDwell();this.consumed=false;this.started=undefined;this.cancelled=undefined;}

  /** Only credit the current bounded wall-time interval; no debt or catch-up.
   * Integration across a partial frame makes the same easing at any RAF rate. */
  elapsed(now:number,seconds:number):number {
    const started=this.started;
    if(started===undefined||seconds<=0)return seconds;
    const end=Math.min(started+ASSIST_DURATION_MS,this.cancelled??Infinity);
    const from=Math.max(started,now-seconds*1000),to=Math.min(end,now);
    const slowdown=to>from?(to-from)-(easedIntegral(to-started)-easedIntegral(from-started)):0;
    if(now>=end){this.started=undefined;this.cancelled=undefined;}
    return Math.max(0,seconds-slowdown/1000);
  }
}
