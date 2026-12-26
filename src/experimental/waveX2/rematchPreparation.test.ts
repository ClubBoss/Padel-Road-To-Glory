import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { committedTrainingCyclePreparation, committedShortDrillPreparation, developmentPreparationTarget, sameOrdinaryLivePreparation, standaloneLivePreparation, resultPreparationTarget, preparationChoice, readPreparationTarget, writePreparationTarget, type PreparationTarget } from './rematchPreparation';
import { advanceDevelopment, cancelHomeProgram, startCoach, startHomeProgram, toggleHomeProgram } from '../v10c/development';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { matchIntent } from './waveX2Model';


const now = 1_700_000_000_000;
const state = { ...createArchiveCareer(now, 'sport-stable'), matchSeq: 1 };
const target: PreparationTarget = { career: now, seq: 1, frontier: 0, rival: 'Mia & Leo', champion: false };

describe('rematch preparation (presentation only)', () => {
  it('carries the exact eligible pair across preparation changes', () => {
    expect(preparationChoice(state, target)).toEqual({ kind: 'ordinary', name: target.rival });
    expect(preparationChoice({ ...state, xp: 70, clockMs: now + 5000 }, target))
      .toEqual({ kind: 'ordinary', name: target.rival });
  });

  it('honors eligibility and never substitutes stale, unavailable, non-live or cross-career targets', () => {
    expect(preparationChoice(state, { ...target, rival: 'Nonexistent rival' })).toBeUndefined();
    expect(preparationChoice(state, { ...target, champion: true })).toBeUndefined();
    expect(preparationChoice({ ...state, cleared: 1 }, target)).toBeUndefined();
    expect(preparationChoice({ ...state, cleared: 4 }, { ...target, frontier: 4 })).toBeUndefined();
    expect(preparationChoice({ ...state, matchSeq: 2 }, target)).toBeUndefined();
    expect(preparationChoice({ ...state, athlete: { ...state.athlete, createdAtMs: now + 1 } }, target)).toBeUndefined();
    expect(preparationChoice(prepareDeltaMatch(state, false, 'balanced'), target)).toBeUndefined();
  });

  it('restores only known plan values; malformed plans leave valid rival intent intact', () => {
    for (const plan of ['balanced', 'net_pressure', 'patient_defense'] as const) {
      const prep = { ...target, plan };
      expect(readPreparationTarget('one', { getItem: () => JSON.stringify(prep) })).toEqual(prep);
    }
    for (const plan of ['custom', false, ['balanced'], null]) {
      expect(readPreparationTarget('one', { getItem: () => JSON.stringify({ ...target, plan }) })).toEqual(target);
    }
  });

  it('keeps reload and repeated cancellation isolated by namespace, and tolerates malformed or unavailable storage', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => { data.set(key, value); },
      removeItem: (key: string) => { data.delete(key); },
    };
    writePreparationTarget('one', target, storage);
    expect(readPreparationTarget('two', storage)).toBeUndefined();
    expect(readPreparationTarget('one', storage)).toEqual(target);
    for (let pass = 0; pass < 2; pass++) writePreparationTarget('one', undefined, storage);
    expect(readPreparationTarget('one', storage)).toBeUndefined();
    for (const malformed of ['{', '[]', JSON.stringify({ ...target, champion: 'false' })]) {
      expect(readPreparationTarget('one', { getItem: () => malformed })).toBeUndefined();
    }
    expect(readPreparationTarget('one', { getItem() { throw Error('denied'); } })).toBeUndefined();
    expect(() => writePreparationTarget('one', target, { ...storage, setItem() { throw Error('denied'); } })).not.toThrow();
  });
});

