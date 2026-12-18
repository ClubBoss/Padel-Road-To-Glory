import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {createArchiveCareer} from '../v10g/sportFirst';
import {appliedTrialClaim,readTrialPartner,signVerifiedTrial,trialResultEnabled} from '../liveSettlement/verifiedTrialPartner';
import type {LiveMatchRecord} from '../liveSettlement/record';
import {matchIntent} from './waveX2Model';
import {trialResultTarget} from './trialResultTarget';
import {TrialResultDecision} from './TrialResultDecision';

const base={...createArchiveCareer(1000,'sport-stable'),cleared:1,matchSeq:7,localWins:1};
const after={...base,athlete:{...base.athlete,story:{...base.athlete.story,pairHistory:{
  partner_sofia:{played:1,wins:0,sessions:0},
}}}};
const before={...base,matchSeq:6,trialPartner:'partner_sofia',draft:{partnerId:'partner_sofia'}} as typeof base;
const raw={matchId:'m',slot:'1000:delta:7',outcomeDigest:'d',setup:{frontierIndex:1,seq:7,seed:'1000:delta:7',
  partnerId:'partner_sofia',rivalName:'Lina & Hugo',champion:false},outcome:{winner:'far',
  finalScore:{gamesPlayer:2,gamesOpponent:4}}} as LiveMatchRecord;
const fact=readTrialPartner(before,after,raw)!;
const reward={source:'live' as const,rival:'Lina & Hugo',scoreLabel:'2–4',cashCents:400,xp:20,won:false};

it('requires the real frozen trial marker and matching applied claim instead of inferring from lineup or result',()=>{
  expect(fact).toMatchObject({tried:'partner_sofia',previous:'partner_mateo',won:false,score:'2–4'});
  expect(readTrialPartner({...before,trialPartner:undefined},after,raw)).toBeUndefined();
  expect(readTrialPartner(before,after,{...raw,setup:{...raw.setup,partnerId:'partner_lucas'}})).toBeUndefined();
  expect(readTrialPartner(before,after,{...raw,setup:{...raw.setup,champion:true}})).toBeUndefined();
  expect(readTrialPartner(before,{...after,athlete:{...after.athlete,createdAtMs:2}},raw)).toBeUndefined();
  expect(readTrialPartner(before,{...after,athlete:base.athlete},raw)).toBeUndefined();
  expect(appliedTrialClaim({state:'applied',slot:fact.slot,outcomeDigest:'d',matchId:'m',at:0},fact)).toBe(true);
  expect(appliedTrialClaim({state:'claimed',slot:fact.slot,outcomeDigest:'d',matchId:'m',at:0},fact)).toBe(false);
  expect(appliedTrialClaim({state:'applied',slot:fact.slot,outcomeDigest:'wrong',matchId:'m',at:0},fact)).toBe(false);
  const elected=signVerifiedTrial(after,fact);
  expect(elected).toEqual({...after,trialPartner:undefined,athlete:{...after.athlete,selectedPartnerId:'partner_sofia'}});
  expect(signVerifiedTrial(elected,fact)).toBe(elected);
  expect(signVerifiedTrial({...after,matchSeq:8},fact).athlete.selectedPartnerId).toBe(fact.previous);
});

it('preserves exact available preparation on either outcome, rejects stale/other opponent/protected intent',()=>{
  const intent=matchIntent(after,{kind:'ordinary',name:'Rafa & Bea'});
  expect(trialResultTarget(after,fact,reward,intent,'net_pressure','left')).toMatchObject({
    rival:'Rafa & Bea',plan:'net_pressure',side:'left',development:'live',
  });
  const won={...fact,won:true,score:'4–2'};
  expect(trialResultTarget(after,won,{...reward,won:true,scoreLabel:'4–2'},intent,'net_pressure','left')).not.toBeUndefined();
  expect(trialResultTarget(after,fact,{...reward,rival:'Nora & Sam'},intent,'balanced')).toBeUndefined();
  expect(trialResultTarget(after,fact,{...reward,source:'canonical'},intent,'balanced')).toBeUndefined();
  expect(trialResultTarget(after,fact,reward,{...intent!,champion:true},'balanced')).toBeUndefined();
  expect(trialResultTarget(after,fact,reward,{...intent!,arenaEvent:'glass'},'balanced')).toBeUndefined();
});

it('is isolated and gives equally explicit responsive sign/keep actions',()=>{
  expect(trialResultEnabled('/playtest','?trialSign1=1')).toBe(true);
  for(const query of ['','?trialSign1=1&trialSign1=1','?trialSign1=1&localoffline=1']) {
    expect(trialResultEnabled('/playtest',query)).toBe(false);
  }
  expect(trialResultEnabled('/convergence/cup','?trialSign1=1')).toBe(false);
  const html=renderToStaticMarkup(<TrialResultDecision t={en=>en} busy={false}
    controls={{tried:'Sofia',previous:'Mateo',next:'Rafa & Bea',choose:()=>{}}}/>);
  expect(html).toContain('Pair with Sofia');
  expect(html).toContain('Keep Mateo');
  expect(html).toContain('Rafa &amp; Bea');
});
