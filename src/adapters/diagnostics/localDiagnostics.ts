/**
 * Privacy-first local-only diagnostics & lightweight error ring buffer for Padel: Road to Glory.
 * Zero network calls, zero third-party telemetry, strictly capped in isolated localStorage.
 */

export type DiagnosticEventType =
  | 'app_boot'
  | 'career_started'
  | 'feature_unlocked'
  | 'activity_started'
  | 'activity_completed'
  | 'delivery_ordered'
  | 'delivery_installed'
  | 'partner_selected'
  | 'court_preview_opened'
  | 'save_recovered'
  | 'save_conflict'
  | 'save_future_schema'
  | 'runtime_error';

export interface DiagnosticEvent {
  id: string;
  tsMs: number;
  type: DiagnosticEventType;
  detail: string;
}

export const DIAG_STORAGE_KEY = 'padel_road_to_glory_diag_v1';
const MAX_EVENTS = 60;

function readBuffer(): DiagnosticEvent[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(DIAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DiagnosticEvent[]) : [];
  } catch {
    return [];
  }
}

function writeBuffer(events: DiagnosticEvent[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(DIAG_STORAGE_KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
  } catch {
    // Ignore storage quota errors in diagnostics
  }
}

export function recordDiagnostic(type: DiagnosticEventType, detail: string, tsMs = Date.now()): void {
  const buf = readBuffer();
  buf.push({
    id: `${tsMs}_${buf.length}`,
    tsMs,
    type,
    detail: detail.slice(0, 140),
  });
  writeBuffer(buf);
}

export function getDiagnostics(): DiagnosticEvent[] {
  return readBuffer();
}

export function clearDiagnostics(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(DIAG_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

let listenersInstalled = false;

export function installGlobalErrorDiagnostics(): void {
  if (listenersInstalled || typeof window === 'undefined') return;
  listenersInstalled = true;

  window.addEventListener('error', (ev) => {
    recordDiagnostic('runtime_error', `error: ${ev.message || 'unknown'}`);
  });

  window.addEventListener('unhandledrejection', (ev) => {
    const reason =
      ev.reason instanceof Error
        ? ev.reason.message
        : typeof ev.reason === 'string'
          ? ev.reason
          : 'unhandled rejection';
    recordDiagnostic('runtime_error', `rejection: ${reason}`);
  });
}
