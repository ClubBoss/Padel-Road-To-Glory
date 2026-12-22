import { archiveModel, type ModelId } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';

/** A persistent, optional first-club recovery path after the result is dismissed.
 * Only a first-win receipt still owned in a genuinely empty slot can offer it.
 * Once worn (or another piece fills that slot), no recurring tutorial prompt. */
export function firstEarnedHomeGear(state:DeltaState):ModelId|undefined {
  const archive=state.archive;
  if(state.cleared!==0||state.matchSeq<1||state.wins<1||state.draft||state.tour?.active||state.trialPartner||
    archive?.mode!=='sport-stable'||archive.equipmentMastery!==1)return;
  const receipts=archive.cases.filter(c=>c.kind==='earned'&&c.milestone==='milestone:first-win'&&c.tier===1&&c.seq>0&&c.seq<=state.matchSeq);
  if(receipts.length!==1)return;
  return receipts[0]!.draws.find(d=>!d.duplicate&&archive.owned.includes(d.id)&&archiveModel(d.id).tier===1&&!archive.equipped[archiveModel(d.id).slot])?.id;
}
