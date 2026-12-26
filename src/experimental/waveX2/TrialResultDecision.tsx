import type { T } from './waveX2Model';

export type TrialResultControls = {tried:string; paired?:undefined; previous:string; next:string; choose:(sign:boolean,keyboard:boolean)=>void; /** Career World: choosing leaves the result open. */ stay?:boolean} |
  {tried:string; /** The choice is made; only the note is left. */ paired:true};
export function TrialResultDecision({controls,t,busy}:{controls:TrialResultControls;t:T;busy:boolean}) {
  if (controls.paired) return <p className="cw-trial-choice" role="status" data-testid="wx-result-paired">{controls.tried.split(' ')[0]} is your partner now</p>;
  // Not choosing keeps the usual partner, so one button is enough here.
  if (controls.stay) return <div className="cw-trial-choice" data-testid="wx-result-trial-partner">
    <span>How was it with {controls.tried.split(' ')[0]}?</span>
    <button type="button" className="x2-btn" data-testid="wx-result-sign-trial" disabled={busy} onClick={e=>controls.choose(true,e.detail===0)}>Pair with {controls.tried.split(' ')[0]}</button>
  </div>;
  return <fieldset className="living-result-secondary" data-testid="wx-result-trial-partner">
    <legend>{t('Choose your regular partner','Выберите постоянного напарника')}</legend>
    <p className="x2-small">{t(`You played this trial with ${controls.tried}. Next setup: ${controls.next}.`,
      `Вы сыграли пробный сет с ${controls.tried}. Следующий соперник: ${controls.next}.`)}</p>
    <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="wx-result-sign-trial"
      disabled={busy} onClick={e=>controls.choose(true,e.detail===0)}>{t(`Pair with ${controls.tried}`,`Играть с ${controls.tried}`)}</button>
    <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="wx-result-keep-partner"
      disabled={busy} onClick={e=>controls.choose(false,e.detail===0)}>{t(`Keep ${controls.previous}`,`Оставить ${controls.previous}`)}</button>
  </fieldset>;
}
