import {useState} from 'react';
import type {DeltaState} from '../w19/deltaEngine';
import {chooseDeltaPerk} from '../w19/deltaEngine';
import {capacity,clearSignature,toggleMinor,usedCapacity,TALENT_COST} from './rpg';
import {RPG_AXES,type TalentAxis} from '../../core/match/rpgEffects';
type T=(en:string,ru:string)=>string;
type Props={state:DeltaState;active:boolean;action:(fn:(s:DeltaState)=>DeltaState)=>Promise<void>;t:T;consolidatedPresentation?:boolean;initiallyOpen?:boolean};
const branches={
 power:{title:['Attack','Атака'],minor:['Contact timing','Тайминг удара'],desc:['Smash and volley execution','Исполнение смеша и воллея'],signature:['Net Poach Timing','Перехват у сетки'],major:['Contextual volley execution','Ситуативное исполнение воллея']},
 control:{title:['Control','Контроль'],minor:['Deep placement','Глубина удара'],desc:['Lob execution when not at net','Лоб без владения сеткой'],signature:['Precision Lob','Точный лоб'],major:['Contextual lob execution','Ситуативное исполнение лоба']},
 agility:{title:['Defense','Защита'],minor:['Recovery footwork','Работа ног в защите'],desc:['Glass recovery execution','Исполнение приёма от стекла'],signature:['Double-Glass Rescue','Спасение от двойного стекла'],major:['Contextual glass execution','Ситуативный приём от стекла']},
} as const;
const text=(t:T,a:readonly [string,string])=>t(a[0],a[1]);
const btn='padel-control min-h-[44px] rounded-lg px-2 py-1 text-xs font-bold';
export function TalentTree({state,active,action,t,consolidatedPresentation=false,initiallyOpen=false}:Props){
 const [branch,setBranch]=useState<TalentAxis>('power');
 const r=state.rpg!,used=usedCapacity(state),disabled=!active||Boolean(state.draft);
 if(!state.cleared)return <section data-testid="rpg-talents-locked" className="rounded-lg padel-inset p-3"><strong>{t('Specialization','Специализация')}</strong><p className="text-xs">{t('Win your first title to learn talents. Develop your permanent attributes first.','Выиграйте первый титул, чтобы изучать таланты. Сначала развивайте постоянные характеристики.')}</p></section>;
 const b=branches[branch],learned=r.learned.includes(branch),minor=r.active.includes(branch),known=state.learned.includes(branch),sig=state.equipped===branch;
 const needed=branch==='control'?6:5;
 return <details open={initiallyOpen||undefined} data-testid="rpg-talents" className="rounded-xl padel-inset p-3" data-consolidated-talents={consolidatedPresentation||undefined}>
  <summary className="min-h-[44px] cursor-pointer font-bold">{t('Sporting specialization','Спортивная специализация')} · {used}/{capacity}</summary>
  <p className="text-xs">{t('Learn once with XP. Activate freely between sets. One shared capacity; knowledge stays with you.','Изучайте за XP один раз. Меняйте бесплатно между сетами. Общая ёмкость; знания сохраняются.')}</p>
  <div className="flex gap-1 my-2" aria-label={t('Active capacity','Активная ёмкость')}>{Array.from({length:capacity},(_,i)=><span key={i} className={'h-2 flex-1 rounded '+(i<used?'bg-[#62BF94]':'bg-white/15')}/>)}</div>
  <p data-testid="rpg-active" className="text-xs mb-2">{t('Active','Активно')}: {[...(state.equipped?[text(t,branches[state.equipped].signature)]:[]),...r.active.map(a=>text(t,branches[a].minor))].join(' · ')||t('None','Нет')}</p>
  {consolidatedPresentation&&<div className="talent-root" aria-hidden="true">{t('Athlete','Спортсмен')}</div>}
  <div className="grid grid-cols-3 gap-1 border-t border-white/20 pt-2">{(['power','control','agility'] as const).map(a=><button type="button" key={a} data-testid={'rpg-branch-'+a} className={btn+' min-w-0 '+(branch===a?'border border-[#62BF94]':'')} aria-pressed={branch===a} onClick={()=>setBranch(a)}>{text(t,branches[a].title)}{consolidatedPresentation&&<small className="block">{Number(r.active.includes(a))+Number(state.equipped===a)*2}/3</small>}</button>)}</div>
  <div className="mt-2 border-l border-[#62BF94]/50 pl-2 flex flex-col gap-2">
   <div className="rounded-lg padel-panel p-2 flex flex-col gap-1">
    <strong>{text(t,b.minor)} · 1{consolidatedPresentation&&minor?' ✓':''}</strong><p className="text-xs">{text(t,b.desc)}</p>
    <p className="text-xs">{t('Requires permanent attribute','Требуется постоянная характеристика')} 5 · {learned?t('Learned','Изучено'):'15 XP'}</p>
    {r.allocation==='T1'&&<button type="button" data-testid="rpg-minor" className={btn} disabled={disabled||!minor&&(used>=capacity||state.athlete.axes[branch]<5||!learned&&state.xp<TALENT_COST)} onClick={()=>action(s=>toggleMinor(s,branch))}>{minor?t('Deactivate','Отключить'):learned?t('Activate free','Активировать бесплатно'):t('Learn & activate · 15 XP','Изучить и активировать · 15 XP')}</button>}
   </div>
   <div className="rounded-lg padel-panel p-2 flex flex-col gap-1">
    <strong>{text(t,b.signature)} · 2{consolidatedPresentation&&sig?' ✓':''}</strong><p className="text-xs">{text(t,b.major)}</p>
    <p className="text-xs">{t('Requires permanent attribute','Требуется постоянная характеристика')} {needed} · {known?t('Learned','Изучено'):'30 XP'}</p>
    <button type="button" data-testid="rpg-signature" className={btn} disabled={disabled||!sig&&(used-(state.equipped?2:0)+2>capacity||state.athlete.axes[branch]<needed||!known&&state.xp<30)} onClick={()=>action(s=>sig?clearSignature(s):chooseDeltaPerk(s,branch))}>{sig?t('Deactivate','Отключить'):known?t('Activate free','Активировать бесплатно'):t('Learn & activate · 30 XP','Изучить и активировать · 30 XP')}</button>
   </div>
  </div>
  {used===capacity&&<p className="text-xs mt-2">{t('Capacity full. Deactivate a talent to try another.','Ёмкость заполнена. Отключите талант, чтобы попробовать другой.')}</p>}
  <p className="text-xs mt-2">{t('Effects apply to relevant pair actions, not guaranteed points. No need to switch before each set.','Эффекты действуют в подходящих действиях пары, очко не гарантировано. Менять набор перед каждым сетом не нужно.')}</p>
 </details>;
}
export function rpgDefeatObservation(state:DeltaState){
 const recent=state.last;if(!recent||recent.match.winner!=='opponent_pair')return null;
 const count=Object.fromEntries(RPG_AXES.map(a=>[a,{attempts:0,clean:0}])) as Record<TalentAxis,{attempts:number;clean:number}>;
 for(const e of recent.match.events)for(const z of e.causalExchange?.net?.steps??[]){
  if(z.actor!=='player_pair')continue;
  const a=z.action==='glass_return'?'agility':z.action==='smash'||z.action==='volley'?'power':z.action==='lob'||z.action==='bandeja'?'control':undefined;
  if(a){count[a].attempts++;count[a].clean+=Number(z.roll.success);}
 }
 const observed=RPG_AXES.filter(a=>count[a].attempts>0);
 if(!observed.length)return null;
 const focus=[...observed].sort((a,b)=>(count[b].attempts-count[b].clean)-(count[a].attempts-count[a].clean))[0]!;
 return {focus,...count[focus]};
}
export function RpgDefeatFeedback({state,t,refinedPresentation=false}:{state:DeltaState;t:T;refinedPresentation?:boolean}){
 const x=rpgDefeatObservation(state);if(!x)return null;
 const focus=x.focus;
 if(refinedPresentation&&x.attempts<5)return <div data-testid="rpg-defeat-evidence" className="text-xs"><strong>{t('Limited evidence','Мало наблюдений')}</strong><p>{x.clean}/{x.attempts} {t('clean actions in this sample. Too few to diagnose a weakness; train or play another club set.','чистых действий в выборке. Этого мало для вывода о слабости; потренируйтесь или сыграйте клубный сет.')}</p></div>;
 return <div data-testid="rpg-defeat-evidence" className="text-xs border-t border-white/15 pt-2"><strong>{t('Observed pair execution','Фактическое исполнение пары')}</strong><p>{text(t,branches[focus].title)}: {x.clean}/{x.attempts} {t('clean actions','чистых действий')}. {t('Try permanent development or matching owned gear; the rival stays unchanged.','Попробуйте постоянное развитие или подходящую полученную экипировку; соперник не меняется.')}</p><p>{t('Sample from evaluated actions, not proof of the only cause.','Выборка оценённых действий, не доказательство единственной причины.')}</p></div>;
}
