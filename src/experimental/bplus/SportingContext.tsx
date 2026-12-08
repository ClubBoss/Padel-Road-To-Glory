import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PracticeMatch } from '../../core/match/practiceMatch';

type Translate = (en: string, ru: string) => string;
type Axes = {power:number;agility:number;control:number};
export function planDescription(plan: MatchPlan | undefined, t:Translate) {
  switch(plan) {
    case 'net_pressure': return t('Seek the net and attack; less focus on recovery.','Сетка и атака; меньше акцента на защиту.');
    case 'patient_defense': return t('Recover and extend rallies; less emphasis on the net.','Защита и длинные розыгрыши; меньше акцента на сетку.');
    default: return t('Mix net play and recovery.','Сочетание игры у сетки и защиты.');
  }
}
export function PlanContext({t,plan,player,rival,partner,partnerAxes,style,compact=false}:{t:Translate;plan:MatchPlan|undefined;player:Axes;rival:Axes;partner?:string;partnerAxes?:Axes;style?:string;compact?:boolean}) {
  const format=(a:Axes)=>[a.power,a.agility,a.control].map(v=>Number(v.toFixed(1))).join(' / ');
  return <div className="final-plan-context" data-testid="final-ux-plan-context">
    {style&&<strong>{style}</strong>}
    <p>{t('Power / Agility / Control','Сила / Ловкость / Контроль')}</p>
    <p>{t('Your build','Ваша подготовка')}: {format(player)} · {t('Rivals','Соперники')}: {format(rival)}</p>
    {partner&&<p>{t('Partner','Партнёр')}: {partner}{partnerAxes?' · '+format(partnerAxes):''}</p>}
    {!compact&&<><p>{planDescription(plan,t)}</p><p>{t('Style alone does not identify the best plan.','Стиль сам по себе не определяет лучшую тактику.')}</p></>}
  </div>;
}
export function summarizePrefix(events:ReadonlyArray<PracticeMatch['events'][number]>) {
  const evaluated=events.flatMap(e=>e.causalExchange?.net?.steps??[]);
  const count=(actor:'player_pair'|'opponent_pair')=>{
    const own=evaluated.filter(s=>s.actor===actor);
    return {netGains:own.filter(s=>!s.terminal&&s.before.net!==actor&&s.after.net===actor).length,glassReturns:own.filter(s=>s.action==='glass_return'&&s.roll.success).length};
  };
  return {points:events.length,covered:events.filter(e=>Boolean(e.causalExchange?.net)).length,player:count('player_pair'),rival:count('opponent_pair')};
}
export function PrefixObservations({events,t}:{events:ReadonlyArray<PracticeMatch['events'][number]>;t:Translate}) {
  const s=summarizePrefix(events);
  return <div data-testid="final-ux-prefix">
    {s.covered>0?<><p>{t('Your pair / rivals','Вы / соперники')}: {t('net gains','занятие сетки')} {s.player.netGains}/{s.rival.netGains} · {t('glass returns','возвраты от стекла')} {s.player.glassReturns}/{s.rival.glassReturns}</p></>:null}
    <p>{t('Evaluated points','Оценённые очки')}: {s.covered}/{s.points}</p>
  </div>;
}
