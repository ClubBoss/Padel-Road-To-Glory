import {useState} from 'react';
import {techniqueCatalogue} from '../athleteMastery9/techniqueRegistryV1';
import {axes,availableSp,permanentRank,techniqueAccessV1,techniqueEquippedV1,techniqueLearnedV1,type AxisRanks,type RpgState} from '../../lib/legacies/progression';
import {rebuildRanks,rebuildReviewKey,respecPriceCents,respecRanks,respecSetsLeft,RESPEC_COOLDOWN_SETS} from '../../lib/legacies/specializationRebuild';
import {useLongTerm} from '../longTerm/context';
import {formatCashCents} from '../../core/economy/ledger';
import type {DeltaState} from '../w19/deltaEngine';
import type {CandidateAction} from '../liveSettlement/candidateCareer';
const labels={power:['Power','Сила'],agility:['Agility','Ловкость'],control:['Control','Контроль'],endurance:['Endurance','Выносливость']};
const names={flat_drive:['Flat Drive','Плоский удар'],glass_counter:['Glass Counter','Контратака от стекла'],net_rush:['Net Rush','Атака у сетки'],overhead_finish:['Overhead Finish','Завершение сверху'],soft_angle:['Soft Angle','Мягкий угол'],patient_bandeja:['Patient Bandeja','Терпеливая бандеха'],reset_lob:['Reset Lob','Свеча для восстановления']};
export function SpecializationRebuildPanel({rpg,delta,blocked,ru,act}:{rpg:RpgState;delta:DeltaState;blocked:boolean;ru:boolean;act:(a:CandidateAction)=>void}){
 const t=(en:string,r:string)=>ru?r:en;
 const [selection,setSelection]=useState<AxisRanks>();
 const [review,setReview]=useState<string>();
 const longTerm=useLongTerm(), repeatable=Boolean(longTerm);
 const left=repeatable?respecSetsLeft(rpg):0, price=repeatable?respecPriceCents(rpg):0;
 const [pay,setPay]=useState(false);
 const paid=pay&&left>0?price:0;
 const next=selection?(repeatable?respecRanks(rpg,selection,paid):rebuildRanks(rpg,selection)):undefined;
 if(repeatable)return <details className="x2-panel" data-testid="specialization-respec">
 <summary>{left?t(`Rebuild your specialization · free again in ${left} sets`,`Перестроить специализацию · снова бесплатно через ${left} сет.`):t('Rebuild your specialization · free','Перестроить специализацию · бесплатно')}</summary>
 <p>{t(`Return invested points and place them again. Free every ${RESPEC_COOLDOWN_SETS} sets. Learned techniques stay; those whose rank requirements are not met become inactive until the ranks return.`,
 `Верните вложенные очки и распределите заново. Бесплатно раз в ${RESPEC_COOLDOWN_SETS} сетов. Изученные приёмы сохраняются; недоступные по рангу отключаются до восстановления требований.`)}</p>
 {rpg.rebuildReceiptV1?.seq===rpg.sets&&<p className="x2-small" data-testid="respec-done">{t('Rebuilt this set. The next rebuild opens after your next set.','Перестройка сделана в этом сете. Следующая откроется после следующего сета.')}</p>}
 {left>0&&rpg.rebuildReceiptV1?.seq!==rpg.sets&&<label className="x2-small"><input type="checkbox" checked={pay} disabled={blocked||delta.athlete.economy.cashCents<price} onChange={e=>{setPay(e.target.checked);setReview(undefined);}}/>{' '}
 {t(`Skip the wait for ${formatCashCents(price)} of earned Cash`,`Не ждать: ${formatCashCents(price)} заработанных денег`)}</label>}
 {blocked&&<p>{t('Finish your current match, event or training first.','Сначала завершите текущий матч, событие или тренировку.')}</p>}
 <fieldset disabled={blocked||(left>0&&!pay)} style={{border:0,padding:0}}>
 {axes.map(a=><label key={a} className="x2-row" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
 {labels[a][ru?1:0]}
 <select data-testid={'respec-'+a} value={selection?.[a]??rpg.ranks[a]} style={{minHeight:44}}
 onChange={e=>{setSelection({...selection??rpg.ranks,[a]:Number(e.target.value)});setReview(undefined);}}>
 {Array.from({length:rpg.ranks[a]+1},(_,n)=><option key={n} value={n}>{n}{n===rpg.ranks[a]?t(' (keep)',' (сохранить)'):''}</option>)}
 </select></label>)}
 </fieldset>
 {longTerm?.rankedCompetition&&(()=>{const known=techniqueCatalogue(rpg).filter(id=>techniqueLearnedV1(rpg,id));
  // Knowledge is permanent; eligibility follows the current ranks. Show both, before and after the chosen rebuild.
  return known.length>0&&<ul className="x2-small" data-testid="respec-knowledge" style={{margin:'6px 0',paddingLeft:18}}>
  {known.map(id=>{const now=techniqueAccessV1(rpg,id),after=next?techniqueAccessV1(next,id):now;
   return <li key={id} data-ready={after||undefined}>{names[id][ru?1:0]}: {t('learned','изучен')} · {after?t('ready to use','можно применять'):t('resting until its ranks return','отдыхает до возврата рангов')}
   {next&&now!==after?t(' (changes with this rebuild)',' (меняется этой перестройкой)'):''}</li>;})}
 </ul>;})()}
 {next&&<div data-testid="respec-preview">
 <p>{t('Free development points','Свободные очки развития')}: {availableSp(rpg)} → {availableSp(next)}</p>
 {!review?<button className="x2-btn" disabled={blocked} onClick={()=>setReview(rebuildReviewKey(rpg,delta.athlete.createdAtMs,delta.matchSeq))}>{t('Review rebuild','Проверить перестройку')}</button>:
 <button data-testid="respec-confirm" className="x2-btn" disabled={blocked||review!==rebuildReviewKey(rpg,delta.athlete.createdAtMs,delta.matchSeq)} onClick={()=>act({type:'respec-v2',after:selection!,reviewed:review,paidCents:paid})}>{paid?t(`Confirm and pay ${formatCashCents(paid)}`,`Подтвердить и заплатить ${formatCashCents(paid)}`):t('Confirm rebuild','Подтвердить перестройку')}</button>}
 </div>}
 </details>;
 if(rpg.rebuildReceiptV1)return <p className="x2-small" data-testid="specialization-rebuild-used">{t('Crown rebuild used. Your remaining points can still be invested normally.','Перестройка после Короны использована. Свободные очки можно вложить обычным способом.')}</p>;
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
 <p>{t('Free development points','Свободные очки развития')}: {availableSp(rpg)} → {availableSp(next)}</p>
 <ul>{techniqueCatalogue(rpg).filter(id=>techniqueAccessV1(rpg,id)&&!techniqueAccessV1(next,id)).map(id=><li key={id}>{names[id][ru?1:0]}: {techniqueEquippedV1(rpg,id)?t('unequipped; point returned','снимается; очко возвращено'):t('rank requirement no longer met','требование ранга больше не выполнено')}</li>)}</ul>
 {!review?<button className="x2-btn" disabled={blocked} onClick={()=>setReview(rebuildReviewKey(rpg,delta.athlete.createdAtMs,delta.matchSeq))}>{t('Review one-time rebuild','Проверить одноразовую перестройку')}</button>:
 <div className="x2-split"><button data-testid="rebuild-confirm" className="x2-btn" disabled={blocked||review!==rebuildReviewKey(rpg,delta.athlete.createdAtMs,delta.matchSeq)} onClick={()=>act({type:'specialization-rebuild-v1',after:selection!,reviewed:review})}>{t('Confirm once','Подтвердить один раз')}</button><button className="x2-btn is-quiet" onClick={()=>{setReview(undefined);setSelection(undefined)}}>{t('Keep build','Сохранить сборку')}</button></div>}
 </div>}
 </details>;
}
