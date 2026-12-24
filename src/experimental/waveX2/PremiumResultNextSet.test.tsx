import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { decodeCandidate, verifiedLivePpBlock, type CandidateSave } from '../liveSettlement/candidateSave';
import { LivingResult } from './LivingResult';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { rankedCupView } from '../longTerm/rankedCup';
import { reviewClubLiveSet } from '../waveX3/LastSetReplay';
import { pointLossLesson } from '../livePractice/liveMatchReadout';
import { nextMatch, type NextMatch } from './waveX2Model';
import { firstWinFreeTrainingTarget, resultWinDevelopmentTarget } from './resultWinDevelopment';
import { preparationChoice } from './rematchPreparation';
import { advanceDevelopment, startHomeProgram } from '../v10c/development';
import { configOf, incCurve } from '../incrementalV02/state';
import type { IncSave } from '../incrementalV02/extension';

const base=process.env.PADEL_RESULT_NATIVE_ROOT;
const noop=()=>{};
function authentic(file:string, hash:string, ranked?:6|7,partnerGrowth=false) {
  const bytes=fs.readFileSync(path.resolve(base!,file));
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(hash);
  const {row,claims}=JSON.parse(bytes.toString('utf8'));
  const save=(ranked?decodeCandidate(row.payload,true,true,2,true,true,true,true,false,true,3,'rpg3',false,false,true,3,false,false,false,true,ranked,partnerGrowth):decodeCandidate(row.payload))!;
  const result=save?.result;
  if(result?.source!=='live') throw new Error('native Live receipt required');
  expect(claims.find((c:{matchId:string})=>c.matchId===result.receipt.matchId)?.state).toBe('applied');
  return save;
}
const first=()=>authentic('../qa/earned-v4-browser/earned-result-raw.json',
  'f7bcf3d39633287b540f1c5c69e62458015df15c9631a593357b33ef519787b8');
const qualifier=()=>authentic('critical-path/regional-jersey-live/03-terminal.json',
  'fa1b72232e229cf31211004fffe5776e69bb6d7cbb502a64b5935f68416e1ce5');
const loss=()=>authentic('critical-path/d04-sofia-corrected-live/04-after-switch-terminal.json',
  'ba330de22a03975b5b6d4b971ba2230fdfd80ac3b72c582299f15b7a025399ef');

function render(s:CandidateSave, opts:{ ru?:boolean; off?:boolean; clubhouse?:boolean; noIntent?:boolean; score?:string; quick?:boolean; intent?:NextMatch; free?:boolean; setupReview?:boolean; pilot?:boolean; cadence?:boolean; rankedEvent?:Parameters<typeof LivingResult>[0]['rankedEvent'] }={}) {
  const result=s.result;
  if(result?.source!=='live') throw new Error('native Live receipt required');
  const {record,receipt}=result;
  const score=record.outcome.finalScore;
  const intent=opts.noIntent?undefined:opts.intent??nextMatch(s.delta);
  const target = opts.free ? reserveTraining(s) : undefined;
  const view=<LivingResult rankedEvent={opts.rankedEvent} athleteRpg={opts.cadence?s.rpg:undefined} rpgGain={opts.cadence?(record.outcome.winner==='near'?12:10):undefined} liveWinSetupReview={opts.setupReview && intent ? {rival:intent.rivalName,open:noop} : undefined} firstWinFreeTraining={target ? {rival:target.rival,open:noop} : undefined}
    state={s.delta} liveRecord={record} nextIntent={intent} livePpBlock={verifiedLivePpBlock(s)}
    clubhouse={opts.clubhouse} preserveLossTraining={Boolean(opts.rankedEvent)} premium2={!opts.off} experience explainRewardSource
    reward={{source:opts.quick?'canonical':'live',rival:record.setup.rivalName,scoreLabel:opts.score??(score.gamesPlayer+'–'+score.gamesOpponent),
      champion:record.setup.champion,won:record.outcome.winner==='near',cashCents:receipt.cashCents,xp:receipt.xp}}
    t={(en,ru)=>opts.ru?ru:en} ru={Boolean(opts.ru)}
    busy={false} equipFailed={false} nextLive={Boolean(intent?.live)}
    onEquip={noop} onViewGear={noop} onRematch={noop} onTrain={noop} onNext={noop} onHome={noop}/>;
  return renderToStaticMarkup(opts.pilot ? <CollectionMasteryProvider value={{variant:2,record:earnedRecord('test',undefined)}}>{view}</CollectionMasteryProvider> : view);
}

