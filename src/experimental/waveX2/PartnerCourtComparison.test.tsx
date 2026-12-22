import { expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { creditSet } from '../../lib/legacies/progression';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import { CANDIDATE_SLOT,encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { canPlayChampion,deltaFrontier,inviteDeltaTrial,lockDeltaTactic,prepareDeltaMatch,settleDeltaMatch,switchDeltaPartner } from '../w19/deltaEngine';
import { PartnerCourtComparison,PartnerChoiceCards,partnerComparisonPractice,observedPartnerComparison,partnerComparisonSetups,type PartnerComparisonContext } from './PartnerCourtComparison';
import { developmentPreparationTarget } from './rematchPreparation';
import { PracticePoint,replayPoint,RACKET_D23_STAMINA_A633_TECHNIQUES,RACKET_D23_STAMINA_TECHNIQUES } from '../livePractice/simulation';
import { fullStamina } from '../livePractice/unifiedStamina';
import { partnerWarmupServe } from '../livePractice/partnerWarmup';
import { CONVERGENCE_SCALE,executionForSetup } from '../livePractice/sportingSetup';

const options={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
const ext=incExtension('phase2-200',2);
it('compares the same ordinary rival and fixed receiving feeds only after an earned partner trial, retaining the real choice',async()=>{
  const store=new MemoryAuthority(), game=new CandidateCareer(store,true,true,ext,true,false,options);
  const initial=(await game.open(1796800400000)).save;
  let state=initial.delta,rpg=initial.rpg!;
  const step=(title:boolean)=>{
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(state,title,'balanced'),'balanced'),'balanced');
    expect(next.matchSeq).toBe(state.matchSeq+1);
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>state.wins});
    state=next;
  };
  // Earn the first club title and play a genuine regular trial; no grants, synthetic partner history or forced wins.
  for(let i=0;i<80&&state.cleared===0;i++)step(canPlayChampion(state));
  expect(state.cleared).toBe(1);
  const id='partner_sofia';
  const current=state.athlete.selectedPartnerId;
  const rival=deltaFrontier(state).ordinaryRivals[0]!.name;
  const context=():PartnerComparisonContext=>({state,rpg,target:developmentPreparationTarget(state,{rivalName:rival,champion:false},'live','balanced','left')!,plan:'balanced',side:'left',a633:false,postCrownLive:false});
  expect(partnerComparisonSetups(context(),id)).toBeUndefined();
  state=inviteDeltaTrial(state,id);
  expect(state.trialPartner).toBe(id);
  expect(partnerComparisonSetups(context(),id)).toBeUndefined();
  step(false);
  expect(state.trialPartner).toBeUndefined();
  expect(state.athlete.story.pairHistory?.[id]?.played).toBe(1);
  expect(state.athlete.selectedPartnerId).toBe(current);
  const ctx=context(),before=JSON.stringify({state,rpg});
  const setups=partnerComparisonSetups(ctx,id)!;
  expect(setups[0].partnerId).toBe(current);
  expect(setups[1].partnerId).toBe(id);
  expect(setups[0].athletes[0]).toEqual(setups[1].athletes[0]);
  expect(setups[0].athletes.slice(2)).toEqual(setups[1].athletes.slice(2));
  expect(setups[0].unifiedKitV1).toEqual(setups[1].unifiedKitV1);
  expect(setups[0].techniqueLoadoutV1).toEqual(setups[1].techniqueLoadoutV1);
  expect(setups[0].styles).toEqual(setups[1].styles);
  expect(setups.map(s=>executionForSetup(s,CONVERGENCE_SCALE))).toEqual([RACKET_D23_STAMINA_TECHNIQUES,RACKET_D23_STAMINA_TECHNIQUES]);
  const samples=observedPartnerComparison(setups);
  expect(samples.every(s=>s.roleSamples[0]!.returnedBy==='mateo'&&s.roleSamples.every(r=>r.complete))).toBe(true);
  expect(samples[0]!.roleSamples[0]!.firstSpeed).toBeDefined();
  expect(samples[1]!.roleSamples[0]!.firstSpeed).toBeDefined();
  expect(samples[0]!.roleSamples[0]!.firstSpeed).not.toBe(samples[1]!.roleSamples[0]!.firstSpeed);
  expect(samples[1]!.roleSamples[1]!.travel45!).toBeGreaterThan(samples[0]!.roleSamples[1]!.travel45!);
  expect(samples[1]!.roleSamples[0]!.travel45!).toBeGreaterThan(samples[0]!.roleSamples[0]!.travel45!);
  expect(observedPartnerComparison(setups)).toEqual(samples);
  expect(partnerComparisonSetups({...ctx,a633:true},id)?.map(s=>executionForSetup(s,CONVERGENCE_SCALE))).toEqual([RACKET_D23_STAMINA_A633_TECHNIQUES,RACKET_D23_STAMINA_A633_TECHNIQUES]);
  expect(partnerComparisonSetups(ctx,'partner_lucas')).toBeUndefined();
  expect(partnerComparisonSetups({...ctx,state:{...state,cleared:2}},id)).toBeUndefined();
  expect(renderToStaticMarkup(<PartnerCourtComparison context={ctx} id={id} t={en=>en}/>)).toContain('Compare two court situations');
  expect(renderToStaticMarkup(<PartnerCourtComparison context={ctx} id={id} t={(_en,ru)=>ru}/>)).toContain('Сравнить два розыгрыша');
  for(const ru of [false,true]){
    const html=renderToStaticMarkup(<PartnerChoiceCards setups={setups} observed={samples} t={(en,loc)=>ru?loc:en}/>);
    expect(html).toContain('data-partner="partner_mateo"');
    expect(html).toContain('data-partner="partner_sofia"');
    expect(html).toContain('<img');
    expect(html).toContain(ru?'Ответил напарник':'Partner returned');
    expect(html).not.toContain('0.75s');
    expect(html).not.toContain('0,75 с');
  }
  expect(JSON.stringify({state,rpg})).toBe(before);
  // Existing Pair Up action and ordinary prepare use exactly the projected member/gear.
  const progressedStore=new MemoryAuthority(), progressedGame=new CandidateCareer(progressedStore,true,true,ext,true,false,options);
  await progressedStore.adopt(CANDIDATE_SLOT,encodeCandidate(ext.reconcile({...initial,delta:state,rpg,result:{source:'canonical'}})));
  const signed=await progressedGame.open();
  expect(signed.save.delta.matchSeq).toBe(state.matchSeq);
  expect(await progressedGame.write(signed,{type:'develop',change:s=>switchDeltaPartner(s,id)})).toBe('applied');
  const selected=await progressedGame.open();
  expect(await progressedGame.write(selected,{type:'prepare',args:[false,'balanced',undefined,false,rival],courtSideV1:'left'})).toBe('applied');
  const next=await progressedGame.open(),actual=preparedLiveSetup(next.save.delta,next.save.rpg!)!;
  expect(actual.athletes).toEqual(setups[1].athletes);
  expect(actual.unifiedKitV1).toEqual(setups[1].unifiedKitV1);
  expect(actual.styles).toEqual(setups[1].styles);
  expect(next.save.rpg!.earnedSets).toEqual(signed.save.rpg!.earnedSets);
  expect(next.save.delta.matchSeq).toBe(state.matchSeq);
},20000);

