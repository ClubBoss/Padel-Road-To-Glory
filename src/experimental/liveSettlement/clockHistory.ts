import { settledHistory, type SettledHistory } from './settledHistory';
import type { LiveMatchRecord } from './record';

let service:Worker | undefined;
let idle:ReturnType<typeof setTimeout> | undefined;
let active=0;

/** Reuse the Worker, not the answer. Every invocation sends its freshly parsed
 * record and gets a new private reply port, even for an unchanged career. */
export async function clockHistory(record:LiveMatchRecord):Promise<SettledHistory> {
  if(typeof Worker==='undefined'||typeof MessageChannel==='undefined')return settledHistory(record);
  const channel=new MessageChannel();
  let worker:Worker|undefined;
  let onFailure:(()=>void)|undefined;
  let deadline:ReturnType<typeof setTimeout>|undefined;
  clearTimeout(idle);active++;
  try {
    worker=service??=new Worker(new URL('./clockHistory.worker.ts',import.meta.url),{type:'module'});
    const current=worker;
    return await new Promise<SettledHistory>((resolve,reject)=>{
      onFailure=()=>reject(new Error('clock replay unavailable'));
      current.addEventListener('error',onFailure);
      deadline=setTimeout(onFailure,12000);
      channel.port1.onmessage=e=>resolve(e.data);
      channel.port1.onmessageerror=onFailure;
      current.postMessage(record,[channel.port2]);
    });
  } catch {
    // No optimistic acceptance or cached validity when a Worker is unsupported or fails.
    return settledHistory(record);
  } finally {
    if(worker&&onFailure)worker.removeEventListener('error',onFailure);
    clearTimeout(deadline);channel.port1.close();channel.port2.close();
    if(!--active)idle=setTimeout(()=>{service?.terminate();service=undefined;},5000);
  }
}
