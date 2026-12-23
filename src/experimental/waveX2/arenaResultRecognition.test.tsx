import { readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deserializeLiveCandidateDelta,serializeDelta } from '../w19/deltaStorage';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect,it,vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { deltaCupObjective, deltaTourAllowedPlans, deltaTourUnlocked, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { LivingResult } from './LivingResult';
import { WaveX2Matchday } from './WaveX2Matchday';
import { matchIntent } from './waveX2Model';
import { activeArenaTourResume, arenaObjectiveCopy, arenaResultContinuation } from './arenaObjectivePresentation';

const noop=()=>undefined;
const url=localCareerUrl({profile:'full',unifiedAlpha:true});
const render=(state:DeltaState,change:Partial<WaveXRewardInfo>={},ru=false,freshReward=false)=>{
  const last=state.last!;
  const reward:WaveXRewardInfo={source:'canonical',champion:last.champion,arenaEvent:last.arenaEvent,
    rival:last.match.opponentName,won:last.match.winner==='player_pair',scoreLabel:`${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}`,
    cashCents:last.cashCents,xp:last.xp,...change};
  return renderToStaticMarkup(<LivingResult state={state} reward={reward} clubhouse explainRewardSource ru={ru}
    t={(en,rus)=>ru?rus:en} busy={false} freshReward={freshReward} equipFailed={false} nextLive={false}
    onEquip={noop} onViewGear={noop} onReviewArena={noop} onTrain={noop} onNext={noop} onHome={noop}/>);
};
afterEach(()=>vi.unstubAllGlobals());

// Bounded engine contract fixture: advanced state supplied explicitly to avoid a
// lengthy lead-in. Only the tested canonical matches and entitlements are real;
// this is not a claim about a naturally progressed player's career.
const fresh=createArchiveCareer(1765100000000,'sport-stable');
const crown:DeltaState={...fresh,cleared:4,titles:4,localWins:2,
  athlete:{...fresh.athlete,axes:{power:30,agility:30,control:30}}};
const play=(d:DeltaState,elite=false)=>settleDeltaMatch(
  lockDeltaTactic(prepareDeltaMatch(d,true,'net_pressure','overhead',elite),'net_pressure'),'net_pressure');

it('recognizes the actual first Arena medal and subsequent newly earned mastery, never a routine repeated win',()=>{
  const medal=play(crown),mastery=play({...medal,localWins:2}),repeat=play({...mastery,localWins:2});
  expect(medal.last?.match.winner).toBe('player_pair');
  expect(medal.archive?.cases.at(-1)).toMatchObject({kind:'earned',milestone:'milestone:cup:overhead',seq:medal.matchSeq});
  expect(mastery.last?.arenaMastered).toBe(true);
  expect(repeat.last?.match.winner).toBe('player_pair');
  expect(repeat.last?.arenaMastered).toBeUndefined();
  vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:false})});
  const before=JSON.stringify([medal,mastery,repeat]);
  const earned=render(medal), mastered=render(mastery), ordinary=render(repeat);
  expect(earned).toContain('data-result-recognition="arena-medal"');
  expect(earned).toContain('Overhead Cup medal earned');
  expect(mastered).toContain('data-result-recognition="arena-mastery"');
  expect(mastered).toContain('Overhead Cup mastery earned');
  const actual=deltaCupObjective('overhead',mastery.last!.match,mastery.last!.arenaObjectiveVersion??1);
  expect(mastered).toContain('data-testid="result-arena-objective"');
  expect(mastered).toContain('Sporting objective met');
  expect(mastered).toContain(`Smash or vibora winners: ${actual.value} (≥ ${actual.target})`);
  expect(earned).not.toContain('result-arena-objective');
  expect(ordinary).not.toContain('result-arena-objective');
  for (const html of [earned,mastered]) {
    expect(html).toContain('data-testid="wx-result-earned-cup-medal"');
    expect(html).toContain('/assets/duet-visual-excellence/career/medal-overhead-cup.webp');
    expect(html.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
    expect(html).not.toContain('Skip effect');
  }
  expect(render(mastery,{},true)).toContain('Мастерство получено: Кубок смэша');
  expect(ordinary).toContain('Cup won');
  expect(ordinary).not.toContain('data-result-recognition="arena-');
  expect(ordinary).not.toContain('wx-result-earned-cup-medal');
  for (const html of [
    render({...mastery,matchSeq:mastery.matchSeq+1}),
    render({...mastery,arenaMastery:[]}),
    render(mastery,{arenaEvent:'glass'}),
    render(mastery,{won:false}),
    render(medal,{scoreLabel:'1–4'}),
  ]) expect(html).not.toContain('data-result-recognition="arena-');
  expect(JSON.stringify([medal,mastery,repeat])).toBe(before);
  vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:true})});
  expect(render(mastery,{},false,true)).toContain('Skip effect');
  expect(render(mastery)).not.toContain('Skip effect');
  vi.stubGlobal('window',{location:{pathname:'/playtest',search:'',hostname:'127.0.0.1'}});
  expect(render(mastery)).not.toContain('data-result-recognition="arena-');
});

