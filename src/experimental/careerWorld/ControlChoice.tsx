import { CONTROL_MODES, useControl, writeControl } from './controlMode';
import './comfort.css';

/** One choice of three, the same in Settings and in the menu of a set. */
export function ControlChoice() {
  const now = useControl();
  return <div className="cw-control" role="radiogroup" aria-label="Control" data-testid="cw-control">
    {CONTROL_MODES.map(([mode, name, note]) => <button key={mode} type="button" role="radio" aria-checked={now === mode} aria-label={`${name}. ${note}`} data-testid={`cw-control-${mode}`} onClick={() => writeControl(mode)}>{name}</button>)}
    <small aria-live="polite">{CONTROL_MODES.find(([mode]) => mode === now)![2]}</small>
  </div>;
}
