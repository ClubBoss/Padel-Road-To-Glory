/** One visit's explicit UI actions. New navigation cancels the old handoff;
 * the action runs only after its requested route is actually committed. */
export function newRouteHandoffs<T extends string>() {
  let visit=0, pending:{route:T;visit:number;action:()=>void}[]=[];
  return {
    cancel() {visit++;pending=[];},
    add(route:T,action:()=>void) {pending.push({route,visit,action});},
    flush(route:T) {
      const ready=pending.filter(job=>job.route===route);
      pending=pending.filter(job=>job.route!==route);
      for(const job of ready) if(job.visit===visit) job.action();
    },
  };
}