describe('return from development prepares only a tab-local continuation', () => {
  it('keeps the unchanged Live target after a confirmed short Home start only', () => {
    const selected = developmentPreparationTarget(state,{rivalName:target.rival,champion:false},'live','patient_defense','left')!;
    const active = startHomeProgram(state,'control');
    expect(committedShortDrillPreparation(selected,{...selected},active,'control')).toEqual(selected);
    expect(preparationChoice(active,selected,true)).toEqual({kind:'ordinary',name:target.rival});
    for (const invalid of [
      committedShortDrillPreparation(selected,selected,undefined,'control'),
      committedShortDrillPreparation(selected,selected,state,'control'),
      committedShortDrillPreparation(selected,selected,startHomeProgram(state,'control',true),'control'),
      committedShortDrillPreparation(selected,{...selected,side:'right'},active,'control'),
      committedShortDrillPreparation(selected,{...selected,plan:'net_pressure'},active,'control'),
      committedShortDrillPreparation(selected,undefined,active,'control'),
      committedShortDrillPreparation(selected,selected,{...active,matchSeq:2},'control'),
      committedShortDrillPreparation(selected,selected,active,'agility'),
    ]) expect(invalid).toBeUndefined();
  });

  it('carries the explicit same named setup after either Focus or Coach writes, without an automatic set', () => {
    const chosen=developmentPreparationTarget(state,{rivalName:target.rival,champion:false},'live','patient_defense','left')!;
    const focus=startHomeProgram(state,'control',true);
    const coached=startCoach(state,'control');
    const modes=[['focus',focus],['coach',coached]] as const;
    const data=new Map<string,string>();
    const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);},removeItem:(key:string)=>{data.delete(key);}};
    for (const [mode, saved] of modes) {
      const carried=committedTrainingCyclePreparation(chosen,{...chosen},state,saved,'control',mode);
      expect(carried).toEqual(chosen);
      expect(saved.draft).toBeNull();
      expect(saved.athlete.economy).toEqual(state.athlete.economy);
      writePreparationTarget('career-A',carried,storage);
      expect(readPreparationTarget('other',storage)).toBeUndefined();
      const restored=readPreparationTarget('career-A',storage);
      expect(restored).toMatchObject({rival:target.rival,plan:'patient_defense',side:'left'});
      const completed=advanceDevelopment(saved,600_000,false);
      expect(preparationChoice(completed,restored,true)).toEqual({kind:'ordinary',name:target.rival});
      expect(completed.draft).toBeNull();
    }
    const paused=toggleHomeProgram(focus);
    expect(preparationChoice(paused,chosen,true)).toEqual({kind:'ordinary',name:target.rival});
    const stopped=cancelHomeProgram(paused);
    expect(stopped.development?.effort).toEqual(state.development?.effort);
    expect(preparationChoice(stopped,chosen,true)).toEqual({kind:'ordinary',name:target.rival});
  });

  it('rejects a stale mode, switched intent, interrupted/wrong program and unavailable Coach before returning',()=>{
    const chosen=developmentPreparationTarget(state,{rivalName:target.rival,champion:false},'live','patient_defense','left')!;
    const focus=startHomeProgram(state,'control',true);
    const coached=startCoach(state,'control');
    for (const result of [
      committedTrainingCyclePreparation(chosen,undefined,state,focus,'control','focus'),
      committedTrainingCyclePreparation(chosen,{...chosen,side:'right'},state,focus,'control','focus'),
      committedTrainingCyclePreparation(chosen,{...chosen,plan:'balanced'},state,focus,'control','focus'),
      committedTrainingCyclePreparation(chosen,chosen,state,undefined,'control','focus'),
      committedTrainingCyclePreparation(chosen,chosen,state,focus,'agility','focus'),
      committedTrainingCyclePreparation(chosen,chosen,state,focus,'control','coach'),
      committedTrainingCyclePreparation(chosen,chosen,state,toggleHomeProgram(focus),'control','focus'),
      committedTrainingCyclePreparation(chosen,chosen,state,{...focus,matchSeq:9},'control','focus'),
      committedTrainingCyclePreparation(chosen,chosen,state,{...coached,development:{...coached.development!,appointments:2}},'control','coach'),
      committedTrainingCyclePreparation(chosen,chosen,focus,coached,'control','coach'),
    ]) expect(result).toBeUndefined();
  });

  it('keeps the exact eligible Live target, tactic and side through storage and rejects unknown modes', () => {
    const live = { ...target, development: 'live', plan: 'patient_defense', side: 'left' } as const;
    expect(preparationChoice(state, live)).toBeUndefined(); // historical/flag-off
    expect(preparationChoice(state, live, true)).toEqual({ kind: 'ordinary', name: target.rival });
    expect(readPreparationTarget('one', { getItem: () => JSON.stringify(live) })).toEqual(live);
    expect(readPreparationTarget('one', { getItem: () => JSON.stringify({ ...live, development: 'instant' }) })).toBeUndefined();
    expect(readPreparationTarget('one', { getItem: () => JSON.stringify({ ...live, side: 'unknown' }) })).toEqual({
      ...target, development: 'live', plan: 'patient_defense',
    });
  });

  it('creates a same-rival uncommitted Live target after a harmless career update', () => {
    const updated = {...state, clockMs:state.clockMs + 2000};
    const rival = {rivalName:target.rival, champion:false};
    const continuation = developmentPreparationTarget(updated,rival,'live','net_pressure','right');
    expect(continuation).toEqual({...target,development:'live',plan:'net_pressure',side:'right'});
    expect(readPreparationTarget('gear', {getItem:() => JSON.stringify(continuation)})).toEqual(continuation);
    expect(developmentPreparationTarget(updated,rival,'quick','net_pressure','right')).toBeUndefined();
    expect(developmentPreparationTarget({...updated,cleared:1},rival,'live','net_pressure','right')).toBeUndefined();
    expect(developmentPreparationTarget(prepareDeltaMatch(updated,false,'balanced'),rival,'live','net_pressure','right')).toBeUndefined();
  });

  it('pins only the exact eligible ordinary Arena Quick defeat on development entry', () => {
    const afterTitle = { ...state, cleared: 4, titles: 4 };
    const match = prepareDeltaMatch(afterTitle, false, 'balanced');
    const settled = settleDeltaMatch(lockDeltaTactic(match, 'balanced'), 'balanced');
    const last = settled.last!;
    const current = { ...settled, last: { ...last, match: { ...last.match, winner: 'opponent_pair' as const } } };
    const result = { source: 'canonical' as const, rival: last.match.opponentName, won: false, champion: false,
      cashCents: last.cashCents, scoreLabel: `${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}` };
    const gates = { legacy: true, quickDevelopment: true };
    const prepared = resultPreparationTarget(current, result, gates);
    expect(prepared).toMatchObject({ rival: result.rival, development: 'quick', seq: current.matchSeq });
    expect(preparationChoice({ ...current, xp: current.xp + 1 }, prepared, true)).toEqual({ kind: 'ordinary', name: result.rival });
    expect(preparationChoice(current, prepared, false)).toBeUndefined();
    expect(preparationChoice({ ...current, matchSeq: current.matchSeq + 1 }, prepared, true)).toBeUndefined();
    for (const receipt of [{ ...result, won: true }, { ...result, rival: 'unknown' },
      { ...result, cashCents: last.cashCents + 1 }, { ...result, scoreLabel: 'stale' }]) {
      expect(resultPreparationTarget(current, receipt, gates)).toBeUndefined();
    }
    expect(resultPreparationTarget(current, result, { ...gates, quickDevelopment: false })).toBeUndefined();
    expect(resultPreparationTarget({ ...current, sportResearch: 'durable-arena' }, result, gates)).toBeUndefined();
    expect(resultPreparationTarget({ ...current, draft: match.draft }, result, gates)).toBeUndefined();
    expect(resultPreparationTarget(state, { ...result, source: 'live', rival: target.rival }, gates)).toEqual(target);
  });

  it('persists current editable Live plan and side only for the exact credited ordinary loss', () => {
    const result = {source:'live' as const, rival:target.rival, won:false, scoreLabel:'2–4', cashCents:0};
    const record = {matchId:'actual-live', setup:{seq:1,rivalName:target.rival,courtSideV1:'right'},
      outcome:{winner:'far',finalScore:{setsWonPlayer:0,setsWonOpponent:1,gamesPlayer:2,gamesOpponent:4}}} as unknown as NonNullable<NonNullable<Parameters<typeof resultPreparationTarget>[2]['liveDevelopment']>['record']>;
    const liveDevelopment = {record,latestCredit:'actual-live',plan:'net_pressure' as const,side:'left' as const};
    const opts = {legacy:false, quickDevelopment:false, liveDevelopment};
    const prep = resultPreparationTarget(state,result,opts);
    expect(prep).toEqual({...target,development:'live',plan:'net_pressure',side:'left'});
    expect(preparationChoice(state,readPreparationTarget('one',{getItem:()=>JSON.stringify(prep)}),true))
      .toEqual({kind:'ordinary',name:target.rival});
    expect(resultPreparationTarget(state,result,{...opts,liveDevelopment:{...liveDevelopment,latestCredit:'quick:1'}})).toBeUndefined();
    expect(resultPreparationTarget({...state,matchSeq:2},result,opts)).toBeUndefined();
    expect(resultPreparationTarget(state,{...result,scoreLabel:'1–4'},opts)).toBeUndefined();
  });

  it('preserves supported post-title Quick, not an unqualified event or changed mode', () => {
    const afterTitle = { ...state, cleared: 4 };
    const next = matchIntent(afterTitle);
    expect(next?.live).toBe(false);
    const prep = { ...target, frontier: 4, rival: next!.rivalName, development: 'quick' } as const;
    expect(preparationChoice(afterTitle, prep, true)).toEqual({ kind: 'ordinary', name: prep.rival });
    expect(preparationChoice(afterTitle, { ...prep, champion: true }, true)).toBeUndefined();
    expect(preparationChoice(afterTitle, { ...prep, development: 'live' }, true)).toBeUndefined();
    expect(preparationChoice(afterTitle, { ...prep, seq: 0 }, true)).toBeUndefined();
    expect(preparationChoice(state, { ...target, development: 'quick' }, true)).toBeUndefined();
    expect(preparationChoice(prepareDeltaMatch(state, false, 'balanced'), { ...target, development: 'live' }, true)).toBeUndefined();
  });
});

