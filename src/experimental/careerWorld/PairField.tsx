/**
 * Who plays in an event, for any number of pairs: one row of large tiles, the featured pair first. A field that does not fit
 * the row shows its first pairs and "+N", which opens all of them in a bottom sheet. Presentation only.
 */
import { useRef } from 'react';
import { X3PairArt } from '../waveX3/X3PairArt';
import { openSheet, Sheet } from './Sheet';
import './pairField.css';

export type FieldPair = Readonly<{ id: string; name: string; /** Said under the name; only for a pair worth telling apart. */ note?: string; /** Shown first, in gold. */ featured?: boolean }>;
/** One row; one cell goes to "+N" when there are more pairs than that. */
export const FIELD_CELLS = 4;

const Tile = ({ pair }: { pair: FieldPair }) => <li data-pair={pair.name} data-featured={pair.featured || undefined}>
  <X3PairArt name={pair.name} variant="chip" eager className="is-rival" /><span>{pair.name}</span>{pair.note && <small>{pair.note}</small>}</li>;

export function PairField({ pairs, title }: { pairs: readonly FieldPair[]; title: string }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const all = [...pairs].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  const more = all.length > FIELD_CELLS ? all.length - (FIELD_CELLS - 1) : 0, inline = more ? all.slice(0, FIELD_CELLS - 1) : all;
  const cells = inline.length + (more ? 1 : 0);
  return <div className="pf" data-testid="pair-field">
    <ul className="pf-grid" data-columns={Math.max(3, cells)} aria-label={title}>
      {inline.map(pair => <Tile key={pair.id} pair={pair} />)}
      {more > 0 && <li className="pf-more"><button type="button" data-testid="pair-field-more" aria-haspopup="dialog" aria-label={`${more} more pairs`} onClick={() => openSheet(sheet.current)}><b>+{more}</b><span>See all</span></button></li>}
    </ul>
    {more > 0 && <Sheet ref={sheet} id="pair-field-sheet" title={title}>
      <ul className="pf-grid" data-columns={3} data-testid="pair-field-all">{all.map(pair => <Tile key={pair.id} pair={pair} />)}</ul>
    </Sheet>}
  </div>;
}
