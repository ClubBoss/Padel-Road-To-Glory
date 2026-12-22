import { expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { CONVERGENCE_SCALE,styleForPlan } from '../livePractice/sportingSetup';
import { opponentResponse } from '../livePractice/sportingAgency';
import { WaveX2Matchday } from './WaveX2Matchday';
import { matchIntent } from './waveX2Model';
import { rematchScoutingRecord,reviewRematchScouting,RematchScouting } from './RematchScouting';

it('reuses the same signed, settled ordinary encounter and actual individual contributions, without another match or false recall',async()=>{
  const a=new MemoryAuthority();
  const game=new CandidateCareer(a,true,true,incExtension('phase2-200',2),true,false,{integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3});
  const fresh=await game.open(1796800400000);
  expect(await game.write(fresh,{type:'prepare',args:[false,'net_pressure',undefined,false,'Nora & Sam']})).toBe('applied');
  const prep=await game.open();
  const rec=new LiveMatchRecorder(preparedLiveSetup(prep.save.delta,prep.save.rpg!)!,CONVERGENCE_SCALE);
  while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
  const record=rec.build();
  expect(await game.write(prep,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
  expect(await game.settle(record,prep.save.reservation!)).toMatchObject({status:'applied'});
  const saved=await game.open(), state=saved.save.delta, credit=saved.save.rpg!.earnedSets.at(-1)!;
  expect(rematchScoutingRecord(state,'Nora & Sam',record,credit)).toEqual(record);
  const review=reviewRematchScouting(record)!;
  expect(review.partner).toBe(record.setup.athletes[1].name);
  expect(review.own.alex.contacts).toBeGreaterThan(0);
  expect(review.own.mateo.contacts).toBeGreaterThan(0);
  expect(review.readout.far.lobs).toBeGreaterThan(3);
  const response=opponentResponse(review.readout,styleForPlan('net_pressure'));
  expect(response?.plan).toBe('patient_defense');
  expect(rematchScoutingRecord(state,'Mia & Leo',record,credit)).toBeUndefined();
  expect(rematchScoutingRecord(state,'Nora & Sam',record,'unearned')).toBeUndefined();
  expect(rematchScoutingRecord({...state,matchSeq:state.matchSeq+1},'Nora & Sam',record,credit)).toBeUndefined();
  expect(rematchScoutingRecord(state,'Nora & Sam',{...record,setup:{...record.setup,champion:true}},credit)).toBeUndefined();
  expect(reviewRematchScouting({...record,attempts:[]})).toBeUndefined();
  expect(renderToStaticMarkup(<RematchScouting record={record} plan="net_pressure" select={()=>{throw Error('unexpected select')}} t={(en)=>en} ru={false}/>)).toContain('Review the last Live encounter');
  const noop=()=>undefined;
  const renderMatchday=(rival:string,pending=false)=>renderToStaticMarkup(<WaveX2Matchday playtest living liveOnly clubhouse integratedSporting
    state={state} intent={matchIntent(state,{kind:'ordinary',name:rival})} disabled={false} pending={pending} canPlayLive={false}
    plan="net_pressure" ru={false} t={en=>en} formation={{side:'right',select:noop}} livePairRpg={saved.save.rpg}
    latestSetCredit={credit} lastLiveScouting={record} onSelectPlan={noop} onPlay={noop} onQuick={noop}
    onStartLive={noop} onCanonical={noop} onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop}/>);
  expect(renderMatchday('Nora & Sam')).toContain('wx-rematch-scouting');
  expect(renderMatchday('Mia & Leo')).not.toContain('wx-rematch-scouting');
  expect(renderMatchday('Nora & Sam',true)).not.toContain('wx-rematch-scouting');
  expect((await game.open()).row.payload).toBe(saved.row.payload);
  // Choosing the suggested plan goes through the existing prepare authority;
  // no player progression is changed merely by choosing a response.
  expect(await game.write(saved,{type:'prepare',args:[false,response!.plan,undefined,false,'Nora & Sam']})).toBe('applied');
  const next=await game.open(), nextSetup=preparedLiveSetup(next.save.delta,next.save.rpg!)!;
  expect(nextSetup.styles.near).toBe('defensive');
  expect(nextSetup.rivalName).toBe(record.setup.rivalName);
  expect(nextSetup.athletes[1].name).toBe(review.partner);
  expect(next.save.delta.matchSeq).toBe(state.matchSeq);
  expect(next.save.rpg!.earnedSets).toEqual(saved.save.rpg!.earnedSets);
  expect(nextSetup.unifiedKitV1).toEqual(record.setup.unifiedKitV1);
  expect(next.save.delta.archive).toEqual(state.archive);
},20000);