it('restores a standalone local ordinary Live plan only when exact scope and current admission still apply', () => {
  const standalone = {...target, development:'live',plan:'net_pressure',side:'left'} as const;
  let value: string | null = null;
  const storage = {setItem: (_key:string, data:string) => { value = data; }, removeItem: () => {value = null;}, getItem: () => value};
  writePreparationTarget('standalone',standalone,storage);
  const restored=readPreparationTarget('standalone',storage);
  expect(standaloneLivePreparation(state,restored)).toEqual(standalone);
  expect(standaloneLivePreparation(state,{...standalone,plan:undefined})).toBeUndefined();
  expect(standaloneLivePreparation(state,{...standalone,development:'quick'})).toBeUndefined();
  expect(standaloneLivePreparation(state,{...standalone,champion:true})).toBeUndefined();
  expect(standaloneLivePreparation(state,{...standalone,rival:'unavailable'})).toBeUndefined();
  for (const blocked of [
    {...state,matchSeq:2}, {...state,cleared:1}, {...state,trialPartner:'partner_sofia'},
    {...state,athlete:{...state.athlete,createdAtMs:now+1}},
    startHomeProgram(state,'agility'), prepareDeltaMatch(state,false,'balanced'),
  ]) expect(standaloneLivePreparation(blocked,restored)).toBeUndefined();
});