it('recognizes an Elite completion only when this exact winning receipt has the earned completion entitlement',()=>{
  const medal=play(crown),mastery=play({...medal,localWins:2}),repeat=play({...mastery,localWins:2});
  // Two prior qualifying rounds supplied as a contract fixture. This final
  // actual canonical settlement, with capture off, earns the existing case.
  const terminal=play({...repeat,localWins:2,arenaMedals:['glass','precision','overhead'],
    arenaMastery:['glass','precision','overhead'],tour:{completed:{styles:1,mastery:0},
      active:{format:'styles',elite:true,rounds:[{seq:1,event:'glass',tactic:'balanced'},{seq:2,event:'precision',tactic:'patient_defense'}]}}},true);
  expect(terminal.tour?.active).toBeUndefined();
  expect(terminal.tour?.latest).toBeUndefined();
  expect(terminal.tour?.eliteCompleted?.styles).toBe(1);
  expect(terminal.archive?.cases.at(-1)).toMatchObject({kind:'earned',milestone:'milestone:elite:styles:1',seq:terminal.matchSeq});
  vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:false})});
  const html=render(terminal);
  expect(html).toContain('data-result-recognition="elite-tour"');
  expect(html).toContain('Elite Styles tour completed');
  expect(html.match(/data-testid="wx-reward-next"/g)).toHaveLength(1);
  // An aggregate without this receipt (e.g. beyond the case cap) is no proof.
  const missing={...terminal,archive:{...terminal.archive!,cases:terminal.archive!.cases.slice(0,-1)}};
  expect(render(missing)).not.toContain('data-result-recognition="elite-tour"');
  expect(render({...terminal,tour:{...terminal.tour!,eliteCompleted:{styles:2,mastery:0}}})).not.toContain('data-result-recognition="elite-tour"');
  expect(render({...terminal,last:{...terminal.last!,arenaElite:undefined}})).not.toContain('data-result-recognition="elite-tour"');
  expect(render({...terminal,matchSeq:terminal.matchSeq+1})).not.toContain('data-result-recognition="elite-tour"');
});


