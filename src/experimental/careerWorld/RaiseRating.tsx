/** Unified Alpha TEST only: the two ways to earn rating, offered as equals. English only for now. */
import type { ReactNode, Ref } from 'react';
import { ChevronRight, Swords, Trophy } from 'lucide-react';
import { Sheet } from './Sheet';

export function RaiseRating({ ref, id, open, size, rounds, disabled, onMatch, onTournament, tournamentTestId, children }: {
  ref: Ref<HTMLDialogElement>; id: string; /** The Championship is already open. */ open?: boolean; size: number; rounds: number; disabled?: boolean; onMatch?(): void; onTournament(): void; tournamentTestId: string; children?: ReactNode;
}) {
  const pick = (go: () => void) => (e: { currentTarget: Element }) => { e.currentTarget.closest('dialog')?.close?.(); go(); };
  return <Sheet ref={ref} id={id} title={open ? 'Play for more rating' : 'Raise your rating'}>
    <div className="ag-choice">
      <p>Every set you win adds rating. A lost set takes some away.</p>
      {onMatch && <button type="button" className="ag-choice-card" data-testid={`${id}-match`} disabled={disabled} onClick={pick(onMatch)}>
        <Swords size={24} aria-hidden="true" /><span><strong>Club match</strong><small>One set against a pair of the club.</small></span><ChevronRight size={18} aria-hidden="true" />
      </button>}
      <button type="button" className="ag-choice-card" data-testid={tournamentTestId} disabled={disabled} onClick={pick(onTournament)}>
        <Trophy size={24} aria-hidden="true" /><span><strong>Knockout Tournament</strong><small>{size} pairs. Win {rounds} sets in a row, one loss and you’re out.</small></span><ChevronRight size={18} aria-hidden="true" />
      </button>
      {children}
    </div>
  </Sheet>;
}
