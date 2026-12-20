type Orientation = EventTarget & {readonly type:string;readonly angle:number};

/** A physical turn can emit both modern and legacy notifications. Sample the
 * standard orientation before pausing to consume each actual turn once. */
export function bindCourtOrientationPause(windowEvents:EventTarget, orientation:Orientation|undefined,
  ordinary:boolean, pause:()=>void, signal:AbortSignal) {
  if (!ordinary || !orientation || typeof orientation.addEventListener!=='function' ||
      !orientation.type || !Number.isFinite(orientation.angle)) {
    windowEvents.addEventListener('orientationchange',pause,{signal});
    return;
  }
  let lastType=orientation.type,lastAngle=orientation.angle;
  const changed=()=>{
    if (lastType===orientation.type && lastAngle===orientation.angle) return;
    lastType=orientation.type;
    lastAngle=orientation.angle;
    pause();
  };
  orientation.addEventListener('change',changed,{signal});
  windowEvents.addEventListener('orientationchange',changed,{signal});
}
