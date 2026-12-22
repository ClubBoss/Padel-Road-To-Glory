type NetworkHint = { readonly saveData?: boolean; readonly effectiveType?: string };
/** Narrow, injectable browser surface for a cancellable presentation-only hint. */
export interface CourtPrewarmHost {
  document: {hidden: boolean};
  navigator: {connection?: NetworkHint};
  setTimeout(callback:()=>void, ms:number):number;
  clearTimeout(handle:number):void;
  requestIdleCallback?(callback:()=>void):number;
  cancelIdleCallback?(handle:number):void;
}

export function canPrewarmCourt(hidden: boolean, network?: NetworkHint): boolean {
  return !hidden && !network?.saveData && network?.effectiveType !== 'slow-2g' && network?.effectiveType !== '2g';
}

/** Never delay entry or hold the UI hostage if speculative assets fail. */
export function scheduleCourtPrewarm(host: CourtPrewarmHost, load:()=>Promise<unknown>):()=>void {
  if (!canPrewarmCourt(host.document.hidden,host.navigator.connection)) return ()=>{};
  let stopped=false;
  const run=()=>{
    if(stopped)return;
    stopped=true;
    if(canPrewarmCourt(host.document.hidden,host.navigator.connection)) void load().catch(()=>{});
  };
  if(host.requestIdleCallback && host.cancelIdleCallback) {
    const handle=host.requestIdleCallback(run);
    return ()=>{ if(!stopped)host.cancelIdleCallback!(handle);stopped=true; };
  }
  const handle=host.setTimeout(run,350);
  return ()=>{ if(!stopped)host.clearTimeout(handle);stopped=true; };
}

let warm:Promise<unknown>|undefined;
/** Existing on-demand modules and cached sprite pack, no match/reservation/recorder. */
function warmCourtAssets():Promise<unknown> {
  if(!warm) {
    warm=Promise.all([
      import('../livePractice/LivePractice'),
      import('../integratedMatch/spriteAtlas').then(m=>m.loadPadelSpritePack()),
    ]).catch(error=>{warm=undefined;throw error;});
  }
  return warm;
}

export function prewarmOrdinaryCourt():()=>void {
  const host:CourtPrewarmHost={
    document,
    navigator: navigator as Navigator & {connection?: NetworkHint},
    setTimeout:(cb,ms)=>window.setTimeout(cb,ms),
    clearTimeout:id=>window.clearTimeout(id),
    ...(typeof window.requestIdleCallback==='function' && typeof window.cancelIdleCallback==='function'
      ? {requestIdleCallback:cb=>window.requestIdleCallback(cb),cancelIdleCallback:id=>window.cancelIdleCallback(id)}
      : {}),
  };
  return scheduleCourtPrewarm(host,warmCourtAssets);
}
