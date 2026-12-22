/** Isolated touch handoff TEST. Fixed simulation ticks are not changed. */
export const ASSIST_DURATION_MS=240;
export const ASSIST_MIN_RATE=.3;

// Integral of smoothstep easing, from the initial rate back to 1×.
function easedIntegral(ms:number) {
  const x=Math.max(0,Math.min(1,ms/ASSIST_DURATION_MS));
  return ASSIST_DURATION_MS*(ASSIST_MIN_RATE*x+(1-ASSIST_MIN_RATE)*(x*x*x-.5*x*x*x*x));
}

export class AssistedManualTransition {
  private consumed=false;
  private started?:number;
  private cancelled?:number;

  /** One accepted first live Auto→Manual episode per new rally. */
  start(now:number,eligible:boolean):boolean {
    if(!eligible||this.consumed||!Number.isFinite(now))return false;
    this.consumed=true;this.started=now;this.cancelled=undefined;
    return true;
  }

  /** Cancellation ends the future pulse, but never re-arms this rally. */
  cancel(now:number) {
    if(this.started!==undefined)this.cancelled=Math.min(this.cancelled??Infinity,now);
  }

  get active():boolean{return this.started!==undefined&&this.cancelled===undefined;}

  resetRally() {this.consumed=false;this.started=undefined;this.cancelled=undefined;}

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
