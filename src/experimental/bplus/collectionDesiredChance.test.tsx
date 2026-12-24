import { describe,expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { freshArchive, LEGENDARY_GUARANTEE, type ArchiveProgress, type ArchiveCase, type ModelId } from './archive';
import { masteryChest } from './equipmentMastery';
import { newItemChance, desiredSportCaseChance } from './collectionPlan';
import { CollectionDesiredChance } from './CollectionFacts';
import { createArchiveCareer } from '../v10g/sportFirst';

// Unit fixture reflects the B30 owned identities; it is not an acquired save.
const owned:ModelId[]=['1:shorts:common','1:jersey:common','1:wristband:common','1:shoes:common','2:wristband:common','2:racket:common:precision','2:overgrip:common','3:shoes:epic','3:wristband:common','3:overgrip:common','3:racket:common:drive','4:wristband:common'];
const archive:ArchiveProgress={...freshArchive('sport-stable'),equipmentMastery:1,outfitPacing:2,racketRolesV1:1,rarityOverlapV1:1,incremental3V1:1,upgradeTargetV1:2,eligibleSets:28,owned,ppHalf:88,dry:{1:0,3:1}};

describe('read-only quote of the ordinary next Sport case',()=>{
 it('distinguishes specific role, family, and any-new in EN/RU, never changes the archive',()=>{
  const unchanged=JSON.stringify(archive);
  expect(desiredSportCaseChance(archive,'1:racket:common')).toEqual({kind:'nominal',percent:80/6});
  expect(desiredSportCaseChance(archive,'1:racket:common:drive')).toEqual({kind:'nominal',percent:80/12});
  expect(desiredSportCaseChance(archive,'1:overgrip:common')).toEqual({kind:'nominal',percent:80/6});
  expect(newItemChance(archive,1)).toBe(46);
  const state={...createArchiveCareer(1,'sport-stable'),cleared:3,archive};
  for(const ru of [false,true]){
   const h=renderToStaticMarkup(<CollectionDesiredChance state={state} id="1:racket:common:drive" ru={ru} t={(en,loc)=>ru?loc:en}/>);
   expect(h).toContain(ru?'6,67%':'6.67%');expect(h).toContain(ru?'13,33%':'13.33%');expect(h).toContain('46%');expect(h).toContain('12 PP');
  }
  expect(JSON.stringify(archive)).toBe(unchanged);
 });
 it('fails closed across different protection and catalogue contexts, without false exact odds',()=>{
  expect(desiredSportCaseChance({...archive,eligibleSets:40},'1:racket:common:drive')).toEqual({kind:'unavailable',reason:'wardrobe'});
  expect(desiredSportCaseChance({...archive,eligibleSets:40},'1:shoes:rare')).toEqual({kind:'priority',reason:'wardrobe'});
  expect(desiredSportCaseChance({...archive,dry:{1:2}},'1:racket:common:precision')).toEqual({kind:'protected'});
  expect(desiredSportCaseChance({...archive,owned:owned.filter(id=>!id.includes(':overgrip:'))},'2:jersey:rare')).toEqual({kind:'protected'});
  expect(desiredSportCaseChance(archive,'1:racket:legendary')).toBeUndefined();
  expect(desiredSportCaseChance({...archive,racketRolesV1:undefined},'1:racket:common:drive')).toBeUndefined();
  expect(desiredSportCaseChance({...archive,equipmentMastery:undefined},'1:jersey:rare')).toBeUndefined();
 });
 it('recognizes the priority of the existing Legendary guarantee without altering a natural Legendary roll or a locked target',()=>{
  const c:ArchiveCase={kind:'sport',tier:3,seq:30,draws:[{id:'3:overgrip:common',duplicate:true}],cashCents:75,ppHalf:-72,masteryChest:masteryChest(3,false,99),upgradeTarget:'3:overgrip:common'};
  const guaranteed={...archive,cases:Array.from({length:LEGENDARY_GUARANTEE-1},()=>({...c}))};
  expect(desiredSportCaseChance(guaranteed,'3:racket:common:drive')).toEqual({kind:'unavailable',reason:'legendary'});
  expect(desiredSportCaseChance(guaranteed,'3:racket:legendary:drive')).toEqual({kind:'lower-bound',percent:1/12});
  expect(desiredSportCaseChance(archive,'3:racket:legendary:drive')).toEqual({kind:'nominal',percent:1/12});
 });
});