it('restores the exact saved ordinary pair after explicitly reselecting it from a title-ready default', () => {
  const regional = { ...state, cleared: 2, localWins: 2 };
  const rival = 'Marcos & Elena';
  const saved = developmentPreparationTarget(regional, { rivalName: rival, champion: false }, 'live', 'patient_defense', 'right');
  expect(matchIntent(regional)?.champion).toBe(true);
  expect(saved).toMatchObject({ rival, plan: 'patient_defense', side: 'right' });
  expect(standaloneLivePreparation(regional, saved, { kind: 'ordinary', name: rival })).toEqual(saved);
  expect(standaloneLivePreparation(regional, saved, { kind: 'ordinary', name: 'Nadia & Victor' })).toBeUndefined();
  expect(standaloneLivePreparation(regional, saved, { kind: 'title' })).toBeUndefined();
  expect(standaloneLivePreparation({ ...regional, matchSeq: regional.matchSeq + 1 }, saved,
    { kind: 'ordinary', name: rival })).toBeUndefined();
});

it('accepts saved plan readback without depending on JSON field order', () => {
  const authored = developmentPreparationTarget(state, {rivalName:target.rival, champion:false}, 'live', 'net_pressure', 'left')!;
  let raw = '';
  writePreparationTarget('standalone', authored, {setItem: (_key, data) => {raw=data;}, removeItem: () => {}});
  const readback = standaloneLivePreparation(state, readPreparationTarget('standalone', {getItem: () => raw}));
  expect(JSON.stringify(readback)).not.toBe(JSON.stringify(authored));
  expect(sameOrdinaryLivePreparation(authored, readback)).toBe(true);
  expect(sameOrdinaryLivePreparation(authored, {...readback!,side:'right'})).toBe(false);
  expect(sameOrdinaryLivePreparation(authored, undefined)).toBe(false);
});

