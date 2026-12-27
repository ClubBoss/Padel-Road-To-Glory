import { recordedHighlights } from './recordedHighlights';
import type { LiveMatchRecord } from '../liveSettlement/record';

// Verification may replay a long set. Never stall input on the UI thread or touch storage.
self.onmessage = (message: MessageEvent<{record:LiveMatchRecord;showCritical:boolean;includeMoments?:boolean}>) => {
  try { self.postMessage(recordedHighlights(message.data.record,message.data.showCritical===true,message.data.includeMoments===true)); }
  catch { self.postMessage([]); }
};
