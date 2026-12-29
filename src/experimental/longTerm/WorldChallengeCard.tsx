import type { T } from '../waveX2/waveX2Model';
import type { DeltaState } from '../w19/deltaEngine';
import { d23RivalProfileBrief } from '../livePractice/d23RivalAdapter';
import { X3PairArt } from '../waveX3/X3PairArt';
import { useLongTerm } from './context';
import { worldChallenges, type WorldChallenge } from './worldChallenge';

export function WorldChallengeCard({state,t,disabled,onPrepare}:{state:DeltaState;t:T;disabled:boolean;
  onPrepare:(pick:WorldChallenge,keyboard:boolean)=>void}){
  const lt=useLongTerm();
  if(!lt?.active||!lt.durableWorld||!lt.crowned)return null;
  const choices=worldChallenges(state);
  if(!choices.length)return null;
  const live=choices.filter(p=>p.role==='world-eligible');
  const veterans=choices.filter(p=>p.role==='veteran-exhibition');
  const option=(p:WorldChallenge)=>{
    const rank=(lt.world?.ranking.findIndex(row=>row.id===p.pairId&&row.authored)??-1)+1;
    const trait=d23RivalProfileBrief(p.rival,t);
    return <button className="x2-btn is-quiet" type="button" key={p.pairId} data-testid="world-challenge-choice"
      disabled={disabled} onClick={e=>onPrepare(p,e.detail===0)}
      style={{display:'flex',alignItems:'center',gap:10,width:'100%',minHeight:56,height:'auto',whiteSpace:'normal',overflowWrap:'break-word',textAlign:'left',marginTop:6,padding:'8px 10px'}}>
      <span style={{flex:'0 0 56px',width:56,height:42,borderRadius:8,overflow:'hidden',display:'block'}}><X3PairArt name={p.rival} /></span>
      <span style={{display:'block',minWidth:0,flex:1}}>
        <strong>{p.rival}</strong>{rank>0&&<small> · {t('Projected No.','Модельное место')} {rank}</small>}
        {trait&&<small style={{display:'block',whiteSpace:'normal',textTransform:'none',letterSpacing:'normal',lineHeight:1.35,marginBlock:3}}>{trait}</small>}
        <small>{t('Prepare Live set','Подготовить сет Live')}</small>
      </span>
    </button>;
  };
  return <section className="x2-card" data-testid="world-challenge-card">
    <p className="x2-eyebrow" style={{margin:0}}>{t('Playable Live · World TEST','Игровой Live · TEST мира')}</p>
    <h3 style={{margin:'2px 0'}}>{t('Challenge a named pair','Вызвать знакомую пару')}</h3>
    <p className="x2-small">{lt.worldUnavailable?t('These Live opponents remain playable. This older career has no verified world journal; matches do not create retroactive world standing.','Эти соперники Live доступны. У этой прежней карьеры нет подтверждённого журнала мира; матчи не создают рейтинг задним числом.'):t('Choose a playable Live opponent. Only eligible settled results can feed the world projection; simulated placements and titles are not played results.',
      'Выберите доступного соперника Live. Только допустимые завершённые сеты учитываются в модели мира; модельные места и титулы не являются сыгранными результатами.')}</p>
    {live.map(option)}
    {veterans.length>0&&<details style={{marginTop:8}}><summary>{t('Veteran exhibitions · no world credit','Матчи с ветеранами · без зачёта в мире')}</summary>
      {veterans.map(option)}</details>}
  </section>;
}
