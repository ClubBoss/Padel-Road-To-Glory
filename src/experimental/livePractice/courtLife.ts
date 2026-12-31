import type { liveSetStatus } from './goldenPoint';
import type { ActorId, PracticeEvent } from './simulation';
import { AT_NET } from '../careerWorld/netTime';
import { rivalTendency } from '../careerWorld/matchupScout';
import type { Style } from './simulation';
import type { Camera } from '../careerWorld/courtSpectacle';

type Stroke = Extract<PracticeEvent, { kind: 'stroke' }>;
type Score = ReturnType<typeof liveSetStatus>;
type Side = 'near' | 'far';
export type CourtCall = { speaker: 'umpire' | 'partner'; text: string; speech: string };

export const firstCourtName = (name: string) => name.trim().split(/\s+/u)[0] ?? '';
export const courtPairNames = (name: string) => name.split(' & ').map(firstCourtName).join(' & ');

export function umpireCall(score: Score, previous: Pick<Score, 'games'> | undefined, serving: Side): CourtCall {
  const fault = score.fault === 'double' ? 'Double fault' : score.fault === 'fault' ? 'Fault' : undefined;
  if (score.fault === 'fault') return { speaker: 'umpire', text: 'Fault · second serve', speech: 'Fault' };
  const game = previous && score.games.some((value, i) => value > previous.games[i]!);
  const [a, b] = serving === 'near' ? score.points : [score.points[1], score.points[0]];
  const [near, far] = score.games;
  const setScore = score.winner === 'far' ? [far, near] : [near, far];
  const points = a === b ? `${a} all` : `${a}–${b}`;
  const games = near === far ? `${near} all` : `${Math.max(near, far)}–${Math.min(near, far)}`;
  const text = score.winner ? `${score.format === 'points3' ? 'Match' : 'Game and set'} · ${setScore.join('–')}`
    : game ? `Game · ${games}` : score.golden ? '40 all · deciding point' : points;
  const sayPoint = (point: string) => point === '0' && !score.tieBreak ? 'love' : point;
  const speech = score.winner ? text.replace(' · ', '. ').replace('–', ', ')
    : game ? `Game. ${games.replace('–', ', ')}`
    : a === b ? `${sayPoint(a)} all` : `${sayPoint(a)}, ${sayPoint(b)}`;
  return { speaker: 'umpire', text: fault ? `${fault} · ${text}` : text, speech: fault ? `${fault}. ${speech}` : speech };
}

export type PartnerCallText = 'Mine!' | 'Yours!' | 'Glass!';
export const partnerCall = (text: PartnerCallText): CourtCall =>
  ({ speaker: 'partner', text, speech: text === 'Yours!' ? '' : text });

/** Passive observation of the existing legal interception plan. This cannot
 * choose a receiver or promise contact. Keep the old middle-ball band and
 * suppress a new Yours call during a player's active stroke or glass readout. */
export function observedPartnerCall(input: {
  chaser: 'alex' | 'mateo' | undefined;
  ball: { x:number; z:number; vz:number };
  nearGlass: boolean; ownAim: boolean;
}): PartnerCallText | undefined {
  const { chaser, ball:{x,z,vz}, nearGlass, ownAim } = input;
  if (chaser === 'mateo' && nearGlass) return 'Glass!';
  if (nearGlass || z <= 0 || z >= 4.5 || vz <= 0 || Math.abs(x) >= .65) return;
  if (chaser === 'mateo') return 'Mine!';
  if (chaser === 'alex' && !ownAim) return 'Yours!';
}

/** The rail must not retain a directional call after the real assignment
 * changes or the display leaves a current, normal-speed live point. */
export function currentPartnerCall(text: PartnerCallText, input: {
  chaser: 'alex' | 'mateo' | undefined;
  live: boolean; ownAim: boolean;
}): boolean {
  return input.live && (text === 'Yours!' ? input.chaser === 'alex' && !input.ownAim : input.chaser === 'mateo');
}
export const servingSide = (server: ActorId): Side => server === 'alex' || server === 'mateo' ? 'near' : 'far';

export function courtShot(stroke: Stroke): string {
  if (stroke.incoming <= 0 || stroke.action === 'serve') return 'Serve';
  if (stroke.offGlass) return 'Glass return';
  switch (stroke.action) {
    case 'smash': return 'Smash';
    case 'bandeja': return 'Bandeja';
    case 'lob': return 'Lob';
    case 'volley_fh': case 'volley_bh': return 'Volley';
    case 'backhand': return 'Backhand';
    default: return 'Forehand';
  }
}

/** A miss has a last stroke too. Credit a winner only when the recorded ball went unanswered. */
export function replayFinish(events: readonly PracticeEvent[], cast?: readonly {id: string; displayName: string; team: Side}[]): string | undefined {
  const end = events.at(-1);
  if (end?.kind !== 'point') return;
  const last = [...events].reverse().find(event => event.kind === 'stroke');
  if (last?.kind !== 'stroke') return;
  const winner = end.reason === 'second_bounce' && servingSide(last.actor) === end.winner;
  // The existing label also covers older records without a terminal attribution.
  // Name a person only when the actual terminal winner and last recorded hit agree.
  const terminal = end.terminal;
  const actor = winner && terminal?.kind === 'winner' && terminal.actor === last.actor && terminal.team === end.winner
    ? cast?.find(person => person.id === terminal.actor && person.team === terminal.team) : undefined;
  const name = actor && firstCourtName(actor.displayName);
  return `${winner ? 'Winning shot' : 'Last shot'} · ${name ? name + ' · ' : ''}${courtShot(last)}`;
}

export function courtRivalHabit(rival: string, style: Style, useFrozenStyle = false) {
  const scouted = useFrozenStyle ? undefined : rivalTendency(rival);
  const type = scouted?.style ?? style;
  return { type, label: scouted?.label ?? (type === 'attacking' ? 'Net rushers' : type === 'defensive' ? 'Deep lobbers' : 'All-round pair') };
}

export function seenRivalHabit(event: Stroke, type: Style): string | undefined {
  if (servingSide(event.actor) !== 'far' || event.incoming <= 0) return;
  if (type === 'attacking' && Math.abs(event.z) <= AT_NET) return `At the net · ${courtShot(event)}`;
  if (type === 'defensive' && event.action === 'lob') return 'Lob from the rivals';
  if (type === 'balanced' && (event.offGlass || Math.abs(event.z) <= AT_NET)) return courtShot(event);
}

/** Clip the decorative ring around the rendered tag. Input still uses the real touch origin. */
export function aimNameplateClip(
  plate: { left: number; top: number; right: number; bottom: number }, camera: Camera, x: number, y: number,
): string {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return '';
  const left = Math.floor(plate.left * camera.zoom + camera.x - x + 36 - 2);
  const right = Math.ceil(plate.right * camera.zoom + camera.x - x + 36 + 2);
  const top = Math.floor(plate.top * camera.zoom + camera.y - y + 36 - 5);
  const bottom = Math.ceil(plate.bottom * camera.zoom + camera.y - y + 36 + 2);
  if (right < -8 || left > 80 || bottom < -8 || top > 80) return '';
  return `polygon(evenodd, -12px -12px, 84px -12px, 84px 84px, -12px 84px, -12px -12px, ${left}px ${top}px, ${left}px ${bottom}px, ${right}px ${bottom}px, ${right}px ${top}px, ${left}px ${top}px)`;
}
