import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { duplicateFocusEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { archiveModel, archivePurchaseAllowed, buyArchiveCase, duplicateFocusEligible, duplicateFocusProgress, legendaryDryCases, validArchive, type ModelId } from '../bplus/archive';
import { masteryCopies, masteryLoadoutBonus } from '../bplus/equipmentMastery';
import { DuplicateFocusPanel } from '../bplus/DuplicateFocusPanel';
import { paidChestRevealRequest,isPaidChestRevealFresh } from '../rewardExperience/ChestRevealStage';
import { playCareer,newGame } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { MemoryAuthority } from './authority';
import { decodeCandidate } from './candidateSave';
import { cancelDeltaTour,deltaFrontier } from '../w19/deltaEngine';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from './record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';

function receiptForLegendary(c:import('../bplus/archive').ArchiveCase,targeted:boolean):import('../bplus/archive').ArchiveCase {
 return {...c,kind:'sport',tier:4,draws:[{id:'4:jersey:legendary',duplicate:true,...(targeted?{protection:'merge' as const}:{})}]};
}
const decode=(raw:string,focus:boolean)=>decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3,'rpg3',focus);
it('binds the isolated TEST profile and denies ordinary RPG3 or malformed flags',async()=>{
 const authority=new MemoryAuthority(),opened=await newGame(authority,'rpg3',true).open(BASE_SEED);
 expect(decode(opened.row.payload,true)?.delta.archive?.duplicateFocusV1).toBe(1);
 expect(decode(opened.row.payload,false)).toBeNull();
 await expect(newGame(authority,'rpg3').open(BASE_SEED)).rejects.toThrow();
 expect(await newGame(authority,'rpg3').reset(opened.row.rev)).toBe('rejected');
 const plain=await newGame(new MemoryAuthority(),'rpg3').open(BASE_SEED);
 expect(decode(plain.row.payload,true)).toBeNull();
 expect(duplicateFocusEnabled('/playtest','example.com',new URLSearchParams('duplicateFocus1=1'))).toBe(false);
 expect(duplicateFocusEnabled('/playtest','localhost',new URLSearchParams('duplicateFocus1=1'))).toBe(false);
});
it('uses actual earned focused copies, preserves normal rewards and one exact prior-series receipt, freezes upgraded gear in ordinary Live',async()=>{
 await playCareer(BASE_SEED,'returning','rpg3',300,'mixed',async(_save,n,authority)=>{
  if(n!==300)return;
  const game=newGame(authority,'rpg3',true),opened=await game.open(BASE_SEED),d=opened.save.delta,p=d.archive!;
  expect(validArchive(d)).toBe(true);
  const focused=p.cases.filter(c=>c.kind==='sport'&&c.mergeTarget);
  const target=focused[0]!.kind==='sport'?focused[0]!.mergeTarget!:'' as ModelId;
  expect(p.cases.filter(c=>c.draws.some(x=>x.protection==='merge'))).toHaveLength(3);
  expect(masteryCopies(p.cases).get(target)).toBe(3);
  expect(duplicateFocusEligible(p,target,archiveModel(target).tier)).toBe(false);
  expect(duplicateFocusProgress(p)).toBeUndefined();
  expect(p.cases.every(c=>c.draws.length===1&&c.cashCents===25*c.tier)).toBe(true);
  // A forged source target, even when a case has a valid deterministic draw, fails replay.
  const forged={...d,archive:{...p,cases:p.cases.map(c=>c===focused[0]?{...c,mergeTarget:'4:racket:legendary' as ModelId}:c)}};
  expect(validArchive(forged)).toBe(false);
  const natural={...receiptForLegendary(p.cases[0]!,false)}, targeted=receiptForLegendary(p.cases[0]!,true);
  expect(legendaryDryCases({...p,cases:[natural,targeted]},4)).toBe(1);
  // Prior-series choice: exactly the earned-PP Tier 1 chest the UI must reveal.
  const prior=p.owned.find(id=>archiveModel(id).tier===1&&duplicateFocusEligible(p,id,1))!;
  const req={kind:'sport' as const,mergeTarget:prior};
  expect(archivePurchaseAllowed(d,1,req,p.revision)).toBe(true);
  expect(archivePurchaseAllowed(d,4,req,p.revision)).toBe(false);
  expect(archivePurchaseAllowed(d,1,req,p.revision-1)).toBe(false);
  expect(archivePurchaseAllowed({...d,cleared:3},1,req,p.revision)).toBe(false);
  if(process.env.PADEL_FOCUS_QA_ROW)writeFileSync(process.env.PADEL_FOCUS_QA_ROW,JSON.stringify({row:opened.row,claims:[],prior}));
  const pending=paidChestRevealRequest(d,req,1);
  expect(pending).toBeDefined();
  expect(await game.write(opened,{type:'develop',change:s=>buyArchiveCase(s,1,req,p.revision)})).toBe('applied');
  const latest=await game.open(),post=latest.save.delta,receipt=post.archive!.cases.at(-1)!;
  expect(receipt).toMatchObject({kind:'sport',tier:1,mergeTarget:prior,cashCents:25,masteryChest:{pricePpHalf:24}});
  expect(isPaidChestRevealFresh(post,pending,receipt)).toBe(true);
  expect(isPaidChestRevealFresh(post,paidChestRevealRequest(d,{kind:'sport'},1),receipt)).toBe(false);
  expect(decode(latest.row.payload,true)?.delta.archive?.cases.at(-1)).toEqual(receipt);
  expect(await game.write(opened,{type:'develop',change:s=>buyArchiveCase(s,1,req,p.revision)})).toBe('stale');
  const lock=duplicateFocusProgress(post.archive!);
  if(lock){expect(lock.target).toBe(prior);expect(lock.cases).toBe(1);expect(duplicateFocusEligible(post.archive!,target,4)).toBe(false);}
  const html=renderToStaticMarkup(createElement(DuplicateFocusPanel,{state:post,t:(en:string)=>en,disabled:false,buy:()=>{}}));
  expect(html).toContain('duplicate-focus');expect(html).toContain('Save PP');
  // Ordinary Live takes the actual owned Level III target and matched sporting effect.
  expect(post.archive!.equipped[archiveModel(target).slot]).toBe(target);
  if(post.tour?.active)expect(await game.write(latest,{type:'develop',change:cancelDeltaTour})).toBe('applied');
  const noTour=await game.open();
  const rival=deltaFrontier(noTour.save.delta).ordinaryRivals[0]!.name;
  expect(await game.write(noTour,{type:'prepare',args:[false,'balanced',undefined,false,rival],postCrownLive:true})).toBe('applied');
  const ready=await game.open(),setup=preparedLiveSetup(ready.save.delta,ready.save.rpg)!;
  expect(setup.unifiedKitV1).toContainEqual({id:target,level:3});
  const baseline=preparedLiveSetup({...ready.save.delta,archive:{...ready.save.delta.archive!,equipmentMastery:undefined}},ready.save.rpg)!;
  const bonus=masteryLoadoutBonus(ready.save.delta.archive!,ready.save.delta.archive!.equipped,id=>archiveModel(id).bonus);
  for(const axis of ['power','agility','control'] as const)expect(setup.athletes[0]!.effective[axis]-baseline.athletes[0]!.effective[axis]).toBeCloseTo(bonus[axis]/100,6);
  const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  while(!rec.finished){const point=rec.newPoint();while(!point.result&&rec.withinBudget(point))point.step(null);rec.complete(point);}
  const record=rec.build();expect(verifyLiveRecord(record)).toMatchObject({ok:true});
  // Same existing settlement ledger once, no extra focused grants on replay.
  expect(await game.write(ready,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
  expect(await game.settle(record,ready.save.reservation!)).toMatchObject({status:'applied'});
  expect(await game.settle(record,ready.save.reservation!)).toMatchObject({status:'duplicate'});
  expect((await game.open()).save.delta.matchSeq).toBe(301);
 },[300],.6,'top','test');
},90000);
