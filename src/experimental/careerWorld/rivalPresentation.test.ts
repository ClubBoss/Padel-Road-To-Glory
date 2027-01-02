import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { alphaRoadVoice, creditedRivalOrdinal, rivalBreakthrough, rivalEncounter, rivalIdentity, rivalSetReaction } from './rivalPresentation';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { THREE_PAIR_CARDS } from '../liveSettlement/threePairRoster';
import { rivalVariants, RIVAL_VARIANTS } from './rivalVoiceVariants';
import type { LiveMatchRecord } from '../liveSettlement/record';
import realFixture from '../liveSettlement/smooth-kit-cross-engine.fixture.json';
import { rivalKey, worldIdOf } from './rivalIdentity';

it('tells a fresh meeting from a rematch and avoids guessing history on imported careers', () => {
  const fresh = initializeFunctionalWorld(createArchiveCareer(1000, 'sport-stable'));
  const rival = 'Mia & Leo';
  expect(rivalEncounter(fresh, rival)).toEqual({
    history: 'First meeting', speech: rivalIdentity(rival)?.opening,
  });

  const imported = { ...fresh, matchSeq: 5 };
  expect(rivalEncounter(imported, rival).history).toBeUndefined();
  const met = { ...imported, matchSeq: 6, world: recordCareerWorld(imported, rival, false, false) };
  expect(rivalEncounter(met, rival, [6, 0, 1, 2])).toEqual({
    history: 'They lead 1–0 · last set lost 1–2', speech: rivalIdentity(rival)?.rematch,
  });
  expect(rivalEncounter(met, rival, [5, 0, 0, 2]).history).toBe('Rematch · They lead 1–0');
  expect(rivalEncounter(met, rival, [6, 1, 2, 1]).history).toBe('Rematch · They lead 1–0');
  expect(rivalEncounter(met, 'Nora & Sam').history).toBeUndefined();
});

it('distinguishes decisive titles, tight sets and a first recorded win after defeat', () => {
  const facts = { encounterOrdinal:1, won: true, games: [3, 0] as const, titleDecided: false, firstRecordedWin: false, tieBreak: false };
  const rival = 'Mia & Leo';
  expect(rivalSetReaction(rival, facts)).toEqual(rivalIdentity(rival)?.playerWon);
  expect(rivalSetReaction(rival, { ...facts, won: false, games: [0, 1] })).toEqual(rivalIdentity(rival)?.playerLost);
  expect(rivalSetReaction(rival, { ...facts, games: [3, 2] })).toEqual(rivalIdentity(rival)?.close);
  expect(rivalSetReaction(rival, { ...facts, firstRecordedWin: true })?.[1]).toContain('this time');
  expect(rivalSetReaction('Inez & Dani', { ...facts, titleDecided: true, games: [3, 2] })).toEqual(rivalIdentity('Inez & Dani')?.title?.won);
  expect(rivalSetReaction('Unknown & Pair', facts)?.[1]).toBe('Well played. That set is yours.');
});

