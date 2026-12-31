import { RotateCcw } from 'lucide-react';
import { practiceContactText, type firstPracticeContact } from './courtContactReadout';
import type { Finish } from './ball';
import type { RehearsalContact } from './practiceRehearsal';

export type ShotDrill = 'glass' | 'volley' | 'lob' | 'smash';
export const SHOT_NAME: Readonly<Record<ShotDrill, string>> = { glass: 'Back glass', volley: 'Volley', lob: 'Lob', smash: 'Smash' };
/** One line over the court: how this shot is played. */
export const SHOT_HOW: Readonly<Record<ShotDrill, string>> = { glass: 'Off the glass · drag down and hold', volley: 'Before bounce · drag up-right and hold', lob: 'After bounce · drag down and hold', smash: 'High ball · drag up-right and hold' };
const HINT: Readonly<Record<ShotDrill, string>> = { glass: 'Aim down for the glass return.', volley: 'Aim up-right for a volley.', lob: 'Aim down for a lob.', smash: 'Aim up-right for a smash.' };
const REASON: Readonly<Record<Finish, string>> = { second_bounce: 'Second bounce', own_floor: 'Own-side bounce', direct_wall: 'Direct wall', own_mesh: 'Own-side mesh', net: 'Net', out: 'Out', service_fault: 'Serve fault' };
/** What the drill just showed. A view of the finished rally and of the star given by its own rule: it awards nothing. */
export function ShotDrillResult({ drill, star, previouslyLearned, contact, made, firstContact, won, reason, onAgain, onBack }: { drill: ShotDrill; star: boolean; previouslyLearned?: boolean; contact: RehearsalContact; made: string; firstContact?: ReturnType<typeof firstPracticeContact>; won: boolean; reason?: Finish; onAgain?: () => void; onBack?: () => void }) {
  return <>
    {star && <strong data-testid={`shot-star-${drill}`} aria-live="polite">★ {SHOT_NAME[drill]} {previouslyLearned ? "repeated" : "learned"}</strong>}
    <strong data-testid="rehearsal-contact">{star ? 'Correct first shot' : firstContact ? practiceContactText(firstContact) : contact === 'no-contact' ? 'No contact' : contact === 'missed' ? 'Another shot came out' : made}{contact === 'aimed' ? ' · Aim applied' : ''}</strong>
    {star && firstContact && <span>{practiceContactText(firstContact)}</span>}
    {!star && <span>{contact === 'aimed' ? 'First shot did not qualify. Try again.' : <>{HINT[drill]}{contact === 'contact' && ' Auto earns no star.'}</>}{previouslyLearned && " · Previously learned"}</span>}
    <span data-testid="rehearsal-point-outcome">{won ? 'Point won' : 'Point lost'}{reason ? ` · ${REASON[reason]}` : ''}</span>
    {onAgain && onBack && <div className="shot-drill-actions" data-primary={star ? 'back' : 'again'}>
      <button type="button" data-testid="academy-skill-repeat" onClick={onAgain}><RotateCcw size={16} aria-hidden="true" />Again</button>
      <button type="button" data-testid="shot-drill-back" aria-label="Back to Matchday" onClick={onBack}>Matchday</button>
    </div>}
  </>;
}
