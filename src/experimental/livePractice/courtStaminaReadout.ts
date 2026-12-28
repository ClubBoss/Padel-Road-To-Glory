import type { ActorId } from './simulation';

export const STAMINA_ACTORS: readonly ActorId[] = ['alex','mateo','mia','leo'];
export type CourtStaminaValue = { id: ActorId; name: string; percent: number };

/** Display only: the current reserve is already supplied by the running point. */
export function courtStaminaValues(athletes: readonly {id:ActorId;staminaV1?:number}[],name:(id:ActorId)=>string):CourtStaminaValue[]{
  return athletes.map(a=>({id:a.id,name:name(a.id),percent:Math.round((a.staminaV1??1)*100)}));
}

/** Keep the four DOM cells stable while the simulation advances; don't cause a React render per tick. */
export function syncCourtStaminaReadout(output:HTMLOutputElement,values:readonly CourtStaminaValue[],shortNames=false):void {
  for(const {id,name,percent} of values){
    const cell=output.querySelector(`[data-stamina-actor="${id}"]`);
    if(!cell)continue;
    const label=cell.querySelector('[data-stamina-name]');
    const number=cell.querySelector('[data-stamina-value]');
    const meter=cell.querySelector('meter');
    const visibleName=shortNames ? name.trim().split(/\s+/,1)[0] || name : name;
    if(label&&label.textContent!==visibleName)label.textContent=visibleName;
    const formatted=`${percent}%`;
    if(number&&number.textContent!==formatted)number.textContent=formatted;
    if(meter){
      if(meter.value!==percent)meter.value=percent;
      // The visible name and number are also available without the colored meter.
      if(meter.getAttribute('aria-label')!==name)meter.setAttribute('aria-label',name);
    }
  }
  output.dataset.staminaReady='true';
}
