import type { Finish } from './ball';
import type { RehearsalContact } from './practiceRehearsal';

export type ShotDrill = 'glass' | 'volley' | 'lob' | 'smash';
export const SHOT_NAME: Readonly<Record<ShotDrill, string>> = { glass: 'Back glass', volley: 'Volley', lob: 'Lob', smash: 'Smash' };
/** One line over the court: how this shot is played. */
export const SHOT_HOW: Readonly<Record<ShotDrill, string>> = { glass: 'Let it come off the glass, then hold and aim', volley: 'Meet it before the bounce, hold and aim', lob: 'After the bounce, hold and pull down', smash: 'High ball: hold and push up' };
const HINT: Readonly<Record<ShotDrill, string>> = { glass: 'Aim the return for a star.', volley: 'Aim the volley for a star.', lob: 'Aim down for a lob.', smash: 'Aim up for a smash.' };
const REASON: Readonly<Record<Finish, string>> = { second_bounce: 'Second bounce', own_floor: 'Own-side bounce', direct_wall: 'Direct wall', own_mesh: 'Own-side mesh', net: 'Net', out: 'Out', service_fault: 'Serve fault' };
/** What the drill just showed. A view of the finished rally and of the star given by its own rule: it awards nothing. */
export function ShotDrillResult({ drill, star, previouslyLearned, contact, made, won, reason }: { drill: ShotDrill; star: boolean; previouslyLearned?: boolean; contact: RehearsalContact; made: string; won: boolean; reason?: Finish }) {
  return <>
    {star && <strong data-testid={`shot-star-${drill}`} aria-live="polite">★ {SHOT_NAME[drill]} {previouslyLearned ? "repeated" : "learned"}</strong>}
    <strong data-testid="rehearsal-contact">{contact === 'no-contact' ? 'No contact' : contact === 'missed' ? 'Another shot came out' : made}{contact === 'aimed' ? ' · Aim applied' : ''}</strong>
    {!star && <span>{HINT[drill]}{previouslyLearned && " · Previously learned"}</span>}
    <span data-testid="rehearsal-point-outcome">{won ? 'Point won' : 'Point lost'}{reason ? ` · ${REASON[reason]}` : ''}</span>
  </>;
}