const matchday=(state:DeltaState,event:'glass'|'overhead'|'precision',ru=false)=>{
  const intent=matchIntent(state,{kind:'cup',event});
  return renderToStaticMarkup(<WaveX2Matchday playtest living liveOnly clubhouse premiumProgram
    state={state} intent={intent} plan="net_pressure" ru={ru} t={(en,r)=>ru?r:en} disabled={false} pending={false}
    canPlayLive={false} onSelectPlan={noop} onPlay={noop} onQuick={noop} onStartLive={noop} onCanonical={noop}
    onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop}/>);
};
it('shows the actual Cup stakes at the existing Matchday action, including versioned objectives and saved drafts',()=>{
  vi.stubGlobal('window',{location:url}); vi.stubGlobal('location',url);
  const first=matchday(crown,'glass');
  expect(first).toContain('First medal: win this Quick set.');
  const medalState:DeltaState={...crown,arenaMedals:['glass','overhead','precision']};
  expect(matchday(medalState,'glass')).toContain('Won points after successful glass recovery: ≥ 3');
  expect(matchday(medalState,'overhead')).toContain('Smash or vibora winners: ≥ 3');
  expect(matchday(medalState,'precision')).toContain('Won points after a successful lob or bandeja winner: ≥ 4');
  expect(matchday(medalState,'precision')).toContain('Unforced errors: ≤ 2');
  expect(matchday(medalState,'overhead',true)).toContain('Виннеры смэшем или виборой: ≥ 3');
  expect(matchday(medalState,'glass')).toContain('aria-describedby="wx-arena-objective wx-quick-only-reason"');
  const draft=lockDeltaTactic(prepareDeltaMatch(medalState,true,'net_pressure','glass'),'net_pressure');
  const old={...draft,draft:{...draft.draft!,arenaObjectiveVersion:undefined}};
  expect(matchday(old,'glass')).toContain('Won rallies of 6 shots or more: ≥ 3');
  expect(matchday({...draft,draft:{...draft.draft!,arenaObjectiveVersion:2}},'glass')).toContain('Glass-return winners: ≥ 3');
  expect(matchday({...medalState,localWins:0},'glass')).not.toContain('wx-arena-objective');
  const tour:DeltaState={...medalState,arenaMastery:['glass','overhead','precision'],tour:{completed:{styles:0,mastery:0},active:{format:'mastery',rounds:[]}}};
  expect(matchday(tour,'precision')).toContain('To count this tour round, win the set');
  expect(matchday(tour,'precision')).toContain('Unforced errors: ≤ 2');
  const already={...tour,tour:{...tour.tour!,active:{...tour.tour!.active!,rounds:[{seq:1,event:'precision' as const,tactic:'balanced' as const}]}}};
  expect(matchday(already,'precision')).toContain('This round already counted');
  vi.stubGlobal('location',{pathname:'/playtest',hostname:'127.0.0.1',search:''});
  expect(matchday(medalState,'glass')).not.toContain('wx-arena-objective');
});

it('reports actual measured missed objective without claiming a mastery or tour award',()=>{
  const low:DeltaState={...crown,athlete:fresh.athlete,arenaMedals:['overhead']};
  const loss=play(low);
  const measured=deltaCupObjective('overhead',loss.last!.match,loss.last!.arenaObjectiveVersion??1);
  expect(measured.achieved).toBe(false);
  vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:false})});
  const html=render(loss);
  expect(html).toContain('Sporting objective not met');
  expect(html).toContain(`Smash or vibora winners: ${measured.value} (≥ ${measured.target})`);
  expect(html).not.toContain('data-result-recognition="arena-mastery"');
  expect(render({...loss,matchSeq:loss.matchSeq+1})).not.toContain('result-arena-objective');
  expect(render(loss,{scoreLabel:'9–9'})).not.toContain('result-arena-objective');
});


it('keeps all displayed pre-match thresholds aligned with actual objective authority in versions 1–3',()=>{
  for (const event of ['glass','overhead','precision'] as const) {
    const prepared=prepareDeltaMatch(crown,true,'balanced',event);
    const actual=prepared.draft!.choices.balanced;
    for (const version of [1,2,3] as const) {
      const measured=deltaCupObjective(event,actual,version);
      const copy=arenaObjectiveCopy(event,version,en=>en);
      expect(copy).toMatchObject({target:measured.target,comparison:measured.comparison});
      expect('errorLimit' in copy ?copy.errorLimit:undefined).toBe(measured.errorLimit);
    }
  }
});


