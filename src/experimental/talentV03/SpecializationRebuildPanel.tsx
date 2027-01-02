import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import type {TaskPPLedger} from '../careerWorld/taskPPTest';
import {useState} from 'react';
import {techniqueCatalogue} from '../athleteMastery9/techniqueRegistryV1';
import {axes,availableSp,permanentRank,techniqueAccessV1,techniqueEquippedV1,type AxisRanks,type RpgState} from '../../lib/legacies/progression';
import {rebuildRanks,rebuildReviewKey} from '../../lib/legacies/specializationRebuild';
import {useLongTerm} from '../longTerm/context';
import type {DeltaState} from '../w19/deltaEngine';
import {MovePoints} from './MovePoints';
import type {CandidateAction} from '../liveSettlement/candidateCareer';
const labels={power:['Power','Сила'],agility:['Agility','Ловкость'],control:['Control','Контроль'],endurance:['Endurance','Выносливость']};
const names={flat_drive:['Flat Drive','Плоский удар'],glass_counter:['Glass Counter','Контратака от стекла'],net_rush:['Net Rush','Атака у сетки'],overhead_finish:['Overhead Finish','Завершение сверху'],soft_angle:['Soft Angle','Мягкий угол'],patient_bandeja:['Patient Bandeja','Терпеливая бандеха'],reset_lob:['Reset Lob','Свеча для восстановления']};
export function SpecializationRebuildPanel({rpg,delta,blocked,ru,act,dailyTest}:{rpg:RpgState;delta:DeltaState;blocked:boolean;ru:boolean;act:(a:CandidateAction)=>void;dailyTest?:TaskPPLedger}){
 const t=(en:string,r:string)=>ru?r:en;
 const [selection,setSelection]=useState<AxisRanks>();
 const [review,setReview]=useState<string>();
 const longTerm=useLongTerm();
 const next=selection?rebuildRanks(rpg,selection):undefined;
 if(longTerm||dailyTest)return <MovePoints dailyTest={dailyTest} rpg={rpg} delta={delta} blocked={blocked} ru={ru} act={act}/>;
 if(rpg.rebuildReceiptV1)return <p className="x2-small" data-testid="specialization-rebuild-used">{t(arenaCopy('Crown rebuild used. Your remaining points can still be invested normally.'),'Перестройка после Короны использована. Свободные очки можно вложить обычным способом.')}</p>;
 return <details className="x2-panel" data-testid="specialization-rebuild">
 <summary>{t('Rebuild your specialization (once)','Перестроить специализацию (один раз)')}</summary>
 <p>{t('Choose invested points to return. Training and learned techniques stay. This is a one-time decision, not a pre-match switch.','Выберите вложенные очки для возврата. Тренировки и изученные приёмы сохранятся. Перестроиться можно один раз, не перед каждым матчем.')}</p>
 {blocked&&<p>{t('Finish your current match, event or training first.','Сначала завершите текущий матч, событие или тренировку.')}</p>}
 <fieldset disabled={blocked} style={{border:0,padding:0}}>
 {axes.map(a=><label key={a} className="x2-row" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
 {labels[a][ru?1:0]} 
 <select data-testid={'rebuild-'+a} value={selection?.[a]??rpg.ranks[a]} style={{minHeight:44}}
 onChange={e=>{setSelection({...selection??rpg.ranks,[a]:Number(e.target.value)});setReview(undefined);}}>
 {Array.from({length:rpg.ranks[a]+1},(_,n)=><option key={n} value={n}>{n}{n===rpg.ranks[a]?t(' (keep)',' (сохранить)'):''}</option>)}
 </select></label>)}
 </fieldset>
 {next&&<div data-testid="rebuild-preview">
 <p>{t('Permanent ranks after rebuild','Постоянные ранги после перестройки')}: {axes.map(a=>labels[a][ru?1:0]+' '+permanentRank(rpg,a)+' → '+permanentRank(next,a)).join(' · ')}</p>
 <p>{t('Free skill points','Свободные очки развития')}: {availableSp(rpg)} → {availableSp(next)}</p>
 <ul>{techniqueCatalogue(rpg).filter(id=>techniqueAccessV1(rpg,id)&&!techniqueAccessV1(next,id)).map(id=><li key={id}>{names[id][ru?1:0]}: {techniqueEquippedV1(rpg,id)?t('unequipped; point returned','снимается; очко возвращено'):t('rank requirement no longer met','требование ранга больше не выполнено')}</li>)}</ul>
 {!review?<button className="x2-btn" disabled={blocked} onClick={()=>setReview(rebuildReviewKey(rpg,delta.athlete.createdAtMs,delta.matchSeq))}>{t('Review one-time rebuild','Проверить одноразовую перестройку')}</button>:
 <div className="x2-split"><button data-testid="rebuild-confirm" className="x2-btn" disabled={blocked||review!==rebuildReviewKey(rpg,delta.athlete.createdAtMs,delta.matchSeq)} onClick={()=>act({type:'specialization-rebuild-v1',after:selection!,reviewed:review})}>{t('Confirm once','Подтвердить один раз')}</button><button className="x2-btn is-quiet" onClick={()=>{setReview(undefined);setSelection(undefined)}}>{t('Keep build','Сохранить сборку')}</button></div>}
 </div>}
 </details>;
}
