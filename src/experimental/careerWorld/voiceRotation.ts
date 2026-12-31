/** One stable presentation slot for each of six recorded encounters. Never
 * wrap a smaller list: a quiet court is preferable to repetition. Reopening
 * the same receipt gives the same line, without a new saved field or RNG. */
export const VOICE_WINDOW = 6;
export function voiceSlot<T>(lines: readonly T[], ordinal: number | undefined): T | undefined {
  if (!Number.isSafeInteger(ordinal) || ordinal! < 1 || !lines.length || lines.length > VOICE_WINDOW) return;
  const slot = (ordinal! - 1) % VOICE_WINDOW;
  return lines.find((_, index) => Math.floor(index * VOICE_WINDOW / lines.length) === slot);
}