it('allows actual unrewarded partner trials in the explicit A633 challenger, across two named opponent profiles and an earned alternate partner',async()=>{
  const store=new MemoryAuthority(), game=new CandidateCareer(store,true,true,ext,true,false,options);
  const initial=(await game.open(1796800400000)).save;
  let state=initial.delta,rpg=initial.rpg!;
  const step=(title:boolean)=>{
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(state,title,'balanced'),'balanced'),'balanced');
    expect(next.matchSeq).toBe(state.matchSeq+1);
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>state.wins});
    state=next;
  };
  for(let i=0;i<100&&state.cleared===0;i++)step(canPlayChampion(state));
  expect(state.cleared).toBe(1);
  state=inviteDeltaTrial(state,'partner_sofia');step(false);
  expect(state.athlete.story.pairHistory?.partner_sofia?.played).toBe(1);
  const before=JSON.stringify({state,rpg});
  const all:Array<{rival:string;plan:string;partner:string;contacts:Record<string,number>;profile:Record<string,number>;
    complete:number;depth:number;averagePartnerSpeed:number}>=[];
  for(const rival of deltaFrontier(state).ordinaryRivals) {
    for(const plan of ['net_pressure','patient_defense'] as const) {
      const ctx:PartnerComparisonContext={state,rpg,target:developmentPreparationTarget(state,{rivalName:rival.name,champion:false},'live',plan,'left')!,
        plan,side:'left',a633:true,postCrownLive:false};
      expect(partnerComparisonPractice({...ctx,a633:false},'partner_sofia',1,'return')).toBeUndefined();
      expect(partnerComparisonPractice({...ctx,target:{...ctx.target,champion:true}},'partner_sofia',1,'return')).toBeUndefined();
      expect(partnerComparisonPractice({...ctx,target:{...ctx.target,seq:ctx.target.seq+1}},'partner_sofia',1,'cover')).toBeUndefined();
      expect(partnerComparisonPractice(ctx,'partner_lucas',1,'cover')).toBeUndefined();
      const loads=[partnerComparisonPractice(ctx,'partner_sofia',0,'cover')!,
        partnerComparisonPractice(ctx,'partner_sofia',1,'cover')!];
      expect(loads.every(load=>load.source==='career'&&load.sportingWarmup&&load.setup.rivalName===rival.name)).toBe(true);
      expect(loads.map(load=>load.setup.partnerId)).toEqual(['partner_mateo','partner_sofia']);
      expect(loads.every(load=>JSON.stringify(load.setup.athletes[0])===JSON.stringify(loads[0]!.setup.athletes[0]))).toBe(true);
      expect(loads.every(load=>JSON.stringify(load.setup.unifiedKitV1)===JSON.stringify(loads[0]!.setup.unifiedKitV1))).toBe(true);
      for(const load of loads) {
        const profile:Record<string,number>={}, contacts:Record<string,number>={};
        let netDepth=0, observations=0, complete=0;
        const returns:number[]=[];
        // Predeclared eight equal serve contexts per role/plan/pair. No selected winning seed.
        for(const seed of [16,23,30,37,44,51,58,65])for(const role of ['return','cover'] as const) {
          const p=new PracticePoint('serve',seed,load.setup.styles,load.builds,'near',partnerWarmupServe(role,load.setup.courtSideV1),
            RACKET_D23_STAMINA_A633_TECHNIQUES,undefined,load.setup.opponentPolicyV1,fullStamina());
          let returnSeen=false;
          while(!p.result&&p.tick<2400){
            p.step(null);
            if(!returnSeen&&p.events.some(e=>e.kind==='stroke'&&e.incoming>0&&(e.actor==='alex'||e.actor==='mateo'))){
              returnSeen=true; netDepth+=Math.abs(p.athletes[1]!.z);observations++;
            }
          }
          if(p.result)complete++;
          if(seed===16&&role==='cover')expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
          for(const e of p.events)if(e.kind==='stroke'&&e.incoming>0){
            contacts[e.actor]=(contacts[e.actor]??0)+1;
            if(e.rivalDecision)profile[e.rivalDecision]=(profile[e.rivalDecision]??0)+1;
            if(e.actor==='mateo')returns.push(e.speed);
          }
        }
        all.push({rival:rival.name,plan,partner:load.setup.partnerId,contacts,profile,
          complete,depth:observations?netDepth/observations:0,averagePartnerSpeed:returns.length?returns.reduce((a,b)=>a+b,0)/returns.length:0});
      }
      const html=renderToStaticMarkup(<PartnerCourtComparison context={ctx} id="partner_sofia" t={en=>en}/>);
      expect(html).toContain('partner-try-0-cover');
      expect(html).toContain('partner-try-1-return');
      expect(renderToStaticMarkup(<PartnerCourtComparison context={{...ctx,a633:false}} id="partner_sofia" t={en=>en}/>)).not.toContain('partner-try-1-return');
    }
  }
  // Actual current policy differences, not a claim of win superiority.
  const profiles=all.filter(r=>r.rival==='Lina & Hugo').flatMap(r=>Object.keys(r.profile));
  expect(profiles).toContain('front_corner');
  const retrieval=all.filter(r=>r.rival==='Rafa & Bea').flatMap(r=>Object.keys(r.profile));
  expect(retrieval.some(r=>r==='deep_corner'||r==='bandeja'||r==='pressure_lob')).toBe(true);
  expect(retrieval).not.toContain('front_corner');
  expect(all.every(r=>(r.contacts.mateo??0)>0 && r.complete>=15)).toBe(true);
  const by=(rival:string,plan:string,partner:string)=>all.find(r=>r.rival===rival&&r.plan===plan&&r.partner===partner)!;
  // Pair selection changes real tactical encounters, not a universal better-ranked outcome.
  const netMateo=by('Lina & Hugo','net_pressure','partner_mateo'),netSofia=by('Lina & Hugo','net_pressure','partner_sofia');
  expect(netMateo.contacts.mateo).not.toBe(netSofia.contacts.mateo);
  const rafNet=by('Rafa & Bea','net_pressure','partner_sofia'),rafDef=by('Rafa & Bea','patient_defense','partner_sofia');
  expect(rafNet.profile.pressure_lob??0).toBeGreaterThan(rafDef.profile.pressure_lob??0);
  expect(JSON.stringify({state,rpg})).toBe(before);
},30000);
