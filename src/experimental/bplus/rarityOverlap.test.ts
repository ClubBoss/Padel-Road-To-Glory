import {expect,it} from 'vitest';
import {ARCHIVE_SLOTS,archiveModelsFor,archiveModel,freshArchive,nextMasteryRarity,roundedArchiveAxes,type ArchiveLoadout,type ModelId} from './archive';
import {EQUIPMENT_MASTERY_THRESHOLDS,masteryItemRate,masteryLoadoutBonus} from './equipmentMastery';
const r={...freshArchive('sport-stable'),equipmentMastery:1 as const,racketRolesV1:1 as const};
const p={...r,rarityOverlapV1:1 as const};
const bonus=(id:ModelId)=>archiveModel(id).bonus;
function cents(kit:ArchiveLoadout,counts:Map<ModelId,number>,profile:typeof r=p){
 const base=roundedArchiveAxes({power:0,control:0,agility:0},kit),d=masteryLoadoutBonus(profile,kit,bonus,counts);
 return Object.fromEntries((['power','agility','control'] as const).map(axis=>[axis,Math.round(100*base[axis])+d[axis]]));
}
it('V reaches next I on the identical role and tier, including mixed kits and rounding; all 98 models covered',()=>{
 let eligible=0;const models=archiveModelsFor(p);
 for(const m of models){
   const next=nextMasteryRarity(m.id);
   for(const kit of [{},{racket:'3:racket:epic:precision' as const,shoes:'3:shoes:common' as const,jersey:'1:jersey:rare' as const}]){
    const worn={...kit,[m.slot]:m.id};
    if(next){
      const newWorn={...kit,[m.slot]:next};
      expect(cents(worn,new Map([[m.id,10]])),m.id).toEqual(cents(newWorn,new Map()));
      const vec=EQUIPMENT_MASTERY_THRESHOLDS.map(n=>cents(worn,new Map([[m.id,n]])));
      for(let i=1;i<vec.length;i++)for(const axis of ['power','control','agility'])
        expect(vec[i]![axis],m.id+axis).toBeGreaterThanOrEqual(vec[i-1]![axis]!);
    }else{
      for(const n of EQUIPMENT_MASTERY_THRESHOLDS)expect(cents(worn,new Map([[m.id,n]]))).toEqual(cents(worn,new Map([[m.id,n]]),r));
    }
   }
   if(next)eligible++;
 }
 expect(models).toHaveLength(98);expect(eligible).toBe(70);
});
it('neither stacks both laws nor counts the opposite shape; highest six-slot ceiling and existing rate remain unchanged',()=>{
 const kit=Object.fromEntries(ARCHIVE_SLOTS.map(slot=>[slot,slot==='racket'?'4:racket:legendary:drive':`4:${slot}:legendary`])) as ArchiveLoadout;
 const max=new Map(Object.values(kit).map(id=>[id,10]));
 expect(cents(kit,max)).toEqual(cents(kit,max,r));
 const mix={...kit,racket:'1:racket:common:precision' as const},other='1:racket:common:drive';
 expect(cents(mix,new Map([[other,10]]))).toEqual(cents(mix,new Map()));
 expect(masteryItemRate(p,'1:racket:common:drive',10)).toBeCloseTo(30);expect(masteryItemRate(r,'1:racket:common:drive',10)).toBe(10);
});

it('respects the actual athlete-plus-equipment rounding expression at half cents, including mixed worn loadouts',async()=>{
 const {createArchiveCareer}=await import('../v10g/sportFirst'), {effectiveAxes}=await import('../w19/deltaEngine');
 const state=createArchiveCareer(1796800400000,'sport-stable');
 for(const m of archiveModelsFor(p)){
   const next=nextMasteryRarity(m.id);if(!next)continue;
   for(const rest of [{},{racket:'1:racket:rare:precision' as const,jersey:'4:jersey:rare' as const,shorts:'2:shorts:epic' as const}]){
     const worn={...rest,[m.slot]:m.id},after={...rest,[m.slot]:next};
     const player={...state,athlete:{...state.athlete,axes:{power:4,agility:6,control:5}},archive:{...p,equipped:worn}};
     const base=effectiveAxes(player),expected=effectiveAxes({...player,archive:{...p,equipped:after}});
     const d=masteryLoadoutBonus(p,worn,bonus,new Map([[m.id,10]]),budget=>effectiveAxes(player,'additive',budget));
     for(const axis of ['power','control','agility'] as const)expect(Math.round(base[axis]*100)+d[axis],m.id+axis).toBe(Math.round(expected[axis]*100));
   }
 }
});
