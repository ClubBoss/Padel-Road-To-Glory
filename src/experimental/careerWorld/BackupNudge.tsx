import { useState } from 'react';
import { Archive, X } from 'lucide-react';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { careerNoteKey } from './careerChoice';
import './backupNudge.css';

const KEY = 'padel_rtg_career_world_backup_v1';
type Progress = Readonly<{ athlete: { createdAtMs: number }; cleared: number; matchSeq: number }>;

/** Rises once at the first title, once at the Crown and once every 30 sets: the moments worth a fresh copy. */
export const backupMoment = ({ cleared, matchSeq }: Pick<Progress, 'cleared' | 'matchSeq'>): number =>
  Number(cleared >= 1) + Number(cleared >= FRONTIERS.length) + Math.floor(matchSeq / 30);

/** The last moment this career answered, by saving a copy or closing the line. */
function answered(id: number): number {
  try {
    const note = JSON.parse(localStorage.getItem(careerNoteKey(KEY)) ?? 'null') as { id?: unknown; seen?: unknown } | null;
    return note?.id === id && typeof note.seen === 'number' ? note.seen : 0;
  } catch { return 0; }
}

export function useBackupNudge(state: Progress) {
  const id = state.athlete.createdAtMs, moment = backupMoment(state);
  const [kept, setKept] = useState<{ id: number; seen: number }>();
  const due = moment > (kept?.id === id ? kept.seen : answered(id));
  const done = () => {
    setKept({ id, seen: moment });
    try { localStorage.setItem(careerNoteKey(KEY), JSON.stringify({ id, seen: moment })); } catch { /* The line comes back next time. */ }
  };
  return { due, done };
}

/** One quiet line under Home's own actions. It opens the copy in Settings and never stands in the way. English only for now. */
export function BackupNudge({ onSave, onClose }: { onSave: () => void; onClose: () => void }) {
  return <p className="cw-backup-nudge" data-testid="cw-backup-nudge">
    <button type="button" data-testid="cw-backup-nudge-save" onClick={onSave}><Archive size={15} aria-hidden="true" /><span>Keep your career safe. <b>Save a copy</b></span></button>
    <button type="button" data-testid="cw-backup-nudge-close" aria-label="Dismiss copy reminder" onClick={onClose}><X size={16} aria-hidden="true" /></button>
  </p>;
}
