import {expect,it,vi} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createDelta} from '../w19/deltaEngine';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {rankedCupView,rankedRegionalCupAccess} from './rankedCup';
import {fixedVeteranReturn} from './fixedVeteranReturn';
import {RankedCupCard} from './RankedCupCard';
import {reviewRematchScouting} from '../waveX2/RematchScouting';
import {worldChallengePreparation} from './worldChallenge';

const make=(a:MemoryAuthority)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,regionalRotationV1:1});

it('does not invent a pair or show a challenge without a played and credited Regional exit',()=>{
 const state=createDelta(1796800400000);
 expect(fixedVeteranReturn({state,blocked:false})).toBeUndefined();
 const no=vi.fn(),view=rankedCupView(undefined,String(state.athlete.createdAtMs)),access={ready:false as const,reason:'mini-win-required' as const};
 const html=renderToStaticMarkup(<RankedCupCard view={view} access={access} t={en=>en} you="Alex" canStart={false} disabled={false} onStart={no} onPlay={no} onAbandon={no}/>);
 expect(html).not.toContain('ranked-veteran-exhibition');expect(no).not.toHaveBeenCalled();
});

it.skipIf(!process.env.PADEL_VETERAN_RETURN_B80)('after a genuine Regional exit, visibly prepares the fixed pair outside the cup; result, receipt and next field survive reload',async()=>{
 const file=process.env.PADEL_VETERAN_RETURN_B80!,input=readFileSync(file,'utf8'),{row,claims}=JSON.parse(input);
 expect(createHash('sha256').update(input).digest('hex')).toBe('5012c1b9753c35981df3d0c4b7aa7423a9a1366c8e08906a68c90da8b05e57e3');
 const authority=new MemoryAuthority();await authority.adopt(CANDIDATE_SLOT,row.payload);
 const game=make(authority),before=await game.open(),save=before.save,s=save.delta;
 if(save.result?.source!=='live')throw Error('signed carrier required');
 const record=save.result.record,credit=save.rpg!.earnedSets.at(-1),view=rankedCupView(save.rankedCupV1,save.identity);
 const access=rankedRegionalCupAccess(s,save.rankedWorldV1,save.rankedCupV1,1);
 expect(record.setup.seq).toBe(80);expect(record.setup.rivalName).toBe('Mia & Leo');expect(record.outcome.winner).toBe('far');
 expect(claims.some((r:{matchId:string;state:string})=>r.matchId===record.matchId&&r.state==='applied')).toBe(true);
 if(!access.ready)throw Error('qualification absent');
 expect(access.roster[0].name).toBe('Nora & Sam');
 const args={state:s,record,credit,access,last:view.last,blocked:false};
 const pick=fixedVeteranReturn(args);
 expect(pick?.type).toBe('regional-exit');if(!pick)throw Error('case not offered');
 expect(pick.choice).toMatchObject({club:0,rival:'Mia & Leo',role:'veteran-exhibition',seq:80});
 for(const neg of [{blocked:true},{credit:'wrong'},{last:undefined},{last:{...view.last!,ordinal:10}},{access:{...access,rotatingDraw:undefined}},{state:{...s,matchSeq:81}}]){
   expect(fixedVeteranReturn({...args,...neg})).toBeUndefined();
 }
 const no=vi.fn(),html=(ru:boolean,offer:boolean)=>renderToStaticMarkup(<RankedCupCard view={view} access={access} regionalAccess={access} t={(en,loc)=>ru?loc:en} you="Alex" canStart canStartRegional disabled={false} onStart={no} onPlay={no} onAbandon={no} veteranReturn={offer?{rival:pick.choice.rival,prepare:no}:undefined}/>);
 expect(html(false,true)).toContain('Face Mia &amp; Leo outside the cup');expect(html(true,true)).toContain('Сыграть с Mia &amp; Leo вне кубка');expect(html(false,false)).not.toContain('ranked-veteran-exhibition');expect(no).not.toHaveBeenCalled();
 expect((await game.open()).row.payload).toBe(before.row.payload);
 const action=worldChallengePreparation(s,pick.choice,'patient_defense','left');if(!action)throw Error('not legal');
 expect(await game.write(before,action)).toBe('applied');const prepared=await make(authority).open();
 const setup=preparedLiveSetup(prepared.save.delta,prepared.save.rpg!)!;
 expect(setup.rivalName).toBe(record.setup.rivalName);expect(setup.athletes.slice(2)).toEqual(record.setup.athletes.slice(2));expect(setup.clubRevisitV1).toEqual(record.setup.clubRevisitV1);
 expect(setup.rankedCupEventV1).toBeUndefined();expect(setup.styles.near).toBe('defensive');expect(setup.courtSideV1).toBe('left');
 const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!recorder.finished){const point=recorder.newPoint();while(!point.result&&recorder.withinBudget(point))point.step(null);recorder.complete(point);}
 const played=recorder.build();expect(verifyLiveRecord(played).ok).toBe(true);
 expect(await game.write(prepared,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:played})).toBe('applied');
 const checkpoint=await make(authority).open();expect((await game.settle(played,checkpoint.save.reservation!)).status).toBe('applied');expect((await game.settle(played,checkpoint.save.reservation!)).status).toBe('duplicate');
 const after=(await make(authority).open()).save,next=rankedRegionalCupAccess(after.delta,after.rankedWorldV1,after.rankedCupV1,1);
 expect(after.rankedCupV1).toEqual(save.rankedCupV1);expect(after.rankedWorldV1).toEqual(save.rankedWorldV1);expect(next).toEqual(access);expect(after.rpg!.earnedSets.length).toBe(save.rpg!.earnedSets.length+1);
 expect(after.delta.matchSeq).toBe(81);expect(after.result?.source).toBe('live');
 const again=fixedVeteranReturn({state:after.delta,record:played,credit:after.rpg!.earnedSets.at(-1),access:next,last:view.last,blocked:false});
 expect(again?.type).toBe('exhibition');expect(again?.choice.rival).toBe('Mia & Leo');
 const observed=reviewRematchScouting(played);expect(observed!.own.alex.contacts+observed!.own.mateo.contacts).toBeGreaterThan(0);
 expect(readFileSync(file,'utf8')).toBe(input);
 if(process.env.PADEL_VETERAN_RETURN_REPORT)writeFileSync(process.env.PADEL_VETERAN_RETURN_REPORT,JSON.stringify({cup:record.matchId,regional:[record.outcome.finalScore.gamesPlayer,record.outcome.finalScore.gamesOpponent],next:access.roster[0].name,revisit:played.matchId,ordinary:[played.outcome.finalScore.gamesPlayer,played.outcome.finalScore.gamesOpponent],kernel:played.kernelVersion,playerContacts:observed!.own.alex.contacts,partnerContacts:observed!.own.mateo.contacts,unchangedRank:true}));
},60000);
