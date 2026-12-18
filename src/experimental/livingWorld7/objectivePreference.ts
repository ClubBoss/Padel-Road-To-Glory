export type ObjectiveRead = Pick<Storage,'getItem'>;
export type ObjectiveWrite = Pick<Storage,'setItem'|'removeItem'>;

/** Presentation preference only. An unavailable or full browser store must never block Play. */
export function objectivePreference<T>(key: string, decode: (value: unknown, namespace: string)=>T | undefined) {
  return {
    read(namespace: string, storage?: ObjectiveRead): T | undefined {
      try {
        const raw = (storage ?? localStorage).getItem(`${namespace}:${key}`);
        if (raw !== null) return decode(JSON.parse(raw), namespace);
      } catch { /* storage unavailable or invalid preference */ }
    },
    write(namespace: string, value: T | undefined, storage?: ObjectiveWrite) {
      try {
        const target = storage ?? localStorage;
        if (value) target.setItem(`${namespace}:${key}`,JSON.stringify(value));
        else target.removeItem(`${namespace}:${key}`);
      } catch { /* optional preference only */ }
    },
  };
}

export function resetObjectiveIfCurrent<T>(stale: T, read: () => T | undefined, clear: () => void) {
  if (JSON.stringify(stale) !== JSON.stringify(read())) return false;
  clear();
  return true;
}
