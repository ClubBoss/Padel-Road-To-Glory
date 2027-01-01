import { Play, RotateCcw } from 'lucide-react';
import { practiceContactText, type firstPracticeContact, type PracticePlacement } from './courtContactReadout';
import type { Finish } from './ball';
import { COURT_WORLD } from '../integratedMatch/courtProjection';
import type { RehearsalContact } from './practiceRehearsal';

export type ShotDrill = 'glass' | 'volley' | 'lob' | 'smash';
export const SHOT_NAME: Readonly<Record<ShotDrill, string>> = { glass: 'Back glass', volley: 'Volley', lob: 'Lob', smash: 'Smash' };
/** One line over the court: how this shot is played. */
export const SHOT_HOW: Readonly<Record<ShotDrill, string>> = { glass: 'Off the glass · drag down and hold', volley: 'Before bounce · drag up-right and hold', lob: 'After bounce · drag down and hold', smash: 'High ball · drag up-right and hold' };
/** Court advice from the actual shot type, not a claim about the opponent or a stat bonus. */
export const SHOT_USE: Readonly<Record<ShotDrill,string>> = {glass:'When a deep ball reaches the back glass, let it rebound before returning.',volley:'At the net, meet the ball before it bounces to take away their time.',lob:'When the rivals crowd the net, lift the ball over them to recover space.',smash:'Use a high, reachable ball; if it is too far back, reset instead.'};
export const SHOT_CUE: Readonly<Record<ShotDrill,string>> = {glass:'Deep ball · recover',volley:'At net · take time',lob:'Push rivals back',smash:'High ball · attack'};
const HINT: Readonly<Record<ShotDrill, string>> = { glass: 'Aim down for the glass return.', volley: 'Aim up-right for a volley.', lob: 'Aim down for a lob.', smash: 'Aim up-right for a smash.' };
const REASON: Readonly<Record<Finish, string>> = { second_bounce: 'Second bounce', own_floor: 'Own-side bounce', direct_wall: 'Direct wall', own_mesh: 'Own-side mesh', net: 'Net', out: 'Out', service_fault: 'Serve fault' };
/** Half court, seen from the player: target ring and recorded bounce/reply.
 * Solid marker is always from the actual first contact's uninterrupted flight. */
