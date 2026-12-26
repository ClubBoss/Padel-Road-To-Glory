import './crown.css';
import { Crown as CrownIcon } from 'lucide-react';
import { crownCall, type CrownCall } from './crown';
import { pairFace } from './pairFace';
import { worldPairs } from '../longTerm/callPair';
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
/** Match: what is at stake in this set. */
export function CrownBand({ call }: { call: CrownCall }) {
  const [title, note] = crownWords(call), run = call.crown.run;
  return <section className="cw-crown" data-testid="cw-crown" data-taken={call.taken || undefined}>
    <CrownIcon size={26} strokeWidth={2.2} aria-hidden="true" /><span className="cw-crown-text"><strong>{title}</strong><small>{note}</small></span>
    {run > 0 && <span className="cw-crown-run" role="img" aria-label={`Crown defended ${run} in a row`}><b className="x2-num">{run}</b><small>in a row</small></span>}</section>;
}
/** Result: the Crown was kept, lost or taken back, or the next pair has arrived. One line, on the first screen. */
export function CrownResult({ state, world, fact }: { state: DeltaState; world: WorldBlock; fact: SetFact | undefined }) {
  const crown = world.crown;
  if (fact?.call && crown) {
    const back = crown.run === 1 && crown.n > 1, moved = crown.holder && crown.holder.id !== fact.call.id ? crown.holder.name : undefined;
    const [title, note] = !fact.won ? moved ? ['The Crown has moved on', `${moved} took it from them`] : ['They have your Crown', 'Win it back in the next match'] : back ? ['The Crown is yours again', undefined] : ['Crown defended', crown.run > 1 ? `${crown.run} in a row${crown.run === crown.best && crown.n > crown.run ? ', your best' : ''}` : undefined];
    return <p className="cw-crown-line" data-testid="cw-result-crown" data-lost={!fact.won || undefined}><CrownIcon size={22} aria-hidden="true" /><span><strong>{title}</strong>{note && <small>{note}</small>}</span></p>;
  }
  const next = crownCall(state, world);
  return next && next.wait === 0 && !next.taken && next.crown.from === state.matchSeq
    ? <p className="cw-crown-line" data-testid="cw-result-caller"><PairFaces name={next.pair.name} /><span><strong>{next.pair.name}</strong><small>{crownWords(next)[0]}</small></span></p> : null;
}
/** Rivals' book: the Crown and the last pairs that came for it. */
export function CrownShelf({ state, world }: { state: DeltaState; world: WorldBlock }) {
  const call = crownCall(state, world);
  if (!call || !call.crown.n) return null;
  const { met, best } = call.crown, last = Object.entries(met).sort((a, b) => b[1][2] - a[1][2]).slice(0, 4), names = new Map(worldPairs(String(state.athlete.createdAtMs)).map(p => [p.id, p.name]));
  return <section className="cw-crown-shelf" data-testid="cw-crown-shelf"><p><CrownIcon size={20} aria-hidden="true" /><strong>{call.taken ? `${call.pair.name} hold your Crown` : 'The Crown is yours'}</strong>{best > 0 && <small>Best run <b className="x2-num">{best}</b></small>}</p>
    <ul>{last.map(([id, [won, lost]]) => <li key={id}><PairFaces name={names.get(id) ?? ''} /><span>{names.get(id)}</span><b className="x2-num" role="img" aria-label={`${won} won, ${lost} lost`}>{won}–{lost}</b></li>)}</ul></section>;
}
