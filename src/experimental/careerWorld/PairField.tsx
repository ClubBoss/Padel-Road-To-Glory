/**
 * Who plays in an event, for any number of pairs: the featured pair large, the others in an even grid. A field too big for
 * the screen shows its first pairs and "+N more", which opens all of them in a bottom sheet. Presentation only.
 */
import { useRef } from 'react';
import { X3PairArt } from '../waveX3/X3PairArt';
import { openSheet, Sheet } from './Sheet';
import './pairField.css';

export type FieldPair = Readonly<{ id: string; name: string; note: string; /** Shown large, ahead of the rest. */ featured?: boolean }>;
/** As many others as two rows of four hold; one cell goes to "+N more" when there are more. */
export const FIELD_CELLS = 8;

const Tile = ({ pair }: { pair: FieldPair }) => <li data-pair={pair.name}><X3PairArt name={pair.name} variant="chip" eager className="is-rival" /><span>{pair.name}</span></li>;
const Featured = ({ pair }: { pair: FieldPair }) => <div className="pf-featured" data-pair={pair.name}>
  <X3PairArt name={pair.name} variant="chip" eager className="is-rival" /><span><small>{pair.note}</small><strong>{pair.name}</strong></span></div>;

export function PairField({ pairs, title }: { pairs: readonly FieldPair[]; title: string }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const featured = pairs.filter(p => p.featured), rest = pairs.filter(p => !p.featured);
  const more = rest.length > FIELD_CELLS ? rest.length - (FIELD_CELLS - 1) : 0, inline = more ? rest.slice(0, FIELD_CELLS - 1) : rest;
  return <div className="pf" data-testid="pair-field">
    {featured.map(pair => <Featured key={pair.id} pair={pair} />)}
    <ul className="pf-grid" data-columns={inline.length + (more ? 1 : 0) <= 3 ? 3 : 4} aria-label={title}>
      {inline.map(pair => <Tile key={pair.id} pair={pair} />)}
      {more > 0 && <li className="pf-more"><button type="button" data-testid="pair-field-more" aria-haspopup="dialog" onClick={() => openSheet(sheet.current)}><b>+{more}</b><span>more pairs</span></button></li>}
    </ul>
    {more > 0 && <Sheet ref={sheet} id="pair-field-sheet" title={title}>
      {featured.map(pair => <Featured key={pair.id} pair={pair} />)}
      <ul className="pf-grid" data-columns={3} data-testid="pair-field-all">{rest.map(pair => <Tile key={pair.id} pair={pair} />)}</ul>
    </Sheet>}
  </div>;
}
