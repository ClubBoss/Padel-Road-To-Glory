import { archiveModel, type ArchiveCase, type ArchiveProgress } from '../bplus/archive';
import { archiveModelName } from '../bplus/archiveLabels';
import { EQUIPMENT_MASTERY_THRESHOLDS, MASTERY_ROMAN, masteryCopies, masteryLevel } from '../bplus/equipmentMastery';
import type { T } from '../waveX2/waveX2Model';

/** Derive the outcome at the opening, not at the current inventory revision.
 * The authoritative receipt records effective draws and protection, not the raw roll. */
export function targetReceiptOutcome(p:ArchiveProgress|undefined, receipt:ArchiveCase) {
  if (p?.equipmentMastery!==1 || !p.upgradeTargetV1 || receipt.kind!=='sport' || !receipt.upgradeTarget || !receipt.masteryChest) return;
  const index=p.cases.indexOf(receipt);
  if(index<0)return;
  const target=receipt.upgradeTarget;
  const copies=masteryCopies(p.cases.slice(0,index+1)).get(target)??0;
  const level=masteryLevel(copies);
  const hit=receipt.draws.find(d=>d.id===target && d.duplicate);
  const reason=hit ? (hit.protection==='target-pity'?'target-pity':hit.protection==='target'?'target':'natural-copy') :
    receipt.draws.some(d=>!d.duplicate)?'discovery':
    receipt.draws.some(d=>archiveModel(d.id).grade==='legendary')?'legendary':'other';
  return {target,copies,level,next:level===5?undefined:EQUIPMENT_MASTERY_THRESHOLDS[level],reason} as const;
}

export function TargetReceiptOutcome({archive,receipt,t}:{archive?:ArchiveProgress;receipt:ArchiveCase;t:T}) {
  if(archive?.manualMergeV1&&receipt.kind==='sport'&&receipt.upgradeTarget){
    const id=receipt.upgradeTarget, hit=receipt.draws.some(d=>d.id===id&&d.duplicate);
    return <p className="x2-small" data-testid="mm-target-receipt">{hit?'Exact target copy saved. Claim upgrades in Collection.':'Original draw kept; no exact target copy.'}</p>;
  }
  const x=targetReceiptOutcome(archive,receipt);
  if(!x)return null;
  const reason={
    target:t('Eligible duplicate advanced your exact target.','Подходящий дубликат пошёл в улучшение именно цели.'),
    'target-pity':t('Target protection advanced your exact target.','Защита цели дала её точную копию.'),
    'natural-copy':t('An exact copy advanced your target.','Точная копия продвинула цель.'),
    discovery:t('A new item was kept. Your target did not receive a copy.','Новый предмет сохранён. Копии цели нет.'),
    legendary:t('The Legendary draw was kept. Your target did not receive a copy.','Легендарный предмет сохранён. Копии цели нет.'),
    other:t('Another item was kept. Your target did not receive a copy.','Другой предмет сохранён. Копии цели нет.'),
  }[x.reason];
  return <div className="x2-small" data-testid="target-receipt-outcome" data-model={x.target} data-reason={x.reason} data-copies={x.copies}>
    <strong>{t('Upgrade target','Цель улучшения')}: {archiveModelName(t,x.target,true)}</strong>
    <p style={{margin:'3px 0'}}>{reason}</p>
    <span>{t('After this case','После этого кейса')}: {MASTERY_ROMAN[x.level-1]} · {x.next===undefined?t('Maximum','Максимум'):t(`${x.copies}/${x.next} copies to ${MASTERY_ROMAN.at(x.level)}`,`${x.copies}/${x.next} копий до ${MASTERY_ROMAN.at(x.level)}`)}</span>
  </div>;
}
