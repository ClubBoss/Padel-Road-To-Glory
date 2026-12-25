import { useState } from 'react';
import { applyComfort, canGrow, readComfort, writeComfort } from './comfort';

/** The two switches a player may want in the middle of a set, in the look of the court's own menu. The rest is in Settings. */
export function ComfortCourt() {
  const [now, setNow] = useState(readComfort);
  const flip = (what: 'big' | 'calm') => { const next = { ...now, [what]: !now[what] }; setNow(next); writeComfort(next); applyComfort(next); };
  return <>{([['calm', 'Calm motion'], ...(canGrow() ? [['big', 'Bigger text']] : [])] as ['big' | 'calm', string][]).map(([id, name]) =>
    <fieldset key={id} className="live-practice-sound"><legend>{name}</legend>
      <button type="button" role="switch" data-testid={`court-comfort-${id}`} aria-label={name} aria-checked={now[id]} onClick={() => flip(id)}>{now[id] ? 'On' : 'Off'}</button>
    </fieldset>)}</>;
}
