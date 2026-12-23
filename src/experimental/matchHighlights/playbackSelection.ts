import type { LiveMatchRecord } from '../liveSettlement/record';

// The career clock publishes freshly decoded objects even when the saved match is
// identical. The viewer owns exactly one selection; this is NOT settlement proof.
// The dedicated verifier still replays this complete record on every explicit open.
export function capturePlayback(record:LiveMatchRecord) {
  const bytes=JSON.stringify(record);
  return {bytes,record:JSON.parse(bytes) as LiveMatchRecord};
}
export function isSamePlayback(selection:ReturnType<typeof capturePlayback>,record:LiveMatchRecord) {
  // Saved records are JSON. A changed key order conservatively asks for a fresh open.
  return selection.bytes===JSON.stringify(record);
}
