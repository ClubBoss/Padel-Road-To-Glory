/**
 * Integrity digest for live records. This detects corruption and accidental edits; it is NOT a security boundary:
 * the career is a local single-player save, and validity is established by deterministic replay, not by the digest.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return '{' + entries.map(([k, v]) => JSON.stringify(k) + ':' + canonicalJson(v)).join(',') + '}';
}

/** cyrb53: 53-bit non-cryptographic hash, deterministic across engines (integer arithmetic only). */
export function hash53(text: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

export const digestOf = (value: unknown): string => hash53(canonicalJson(value));

/** Deterministic non-zero kernel seed for the i-th serve attempt of a setup: the player cannot choose seeds. */
export function liveSeed(setupSeed: string, attemptIndex: number): number {
  return (parseInt(hash53(setupSeed + '#' + attemptIndex).slice(-8), 16) >>> 0) || 1;
}
