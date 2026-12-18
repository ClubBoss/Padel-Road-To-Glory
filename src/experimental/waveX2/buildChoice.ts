import { practiceRehearsalHref, type PracticeBuildChoice, type ShotRehearsal } from '../livePractice/practiceRehearsal';

export type { PracticeBuildChoice as BuildChoice };
export const BUILD_CHOICES = ['power', 'agility'] as const satisfies readonly PracticeBuildChoice[];

/**
 * The two builds the existing matched practice can actually tell apart, each with the feed where its
 * extra rank changes real play (verified headlessly in buildChoice.test.ts) and the feed where the
 * other build is the better choice. Claims here are only the ones that test keeps true.
 */
export const BUILD_SITUATIONS: Readonly<Record<PracticeBuildChoice, { helps: ShotRehearsal; notBetter: ShotRehearsal }>> = {
  power: { helps: 'overhead', notBetter: 'glass' },
  agility: { helps: 'glass', notBetter: 'overhead' },
};

export const buildOtherChoice = (choice: PracticeBuildChoice): PracticeBuildChoice => choice === 'power' ? 'agility' : 'power';

export const buildPracticeHref = (choice: PracticeBuildChoice, which: 'helps' | 'notBetter', locale: 'en' | 'ru') =>
  practiceRehearsalHref(BUILD_SITUATIONS[choice][which], locale, choice);

type Read = Pick<Storage, 'getItem'>;
type Write = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const key = (namespace: string) => `${namespace}:training-focus-v1`;
export function localTrainingFocusEnabled(url: Pick<Location, 'hostname' | 'search'>): boolean {
  const query = new URLSearchParams(url.search);
  return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    query.getAll('trainingFocus1').join(',') === '1' && !query.has('offline') &&
    !query.has('localoffline') && !query.has('softAngleA1Career') && !query.has('liveChangeover1');
}

/** Optional local preference only. No career, economy or save write; malformed data reads as no choice. */
export function readBuildChoice(namespace: string | undefined, career: number, storage?: Read): PracticeBuildChoice | undefined {
  if (!namespace || !Number.isSafeInteger(career)) return;
  try {
    const raw = (storage ?? window.localStorage).getItem(key(namespace));
    const data: unknown = raw === null ? undefined : JSON.parse(raw);
    if (data && typeof data === 'object' && (data as { version?: unknown }).version === 1 &&
        (data as { career?: unknown }).career === career) {
      const choice = (data as { choice?: unknown }).choice;
      if (choice === 'power' || choice === 'agility') return choice;
    }
  } catch { /* unreadable preference: no choice */ }
}

export function writeBuildChoice(namespace: string | undefined, career: number, choice: PracticeBuildChoice | undefined, storage?: Write): boolean {
  if (!namespace || !Number.isSafeInteger(career)) return false;
  try {
    const target = storage ?? window.localStorage, id = key(namespace);
    if (!choice) { target.removeItem(id); return true; }
    const raw = JSON.stringify({ version: 1, career, choice });
    target.setItem(id, raw);
    return target.getItem(id) === raw;
  } catch { return false; }
}
