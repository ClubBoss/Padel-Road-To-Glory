import { recordedHighlights } from './recordedHighlights';
import type { LiveMatchRecord } from '../liveSettlement/record';

// Verification may replay a long set. Never stall input on the UI thread or touch storage.
self.onmessage = (message: MessageEvent<LiveMatchRecord>) => {
  try { self.postMessage(recordedHighlights(message.data)); }
  catch { self.postMessage([]); }
};
