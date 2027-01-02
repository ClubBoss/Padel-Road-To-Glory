import { useState } from 'react';
import { ControlChoice } from './ControlChoice';
import { applyComfort, canGrow, readComfort, writeComfort } from './comfort';

/** The switches a player may want in the middle of a set, in the look of the court's own menu. The rest is in Settings. `ownSet`: a set that counts, not a warm-up. */
export function ComfortCourt({ ownSet, buzz, onBuzz }: { ownSet: boolean; buzz?: boolean; onBuzz?: (enabled: boolean) => void }) {
  const [now, setNow] = useState(readComfort);
  const flip = (what: 'big' | 'calm') => { const next = { ...now, ...(buzz !== undefined ? { buzz } : {}), [what]: !now[what] }; setNow(next); writeComfort(next); applyComfort(next); };
  return <>{buzz !== undefined && onBuzz && <fieldset className="live-practice-sound"><legend>Vibrate on hits</legend>
    <button type="button" role="switch" data-testid="court-comfort-buzz" aria-label="Vibrate on hits" aria-checked={buzz}
      onClick={() => onBuzz(!buzz)}>{buzz ? 'On' : 'Off'}</button>
  </fieldset>}{ownSet && <fieldset className="live-practice-sound"><legend>Control</legend><ControlChoice /></fieldset>}{([['calm', 'Calm motion'], ...(canGrow() ? [['big', 'Bigger text']] : [])] as ['big' | 'calm', string][]).map(([id, name]) =>
    <fieldset key={id} className="live-practice-sound"><legend>{name}</legend>
      <button type="button" role="switch" data-testid={`court-comfort-${id}`} aria-label={name} aria-checked={now[id]} onClick={() => flip(id)}>{now[id] ? 'On' : 'Off'}</button>
    </fieldset>)}</>;
}
