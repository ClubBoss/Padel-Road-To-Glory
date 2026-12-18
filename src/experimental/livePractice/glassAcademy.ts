import type { LoadedSetup } from './careerSetup';
import type { PracticeEvent } from './simulation';
import { practiceRehearsal, practiceRehearsalHref } from './practiceRehearsal';

export function academyHref(locale: 'en' | 'ru'): string {
  return practiceRehearsalHref('glass', locale) + '&academy1=1';
}
export function academyRoute(path: string, query: URLSearchParams, career: boolean, source?: LoadedSetup['source']): boolean {
  if (query.getAll('academy1').length !== 1 || query.get('academy1') !== '1' ||
      ['proof','specialize','pairplan'].some(k => query.has(k))) return false;
  const base = new URLSearchParams(query);
  base.delete('academy1');
  return practiceRehearsal(path, base, career, source) === 'glass';
}

export type AcademyMode = 'demo' | 'manual';
export type AcademyEvidence = 'legal' | 'command';
const KEY = 'padel-academy-back-glass-v1:';
const MARK = '1';
type Preferences = Pick<Storage,'getItem'|'setItem'|'removeItem'>;

export function readAcademy(store?: Pick<Preferences,'getItem'>) {
  try {
    const storage = store ?? window.localStorage;
    return {demo:storage.getItem(KEY + 'demo') === MARK,manual:storage.getItem(KEY + 'manual') === MARK};
  } catch {
    return {demo:false,manual:false};
  }
}

export function recordAcademy(mode: AcademyMode, store?: Pick<Preferences,'getItem'|'setItem'>): boolean {
  try {
    const storage = store ?? window.localStorage;
    const key = KEY + mode;
    if (storage.getItem(key) !== MARK) storage.setItem(key,MARK);
    return storage.getItem(key) === MARK;
  } catch {
    return false;
  }
}

export function clearAcademy(store?: Preferences): boolean {
  try {
    const storage = store ?? window.localStorage;
    storage.removeItem(KEY + 'demo');
    storage.removeItem(KEY + 'manual');
    return !readAcademy(storage).demo && !readAcademy(storage).manual;
  } catch {
    return false;
  }
}

export function isAcademyStorageKey(key: string | null): boolean {
  return key === null || key === KEY + 'demo' || key === KEY + 'manual';
}

/** Evidence only. The caller owns a non-importable, fresh live attempt and
 * calls this at its real terminal event. A good return need not win the point. */
export function assessBackGlass(events: readonly PracticeEvent[]): AcademyEvidence | undefined {
  if (events.at(-1)?.kind !== 'point') return;
  const first = events.findIndex(event => event.kind === 'stroke' && event.actor === 'alex');
  if (first < 0) return;
  const strike = events[first];
  if (strike?.kind !== 'stroke' || !strike.offGlass ||
      (strike.action !== 'glass_recover_fh' && strike.action !== 'glass_recover_bh')) return;
  let floor = false;
  let glass = false;
  for (const event of events.slice(0,first)) {
    if (event.kind === 'stroke') { floor = false; glass = false; }
    if (event.kind !== 'surface' || event.team !== 'near') continue;
    if (event.surface === 'floor') floor = true;
    if (floor && event.surface === 'glass' && event.wall === 'rear_near') glass = true;
  }
  if (!glass) return;
  for (const event of events.slice(first+1)) {
    if (event.kind === 'point') return;
    if (event.kind === 'stroke') {
      if ((event.actor !== 'mia' && event.actor !== 'leo') || event.z >= 0) return;
      return strike.requested && strike.requested === strike.resolved ? 'command' : 'legal';
    }
    if (event.kind === 'surface' && event.surface === 'floor') {
      if (event.team !== 'far') return;
      return strike.requested && strike.requested === strike.resolved ? 'command' : 'legal';
    }
  }
}
