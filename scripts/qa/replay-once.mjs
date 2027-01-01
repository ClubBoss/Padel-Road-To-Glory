/**
 * Measuring only, never the game: a career script reads the same save many times per set, and each read replays its last
 * signed set from the first serve. The check is a pure function of the record, so here the last few answers are kept.
 * Use with --import after tsx. Results must be identical with and without it (docs/unified-alpha-test.md).
 */
import { registerHooks } from 'node:module';
const FROM = /function verifyLiveRecord\(/;
registerHooks({
  load(url, ctx, next) {
    const out = next(url, ctx);
    if (!/liveSettlement\/record\.ts(\?.*)?$/.test(url)) return out;
    const source = String(out.source);
    if (!FROM.test(source)) throw new Error('replay-once: verifyLiveRecord was not found in record.ts');
    return { ...out, source: source.replace(FROM, 'function verifyLiveRecordNow(') + `
const keptVerdicts = new Map();
function verifyLiveRecord(raw, now) {
  const key = JSON.stringify(raw);
  let verdict = keptVerdicts.get(key);
  if (!verdict) { verdict = verifyLiveRecordNow(raw, now); keptVerdicts.set(key, verdict); if (keptVerdicts.size > 6) keptVerdicts.delete(keptVerdicts.keys().next().value); }
  return verdict;
}
` };
  },
});
