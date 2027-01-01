import {useState} from 'react';
import {NODES,SCHOOL_NAME,nodeOf,purchasable,type School} from './manifest';
import {blocks,levelAt} from './progression';
import {availableSkillPoints,resetSkillWeb} from './careerPlan';
import {livingLevel} from '../livingHome/rules';
import type {RpgState} from '../../lib/legacies/progression';
import type {DeltaState} from '../w19/deltaEngine';
import type {CandidateAction} from '../liveSettlement/candidateCareer';
const schools:School[]=['fire','air','water','earth'];
export function SkillWebPanel({rpg,delta,blocked,act}:{rpg:RpgState;delta:DeltaState;blocked:boolean;act:(a:CandidateAction)=>void}){
 const [school,setSchool]=useState<School>('fire'),[confirm,setConfirm]=useState(false);
 const state=rpg.skillWebV1;if(!state||!delta.livingV1)return null;
 const own={power:livingLevel(delta,'power'),agility:livingLevel(delta,'agility'),control:livingLevel(delta,'control'),endurance:livingLevel(delta,'endurance')};
 const level=levelAt(rpg.xp),points=availableSkillPoints(state,rpg.xp),athlete={level,own};
 const reset=resetSkillWeb(state,delta.clockMs,delta.cleared);
 return <section className="x2-card" data-testid="skill-web-panel">
  <header><strong>Skill web · TEST</strong><p>Level {level}/100 · <b>{points} skill points</b></p><small>Train your own attributes. Invest points once; learned skills work in the right situation.</small></header>
  <nav aria-label="Skill school" style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:4,margin:'10px 0'}}>{schools.map(s=><button key={s} type="button" className={`x2-btn ${school===s?'cn-primary':'is-quiet'}`} style={{minHeight:44,paddingInline:4,minWidth:0}} aria-pressed={school===s} onClick={()=>setSchool(s)}>{SCHOOL_NAME[s]}</button>)}</nav>
  <div style={{display:'grid',gap:8}}>{NODES.filter(n=>n.schools.includes(school)).map(n=>{
   const rank=state.ranks[n.id]??0,next=rank+1,cost=n.costs[rank];
   const reasons=cost===undefined?[]:blocks(n,next,athlete,state.ranks).map(reason=>reason.replace(/\b(?:fire|air|water|earth|hybrid)_[a-z_]+\b/g,id=>nodeOf(id)?.name??id));
   const allowed=purchasable(n)&&cost!==undefined&&!reasons.length&&cost<=points&&!blocked;
   return <article key={n.id} style={{borderBottom:'1px solid #ffffff20',padding:'8px 0'}}>
    <strong>{n.name} {rank?`· ${rank}/${n.costs.length}`:''}</strong><p style={{margin:'4px 0'}}>{n.short}</p>
    {!purchasable(n)?<small>Concept · not available</small>:cost===undefined?<small>Fully learned</small>:<>
      {reasons.length>0&&<small>{reasons.join(' · ')}</small>}
      <button type="button" className={`x2-btn ${allowed?'cn-primary':'is-quiet'}`} style={{minHeight:44,width:'100%',marginTop:4}} data-testid={`skill-buy-${n.id}`} disabled={!allowed} onClick={()=>act({type:'skill-web-buy',id:n.id,rank:next})}>{rank?'Improve':'Learn'} · {cost} SP</button>
    </>}
   </article>;
  })}</div>
  <details><summary>Reset skills</summary><p>Free after your first club title, once every 24 hours. All invested points return; training and achievements stay.</p>
   {confirm?<><button type="button" className="x2-btn is-quiet" disabled={blocked||!reset} onClick={()=>{setConfirm(false);act({type:'skill-web-reset'});}}>Confirm reset</button><button type="button" className="x2-btn is-quiet" onClick={()=>setConfirm(false)}>Keep skills</button></>:<button type="button" className="x2-btn is-quiet" disabled={blocked||!reset} onClick={()=>setConfirm(true)}>Reset with mentor</button>}
  </details>
 </section>;
}
