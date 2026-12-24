import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { freshArchive, type ArchiveCase, type ModelId } from '../bplus/archive';
import { masteryChest } from '../bplus/equipmentMastery';
import { createArchiveCareer } from '../v10g/sportFirst';
import { UpgradeTargetPanel } from './UpgradeTargetPanel';
import { targetReceiptOutcome } from './targetReceiptOutcome';
import { compareToEquipped } from '../waveX2/gearCompare';

const en=(x:string)=>x;
const target:ModelId='2:racket:common:precision';
const drive:ModelId='2:racket:common:drive';
const makeState=()=>({...createArchiveCareer(1000,'sport-stable'),cleared:2,archive:{
  ...freshArchive('sport-stable'),equipmentMastery:1 as const,outfitStyles:1 as const,upgradeTargetV1:2 as const,racketRolesV1:1 as const,
  owned:[target,drive],ppHalf:100
}});
const panel=(state:ReturnType<typeof makeState>)=>renderToStaticMarkup(<UpgradeTargetPanel state={state} t={en} disabled={false}
  buy={()=>{}} picked={target} onPick={()=>{}} reviewFit={()=>{}}/>);

describe('exact owned-item fit and target journey',()=>{
  it('offers free fitting instead of an imaginary comparison with an empty slot',()=>{
    const state=makeState(),before=JSON.stringify(state),html=panel(state);
    expect(html).toContain('data-testid="upgrade-target-fit"');
    expect(html).toContain('Starter kit');
    expect(html).not.toContain('100% of your worn');
    expect(JSON.stringify(state)).toBe(before);
  });

  it('reflects the actual whole-kit role tradeoff and does not rank an alternative by aggregate bonus',()=>{
    const state=makeState();state.archive.equipped={racket:drive};
    expect(compareToEquipped(state.archive.equipped,target,state.archive).verdict).toBe('mixed');
    const html=panel(state);
    expect(html).toContain('data-verdict="mixed"');
    expect(html).not.toContain('collection goal rather than a stronger build');
    expect(html).toContain('data-testid="upgrade-target-fit"');
  });

  it('reports exactly what a committed targeted opening achieved, not inferred raw rolls or subsequent progress',()=>{
    const state=makeState();
    const newItem:ArchiveCase={kind:'sport',tier:2,seq:75,upgradeTarget:target,draws:[{id:'2:jersey:epic',duplicate:false}],ppHalf:-48,cashCents:50,masteryChest:masteryChest(2,false,99)};
    const copy:ArchiveCase={...newItem,draws:[{id:target,duplicate:true,protection:'target'}]};
    const later:ArchiveCase={...copy,seq:76};
    state.archive.cases=[newItem,copy,later];
    expect(targetReceiptOutcome(state.archive,newItem)).toMatchObject({reason:'discovery',copies:0,level:1,next:1});
    expect(targetReceiptOutcome(state.archive,copy)).toMatchObject({reason:'target',copies:1,level:2,next:3});
    expect(targetReceiptOutcome(state.archive,{...copy})).toBeUndefined();
    expect(targetReceiptOutcome(state.archive,later)).toMatchObject({reason:'target',copies:2,level:2,next:3});
  });
});