const rewardOf=(s:DeltaState):WaveXRewardInfo=>{
 const last=s.last!;
 return {source:'canonical',champion:last.champion,arenaEvent:last.arenaEvent,rival:last.match.opponentName,won:last.match.winner==='player_pair',
 scoreLabel:`${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}`,cashCents:last.cashCents,xp:last.xp};
};
it('offers the lawful Cup rematch after a first defeat without opening or settling it',()=>{
 const loss=play({...crown,athlete:fresh.athlete});
 const last=rewardOf(loss);
 expect(last.won).toBe(false);
 const before=JSON.stringify(loss);
 const target=arenaResultContinuation(loss,last)!;
 expect(target).toMatchObject({kind:'cup',event:'overhead',retry:true,rival:last.rival});
 expect(matchIntent(loss,target.choice)).toMatchObject({champion:true,arenaEvent:'overhead',live:false,rivalName:last.rival});
 const html=render(loss);
 expect(html).toContain('Review cup rematch setup');
 expect(html).toContain('result-arena-return-stakes');
 expect(html).toContain('Overhead Cup');
 expect(render(loss,{},true)).toContain('К настройкам реванша в кубке');
 expect(arenaResultContinuation(loss,{...last,scoreLabel:'9–9'})).toBeUndefined();
 expect(arenaResultContinuation({...loss,matchSeq:loss.matchSeq+1},last)).toBeUndefined();
 expect(JSON.stringify(loss)).toBe(before);expect(loss.draft).toBeNull();
});
it('carries a counted tour win through two real qualifying wins, then offers a still-countable Cup',()=>{
 const base={...crown,arenaMedals:['glass','overhead','precision'] as const,arenaMastery:['glass','overhead','precision'] as const,
  tour:{completed:{styles:0,mastery:0},active:{format:'styles' as const,rounds:[]}}};
 const state={...base,arenaMedals:[...base.arenaMedals],arenaMastery:[...base.arenaMastery]} as DeltaState;
 const plan=deltaTourAllowedPlans(state.tour!,'overhead')[0]!;
 let next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(state,true,plan,'overhead'),plan),plan);
 expect(next.last!.match.winner).toBe('player_pair');expect(next.localWins).toBe(0);
 expect(next.tour?.active?.rounds).toHaveLength(1);expect(deltaTourUnlocked(next)).toBe(true);
 const counted=next.tour!.active!.rounds;
 for(let wins=0;wins<2;wins++){
   const target=arenaResultContinuation(next,rewardOf(next))!;
   expect(target).toMatchObject({kind:'qualifier',qualifyingWins:wins,count:1});
   expect(matchIntent(next,target.choice)).toMatchObject({champion:false,live:false,rivalName:target.rival});
   expect(render(next)).toContain('Review qualifying set');
   expect(render(next)).toContain(`Wins to reopen Cups: ${wins}/2`);
   const previous=next.matchSeq;
   next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(next,false,target.plan,undefined,false,target.rival),target.plan),target.plan);
   expect(next.matchSeq).toBe(previous+1);
   expect(next.localWins).toBe(wins+1);
   expect(next.tour!.active!.rounds).toEqual(counted);
 }
 const target=arenaResultContinuation(next,rewardOf(next))!;
 expect(target.kind).toBe('cup');
 expect(target.event).not.toBe('overhead');expect(deltaTourAllowedPlans(next.tour!,target.event)).toContain(target.plan);
 expect(matchIntent(next,target.choice)).toMatchObject({arenaEvent:target.event,champion:true,live:false});
 expect(render(next)).toContain('Review next cup setup');
 expect(arenaResultContinuation({...next,tour:undefined},rewardOf(next))).toBeUndefined();
 expect(arenaResultContinuation({...next,matchSeq:next.matchSeq+1},rewardOf(next))).toBeUndefined();
});


