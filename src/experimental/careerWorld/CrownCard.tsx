import './crown.css';
import { Crown as CrownIcon } from 'lucide-react';
import type { CupProgress } from '../careerReputation/model';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { CUP_GATE } from '../longTerm/rankedCup';
import { crownCall, defended, type CrownCall } from './crown';
import { CUP_TITLE } from './worldPlace';
import { pairFace } from './pairFace';
import { BounceMark, GROUND_PLAY } from './GroundStrip';
import type { ReactNode } from 'react';
import type { Ground } from '../livePractice/ground';
import { GUESTS, worldPairs } from '../longTerm/callPair';
import { guestWords } from './guests';
import { EVENINGS } from './guestStories';
import type { DeltaState } from '../w19/deltaEngine';
import type { SetFact, WorldBlock } from './model';

/** Two round faces of one pair, as in the rivals' book. */
function PairFaces({ name }: { name: string }) {
  const a = pairFace(name, false), b = pairFace(name, true);
  return <span className="cw-crown-faces" aria-hidden="true">{a && <img src={a} alt="" decoding="async" />}{b && <img src={b} alt="" decoding="async" />}</span>;
}
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
/** Why this pair is here, in one line, and what they remember. Every word is read from the saved calls. */
export function crownWords(call: CrownCall): readonly [title: string, note: string] {
  const met = Object.hasOwn(call.crown.met, call.pair.id) ? call.crown.met[call.pair.id] : undefined;
  if (call.taken) return ['They hold your Crown', call.crown.past && call.crown.lost === 0 ? `Taken from ${call.crown.past}` : 'Win to take it back'];
  if (call.back) return ['They want a rematch', call.changed ? 'Back with a new game' : `You beat them ${times(met?.[0] ?? 1)}`];
  return ['They came for your Crown', `From ${call.home}`];
}
/** Match: an old friend, which evening of their story this is and what they come with. */
function GuestBand({ guest }: { guest: NonNullable<CrownCall['guest']> }) {
  return <section className="cw-crown cw-guest" data-testid="cw-guest"><img className="cw-crown-emblem" src="/assets/career-art/awards/team.webp" alt="" width={30} height={30} decoding="async" /><span className="cw-crown-text"><strong>Old friends</strong><small>{guest.come}</small></span><Evenings have={guest.evening - 1} /></section>;
}
const Evenings = ({ have }: { have: number }) => <span className="cw-evenings" role="img" aria-label={`${have} of ${EVENINGS} evenings of their story`}>{Array.from({ length: EVENINGS }, (_, i) => <i key={i} data-on={i < have || undefined} />)}</span>;
/** Match: what is at stake in this set. */
export function CrownBand({ call }: { call: CrownCall }) {
  if (call.guest) return <GuestBand guest={call.guest} />;
  const [title, note] = crownWords(call), run = call.crown.run;
  const emblem = call.taken ? '/assets/career-art/awards/defence.webp' : '/assets/career-art/awards/arena.webp';
  return <section className="cw-crown" data-testid="cw-crown" data-taken={call.taken || undefined}>
    <img className="cw-crown-emblem" src={emblem} alt="" width={30} height={30} decoding="async" /><span className="cw-crown-text"><strong>{title}</strong><small>{note}</small></span>
    {run > 0 && <span className="cw-crown-run" role="img" aria-label={`Crown defended ${run} in a row`}><b className="x2-num">{run}</b><small>in a row</small></span>}</section>;
}
/** Match after the Crown: why the pair came and how this court plays, one quiet caption under the scene. */
export function MatchStakes({ ground, call, children }: { ground: Ground; call?: CrownCall; children?: ReactNode }) {
  const guest = call?.guest, [title, note] = !call ? [GROUND_PLAY[ground], undefined] : guest ? ['Old friends', guest.come] : crownWords(call), run = call && !guest ? call.crown.run : 0;
  return <div className="cn-stakes" data-testid="cn-match-stakes" data-taken={call?.taken || undefined}>
    {call ? <img src={`/assets/career-art/awards/${guest ? 'team' : call.taken ? 'defence' : 'arena'}.webp`} alt="" width={34} height={34} decoding="async" /> : <BounceMark ground={ground} />}
    <span><strong>{title}</strong>{note && <small>{note}{run > 0 && ` · ${run} in a row`}</small>}{guest && <Evenings have={guest.evening - 1} />}{call && <small>{GROUND_PLAY[ground]}</small>}</span>{children}</div>;
}
/** What the wins for the Crown open: how many are left to the next cup, or that it has just opened. */
function roadWords(world: WorldBlock, road: Pick<CupProgress, 'gate' | 'open'> | undefined): string | undefined {
  const won = defended(world), opened = road?.open.find(tier => CUP_GATE[tier] === won), left = road?.gate && road.gate.need - won;
  return opened ? `The ${CUP_TITLE[opened]} is open` : left && left > 0 ? `${left} more win${left === 1 ? '' : 's'} open${left === 1 ? 's' : ''} the ${CUP_TITLE[road!.gate!.tier]}` : undefined;
}
/** Pairs after the Crown: who stands on the other side of the net, on the court of that set, and how far the next cup is. */
export function CrownLead({ call, world, ground, children }: { call: CrownCall; world: WorldBlock; ground: Ground | undefined; children?: ReactNode }) {
  const here = call.wait === 0, won = defended(world), next = (['open', 'regional', 'national', 'world'] as const).find(tier => CUP_GATE[tier] > won);
  const [title, note] = call.guest ? ['Old friends', call.guest.come] : crownWords(call), venue = ground === undefined ? undefined : duetMatchdayBackdrop(ground, true), faces = [pairFace(call.pair.name, false), pairFace(call.pair.name, true)];
  return <header className="cn-crown-lead" data-testid="cn-career-circuit-line" data-taken={call.taken || undefined}>
    <div className="cn-crown-scene" data-testid="cn-circuit-crown" style={venue ? { backgroundImage: `linear-gradient(0deg,#10201ff5 4%,#10201f99 42%,#10201f22 78%),url("${venue}")` } : undefined}>
      <span className="cn-crown-over"><CrownIcon size={16} aria-hidden="true" />{here ? title : call.taken ? 'They hold your Crown' : 'The Crown is yours'}</span>
      {here ? <><div className="cn-crown-pair" aria-hidden="true">{faces.map((f, i) => f && <img key={i} src={f} alt="" decoding="async" />)}</div>
        <div className="cn-crown-name" data-testid="cn-circuit-caller"><strong>{call.pair.name}</strong><small>{note}</small></div></>
        : <div className="cn-crown-name"><strong>{`Crown challenger arrives in ${call.wait} set${call.wait === 1 ? '' : 's'}`}</strong></div>}
    </div>
    {next && <div className="cn-crown-road" data-testid="cn-crown-road"><img src="/assets/career-art/awards/cups.webp" alt="" width={34} height={34} decoding="async" />
      <span><small>{CUP_TITLE[next]} opens</small><b className="x2-num" aria-label={`${won} of ${CUP_GATE[next]} Crown wins`}>{won}/{CUP_GATE[next]}</b><i aria-hidden="true"><u style={{ width: `${won / CUP_GATE[next] * 100}%` }} /></i></span></div>}
    {children}
  </header>;
}
/** Result: the Crown was kept, lost or taken back, or the next pair has arrived. One line, on the first screen. */
export function CrownResult({ state, world, fact, road }: { state: DeltaState; world: WorldBlock; fact: SetFact | undefined; road?: Pick<CupProgress, 'gate' | 'open'> }) {
  const crown = world.crown, evening = guestWords(world, fact);
  if (evening) return <p className="cw-crown-line" data-testid="cw-result-guest"><PairFaces name={evening.pair.name} /><span><strong>{evening.pair.name}</strong><small>{evening.text}</small><Evenings have={evening.evening} /></span></p>;
  if (fact?.call && crown) {
    const back = crown.run === 1 && crown.n > 1, moved = crown.holder && crown.holder.id !== fact.call.id ? crown.holder.name : undefined;
    const [title, note] = !fact.won ? moved ? ['The Crown has moved on', `${moved} took it from them`] : ['They have your Crown', 'Beat them to take it back'] : back ? ['The Crown is yours again', undefined] : ['Crown defended', crown.run > 1 ? `${crown.run} in a row${crown.run === crown.best && crown.n > crown.run ? ', your best' : ''}` : undefined];
    const way = fact.won ? roadWords(world, road) : undefined;
    const emblem = fact.won ? '/assets/career-art/awards/arena.webp' : '/assets/career-art/awards/defence.webp';
    return <p className="cw-crown-line" data-testid="cw-result-crown" data-lost={!fact.won || undefined}><img className="cw-crown-emblem" src={emblem} alt="" width={28} height={28} decoding="async" /><span><strong>{title}</strong>{note && <small>{note}</small>}{way && <small data-testid="cw-crown-road">{way}</small>}</span></p>;
  }
  const next = crownCall(state, world);
  return next && next.wait === 0 && !next.taken && (next.guest || next.crown.from === state.matchSeq)
    ? <p className="cw-crown-line" data-testid="cw-result-caller"><PairFaces name={next.pair.name} /><span><strong>{next.pair.name}</strong><small>{next.guest ? 'They have come to see you' : crownWords(next)[0]}</small></span></p> : null;
}
/** Rivals' book: the Crown and the last pairs that came for it. */
export function CrownShelf({ state, world }: { state: DeltaState; world: WorldBlock }) {
  const call = crownCall(state, world);
  if (!call || !call.crown.n) return null;
  const friends = GUESTS.filter(g => world.guests?.[g.id]).sort((a, b) => world.guests![b.id]![2] - world.guests![a.id]![2]);
  const { met, best, holder } = call.crown, last = Object.entries(met).sort((a, b) => b[1][2] - a[1][2]).slice(0, 4), names = new Map(worldPairs(String(state.athlete.createdAtMs)).map(p => [p.id, p.name]));
  return <section className="cw-crown-shelf" data-testid="cw-crown-shelf"><p><CrownIcon size={20} aria-hidden="true" /><strong>{holder ? `${holder.name} hold your Crown` : 'The Crown is yours'}</strong>{best > 0 && <small>Best run <b className="x2-num">{best}</b></small>}</p>
    <ul>{last.map(([id, [won, lost]]) => <li key={id}><PairFaces name={names.get(id) ?? ''} /><span>{names.get(id)}</span><b className="x2-num" role="img" aria-label={`${won} won, ${lost} lost`}>{won}–{lost}</b></li>)}</ul>
    {friends.length > 0 && <><p><strong>Old friends</strong></p><ul data-testid="cw-guest-shelf">{friends.map(g => <li key={g.id}><PairFaces name={g.name} /><span>{g.name}</span><Evenings have={world.guests![g.id]![0]} /></li>)}</ul></>}</section>;
}