it('voices every actual fixed club pair, including later clubs and the four marked roster extras', () => {
  const canonical = FRONTIERS.flatMap(f => [...f.ordinaryRivals.map(r => r.name), f.champion.name]);
  const names = [...canonical, ...THREE_PAIR_CARDS.map(card => card.name)];
  expect(new Set(names).size).toBe(16);
  const facts = { encounterOrdinal:1, won: true, games: [3, 0] as const, titleDecided: false, firstRecordedWin: false, tieBreak: false };
  const fresh = initializeFunctionalWorld(createArchiveCareer(1000, 'sport-stable'));
  const variants = names.map(name => {
    const identity = rivalIdentity(name);
    expect(identity, name).toBeDefined();
    expect(identity!.accent).toMatch(/^#[0-9a-f]{6}$/i);
    const imported = { ...fresh, matchSeq: 20 };
    const recorded = { ...imported, matchSeq: 21, world: recordCareerWorld(imported, name, false, false) };
    const recordedBefore = JSON.stringify(recorded);
    expect(rivalEncounter(imported, name)).toEqual({ history: undefined, speech: identity!.opening });
    expect(rivalEncounter(recorded, name, [21, 0, 1, 2])).toEqual({
      history: 'They lead 1–0 · last set lost 1–2', speech: identity!.rematch,
    });
    expect(JSON.stringify(recorded)).toBe(recordedBefore);
    expect(rivalSetReaction(name, facts)).toEqual(identity!.playerWon);
    expect(rivalSetReaction(name, { ...facts, won: false, games: [0, 3] })).toEqual(identity!.playerLost);
    expect(rivalSetReaction(name, { ...facts, games: [3, 2] })).toEqual(identity!.close);
    expect(rivalSetReaction(name, { ...facts, won: false, games: [2, 3] })).toEqual(identity!.close);
    for (const speech of [identity!.opening, identity!.rematch, identity!.playerWon, identity!.playerLost, identity!.close]) {
      expect(speech[1].length, name).toBeLessThanOrEqual(48);
      expect(name.split(' & ')[speech[0]]).toBeTruthy();
    }
    return identity!;
  });
  for (const key of ['opening', 'rematch', 'playerWon', 'playerLost', 'close'] as const) {
    expect(new Set(variants.map(identity => identity[key][1])).size, key).toBe(16);
  }
  for (const { champion } of FRONTIERS) {
    expect(rivalSetReaction(champion.name, { ...facts, titleDecided: true })).toEqual(rivalIdentity(champion.name)?.title?.won);
    expect(rivalSetReaction(champion.name, { ...facts, titleDecided: true, won: false })).toEqual(rivalIdentity(champion.name)?.title?.lost);
  }
  // A truly unknown/generated pair must not be assigned an invented character or history.
  expect(rivalIdentity('Unknown & Pair')).toBeUndefined();
  expect(rivalEncounter({ ...fresh, matchSeq: 12 }, 'Unknown & Pair')).toEqual({ history: undefined, speech: undefined });
});

it('the newly voiced pairs also congratulate an actual first recorded win without a generic repeat', () => {
  const names = [...FRONTIERS.slice(2).flatMap(f => [...f.ordinaryRivals.map(r => r.name), f.champion.name]), ...THREE_PAIR_CARDS.map(card => card.name)];
  const facts = { encounterOrdinal:1, won: true, games: [3, 2] as const, titleDecided: false, firstRecordedWin: true, tieBreak: false };
  for (const name of names) expect(rivalIdentity(name)!.rematch[1].length).toBeLessThanOrEqual(25);
  const lines = names.map(name => rivalSetReaction(name, facts)![1]);
  expect(new Set(lines).size).toBe(10);
  for (const line of lines) expect(line.length).toBeLessThanOrEqual(48);
  expect(rivalSetReaction('Unknown & Pair', facts)?.[1]).toBe('Well played. You got us this time.');
});


it('acknowledges only this exact ordinary live streak break and preserves title reactions', () => {
  const facts = { encounterOrdinal:1, won:true, games:[2,0] as const, titleDecided:false, firstRecordedWin:true, tieBreak:false };
  const fact = {seq:8,live:true,rival:'Rafa & Bea',won:true,gamesFor:2,gamesAgainst:0,champion:false,ranked:false,veteran:false};
  const memory={first:[4,0,1,2] as const,last:[8,1,2,0] as const,run:1,plans:{balanced:[1,2] as const},broke:[8,2] as const};
  const world={seq:8,rivals:{'Rafa & Bea':memory}};
  expect(rivalBreakthrough(world,fact)).toBe(2);
  for(const wrong of [{...fact,seq:9},{...fact,rival:'Mia & Leo'},{...fact,won:false},{...fact,live:false},{...fact,champion:true},{...fact,ranked:true},{...fact,veteran:true},{...fact,gamesAgainst:1}])
    expect(rivalBreakthrough(world,wrong)).toBeUndefined();
  expect(rivalBreakthrough({...world,seq:9},fact)).toBeUndefined();
  expect(rivalBreakthrough({seq:8,rivals:{'Rafa & Bea':{...memory,broke:[7,2]}}},fact)).toBeUndefined();
  expect(rivalSetReaction(fact.rival,{...facts,brokenLossRun:2})).toEqual([0,'We won two straight. You swept us.']);
  expect(rivalSetReaction(fact.rival,{...facts,games:[2,1],brokenLossRun:2})?.[1]).toBe('We won two straight. Not today.');
  expect(rivalSetReaction('Inez & Dani',{...facts,titleDecided:true,brokenLossRun:2})).toEqual(rivalIdentity('Inez & Dani')?.title?.won);
  expect(rivalSetReaction(fact.rival,{...facts,won:false,firstRecordedWin:false,brokenLossRun:2,games:[0,2]})).toEqual(rivalIdentity(fact.rival)?.playerLost);
});

it('keeps six distinct rematches and sparse result voices across every rolling five relevant sets, even with interleaved opponents',()=>{
  const names=Object.keys(RIVAL_VARIANTS);
  expect(names).toHaveLength(16);
  for(const name of [...names,'Unknown & Pair']){
    let state=initializeFunctionalWorld(createArchiveCareer(1000,'sport-stable'));
    const remembered=new Map<string,number>();
    const rematches=new Set<string>();
    const repeatedResults=new Set<string>();
    for(let ordinal=1;ordinal<=42;ordinal++){
      // Only the actual count of this pair advances the voice, not global seq.
      state={...state,matchSeq:ordinal*7};
      state={...state,world:recordCareerWorld(state,name,false,false)};
      const frozen=JSON.stringify(state);
      const speech=rivalEncounter(state,name).speech;
      expect(rivalEncounter(state,name).speech).toEqual(speech); // no RNG / render drift
      expect(JSON.stringify(state)).toBe(frozen);
      const facts={encounterOrdinal:ordinal,won:true,games:[3,0] as const,titleDecided:false,firstRecordedWin:false,tieBreak:false};
      const lines=[speech,rivalSetReaction(name,facts),rivalSetReaction(name,{...facts,won:false,games:[0,3]}),
        rivalSetReaction(name,{...facts,games:[3,2]}),rivalSetReaction(name,{...facts,won:false,games:[0,3],titleDecided:true}),
        rivalSetReaction(name,{...facts,games:[3,1],brokenLossRun:2})].filter(Boolean);
      if(speech)rematches.add(speech[1]);
      const result=rivalSetReaction(name,facts);if(result)repeatedResults.add(result[1]);
      for(const line of lines){
        const [who,text]=line!;
        const key=who+':'+text;
        expect(ordinal-(remembered.get(key)??-10),name+' '+text).toBeGreaterThan(5);
        remembered.set(key,ordinal);
        expect(text.length).toBeLessThanOrEqual(48);
        expect(who===0||who===1).toBe(true);
      }
    }
    if(name!=='Unknown & Pair'){
      expect(rematches.size,name).toBe(6);
      expect(repeatedResults.size,name).toBeGreaterThanOrEqual(2);
      const v=rivalVariants(name)!;
      expect(v.R).toHaveLength(5);
    }
  }
});

it('requires the exact credited Live record for the encounter count and stays quiet for unknown repeated result history',()=>{
  const record=realFixture.node.record as unknown as LiveMatchRecord;
  const created=Number(record.slot.split(':')[0]);
  const state0=initializeFunctionalWorld(createArchiveCareer(created,'sport-stable'));
  const key=rivalKey(state0,record.setup.rivalName,worldIdOf(record.setup));
  const won=record.outcome.winner==='near';
  const state={...state0,matchSeq:record.setup.seq,world:recordCareerWorld(state0,key,false,won)};
  expect(creditedRivalOrdinal(state,record.setup.rivalName,record,record.matchId)).toBe(1);
  expect(creditedRivalOrdinal(state,record.setup.rivalName,record,'wrong')).toBeUndefined();
  expect(creditedRivalOrdinal(state,'wrong',record,record.matchId)).toBeUndefined();
  expect(creditedRivalOrdinal({...state,matchSeq:state.matchSeq+1},record.setup.rivalName,record,record.matchId)).toBeUndefined();
  expect(creditedRivalOrdinal({...state,world:state0.world},record.setup.rivalName,record,record.matchId)).toBeUndefined();
  expect(creditedRivalOrdinal(state,record.setup.rivalName,{...record,slot:'foreign'},record.matchId)).toBeUndefined();
  expect(rivalSetReaction(record.setup.rivalName,{won,games:[3,0],titleDecided:false,firstRecordedWin:false,tieBreak:false})).toBeUndefined();
});

it('never gives a generated namesake the authored club personality or a guessed encounter count',()=>{
  const fresh=initializeFunctionalWorld(createArchiveCareer(1000,'sport-stable'));
  const name=THREE_PAIR_CARDS[0]!.name;
  const repeated={...fresh,matchSeq:4,world:recordCareerWorld(fresh,name,false,false)};
  expect(rivalEncounter(repeated,name,undefined,true).speech).toBeUndefined();
  const marked={...repeated,rivalIdentityV1:1 as const};
  expect(rivalEncounter(marked,name,undefined,true).speech).toEqual([0,'Ready for another set?']);
  const speech=rivalSetReaction(name,{encounterOrdinal:1,generated:true,won:true,games:[3,0],titleDecided:false,firstRecordedWin:false,tieBreak:false});
  expect(speech).toEqual([0,'Well played. That set is yours.']);
  expect(speech).not.toEqual(rivalIdentity(name)?.playerWon);
});


it('preserves the five first-wave Alpha voices, rotates rematches by actual pair encounters, and leaves namesakes silent', () => {
  const fresh = initializeFunctionalWorld(createArchiveCareer(1000, 'sport-stable'));
  const name = 'Nora & Sam', facts = { encounterOrdinal: 1, won: true, games: [3, 0] as const, titleDecided: false, firstRecordedWin: false, tieBreak: false };
  expect(rivalEncounter(fresh, name, undefined, false, true).speech).toEqual([0, 'Sam, you keep the balls. I’ll keep score.']);
  expect(rivalEncounter(fresh, name).speech).toEqual([0, 'Sam, did you bring the balls?']);
  expect(rivalEncounter(fresh, name, undefined, true, true).speech).toBeUndefined();
  const seat = { name, id: 'club:' + name, role: 'regular' as const, style: 'control' as const, axes: { power: 1, agility: 1, control: 1 } };
  expect(alphaRoadVoice(fresh, seat)).toEqual(rivalIdentity(name, true)?.opening);
  expect(alphaRoadVoice(fresh, { ...seat, role: 'world', id: 'n12' })).toBeUndefined();
  expect(alphaRoadVoice(fresh, { ...seat, id: 'n12' })).toBeUndefined();
  expect(alphaRoadVoice(fresh, { ...seat, role: 'champion', id: 'champion' })).toBeUndefined();
  expect(alphaRoadVoice(fresh, { ...seat, name: 'Inez & Dani', id: 'club:Inez & Dani' })).toBeUndefined();
  expect(alphaRoadVoice(fresh, { ...seat, name: 'Mia & Leo', id: 'club:Mia & Leo' })).toEqual([0, 'Leo, let’s make room for two more.']);
  const met = { ...fresh, matchSeq: 9, world: { ...fresh.world!, rivals: { [name]: { played: 1, won: 0 } } } };
  const frozen = JSON.stringify(met);
  expect(alphaRoadVoice(met, seat)).toEqual([1, 'Fresh balls. Same very reliable excuses.']);
  expect(alphaRoadVoice(met, seat)).toEqual(rivalEncounter(met, name, undefined, false, true).speech);
  expect(JSON.stringify(met)).toBe(frozen);
  expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, firstRecordedWin: true, brokenLossRun: 2 })).toEqual([1, 'Fine. Put that one in ink.']);
  expect(rivalSetReaction(name, { ...facts, alphaAuthored: true })?.[1]).not.toContain('ink');
  expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, generated: true, firstRecordedWin: true })?.[1]).not.toContain('ink');
  for (const f of FRONTIERS) {
    const champion = f.champion.name;
    const identity = rivalIdentity(champion, true)!;
    expect(identity.opening).not.toEqual(rivalIdentity(champion)?.opening);
    expect(rivalSetReaction(champion, { ...facts, alphaAuthored: true, titleDecided: true })).toEqual(identity.title?.won);
    expect(rivalSetReaction(champion, { ...facts, alphaAuthored: true, titleDecided: true, won: false })).toEqual(identity.title?.lost);
    expect(rivalSetReaction(champion, { ...facts, alphaAuthored: true, titleDecided: true, won: false, encounterOrdinal: 2 })).toBeUndefined();
    expect(rivalSetReaction(champion, { ...facts, alphaAuthored: true })).not.toEqual(identity.title?.won);
    expect(rivalSetReaction(champion, { ...facts, titleDecided: true })).toEqual(rivalIdentity(champion)?.title?.won);
  }
  expect(rivalSetReaction('Valeria & Tomas', { ...facts, alphaAuthored: true, games: [3, 2] })).toEqual([1, 'I had three endings ready for that one.']);
});


