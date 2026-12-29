import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {freshArchive, archiveBonus, archiveModelsFor, type ArchiveCase, type ArchiveProgress, type ModelId} from '../bplus/archive';
import {CollectionItemMastery} from './CollectionItemIdentity';
import {adjacentRarityReference, compareToEquipped, ordinaryKitBonus} from './gearCompare';

import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {MemoryAuthority} from '../liveSettlement/authority';
import {describeAlphaOutfitStyles} from '../bplus/alphaOutfits';
import {freshRpg} from '../../lib/legacies/progression';
import {livePairPlan} from './livePairPlan';
import {matchIntent} from './waveX2Model';
import {prepareDeltaMatch} from '../w19/deltaEngine';
import {masteryChest} from '../bplus/equipmentMastery';
import {UpgradeTargetPanel} from '../collectionMastery/UpgradeTargetPanel';
import {MergeOutcomeVisual} from '../rewardExperience/MergeOutcomeVisual';

const repeated=(id:ModelId,n:number):ArchiveCase[]=>Array.from({length:n},(_,i)=>({kind:'sport',seq:i+1,tier:1,draws:[{id,duplicate:true}],cashCents:2500,ppHalf:-24,masteryChest:masteryChest(1,false,99)}));
const pilot:ArchiveProgress={...freshArchive('sport-stable'),racketRolesV1:1,equipmentMastery:1,rarityOverlapV1:1};
const en=(s:string)=>s;
describe('Rarity Overlap · collection choice',()=>{
  it('compares only the same slot, tier and racket shape; every ref uses rounded ordinary Live axes',()=>{
    for(const item of archiveModelsFor(pilot)){
      const p={...pilot,owned:[item.id]};
      const comparison=adjacentRarityReference(p,item.id,0);
      const rarities=['common','rare','epic','legendary'];
      const neighbor=archiveModelsFor(p).find(m=>m.tier===item.tier && m.slot===item.slot && m.id.split(':')[3]===item.id.split(':')[3] && rarities.indexOf(m.grade)===rarities.indexOf(item.grade)+1);
      if(!neighbor){expect(comparison).toBeUndefined(); continue;}
      expect(comparison?.neighbor).toBe(neighbor.id);
      const at=ordinaryKitBonus(p,{[item.slot]:item.id},new Map([[item.id,10]]));
      expect(at).toEqual(ordinaryKitBonus(p,{[item.slot]:neighbor.id},new Map()));
      expect(comparison!.required).toBeGreaterThan(0);
      expect(comparison!.required).toBeLessThanOrEqual(10);
      expect(p.owned).toEqual([item.id]);
    }
  });
  it('equal item stats do not erase a four-piece outfit trade-off',()=>{
    const id:ModelId='1:jersey:common', next:ModelId='1:jersey:rare';
    const owned=archiveModelsFor(pilot).filter(m=>m.tier===1).map(m=>m.id);
    const style=describeAlphaOutfitStyles({owned,equipped:{}}).find(s=>s.tier===1&&s.id==='movement')!;
    const equipped=Object.fromEntries(style.pieces.map(piece=>[piece.slot,piece.id]));
    expect(equipped.jersey).toBe(id);
    const p={...pilot,outfitStyles:1 as const,owned,equipped,cases:repeated(id,10)};
    expect(adjacentRarityReference(p,id,10)?.remaining).toBe(0);
    const result=compareToEquipped(equipped,next,p);
    expect(result.verdict).toBe('weaker');
    expect(result.deltas).toEqual({power:0,agility:-.10,control:0});
  });
  it('the copy which promotes a worn Common shoe to II gives the same rate in the reveal, target and ordinary preparation',async()=>{
    // Controlled in-memory UI fixture. No fabricated receipt or entitlement is written to a career.
    const id:ModelId='1:shoes:common', cases=repeated(id,1);
    const p:ArchiveProgress={...pilot,owned:[id],equipped:{shoes:id},cases,upgradeTargetV1:2};
    const {save}=await new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2),true).open(1000);
    const state={...save.delta,archive:p};
    const reveal=renderToStaticMarkup(<MergeOutcomeVisual archive={p} receipt={cases[0]!} id={id} duplicate t={en}/>);
    const target=renderToStaticMarkup(<UpgradeTargetPanel state={state} t={en} disabled={false} buy={()=>{throw Error('unexpected spend')}}/>);
    expect(reveal).toContain('12%'); expect(target).toContain('Item level 2 · +12%');
    expect(target).toContain('level 3 at 3 copies (1/3)'); expect(target).toContain('+0.09 AGI');
    expect(target).toContain('Item level 5 is the cap: +30%'); expect(target).not.toContain('cap: +10%');
    const rpg={...freshRpg(),athleteDevelopmentV1:3 as const};
    const selection=matchIntent(state,{kind:'ordinary',name:'Mia & Leo'})!;
    const worn=livePairPlan(state,rpg,selection,selection.rivalName)?.build?.worn;
    expect(worn).toEqual(ordinaryKitBonus(p,p.equipped));
    expect(worn).not.toEqual(archiveBonus(p.equipped));
    expect(livePairPlan(prepareDeltaMatch(state,false,'balanced'),rpg,selection,selection.rivalName)?.build).toBeUndefined();
    const control={...p,rarityOverlapV1:undefined};
    expect(livePairPlan({...state,archive:control},rpg,selection,selection.rivalName)?.build?.worn).toEqual(archiveBonus(control.equipped));
  });
  it('shows copy distance and a hypothetical reference, never an equip action; legacy and unowned get none',()=>{
    const id:ModelId='1:racket:common:precision', p={...pilot,owned:[id]};
    const render=(archive:ArchiveProgress, copies:number,ru=false)=>renderToStaticMarkup(<CollectionItemMastery archive={archive} id={id} copies={copies} t={ru?(_e,r)=>r:en}/>);
    const before=JSON.stringify(p);
    expect(render(p,6)).toMatch(/Rare Level 1/); expect(render(p,6,true)).toContain('Редкая I');
    expect(render(p,6)).toContain('4 more exact copies'); expect(render(p,10)).toContain('already matches');
    expect(render(p,10)).not.toContain('<button');
    expect(render({...p,rarityOverlapV1:undefined},6)).not.toContain('data-testid="rarity-overlap-reference"');
    expect(render({...p,owned:[]},6)).not.toContain('data-testid="rarity-overlap-reference"');
    expect(JSON.stringify(p)).toBe(before);
  });
});
