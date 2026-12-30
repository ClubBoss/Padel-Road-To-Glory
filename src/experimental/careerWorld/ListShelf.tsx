import './crown.css';
import { Check } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import { LIST_MARK, LIST_ROUNDS, pairList, type ListRow } from './ladder';
import type { WorldBlock } from './model';
import { pairFace } from './pairFace';

const Faces = ({ name }: { name: string }) => <span className="cw-crown-faces" aria-hidden="true">{[false, true].map(second => { const url = pairFace(name, second); return url ? <img key={String(second)} src={url} alt="" loading="lazy" decoding="async" /> : null; })}</span>;
const Row = ({ row, next }: { row: ListRow; next: boolean }) => <li data-beaten={row.beaten || undefined} data-next={next || undefined}>
  <b className="x2-num">{row.no}</b><span><strong>{row.pair.name}</strong><small>{next ? `Next · ${row.home}` : row.home}</small></span>
  {row.beaten ? <Check size={18} strokeWidth={3} role="img" aria-label="Beaten" /> : <span />}</li>;

/** Rivals' book: the whole list of pairs of this world, how far it has come and who is next. */
export function ListShelf({ state, world }: { state: DeltaState; world: WorldBlock }) {
  const list = pairList(state, world);
  if (!list) return null;
  const { rows, round, beaten, of, next } = list, ahead = rows.filter(r => !r.beaten).slice(0, 3), mark = Math.min(of, (Math.floor(beaten / LIST_MARK) + 1) * LIST_MARK);
  // Ten pairs to a fold: eighty rows at once would be a wall on a phone.
  const tens = Array.from({ length: Math.ceil(of / LIST_MARK) }, (_, i) => rows.slice(i * LIST_MARK, (i + 1) * LIST_MARK));
  return <section className="cw-list" data-testid="cw-list">
    <p><strong>{`Your list · round ${round} of ${LIST_ROUNDS}`}</strong><small><b className="x2-num">{beaten}</b> of {of} beaten</small></p>
    {round > 1 && <small className="cw-list-mark">They are back with a new game. A win counts with a plan that has not beaten them yet.</small>}
    <span className="cw-list-bar" aria-hidden="true"><i style={{ width: `${beaten / of * 100}%` }} /></span>
    {next ? <><ul data-testid="cw-list-ahead">{ahead.map(r => <Row key={r.pair.id} row={r} next={r.pair.id === next.pair.id} />)}</ul>
      <small className="cw-list-mark">{mark - beaten} more to the {mark === of ? 'end of the round' : `mark of ${mark}`}</small></> : <small className="cw-list-mark">Every pair is beaten</small>}
    <details><summary>Whole list</summary>{tens.map((group, i) => <details key={i}><summary><Faces name={group[0]!.pair.name} /><span>{`Pairs ${group[0]!.no}–${group.at(-1)!.no}`}</span><b className="x2-num">{group.filter(r => r.beaten).length}/{group.length}</b></summary>
      <ul>{group.map(r => <Row key={r.pair.id} row={r} next={r.pair.id === next?.pair.id} />)}</ul></details>)}</details>
  </section>;
}