it('adds character to the eleven remaining fixed Alpha pairs without altering their old voices, history or cadence', () => {
  const names = ['Mia & Leo', 'Lina & Hugo', 'Rafa & Bea', 'Marcos & Elena', 'Nadia & Victor', 'Bruno & Alba',
    'Santi & Clara', 'Gala & Ivo', 'Eva & Pablo', 'Lara & Teo', 'Irene & Omar'] as const;
  const fresh = initializeFunctionalWorld(createArchiveCareer(1000, 'sport-stable'));
  const facts = { encounterOrdinal: 1, won: true, games: [3, 0] as const, titleDecided: false, firstRecordedWin: false, tieBreak: false };
  for (const name of names) {
    const old = rivalIdentity(name)!, alpha = rivalIdentity(name, true)!;
    expect(alpha, name).not.toEqual(old);
    expect(alpha.title).toBeUndefined();
    for (const speech of [alpha.opening, alpha.rematch, alpha.playerWon, alpha.playerLost, alpha.close, alpha.firstWin].filter(Boolean)) {
      expect(speech![1].length, name).toBeLessThanOrEqual(48);
      expect(name.split(' & ')[speech![0]], name).toBeTruthy();
    }
    const seat = { name, id: 'club:' + name, role: 'regular' as const, style: 'control' as const, axes: { power: 1, agility: 1, control: 1 } };
    expect(alphaRoadVoice(fresh, seat)).toEqual(alpha.opening);
    expect(alphaRoadVoice(fresh, { ...seat, id: 'n23', role: 'world' })).toBeUndefined();
    expect(alphaRoadVoice(fresh, { ...seat, role: 'champion', id: 'champion' })).toBeUndefined();
    expect(rivalEncounter(fresh, name, undefined, true, true).speech).toBeUndefined();
    expect(rivalEncounter(fresh, name).speech).toEqual(old.opening);
    expect(rivalEncounter(fresh, name, undefined, false, true).speech).toEqual(alpha.opening);
    expect(rivalSetReaction(name, facts)).toEqual(old.playerWon);
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true })).toEqual(alpha.playerWon);
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, won: false, games: [0, 3] })).toEqual(alpha.playerLost);
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, generated: true })).toEqual([0, 'Well played. That set is yours.']);
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, encounterOrdinal: 2 })).toBeUndefined();
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, encounterOrdinal: undefined })).toBeUndefined();
    const met = { ...fresh, matchSeq: 9, world: { ...fresh.world!, rivals: { [name]: { played: 1, won: 0 } } } };
    const before = JSON.stringify(met);
    expect(alphaRoadVoice(met, seat)).toEqual(alpha.rematch);
    expect(JSON.stringify(met)).toBe(before);
  }
  for (const name of ['Santi & Clara', 'Lara & Teo']) {
    const line = rivalIdentity(name, true)!.firstWin;
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, firstRecordedWin: true })).toEqual(line);
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true })).not.toEqual(line);
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, firstRecordedWin: true, won: false, games: [0, 3] })).not.toEqual(line);
    expect(rivalSetReaction(name, { ...facts, alphaAuthored: true, firstRecordedWin: true, generated: true })).not.toEqual(line);
  }
});
