import type { ArchiveCase } from '../bplus/archive';
import { rarityPoolModel } from '../bplus/rarityPool';
import { RARITY_TARGET_THRESHOLDS } from '../bplus/rarityTarget';
import './rarityKitRoom.css';
import './raritySurface.css';

const capital=(s:string)=>s[0]!.toUpperCase()+s.slice(1);
const label=(id:string)=>{const m=rarityPoolModel(id);return m?capital(m.role)+' '+capital(m.slot):'Favorite gear';};
/** Only an opened, already-settled case can show this receipt. No inferred rewards. */
/** Later visible cumulative receipts may include earlier sealed events. Keep
 * the actual per-case reward visible, but hide the cumulative meter until the
 * player opens the older cases. */
export function targetProgressHasGap(cases:readonly ArchiveCase[],visible:readonly ArchiveCase[]){
 let gap=false;for(const c of cases){if(!visible.includes(c))gap=true;else if(gap)return true;}return false;
}
export function RarityTargetReceipt({receipt,hideTotal=false}:{receipt:ArchiveCase;hideTotal?:boolean}){
 const t=receipt.rarityTarget;if(!t)return null;
 const model=rarityPoolModel(t.id);if(!model)return null;const max=RARITY_TARGET_THRESHOLDS[model.rarity];
 return <div className="rk-target-receipt" data-testid="rk-target-receipt" role="status">
  <strong>{t.reward?'Favorite copy earned':t.steps===0?'Favorite copy found':t.steps===2?'Double favorite progress':'Favorite progress'}</strong>
  <small>{label(t.id)} · {t.reward?'+1 extra exact copy'+(t.steps===2?' · double progress':''):t.steps===0?'Natural copy · progress reset':'+'+t.steps+' step'+(t.steps===1?'':'s')+(hideTotal?'':' · '+t.progress+'/'+max)+(t.steps===2?' · max-level duplicate':'')}</small>
 </div>;
}
