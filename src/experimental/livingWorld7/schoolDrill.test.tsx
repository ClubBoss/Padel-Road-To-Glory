import { expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { incExtension } from '../incrementalV02/extension';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT } from '../liveSettlement/candidateSave';
import { MemoryAuthority } from '../liveSettlement/authority';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { sportingWarmupPoint } from '../livePractice/sportingWarmup';
import { partnerWarmupServe } from '../livePractice/partnerWarmup';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { PracticePoint,RACKET_COORDINATION_V1,RACKET_CONVERGENCE_V1,replayPoint } from '../livePractice/simulation';
import { deltaFrontier, type DeltaState } from '../w19/deltaEngine';
import { matchIntent } from '../waveX2/waveX2Model';
import { schoolDrillOffer,type SchoolDrillOffer } from './schoolDrill';
import { WorldBook } from './LivingWorld';
import type { SchoolId } from './worldModel';

const now=1796800400000,extension=incExtension('phase2-200',2);
const opts={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,
  equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
const t=(en:string)=>en;
const schools:SchoolId[]=['tide','slipstream','kiln','bedrock'];
const ordinary=(state:DeltaState)=>matchIntent(state,{kind:'ordinary',name:deltaFrontier(state).ordinaryRivals[0]!.name},true);
const open=async(a633Career:boolean)=>{
  const store=new MemoryAuthority(),career=new CandidateCareer(store,true,true,extension,true,false,{...opts,a633Career});
  return {store,...await career.open(now)};
};
function fullPoint(point:PracticePoint) {
  while(!point.result && point.tick<2400)point.step(null);
  expect(point.result).toBeDefined();
  expect(point.events.some(e=>e.kind==='stroke'&&(e.actor==='alex'||e.actor==='mateo'))).toBe(true);
  expect(replayPoint(point.replayData()).events).toEqual(point.events);
}
function genericPoint(offer:SchoolDrillOffer) {
  // Same existing drill choice that the standalone OwnWarmupDialog consumes.
  const {loaded,mode}=offer;
  return new PracticePoint(mode.partnerRole?'serve':mode.contactDrill==='glass'?'glass':'prep_attack',16,loaded.setup.styles,loaded.builds,
    'near',mode.partnerRole?partnerWarmupServe(mode.partnerRole):undefined,
    mode.contactDrill?RACKET_COORDINATION_V1:RACKET_CONVERGENCE_V1);
}

it.each([false,true])('admits reached schools only, preserves ordinary target and plays four distinct feeds (A633=%s)',async(a633)=>{
  const {save,row,store}=await open(a633),rpg=save.rpg!;
  const fresh=save.delta;
  const offer=schoolDrillOffer(fresh,rpg,'tide',ordinary(fresh),'net_pressure','right',a633)!;
  expect(offer.actualBuild).toBe(a633);
  expect(offer.rival).toBe(ordinary(fresh)?.rivalName);
  expect(schoolDrillOffer(fresh,rpg,'slipstream',ordinary(fresh),'balanced',undefined,a633)).toBeUndefined();
  expect(schoolDrillOffer(fresh,rpg,'tide',{...ordinary(fresh)!,champion:true},'balanced',undefined,a633)).toBeUndefined();
  expect(schoolDrillOffer(fresh,rpg,'tide',{...ordinary(fresh)!,ordinaryName:'future'},'balanced',undefined,a633)).toBeUndefined();
  for (const state of [{...fresh,cleared:1,titles:0},{...fresh,draft:{} as NonNullable<DeltaState['draft']>},
      {...fresh,tour:{active:{}} as NonNullable<DeltaState['tour']>},{...fresh,trialPartner:'partner_sofia'}]) {
    expect(schoolDrillOffer(state,rpg,'tide',ordinary(fresh),'balanced',undefined,a633)).toBeUndefined();
  }
  const base=JSON.stringify(save);
  const point=a633?sportingWarmupPoint(offer.loaded,offer.loaded.sportingWarmupInitialFeed):genericPoint(offer);
  fullPoint(point);
  expect(point.scenario).toBe('glass');
  expect((await store.read(CANDIDATE_SLOT))!.payload).toBe(row.payload);
  expect(JSON.stringify(save)).toBe(base);
  // Four mechanical fixtures use legitimate reached-club selector states;
  // changing cleared/titles here is a test projection, not an awarded title.
  for(let index=0;index<schools.length;index++){
    const state={...fresh,cleared:index,titles:index};
    const chosen=ordinary(state)!;
    const school=schools[index]!;
    const selected=schoolDrillOffer(state,rpg,school,chosen,'balanced','right',a633);
    expect(selected,school).toBeDefined();
    if(!selected) throw Error(school);
    const before=JSON.stringify(state);
    const actual=a633?sportingWarmupPoint(selected.loaded,selected.loaded.sportingWarmupInitialFeed):genericPoint(selected);
    expect(actual.scenario).toBe((a633?['glass','reach','prep_attack','serve']:['glass','serve','prep_attack','serve'])[index]);
    if(index===2)expect(actual.styles.near).toBe('attacking');
    if(index===3)expect(actual.styles.near).toBe('defensive');
    fullPoint(actual);
    if(a633){
      expect(selected.loaded.setup.rivalName).toBe(chosen.rivalName);
      expect(selected.loaded.setup.courtSideV1).toBe('right');
      expect(selected.loaded.setup.unifiedAlphaV1).toBe(1);
      expect(()=>new LiveMatchRecorder(selected.loaded.setup,CONVERGENCE_SCALE).complete(actual)).toThrow('point was not created');
    }else{
      expect(selected.loaded.source).toBe('intermediate');
      expect(selected.loaded.setup.a633CareerV1).toBeUndefined();
      expect(selected.loaded.sportingWarmup).toBeUndefined();
    }
    expect(JSON.stringify(state)).toBe(before);
    expect(ordinary(state)).toEqual(chosen);
    expect(schoolDrillOffer(state,rpg,school,chosen,'patient_defense','right',a633)?.key).not.toBe(selected.key);
  }
  const bridge={offer:(school:SchoolId)=>schoolDrillOffer(fresh,rpg,school,ordinary(fresh),'balanced','right',a633),returnToMatch:()=>true};
  const html=renderToStaticMarkup(<WorldBook state={fresh} ru={false} t={t} schoolDrills={bridge}
    initialProfile={ordinary(fresh)!.rivalName}/>);
  expect(html).toContain('data-testid="lw-school-practice-tide"');
  expect(html).toContain(a633?'With your current build':'Standard practice athlete');
  expect(html).not.toContain('data-testid="lw-school-practice-slipstream"');
  expect(renderToStaticMarkup(<WorldBook state={fresh} ru={false} t={t} schoolDrills={bridge} disabled
    initialProfile={ordinary(fresh)!.rivalName}/>)).not.toContain('lw-school-practice-tide');
});