function reserveTraining(s:CandidateSave) {
  const result=s.result;
  if (result?.source!=='live') return;
  const {record}=result, score=record.outcome.finalScore;
  const proof=resultWinDevelopmentTarget(s.delta,{source:'live',rival:record.setup.rivalName,
    won:record.outcome.winner==='near',champion:record.setup.champion,scoreLabel:score.gamesPlayer+'–'+score.gamesOpponent},nextMatch(s.delta),
    {record,latestCredit:s.rpg?.earnedSets.at(-1)});
  return firstWinFreeTrainingTarget(s.delta,proof);
}

describe.skipIf(!base)('premium result uses the retained, authentic career without replaying a match',()=>{
  it('compresses only the exact earned PP split; reward total and title intent stay intact',()=>{
    const save=qualifier();
    const standard=render(save), club=render(save,{clubhouse:true});
    expect(standard).not.toContain('club-result-breakdown');
    expect(club).toContain('club-result-breakdown');
    expect(club).toContain('+5 PP from sets (8/8)');
    expect(club).toContain('+6 PP from case');
    expect(club).toContain('+11');
    expect(club).toContain('Play title set · Camila &amp; Diego');
    expect(club).toContain('The item and bonus PP amount are random');
    expect(render(save,{clubhouse:true,score:'4–0'})).not.toContain('club-result-breakdown');
  });
  it('keeps the athlete identity and reward composition opt-in without changing the settled values',()=>{
    const save=qualifier();
    const club=render(save,{clubhouse:true});
    expect(club).toContain('data-club-result="true"');
    expect(club).toContain('bust-alex-192.webp');
    expect(club).toContain('data-testid="wx-athlete-xp"');
    expect(club).toContain('Play title set · Camila &amp; Diego');
    expect(render(save)).not.toContain('bust-alex-192.webp');
    expect(render(save)).not.toContain('data-club-result');
  });
  it('shows an actual first qualifier at 1/2 without claiming a title spot; direct play stays the same',()=>{
    const save=first();
    expect(save.delta.localWins).toBe(1);
    const before=render(save,{off:true}),after=render(save);
    expect(before).not.toContain('result-title-progress');
    expect(after).toContain('1/2');
    expect(after).toContain('One win to the title set');
    expect(after).toContain('Nora &amp; Sam');
    expect(after).toMatch(/data-testid="wx-reward-next"[^>]*aria-label="Play next set"/);
  });
  it('offers a free standard drill after the genuine first win; lawful application retains both the purse and the same opponent',()=>{
    const save=first() as IncSave;
    const target=reserveTraining(save);
    expect(target?.rival).toBe('Nora & Sam');
    expect(render(save,{clubhouse:true,free:true})).toContain('result-first-win-free-training');
    expect(render(save,{clubhouse:true})).not.toContain('result-first-win-free-training');
    expect(render(loss(),{clubhouse:true,free:true})).not.toContain('result-first-win-free-training');
    const wallet=save.delta.athlete.economy;
    const started=startHomeProgram(save.delta,'control',false);
    expect(started.development?.home?.durationMs).toBe(60_000);
    expect(started.development?.effort).toEqual(save.delta.development?.effort);
    const completed=advanceDevelopment(started,60_000,false,incCurve(configOf(save.inc!),save.inc));
    expect(completed.development?.home).toBeNull();
    expect(completed.development?.effort).not.toEqual(started.development?.effort);
    expect(completed.athlete.economy).toEqual(wallet);
    expect(completed.matchSeq).toBe(save.delta.matchSeq);
    expect(completed.draft).toBeNull();
    expect(preparationChoice(completed,target,true)).toEqual({kind:'ordinary',name:'Nora & Sam'});
  });

  it('names the genuine title rival and re-labels the same existing play action after the actual second qualifier',()=>{
    const save=qualifier();
    const native=nextMatch(save.delta);
    expect(native).toMatchObject({champion:true,rivalName:'Camila & Diego',live:true});
    const before=render(save,{off:true}),after=render(save);
    expect(before).not.toContain('result-title-progress');
    expect(before).toMatch(/data-testid="wx-reward-next"[^>]*aria-label="Play next set"/);
    expect(after).toContain('2/2');
    expect(after).toContain('Title set unlocked');
    expect(after).toContain('Camila &amp; Diego');
    expect(after).toMatch(/data-testid="wx-reward-next"[^>]*aria-label="Play title set · Camila &amp; Diego"/);
    expect(after.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
    expect(render(save,{ru:true})).toContain('Титульный сет открыт');
  });
  it('does not claim progression on a loss, Quick, missing proof, stale score, or different real action',()=>{
    const save=qualifier();
    const actual=nextMatch(save.delta);
    for(const html of [render(loss()),render(save,{quick:true}),render(save,{noIntent:true}),render(save,{score:'4–0'}),
      render(save,{intent:{...actual,rivalName:'An unavailable pair'}}),render(save,{intent:{...actual,champion:false}})]){
      expect(html).not.toContain('result-title-progress');
      expect(html).not.toContain('Title set unlocked');
    }
  });
});


describe.skipIf(!base)('authentic Regional defeat continuity',()=>{
  it.each([
    {file:'ranked-marathon-native-signed',hash:'2c5b724aeb947183214bdf65a0fbef0066123771e7c443358c52ce5601e131fd',
      marker:6 as const,seq:126,placement:'runner-up',label:'Final played · Runner-up'},
    {file:'ranked-pro-marker7-carrier',hash:'3aa5cccdfcf67a38a2ffad9f7f67397a912a6142c8325804f156e435ebdf87c0',
      marker:7 as const,seq:128,placement:'semifinal',label:'Semifinal completed · eliminated'},
  ])('retains $placement recognition, actual rewards and training after settled defeat',({file,hash,marker,seq,placement,label})=>{
    const save=authentic('critical-path/sporting-marathon-convergence-c46743e9/'+file+'.json',hash,marker);
    expect(save.delta.matchSeq).toBe(seq);
    const completion=rankedCupView(save.rankedCupV1,save.identity).last!;
    expect(completion.placement).toBe(placement);
    const html=render(save,{clubhouse:true,noIntent:true,rankedEvent:{format:'cup',tier:'regional',ordinal:completion.ordinal,
      placement:completion.placement,active:false,open:noop}});
    expect(html).toContain(label);
    expect(html).toContain('View cup bracket');
    expect(html).toContain('Review training');
    expect(html).toContain('Ordinary match rewards only.');
    expect(html).not.toContain('Real final won · Cup champion');
    expect(html).not.toContain('Prepare cup final');
    expect(html).not.toContain('result-next-goal');
  });
});

describe.skipIf(!base)('authentic ranked sporting lesson',()=>{
  it.each([
    {file:'premium4-earned-journey-carrier',hash:'19a408610c426a258c79fabecbc058fbf3dee70bbb3212394bf4457ad1ab2690',seq:129,wall:11,total:18},
    {file:'premium4-partner-journey-carrier',hash:'b94fc6065d3840237402ecbe64143d2e199245e1da50e32e89dc9a51bdc5517f',seq:131,wall:22,total:26},
  ])('reuses scored-point verifier on signed set $seq and exposes review only for the exact ranked result',({file,hash,seq,wall,total})=>{
    const save=authentic('critical-path/sporting-marathon-convergence-c46743e9/'+file+'.json',hash,7,seq===131);
    expect(save.delta.matchSeq).toBe(seq);
    const result=save.result;
    if(result?.source!=='live')throw new Error('signed Live result required');
    const record=result.record;
    const completion=rankedCupView(save.rankedCupV1,save.identity).last!;
    const ranked={ordinal:completion.ordinal,cup:true};
    // Old marker7 already admitted some of these courts as ordinary; preserve that surface.
    expect(reviewClubLiveSet(record,en=>en)?.lostPoints.total).toBeGreaterThan(0);
    expect(reviewClubLiveSet(record,en=>en,false,{...ranked,ordinal:ranked.ordinal+1})).toBeUndefined();
    const review=reviewClubLiveSet(record,en=>en,false,ranked)!;
    const loss=review.lostPoints;
    expect(loss).toMatchObject({total,directWall:wall});
    expect(pointLossLesson(loss,en=>en)?.fact).toBe(`${wall} of ${total} lost points: your pair hit the wall or fence before the bounce.`);
    expect(pointLossLesson(loss,(_en,ru)=>ru)?.fact).toContain(`${wall} из ${total}`);
    expect(pointLossLesson(loss,en=>en,true)?.fact).toBe(`${wall} of ${total} lost points: your pair hit the opponents’ glass or fence before the first bounce.`);
    expect(pointLossLesson(loss,(_en,ru)=>ru,true)?.fact).toContain('на стороне соперников до первого отскока');
    expect(loss.total).toBe(loss.directWall+loss.net+loss.service+loss.otherOwn+loss.rivalWinner+loss.other);
    const opts={clubhouse:true,noIntent:true,rankedEvent:{format:'cup' as const,tier:'regional' as const,ordinal:completion.ordinal,
      placement:completion.placement,active:false,open:noop}};
    expect(render(save,opts)).not.toContain('Review set and final point');
    vi.stubGlobal('location',{pathname:'/playtest',hostname:'127.0.0.1',search:'?visionLongTerm1=7&premiumJourney1=3&premiumVisionControl1=1&assistedManual1=1&premiumSport41=1'});
    try{
    const html=render(save,{clubhouse:true,noIntent:true,rankedEvent:{format:'cup',tier:'regional',ordinal:completion.ordinal,
      placement:completion.placement,active:false,open:noop}});
    expect(html).toContain('Review set and final point');
    expect(html).not.toContain('result-point-loss-lesson'); // lazy; no extra verification on render
    expect(render(save,{clubhouse:true,noIntent:true,rankedEvent:{format:'cup',tier:'regional',ordinal:completion.ordinal+1,
      placement:completion.placement,active:false,open:noop}})).not.toContain('Review set and final point');
    expect(render(save,{clubhouse:true,noIntent:true,ru:true,rankedEvent:{format:'cup',tier:'regional',ordinal:completion.ordinal,
      placement:completion.placement,active:false,open:noop}})).toContain('Разобрать сет и последнее очко');
    }finally{vi.unstubAllGlobals();}
  });
});

describe.skipIf(!base)('premium decisions visible without opening Other options on authentic results',()=>{
  it('offers training alongside rematch after a settled loss, preserving one action and all other options',()=>{
    const save=loss();
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search:'?visualPilot1=1'}});
    try {
      for(const ru of [false,true]){
        const html=render(save,{clubhouse:true,pilot:true,ru});
        const panelStart=html.indexOf('data-testid="pilot-result-options"');
        const training=html.indexOf('data-testid="wx-reward-train"');
        expect(panelStart).toBeGreaterThan(training);
        expect(training).toBeGreaterThan(html.indexOf('data-testid="wx-reward-rematch"'));
        expect(html.match(/data-testid="wx-reward-train"/g)).toHaveLength(1);
        expect(html).not.toContain('wx-reward-review-next');
        expect(html.slice(panelStart)).toContain('data-testid="wx-reward-home"');
      }
      const stale=render(save,{clubhouse:true,pilot:true,score:'0–0'});
      expect(stale.indexOf('data-testid="wx-reward-train"')).toBeGreaterThan(stale.indexOf('data-testid="pilot-result-options"'));
      expect(render(save,{clubhouse:true})).not.toContain('data-testid="result-visible-next-choice"');
    }finally{vi.unstubAllGlobals();}
  });
  it('lets the actual first winner review the next admitted opponent before play without digging into Other options',()=>{
    const save=first();
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search:'?visualPilot1=1'}});
    try {
      const html=render(save,{clubhouse:true,pilot:true,setupReview:true});
      const review=html.indexOf('data-testid="wx-reward-review-next"');
      expect(review).toBeGreaterThan(html.indexOf('data-testid="wx-reward-next"'));
      expect(review).toBeLessThan(html.indexOf('data-testid="pilot-result-options"'));
      expect(html.match(/data-testid="wx-reward-review-next"/g)).toHaveLength(1);
      expect(html).not.toContain('wx-reward-train');
      expect(html).toContain('Nora &amp; Sam');
      expect(render(save,{clubhouse:true,pilot:true})).not.toContain('wx-reward-review-next');
      const active=render(save,{clubhouse:true,pilot:true,setupReview:true,rankedEvent:{format:'cup',tier:'open',ordinal:1,active:true,open:noop}});
      expect(active).not.toContain('wx-reward-train');

    }finally{vi.unstubAllGlobals();}
  });
});

