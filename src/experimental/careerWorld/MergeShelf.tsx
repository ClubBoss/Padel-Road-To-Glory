import { claimedMasteryCopies } from '../bplus/manualMerge';
import { ManualMergeClaimPanel, ManualMergeMeter, type ClaimManualMerge } from '../waveX2/ManualMergePresentation';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { ARCHIVE_GRADES, ARCHIVE_SLOTS, ARCHIVE_TIERS, archiveFamilyId, archiveModel, type ArchiveProgress, type ArchiveCase, type ModelId } from '../bplus/archive';
import { archiveModelName, archiveSeriesName, archiveShortName, archiveRarityName, displayMasteryRate } from '../bplus/archiveLabels';
import { EQUIPMENT_MASTERY_THRESHOLDS, masteryItemRate, masteryLevel } from '../bplus/equipmentMastery';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import type { T } from '../waveX2/waveX2Model';

const LEVEL: readonly string[] = ['I', 'II', 'III', 'IV', 'V'];

/** Every owned item as a picture with its level and the copies still missing. Same facts and law as EquipmentMasteryPanel. */
export function MergeShelf({ archive, t, ru, courtNoir=false, selected, canFindCopies, onFindCopies, openedCases, onClaimManualMerge }: { archive: ArchiveProgress; t: T; ru: boolean; courtNoir?:boolean; selected?:ModelId; canFindCopies?:(id:ModelId)=>boolean; onFindCopies?:(id:ModelId)=>void; openedCases?:readonly ArchiveCase[]; onClaimManualMerge?:ClaimManualMerge }) {
  const [chosen,setChosen]=useState<ModelId>();
  const progress = claimedMasteryCopies(archive);
  const items = archive.owned.map(id => {
    const copies = progress.get(id) ?? 0, level = masteryLevel(copies);
    return { id, copies, level, next: level === 5 ? undefined : EQUIPMENT_MASTERY_THRESHOLDS[level], worn: archive.equipped[archiveModel(id).slot] === id };
  }).sort((a, b) => Number(b.worn) - Number(a.worn) || b.level - a.level || b.copies - a.copies);
  const sets = ARCHIVE_TIERS.flatMap(tier => ARCHIVE_GRADES.map(grade => ({ key: `${tier}:${grade}`, name: archiveSeriesName(t, tier), grade,
    count: ARCHIVE_SLOTS.filter(slot => archive.owned.some(id => archiveFamilyId(id) === `${tier}:${slot}:${grade}`)).length }))).filter(set => set.count > 0);
  const copyMeter=(item:typeof items[number],testId:string)=><span className="cn-copy-meter" data-testid={testId}>
    <span><b>{item.next===undefined?'Max':`${item.copies}/${item.next}`}</b> {item.next===undefined?'':'copies'}</span>
    {item.next!==undefined&&<progress aria-label={`${item.copies} of ${item.next} exact copies`} value={item.copies} max={item.next}/>}
  </span>;
  const compactName=(id:ModelId)=>archiveModelName(t,id,true).replace(/ · [^·]+ · [^·]+$/, '');
  const meta=(id:ModelId)=>`${archiveRarityName(t,archiveModel(id).grade)} · Tier ${archiveModel(id).tier}`;
  const feature=items.find(item=>item.id===(chosen??selected))??items[0];
  if(courtNoir && feature){
    const {id,copies,level,next,worn}=feature;
    const curRate = masteryItemRate(archive, id, copies);
    const nextRate = next !== undefined ? masteryItemRate(archive, id, next) : undefined;
    const nextGainText = nextRate !== undefined && nextRate > curRate
      ? curRate > 0
        ? `+${displayMasteryRate(curRate, false)}% → +${displayMasteryRate(nextRate, false)}% item bonus`
        : `+${displayMasteryRate(nextRate, false)}% item bonus`
      : undefined;
    return <div className="cw-merge" data-testid="equipment-mastery">
      <div className="cn-gear-feature" data-testid="cn-merge-feature" data-model={id}>
        <CollectionItemArt id={id} compact/><div><strong>{compactName(id)}</strong><small>{meta(id)} · {worn?'Worn':'Owned spare'}</small>{!archive.manualMergeV1&&<span className="cn-copy-level-chip">Level {level}</span>}</div></div>
      {archive.manualMergeV1 ? <ManualMergeClaimPanel key={id} archive={archive} id={id} visibleCases={openedCases??archive.cases} claim={onClaimManualMerge} disabled={!onClaimManualMerge}/> : <><div className="cn-copy-feature">
        <div className="cn-copy-feature-head">
          <strong>{next===undefined?'Maximum level':`Upgrade to Level ${level+1}`}</strong>
          {nextGainText && <span className="cn-copy-next-gain" data-testid="cn-merge-next-gain">{nextGainText}</span>}
        </div>
        {copyMeter(feature,'cn-merge-copy-meter')}
      </div>
      <p className="x2-small">{next!==undefined?'Auto-upgrades when the bar fills.':'Extra copies no longer add power.'}</p></>}
      {next!==undefined&&canFindCopies?.(id)&&onFindCopies&&<button type="button" className="x2-btn is-small is-quiet cn-merge-find" data-testid="cn-merge-find-copies" data-model={id} onClick={()=>onFindCopies(id)}>Find copies</button>}
      {items.length>1 && <details className="cn-library-more"><summary>Other owned gear · {items.length-1}</summary><ul className="cn-merge-picker">{items.filter(it=>it.id!==id).map(it=>
        <li key={it.id}><button type="button" data-testid={`equipment-mastery-item-${it.id}`} onClick={e=>{
          const group=e.currentTarget.closest('details'); if(group) {group.open=false;group.querySelector('summary')?.focus({preventScroll:true});} setChosen(it.id);
        }}><CollectionItemArt id={it.id} compact/><span>{compactName(it.id)}<small>{meta(it.id)} · {it.worn?'Worn':'Spare'} · Level {it.level}</small>{archive.manualMergeV1?<ManualMergeMeter archive={archive} id={it.id} visibleCases={openedCases??archive.cases}/>:copyMeter(it,`cn-merge-copy-meter-${it.id}`)}</span></button></li>)}</ul></details>}
      {sets.length>0&&<details className="cn-library-more"><summary>Collection sets · {sets.length} started</summary><ul>{sets.map(set=><li key={set.key}>{set.name} · {set.grade}: {set.count}/6</li>)}</ul></details>}
    </div>;
  }
  return <div className="cw-merge" data-testid="equipment-mastery">
    <p>{t('Exact copies upgrade your item automatically when you have enough. The bonus works on court while you wear it.', 'Точный дубликат из кейса поднимает уровень вещи. Действует на надетые вещи в Live.')}</p>
    <ul className="cw-merge-items">{items.map(({ id, copies, level, next, worn }) => {
      const [series, kind] = archiveShortName(t, id), rate = level > 1 ? displayMasteryRate(masteryItemRate(archive, id, copies), ru) : undefined;
      const state = next === undefined ? t('top level', 'предел') : t(`${copies} of ${next} copies to Level ${level+1}`, `${copies} из ${next} копий до ${LEVEL[level]}`);
      return <li key={id} data-testid={`equipment-mastery-item-${id}`} data-worn={worn || undefined}>
        <span className="cw-sr">{archiveModelName(t, id, true)}, {t('level', 'уровень')} {t(String(level),LEVEL[level-1]!)}{worn ? `, ${t('worn', 'надето')}` : ''}, {state}{rate ? `, +${rate}%` : ''}</span>
        <span className="cw-merge-art" aria-hidden="true"><CollectionItemArt id={id} compact />{worn && <Check size={14} strokeWidth={3} />}</span>
        <span className="cw-merge-copy" aria-hidden="true"><strong>{series}</strong><small>{kind}</small>
          <span className="cw-bar"><i style={{ width: `${next ? Math.min(100, copies / next * 100) : 100}%` }} /></span></span>
        <span className="cw-merge-level x2-num" aria-hidden="true"><b>{t(String(level),LEVEL[level-1]!)}</b><small>{rate ? `+${rate}%` : next ? `${copies}/${next}` : ''}</small></span>
      </li>; })}</ul>
    <ul className="cw-merge-sets" aria-label={t('Collections', 'Коллекции')}>{sets.map(set => <li key={set.key} data-grade={set.grade} data-full={set.count === 6 || undefined}><span>{set.name}</span><b className="x2-num">{set.count}/6</b></li>)}</ul>
  </div>;
}
