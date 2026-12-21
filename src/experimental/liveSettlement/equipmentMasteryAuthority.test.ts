import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextSetLedger, nextSetLedger } from '../waveX2/NextSetLedger';
import { archiveModelName } from '../bplus/ArchivePanels';
import { expect,it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { archiveModel, archivePurchaseAllowed, buyArchiveCase, equipArchiveModel } from '../bplus/archive';
import { masteryCopies, upgradeBonus } from '../bplus/equipmentMastery';
import { incExtension } from '../incrementalV02/extension';
import { creditSet } from '../../lib/legacies/progression';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { canPlayChampion, deltaFrontier, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { restoreCheckpoint } from './isolation';
import { LiveMatchRecorder, verifyLiveRecord } from './record';
import { MAX_TECHNICAL_LEDGER_CENTS } from '../../core/economy/ledger';

const now=1796800400000;
const ext=incExtension('phase2-200',2);
const game=(a:MemoryAuthority,equipmentMastery:boolean)=>new CandidateCareer(a,true,true,ext,true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery,
});

it('verifies this isolated mode end to end: legit earned duplicate → automatic level → actual frozen ranked-free ordinary Live',async()=>{
  const store=new MemoryAuthority(), g=game(store,true);
  const fresh=await g.open(now);
  expect(fresh.save.delta.archive?.equipmentMastery).toBe(1);
  expect(decodeCandidate(fresh.row.payload,true,true)).toBeNull();
  const control=await game(new MemoryAuthority(),false).open(now);
  expect(decodeCandidate(control.row.payload,true,true)?.delta.archive?.equipmentMastery).toBeUndefined();
  await expect(game(store,false).open(now)).rejects.toThrow();
  expect(await game(store,false).reset(fresh.row.rev)).toBe('rejected');
  const initial=fresh.save;
  let {delta,rpg=initial.rpg!}=initial;
  // Every reward and purchase in this fixture comes through the existing
  // deterministic settlement and earned-PP reducer, with no granted gear or balance.
  for(let i=0;i<70 && !masteryCopies(delta.archive!.cases).size;i++){
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,canPlayChampion(delta),'balanced'),'balanced'),'balanced');
    expect(next.matchSeq).toBe(delta.matchSeq+1);
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>delta.wins});
    delta=next;
    if(archivePurchaseAllowed(delta,1,{kind:'sport'},delta.archive!.revision)) delta=buyArchiveCase(delta,1,{kind:'sport'},delta.archive!.revision);
  }
  const [id,copies]=[...masteryCopies(delta.archive!.cases)][0]!;
  expect(copies).toBe(1);
  expect(delta.archive!.cases.every(c=>c.masteryChest && c.draws.length===1 && c.cashCents===25*c.tier)).toBe(true);
  const s=encodeCandidate(ext.reconcile({...initial,delta,result:{source:'canonical'},rpg}));
  // Optional proof export under a caller-chosen, isolated path (never a real browser profile).
  if(process.env.PADEL_MASTERY_QA_ROW) writeFileSync(process.env.PADEL_MASTERY_QA_ROW,
    JSON.stringify({row:{careerId:CANDIDATE_SLOT,rev:1,payload:s},claims:[],witness:{id,copies,seq:delta.matchSeq}}),{flag:'wx'});
  const use=new MemoryAuthority();
  await use.adopt(CANDIDATE_SLOT,s);
  const career=game(use,true), opened=await career.open();
  expect(masteryCopies(opened.save.delta.archive!.cases).get(id)).toBe(1);
  expect(await career.write(opened,{type:'develop',change:s0=>equipArchiveModel(s0,id,s0.archive!.revision)})).toBe('applied');
  const wearing=await career.open();
  const preview = nextSetLedger(wearing.save.delta,wearing.save.rpg,'balanced',undefined,undefined,undefined,true);
  expect(nextSetLedger(opened.save.delta,opened.save.rpg,'balanced',undefined,undefined,undefined,true).masteryItems).toBeUndefined();
  expect(preview.masteryItems).toEqual([{id,level:2}]);
  for (const ru of [false,true]) {
    const t = (en:string,local:string) => ru ? local : en;
    const html = renderToStaticMarkup(createElement(NextSetLedger,{ rows:preview, ru, t }));
    expect(html).toContain('next-set-mastery-items');
    expect(html).toContain(archiveModelName(t,id,true));
    expect(html).toContain(ru ? 'Уровень II' : 'Level II');
  }
  expect(nextSetLedger(wearing.save.delta,wearing.save.rpg,'balanced').masteryItems).toBeUndefined();
  const afterCrown=wearing.save.delta.cleared===4;
  const rival=deltaFrontier(wearing.save.delta).ordinaryRivals[0]!.name;
  const prepared={type:'prepare',args:[false,'balanced',undefined,false,rival],...(afterCrown?{postCrownLive:true as const}:{})} as const;
  expect(await career.write(wearing,{...prepared,args:[...prepared.args]})).toBe('applied');
  const row=await career.open();
  const setup=preparedLiveSetup(row.save.delta,row.save.rpg)!;
  const old=preparedLiveSetup({...row.save.delta,archive:{...row.save.delta.archive!,equipmentMastery:undefined}},row.save.rpg)!;
  expect(setup.staminaCareerV1).toBe(1);
  expect(setup.athletes.slice(1)).toEqual(old.athletes.slice(1));
  expect(setup.athletes[0]!.effective).not.toEqual(old.athletes[0]!.effective);
  const extra=upgradeBonus(archiveModel(id).bonus,copies);
  for(const axis of ['power','agility','control'] as const) {
    const delta=setup.athletes[0]!.effective[axis]-old.athletes[0]!.effective[axis];
    expect(delta).toBeCloseTo(Math.round(extra[axis]*100)/100,9);
    expect(delta).toBeCloseTo(preview.mastery![axis]/100,9);
  }
  expect(await career.write(row,{type:'buy'})).toBe('rejected');
  const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  const point=recorder.newPoint();
  while(!point.result && recorder.withinBudget(point))point.step(null);
  recorder.complete(point);
  expect(await career.write(row,{type:'checkpoint',checkpoint:recorder.checkpoint()})).toBe('applied');
  const warm=await game(use,true).open();
  const re=restoreCheckpoint(warm.save.interrupted!.checkpoint,preparedLiveSetup(warm.save.delta,warm.save.rpg)!,CONVERGENCE_SCALE)!;
  expect(re.checkpoint()).toEqual(recorder.checkpoint());
  while(!re.finished){
    const p=re.newPoint();while(!p.result && re.withinBudget(p))p.step(null);re.complete(p);
  }
  const record=re.build();
  expect(verifyLiveRecord(record)).toMatchObject({ok:true});
  expect(await career.write(warm,{type:'checkpoint',checkpoint:re.checkpoint(),finished:record})).toBe('applied');
  expect(await career.settle(record,row.save.reservation!)).toMatchObject({status:'applied'});
  expect(await career.settle(record,row.save.reservation!)).toMatchObject({status:'duplicate'});
  const final=await game(use,true).open();
  expect(final.save.delta.matchSeq).toBe(delta.matchSeq+1);
  expect(final.save.result?.source).toBe('live');
  expect(final.save.rpg!.earnedSets.filter(x=>x===record.matchId)).toHaveLength(1);
  expect(final.save.delta.athlete.economy.lifetimeEarnedCents).toBeLessThan(MAX_TECHNICAL_LEDGER_CENTS);
});