it('returns an exact post-Crown Live loss to the same editable named plan, never a Quick-only fallback', () => {
  const crown = { ...state, cleared: 4, titles: 4,
    athlete: { ...state.athlete, economy: { ...state.athlete.economy, ledgerVersion: 2 as const } } };
  const result = { source:'live' as const, rival:'Bruno & Alba', won:false, champion:false, scoreLabel:'2–4', cashCents:100 };
  // Presentation contract fixture. The host supplies a previously verified, committed record.
  const slot = now + ':delta:1';
  const record = { matchId:'credited-live', slot, scale:CONVERGENCE_SCALE,
    setup:{seq:1, seed:slot, rivalName:result.rival, frontierIndex:3, champion:false, heroMasteryV1:5, courtSideV1:'right', styles:{near:'defensive'}},
    outcome:{winner:'far',finalScore:{setsWonPlayer:0,setsWonOpponent:1,gamesPlayer:2,gamesOpponent:4}} } as unknown as NonNullable<NonNullable<Parameters<typeof resultPreparationTarget>[2]['liveDevelopment']>['record']>;
  const options = { legacy:true, quickDevelopment:true, postCrownLive:true,
    liveDevelopment:{ record, latestCredit:'credited-live', plan:'balanced' as const } };
  const prep = resultPreparationTarget(crown,result,options);
  expect(prep).toEqual({career:now, seq:1, frontier:4, rival:'Bruno & Alba', champion:false, development:'live', plan:'patient_defense', side:'right'});
  const left = developmentPreparationTarget(crown,{rivalName:'Bruno & Alba',champion:false},'live','net_pressure','left',true);
  expect(left).toMatchObject({rival:'Bruno & Alba',plan:'net_pressure', side:'left'});
  const restored = readPreparationTarget('one',{getItem:()=>JSON.stringify(left)});
  expect(restored?.side).toBe('left');
  expect(developmentPreparationTarget(crown,{rivalName:'Bruno & Alba',champion:false},'quick','net_pressure','left',true)?.side).toBeUndefined();
  expect(developmentPreparationTarget(crown,{rivalName:'Bruno & Alba',champion:false},'live','net_pressure','left')).toBeUndefined();
  const before = JSON.stringify(crown);
  const choice = {kind:'ordinary' as const,name:'Bruno & Alba'};
  expect(standaloneLivePreparation(crown,restored,choice,true)).toEqual(restored);
  expect(standaloneLivePreparation(crown,restored,undefined,true)).toEqual(restored);
  expect(standaloneLivePreparation(crown,restored,choice)).toBeUndefined();
  expect(standaloneLivePreparation(crown,{...restored!,development:'quick'},choice,true)).toBeUndefined();
  expect(standaloneLivePreparation(crown,{...restored!,side:undefined},undefined,true)).toBeUndefined();
  expect(standaloneLivePreparation(crown,restored,{kind:'ordinary',name:'Santi & Clara'},true)).toBeUndefined();
  expect(standaloneLivePreparation(crown,restored,{kind:'title'},true)).toBeUndefined();
  expect(standaloneLivePreparation(crown,restored,{kind:'cup',event:'glass'},true)).toBeUndefined();
  expect(standaloneLivePreparation({...crown,sportResearch:'durable-arena'},restored,undefined,true)).toBeUndefined();
  expect(standaloneLivePreparation({...crown,matchSeq:2},restored,undefined,true)).toBeUndefined();
  expect(JSON.stringify(crown)).toBe(before);
  expect(preparationChoice(crown,restored,true,true)).toEqual({kind:'ordinary',name:'Bruno & Alba'});
  expect(preparationChoice(crown,restored,true)).toBeUndefined();
  expect(preparationChoice({...crown,matchSeq:2},restored,true,true)).toBeUndefined();
  expect(resultPreparationTarget(crown,result,{...options,postCrownLive:false})).toBeUndefined();
  expect(resultPreparationTarget(crown,result,{...options,liveDevelopment:{...options.liveDevelopment,latestCredit:'stale'}})).toBeUndefined();
  expect(resultPreparationTarget(crown,{...result,champion:true},options)).toBeUndefined();
});