export function PlacementReceipt({ placement, learnedContact, challengeTarget }: { placement: PracticePlacement; learnedContact?: string; challengeTarget?: { depth:number; left:boolean; leftEdge:number } }) {
  const xy = ({ x, z }: PracticePlacement['target']) => [4 + (x + COURT_WORLD.HALF_W) * 6.4, 4 + (z + COURT_WORLD.HALF_L) * 6.4] as const;
  const [tx, ty] = xy(placement.target);
  const [ox, oy] = xy(placement.observed.point);
  const observed = placement.observed.kind === 'bounce' ? 'First bounce' : 'Rival contact';
  return <div className="practice-placement" data-testid="practice-placement" data-observed={placement.observed.kind}>
    <svg viewBox="0 0 72 76" role="img" aria-label={placement.observed.kind === 'bounce' ? 'Rival half of court: recorded aim and actual first bounce' : 'Rival half of court: recorded aim and rival contact before bounce'}>
      <rect x="4" y="4" width="64" height="64" rx="3" fill="#123346" stroke="#8fb8cc" strokeWidth="1.1"/>
      {challengeTarget && <rect data-testid="practice-challenge-target" x="4" y="4" width={challengeTarget.left?(challengeTarget.leftEdge+COURT_WORLD.HALF_W)*6.4:64} height={(challengeTarget.depth+COURT_WORLD.HALF_L)*6.4} fill="#4ade80" fillOpacity=".32" stroke="#74e8a6" strokeWidth="1.2" strokeDasharray="2.5 2" />}
      <path d={`M4 ${4 + (COURT_WORLD.HALF_L - COURT_WORLD.SERVICE_LINE_Z) * 6.4}H68 M36 ${4 + (COURT_WORLD.HALF_L - COURT_WORLD.SERVICE_LINE_Z) * 6.4}V68 M4 68H68`} stroke="#6e98b0" strokeWidth="1" fill="none"/>
      <line x1={tx} y1={ty} x2={ox} y2={oy} stroke="#ede2ab" strokeDasharray="2 2" strokeWidth="1.3" />
      <circle data-testid="practice-observed-mark" cx={ox} cy={oy} r="3.6" stroke="#0b1522" strokeWidth="1.3" fill="#f0c878" />
      <circle data-testid="practice-aim-mark" cx={tx} cy={ty} r="5" stroke="#93e9ff" strokeWidth="1.6" fill="none"/>
      <path d="M4 69H68" stroke="#d7e7f0" strokeWidth="2" strokeDasharray="2 1"/>
    </svg>
    <div className="practice-placement-key">
      {learnedContact && <b>{learnedContact}</b>}
      {challengeTarget && <span className="practice-placement-goal"><i data-marker="goal" aria-hidden="true" />Target zone</span>}
      <span><i data-marker="aim" aria-hidden="true" />Your aim</span>
      <span><i data-marker="recorded" aria-hidden="true" />{observed}</span>
      <small>{placement.observed.kind === 'reply' ? 'Intercepted before bounce' : 'Landed in rival half'}</small>
    </div>
  </div>;
}
/** What the drill just showed. A view of the finished rally and of the star given by its own rule: it awards nothing. */
export function ShotDrillResult({ drill, star, previouslyLearned, contact, made, firstContact, placement, won, reason, onAgain, onBack, play }: { drill: ShotDrill; star: boolean; previouslyLearned?: boolean; contact: RehearsalContact; made: string; firstContact?: ReturnType<typeof firstPracticeContact>; placement?: PracticePlacement; won: boolean; reason?: Finish; onAgain?: () => void; onBack?: () => void; play?: {rival:string;start:()=>void} }) {
  const direct=star&&play;
  return <>
    {star && <strong data-testid={`shot-star-${drill}`} aria-live="polite">★ {SHOT_NAME[drill]} {previouslyLearned ? "repeated" : "learned"}</strong>}
    <strong data-testid="rehearsal-contact">{star ? 'Correct first shot' : firstContact ? practiceContactText(firstContact) : contact === 'no-contact' ? 'No contact' : contact === 'missed' ? 'Another shot came out' : made}{contact === 'aimed' ? ' · Aim applied' : ''}</strong>
    {star && firstContact && !placement && <span>{practiceContactText(firstContact)}</span>}
    {placement && <PlacementReceipt placement={placement} learnedContact={star && firstContact ? practiceContactText(firstContact) : undefined} />}
    {!star && <span>{contact === 'aimed' ? 'First shot did not qualify. Try again.' : <>{HINT[drill]}{contact === 'contact' && ' Auto earns no star.'}</>}{previouslyLearned && " · Previously learned"}</span>}
    <span data-testid="rehearsal-point-outcome">{won ? 'Point won' : 'Point lost'}{reason ? ` · ${REASON[reason]}` : ''}</span>
    {star && <span className="shot-drill-use" data-testid="shot-drill-use">{SHOT_USE[drill]}</span>}
    {onAgain && onBack && <div className="shot-drill-actions" data-primary={direct ? 'play' : star ? 'back' : 'again'}>
      <button type="button" data-testid="academy-skill-repeat" onClick={onAgain}><RotateCcw size={16} aria-hidden="true" />Again</button>
      <button type="button" data-testid="shot-drill-back" aria-label="Back to Matchday" onClick={onBack}>Matchday</button>
      {direct && <button type="button" data-testid="shot-drill-play" aria-label={`Play the prepared set against ${direct.rival}`} onClick={direct.start}><Play size={15} aria-hidden="true"/>Play set</button>}
    </div>}
  </>;
}