describe.skipIf(!base)('premium authentic long career progress uses the current level interval',()=>{
  it('shows actual earned XP relative to the current level, not near-full lifetime XP',()=>{
    const save=authentic('critical-path/sporting-marathon-convergence-c46743e9/premium4-earned-journey-carrier.json',
      '19a408610c426a258c79fabecbc058fbf3dee70bbb3212394bf4457ad1ab2690',7);
    expect(save.rpg?.xp).toBe(1368);
    const completion=rankedCupView(save.rankedCupV1,save.identity).last!;
    const rankedEvent={format:'cup' as const,tier:'regional' as const,ordinal:completion.ordinal,
      placement:completion.placement,active:false,open:noop};
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search:'?visualPilot1=1'}});
    try {
      const html=render(save,{clubhouse:true,pilot:true,cadence:true,noIntent:true,rankedEvent});
      expect(html).toMatch(/aria-valuemax="35" aria-valuenow="24"/);
      expect(html).toContain('24/35 XP');
      expect(html).toContain('data-earned-segment="10"');
      expect(html).not.toContain('1368/1379');
      expect(html).toContain('result-visible-next-choice');
      const active=render(save,{clubhouse:true,pilot:true,cadence:true,noIntent:true,rankedEvent:{...rankedEvent,active:true,nextRival:'Next eligible pair'}});
      expect(active).not.toContain('wx-reward-train');
      expect(active).not.toContain('result-visible-next-choice');

      const ordinary=render(save,{clubhouse:true,cadence:true,noIntent:true,rankedEvent});
      expect(ordinary).toContain('1368/1379');
    }finally{vi.unstubAllGlobals();}
  });
  it('uses the next interval after a later regular level was reached',()=>{
    const save=authentic('critical-path/sporting-marathon-convergence-c46743e9/premium4-partner-journey-carrier.json',
      'b94fc6065d3840237402ecbe64143d2e199245e1da50e32e89dc9a51bdc5517f',7,true);
    expect(save.rpg?.xp).toBe(1390);
    const completion=rankedCupView(save.rankedCupV1,save.identity).last!;
    const rankedEvent={format:'cup' as const,tier:'regional' as const,ordinal:completion.ordinal,
      placement:completion.placement,active:false,open:noop};
    vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search:'?visualPilot1=1'}});
    try {
      const html=render(save,{clubhouse:true,pilot:true,cadence:true,noIntent:true,rankedEvent});
      expect(html).toMatch(/aria-valuemax="37" aria-valuenow="11"/);
      expect(html).toContain('11/37 XP');
      expect(html).toContain('data-earned-segment="10"');
      const followup={tier:'regional' as const,rival:'Mia & Leo',prepare:noop,techniquesAvailable:true};
      const recovery=render(save,{clubhouse:true,pilot:true,cadence:true,noIntent:true,rankedEvent:{...rankedEvent,followup}});
      expect(recovery).toContain('data-testid="ranked-result-followup"');
      expect(recovery).toContain('Mia &amp; Leo');
      expect(recovery).toContain('ranked-result-followup-gear');
      expect(recovery).toContain('ranked-result-followup-talents');
      expect(recovery).toContain('ranked-result-followup-partner');
      const active=render(save,{clubhouse:true,pilot:true,cadence:true,noIntent:true,rankedEvent:{...rankedEvent,active:true,followup}});
      expect(active).not.toContain('ranked-result-followup');
    }finally{vi.unstubAllGlobals();}
  });
});