it('recalls a cold ordinary loss opening only for an opted-in return to the matching settled receipt', () => {
  const result = {source:'live' as const,rival:target.rival,won:false,scoreLabel:'2–4',cashCents:0};
  const record = {matchId:'latest-ordinary',slot:`${now}:delta:1`,setup:{
    seq:1,seed:`${now}:delta:1`,frontierIndex:0,rivalName:target.rival,champion:false,
    courtSideV1:'right',styles:{near:'attacking',far:'balanced'},
  },outcome:{winner:'far',finalScore:{setsWonPlayer:0,setsWonOpponent:1,gamesPlayer:2,gamesOpponent:4}}} as unknown as
    NonNullable<NonNullable<Parameters<typeof resultPreparationTarget>[2]['liveDevelopment']>['record']>;
  const current = {record,latestCredit:record.matchId,plan:'balanced' as const};
  const gates = {legacy:false,quickDevelopment:false,liveDevelopment:current};
  expect(resultPreparationTarget(state,result,gates)).toEqual({...target,development:'live',plan:'balanced'});
  const explicit = { ...current, reviewFrozenOpening:{sideEnabled:true} };
  const review = (liveDevelopment = explicit) => resultPreparationTarget(state,result,{...gates,liveDevelopment});
  expect(review()).toEqual({...target,development:'live',plan:'net_pressure',side:'right'});
  expect(review({...explicit,reviewFrozenOpening:{sideEnabled:false}}))
    .toEqual({...target,development:'live',plan:'net_pressure'});
  expect(resultPreparationTarget(state,result,{...gates,liveDevelopment:{...current,plan:'patient_defense',side:'left'}}))
    .toEqual({...target,development:'live',plan:'patient_defense',side:'left'});
  expect(review({...explicit,latestCredit:'different'})).toBeUndefined();
  for (const setup of [{...record.setup, champion:true}, {...record.setup, frontierIndex:3}, {...record.setup, arenaEvent:'glass' as const}, {...record.setup,seed:'another'}]) {
    expect(review({...explicit,record:{...record,setup}})).toEqual({...target,development:'live',plan:'balanced'});
  }
  expect(resultPreparationTarget(state,{...result,source:'canonical'},{...gates,liveDevelopment:explicit})).toBeUndefined();
});

