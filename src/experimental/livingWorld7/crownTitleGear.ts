import { ARCHIVE_MODELS, ARCHIVE_TIERS } from '../bplus/archive';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { compareToEquipped, worthEquipping } from '../waveX2/gearCompare';

/** A comparison goal from an actual club-title receipt, never a drop prediction.
 * For a late career, revisit the newest title whose item still changes this kit.
 * Rackets retain their separate law and experiment; no acquisition is implied. */
export function crownTitleGear(state: DeltaState) {
  const archive=state.archive;
  if (archive?.mode!=='sport-stable' || state.cleared!==FRONTIERS.length || state.titles!==state.cleared ||
      state.draft || state.tour?.active || state.trialPartner) return;
  const origins=new Map<(typeof ARCHIVE_MODELS)[number]['id'],number>();
  for (const {draws} of archive.cases) for (const item of draws) {
    if (item.duplicate===false) origins.set(item.id,(origins.get(item.id) ?? 0)+1);
  }
  for (const tier of [...ARCHIVE_TIERS].reverse()) {
    const receipts=archive.cases.filter(c=>c.kind==='earned' && c.milestone===`milestone:title:${tier}`);
    const award=receipts[0];
    if (receipts.length!==1 || !award || award.tier!==tier ||
        !Number.isSafeInteger(award.seq) || award.seq<1 || award.seq>state.matchSeq) continue;
    for (const draw of award.draws) {
      if (draw.duplicate!==false || !archive.owned.includes(draw.id) ||
          origins.get(draw.id)!==1) continue;
      const model=ARCHIVE_MODELS.find(item=>item.id===draw.id);
      if (!model || model.tier!==tier || model.slot==='racket') continue;
      const comparison=compareToEquipped(archive.equipped,draw.id);
      if (worthEquipping(comparison.verdict)) return {model:draw.id,club:tier-1,comparison};
    }
  }
}
