import { expect, it } from 'vitest';
import { careerVariant } from '../../src/experimental/v8c/variant';
import { axisDifference, equipVisibleRacket, projectRackets, racketAxes } from '../../src/experimental/v10a/racketProjection';
import { earnedFrames, enableEarnedFrames, settleCareerAwards } from '../../src/experimental/v9a/earnedFrames';
import { canPlayChampion, createDelta, grantDeltaEdition, playDeltaMatch, prepareDeltaMatch } from '../../src/experimental/w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../../src/experimental/w19/deltaStorage';

it('isolates V10.A from every baseline and preserves controls and save identity across language changes', () => {
  const keys = new Set<string>();
  for (const wave of ['v9a','v10a']) {
    for (const flags of ['', '&prep=auto', '&gear=earned', '&gear=earned&prep=auto',
      '&gear=earned&prep=auto&reveal=bag', '&gear=earned&reward=cash', '&guided=0']) {
      const variant = careerVariant('?' + wave + '=1' + flags);
      expect(variant.visual).toBe(wave === 'v10a');
      expect(variant.v9a).toBe(true);
      expect(keys.has(variant.key)).toBe(false);
      expect(careerVariant(variant.languageHref(false).split('?')[1]!).key).toBe(variant.key);
      keys.add(variant.key);
    }
  }
  expect(keys.size).toBe(14);
});

it('projects earned and workshop rackets using actual equipment effects and respects the pending-set lock', () => {
  let state = enableEarnedFrames(createDelta(1765100000000),'bag');
  state = {...state,athlete:{...state.athlete,axes:{power:30,agility:30,control:30}}};
  for (let attempt = 0; attempt < 30 && state.cleared < 2; attempt++) {
    state = settleCareerAwards(state,playDeltaMatch(state,canPlayChampion(state),'balanced'));
  }
  expect(state.cleared).toBe(2);
  state = grantDeltaEdition(grantDeltaEdition(state,'placement'),'overhead');
  const serialized = serializeDelta(state);
  expect(deserializeDelta(serialized)).toEqual(state);
  const club = earnedFrames(state)!.prizes[0]!.item;
  expect(projectRackets(state).map(r => r.id)).toEqual(expect.arrayContaining(['original',club,'placement','overhead']));
  for (const frame of projectRackets(state)) {
    const actual = equipVisibleRacket(state,frame.id);
    expect(frame.axes).toEqual(racketAxes(actual));
    expect(actual.athlete.economy).toEqual(state.athlete.economy);
    expect(earnedFrames(actual)).toEqual(earnedFrames(state));
  }
  const pending = prepareDeltaMatch(state,false,'balanced');
  expect(pending.draft).toBeTruthy();
  expect(projectRackets(pending)).toEqual(projectRackets(state));
  expect(equipVisibleRacket(pending,club)).toBe(pending);
  expect(equipVisibleRacket(pending,'overhead')).toBe(pending);
  expect(serializeDelta(state)).toBe(serialized);
});

it('displays comparison direction explicitly and eliminates negative zero', () => {
  expect(axisDifference(4,4.5)).toEqual({value:0.5,text:'+0.50'});
  expect(axisDifference(4,3.5)).toEqual({value:-0.5,text:'−0.50'});
  expect(axisDifference(4,3.999)).toEqual({value:0,text:'0.00'});
});
