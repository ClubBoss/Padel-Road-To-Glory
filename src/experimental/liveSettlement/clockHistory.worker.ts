import { settledHistory } from './settledHistory';
import type { LiveMatchRecord } from './record';

// No database, claims, clock, mutation or history cache. A port belongs to one decode only.
self.onmessage=(event:MessageEvent<LiveMatchRecord>)=>{
  const port=event.ports[0];
  try { port.postMessage(settledHistory(event.data)); } finally { port.close(); }
};