it('carries the verified opening on the optional Home Training and decline path, not the immediate play action', () => {
  const host = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
  // The existing deliberate decline returns the exact still-valid kept review.
  expect(host).toMatch(/practiceReturn === preparation && preparedIntent\?\.rivalName === practiceReturn\.rival && developmentMatch\?\.mode === 'live'/);
  const training=host.slice(host.indexOf('onTrain={() => {'),host.indexOf('veteranProgress={resultVeteranProgress}'));
  expect(training).toMatch(/if\(rankedResult\)\{[\s\S]*?setPracticeReturn\(undefined\);[\s\S]*?openTraining\(\);\s*return;/);
  expect(training).toMatch(/const target = prepareFromResult\(true, contextualDrill\);[\s\S]*?setPracticeReturn\(contextualDrill && target\?\.development === 'live' && !target\.champion \? target : undefined\)/);
  expect(host).toMatch(/onRematch=\{rankedResult \? undefined : titleRematchReview \? keyboard => \{[\s\S]*?goFromControl\(\'matchday\',keyboard\);\s*\} : crownLost \? keyboard => \{ setChoice\(\{ kind: 'call' \}\); onDismissReward\(\); goFromControl\('matchday', keyboard\); \} : crownLiveLoss \? crownLiveRematch \? reviewCrownLiveRematch : undefined : rematch \? \(\) => \{[\s\S]*?void \(!\(matchIntent\(state\)\?\.live\) \? quick\(rematch, clubhouse\) : play\(rematch, clubhouse\)\);/);
  expect(host).toMatch(/reviewOpening && !optedInToLocalSetup\.current && !choice && !preparedIntent && plan === 'balanced' && courtSide === ownSide/);

  // Controlled settled-fact fixture, not a newly earned game, browser journey or replay result.
  const progressed = {...state,cleared:1,titles:1,matchSeq:5};
  const rival = 'Rafa & Bea', slot = `${now}:delta:5`;
  const result = {source:'live' as const,rival,won:false,scoreLabel:'2–4',cashCents:0};
  const record = {matchId:'latest-ordinary',slot,setup:{
    seq:5,seed:slot,frontierIndex:1,rivalName:rival,champion:false,
    courtSideV1:'left',styles:{near:'defensive',far:'balanced'},
  },outcome:{winner:'far',finalScore:{setsWonPlayer:0,setsWonOpponent:1,gamesPlayer:2,gamesOpponent:4}}} as unknown as
    NonNullable<NonNullable<Parameters<typeof resultPreparationTarget>[2]['liveDevelopment']>['record']>;
  const liveDevelopment = {record,latestCredit:record.matchId,plan:'balanced' as const,reviewFrozenOpening:{sideEnabled:true}};
  const flags = {legacy:false,quickDevelopment:false,liveDevelopment};
  const chosen = resultPreparationTarget(progressed,result,flags);
  expect(chosen).toMatchObject({rival,development:'live',plan:'patient_defense',side:'left'});
  const originals = JSON.stringify({progressed,record,result});
  const session = new Map<string,string>();
  const storage = {getItem:(key:string)=>session.get(key)??null,setItem:(key:string,value:string)=>{session.set(key,value);},
    removeItem:(key:string)=>{session.delete(key);}};
  writePreparationTarget('ordinary-training-review',chosen,storage);
  const declined = readPreparationTarget('ordinary-training-review',storage);
  expect(declined).toEqual(chosen);
  const eligible = preparationChoice(progressed,declined,true);
  expect(eligible).toEqual({kind:'ordinary',name:rival});
  expect(matchIntent(progressed,eligible)).toMatchObject({rivalName:rival,live:true,champion:false});
  expect(JSON.stringify({progressed,record,result})).toBe(originals);
  // A prior explicit current choice must not be replaced by the historical plan or side.
  const explicit = {...liveDevelopment,plan:'net_pressure' as const, side:'right' as const,reviewFrozenOpening:undefined};
  expect(resultPreparationTarget(progressed,result,{...flags,liveDevelopment:explicit}))
    .toMatchObject({rival,development:'live',plan:'net_pressure',side:'right'});
  expect(resultPreparationTarget({...progressed,draft:{} as NonNullable<typeof progressed.draft>},result,flags)).toBeUndefined();
  expect(resultPreparationTarget(progressed,{...result,champion:true},flags)).toBeUndefined();
  expect(resultPreparationTarget(progressed,{...result,source:'canonical'},flags)).toBeUndefined();
});
