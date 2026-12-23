import type {T} from '../waveX2/waveX2Model';
import type {RankedEntrySection} from './rankedEntryPreparation';

/** These are direct preparation routes, never registration or setup writes. */
export function RankedEntryActions({id,t,disabled,techniques,onGear,onSection}:{id:string;t:T;disabled:boolean;techniques?:boolean;onGear:(keyboard:boolean)=>void;onSection?:(section:RankedEntrySection,keyboard:boolean)=>void}){
 return <div className="ranked-entry-preparation">
   <p className="x2-small">{t('Kit, techniques and partner are locked after entry.','Комплект, приёмы и напарник фиксируются после вступления.')}</p>
   <div className={onSection?'ranked-entry-actions':undefined} role="group" aria-label={t('Prepare before entry','Подготовка до вступления')}>
     <button type="button" className="x2-btn is-quiet ranked-league-primary" data-testid={id+'-gear'} disabled={disabled} onClick={e=>onGear(e.detail===0)}>{onSection?t('Gear','Снаряжение'):t('Prepare equipment before entry','Подготовить экипировку до вступления')}</button>
     {onSection&&techniques&&<button type="button" className="x2-btn is-quiet ranked-league-primary" data-testid={id+'-talents'} disabled={disabled} onClick={e=>onSection('talents',e.detail===0)}>{t('Techniques','Приёмы')}</button>}
     {onSection&&<button type="button" className="x2-btn is-quiet ranked-league-primary" data-testid={id+'-partner'} disabled={disabled} onClick={e=>onSection('partner',e.detail===0)}>{t('Partner','Напарник')}</button>}
   </div>
 </div>;
}
