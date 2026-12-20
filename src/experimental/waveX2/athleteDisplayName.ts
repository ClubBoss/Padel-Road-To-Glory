type NameStorage = Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export const ATHLETE_DISPLAY_NAME_MAX = 18;

export function athleteDisplayNameKey(namespace: string | undefined, career: number) {
  if (!namespace || !Number.isSafeInteger(career) || career <= 0) return;
  return 'padel:athlete-display-name:v1:' + JSON.stringify([namespace,career]);
}

function validName(raw: string) {
  const name=raw.trim().normalize('NFC');
  return name.length <= ATHLETE_DISPLAY_NAME_MAX && !/[\p{Cc}\p{Cf}]/u.test(name) ? name : undefined;
}

export function readAthleteDisplayName(key?: string, storage?: Pick<Storage,'getItem'>) {
  if (!key) return;
  try {
    const raw=(storage ?? window.localStorage).getItem(key);
    return raw && validName(raw) || undefined;
  } catch { return undefined; }
}

/** Called under the profile key's Web Lock by the editor. This never writes a save. */
export function writeAthleteDisplayName(key: string, expected: string | undefined, input: string, storage?: NameStorage) {
  const name=validName(input);
  if (name === undefined) return false;
  try {
    const store=storage ?? window.localStorage;
    if (readAthleteDisplayName(key,store) !== expected) return false;
    if (name) store.setItem(key,name);
    else store.removeItem(key);
    return readAthleteDisplayName(key,store) === (name || undefined);
  } catch { return false; }
}
