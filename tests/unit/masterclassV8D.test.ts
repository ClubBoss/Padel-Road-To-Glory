import { describe, expect, it } from 'vitest';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import { getRivalProfile } from '../../src/core/match/rivalProfiles';
import { createDelta, prepareDeltaMatch, lockDeltaTactic, settleDeltaMatch, startDeltaStudy } from '../../src/experimental/w19/deltaEngine';
import { defeatEvidence, careerRivalStyle, russianCount } from '../../src/experimental/w19/playerFeedback';
import { homeQuote } from '../../src/experimental/v8a/progression';
import { careerVariant } from '../../src/experimental/v8c/variant';

describe('V8.D player feedback', () => {
  const state = createDelta(1765100000000);
  const rival = { name: 'Test rivals', axes: { power: 6, agility: 6, control: 6 } };
  const profile = getRivalProfile(rival.name, rival.axes);
  const cases = Array.from({length:32}, (_,i) => simulatePracticeMatch(state.athlete, String(i), rival, 'net_pressure', 'balanced'))
    .filter(match => match.winner === 'opponent_pair');

  it('distinguishes decisive defeats from sets lost by one game and counts the played points', () => {
    const close = cases.find(m => m.finalScore.gamesOpponent - m.finalScore.gamesPlayer === 1 && m.finalScore.gamesPlayer >= 3)!;
    const decisive = cases.find(m => m.finalScore.gamesOpponent - m.finalScore.gamesPlayer >= 3)!;
    expect(defeatEvidence(close, profile)).toMatchObject({ close:true, decisive:false, usedPlan:'balanced' });
    expect(defeatEvidence(decisive, profile)).toMatchObject({
      close:false, decisive:true,
      won:decisive.events.filter(e => e.winningPair === 'player_pair').length,
      total:decisive.events.length,
      errors:decisive.events.filter(e => e.winningPair === 'opponent_pair' && e.shotType === 'unforced_error').length,
    });
  });

  it('keeps the draft and tactic lock separate from the one-time settlement', () => {
    const draft = prepareDeltaMatch(state, false, 'balanced');
    const selected = lockDeltaTactic(draft, 'patient_defense');
    expect(selected).toMatchObject({ matchSeq:state.matchSeq, xp:state.xp });
    expect(selected.athlete.economy).toEqual(state.athlete.economy);
    const settled = settleDeltaMatch(selected, 'patient_defense');
    expect(settled.matchSeq).toBe(state.matchSeq + 1);
    expect(settled.last?.match).toEqual(selected.draft?.choices.patient_defense);
    expect(settleDeltaMatch(settled, 'patient_defense')).toBe(settled);
  });

  it('displays new film review duration by circuit, with home upgrades affecting yield', () => {
    for (const cleared of [0,1,2,3,4]) {
      const frontier = {...state,cleared};
      const home = {...frontier,housing:1};
      expect(homeQuote(home).durationSeconds * 1000).toBe(startDeltaStudy(home).study?.remainingMs);
      expect(homeQuote(home).durationSeconds).toBe(homeQuote(frontier).durationSeconds);
      expect(homeQuote(home).current).toBe(homeQuote(frontier).current + 4);
    }
  });

  it('localizes style categories and Russian count forms', () => {
    expect(careerRivalStyle(profile, true)).toBe('Универсальная пара');
    expect([1,2,5,11,21,24,114].map(n=>russianCount(n,'титул','титула','титулов')))
      .toEqual(['титул','титула','титулов','титулов','титул','титула','титулов']);
  });

  it('keeps candidate progression and each reward mode separate from the V8.C saves', () => {
    const variants = ['cash','direct','bag','choice'].flatMap(reward => [0,1].map(guided => 'guided='+guided+'&reward='+reward));
    const candidate = variants.map(q=>careerVariant('?v8d=1&'+q));
    const baseline = variants.map(q=>careerVariant('?v8c=1&'+q));
    expect(new Set([...candidate,...baseline].map(v=>v.key)).size).toBe(16);
    for (const v of candidate) expect(careerVariant(new URL(v.languageHref(false),'http://localhost').search).key).toBe(v.key);
  });
});