it.skipIf(!process.env.PADEL_ARENA_EARNED_EVIDENCE)('reads real earned historical elite tour receipts and takes the actual next legal qualifying path',()=>{
 const read=(n:number)=>{
  const file=JSON.parse(readFileSync(join(process.env.PADEL_ARENA_EARNED_EVIDENCE!,`pilot-fixture-${n}.json`),'utf8'));
  const wrapped=JSON.parse(JSON.parse(file.row.payload).payload);
  const state=deserializeLiveCandidateDelta(wrapped.delta);
  expect(state?.matchSeq).toBe(n);return state!;
 };
 const loss=read(100);
 expect(activeArenaTourResume(loss)).toMatchObject({kind:'cup',event:'glass',elite:true,retry:true});
 expect(loss.last?.match.winner).toBe('opponent_pair');
 expect(arenaResultContinuation(loss,rewardOf(loss))).toMatchObject({kind:'cup',event:'glass',elite:true,retry:true});
 let current=read(193);
 expect(current.last?.match.winner).toBe('player_pair');expect(current.localWins).toBe(0);const counted=current.tour!.active!.rounds;
 expect(counted).toHaveLength(2);
 const seq=current.matchSeq;
 for(let attempts=0;current.localWins<2&&attempts<4;attempts++){
  const target=arenaResultContinuation(current,rewardOf(current))!;
  const cold=deserializeLiveCandidateDelta(serializeDelta(current))!;
  expect(cold.matchSeq).toBe(current.matchSeq);
  expect(activeArenaTourResume(cold)).toMatchObject({kind:'qualifier',event:'precision',count:2,qualifyingWins:current.localWins,rival:target.rival,plan:target.plan});
  const ordinary=matchIntent(cold,target.choice);
  const html=renderToStaticMarkup(<WaveX2Matchday playtest living liveOnly clubhouse premiumProgram
    state={cold} intent={ordinary} plan={target.plan} ru={false} t={en=>en} disabled={false} pending={false}
    canPlayLive={false} onSelectPlan={noop} onPlay={noop} onQuick={noop} onStartLive={noop} onCanonical={noop}
    onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop}/>);
  expect(html).toContain(`Tour qualifying wins · ${current.localWins}/2 · Next cup: Precision Cup`);
  expect(html).toContain('wx-play-event');
  expect(target).toMatchObject({kind:'qualifier',event:'precision',count:2,qualifyingWins:current.localWins});
  const before=current.matchSeq;
  current=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(current,false,target.plan,undefined,false,target.rival),target.plan),target.plan,true);
  expect(current.matchSeq).toBe(before+1);
  expect(current.tour!.active!.rounds).toEqual(counted);
 }
 expect(current.localWins).toBe(2);
 const target=arenaResultContinuation(current,rewardOf(current))!;
 expect(target).toMatchObject({kind:'cup',event:'precision',elite:true,count:2,choice:{kind:'cup',event:'precision'}});
 expect(deltaTourAllowedPlans(current.tour!,'precision')).toContain(target.plan);
 const cold=deserializeLiveCandidateDelta(serializeDelta(current))!;
 expect(activeArenaTourResume(cold)).toMatchObject({kind:'cup',event:'precision',count:2,plan:target.plan});
 // Previously completed Cup cannot displace the only still-countable one.
 expect(activeArenaTourResume(cold,'glass','balanced')).toMatchObject({kind:'cup',event:'precision',plan:target.plan});
 const actualMatch=matchIntent(current,target.choice);
 expect(actualMatch).toMatchObject({champion:true,elite:true,arenaEvent:'precision',live:false,rivalName:target.rival});
 expect(current.draft).toBeNull();expect(current.matchSeq).toBeGreaterThan(seq);
 expect(activeArenaTourResume({...cold,tour:undefined})).toBeUndefined();
 if(process.env.PADEL_ARENA_RETURN_PROOF)writeFileSync(process.env.PADEL_ARENA_RETURN_PROOF,JSON.stringify({earnedLossSeq:100,earnedWinSeq:193,qualifiedSeq:current.matchSeq,plan:target.plan,rival:target.rival,tourRounds:counted},null,2));
});
