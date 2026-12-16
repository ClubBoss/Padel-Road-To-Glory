import { expect, it } from 'vitest';

import { getUniverseSport as read, schoolLivePreparation } from './universeSport';

it.each([
  ['tide', 'Athlete → Talents', /diagonal volley/, 'Атлет → Таланты', /удар.*по диагонали/],
  ['slipstream', 'receiving side', /partner.*start.*return/, 'сторону приёма', /напарник.*приём/],
  ['kiln', 'Net pressure', /net.*before.*volley/, 'У сетки', /сетк.*перед.*лёта/],
  ['bedrock', 'Defend', /deep.*under pressure/, 'Защита', /глубин.*давлен/],
])('connects %s to a distinct existing choice and an observable action in both languages', (school, enChoice, enCue, ruChoice, ruCue) => {
  expect(read(school, 'en').supportedChoice).toContain(enChoice);
  expect(read(school, 'ru-RU').supportedChoice).toContain(ruChoice);
  expect(read(school, 'en').courtCue).toMatch(enCue);
  expect(read(school, 'ru-RU').courtCue).toMatch(ruCue);
});

it('qualifies the real Live options without implying a prescribed shot or an Endurance effect', () => {
  expect(read('tide', 'en').supportedChoice).toMatch(/Soft Angle.*if unlocked/);
  expect(read('tide', 'en').tip).toMatch(/equipped.*can shorten some prepared short diagonal volleys.*Live/i);
  expect(read('tide', 'ru').tip).toMatch(/Live.*оснащённый.*может.*короткий удар с лёта/i);
  expect(read('slipstream', 'en').supportedChoice).toMatch(/where available in Live Matchday/);
  expect(read('slipstream', 'en').tip).toMatch(/serve rotation stays the same/i);
  expect(read('kiln', 'en').supportedChoice).toContain('Live Matchday');
  expect(read('kiln', 'en').tip).toMatch(/tends.*doesn’t force/);
  expect(read('bedrock', 'en').supportedChoice).toContain('Live Matchday');
  expect(read('bedrock', 'en').tip).toMatch(/Endurance.*not established/);
  expect(read('bedrock', 'ru').tip).toContain('не подтверждён');
});

it('defaults unknown schools to ordinary Matchday without prescribing a court cue and preserves current identity aliases', () => {
  expect(read('  FIRE  ', 'EN')).toEqual(read('kiln', 'en'));
  expect(read('agility', 'ru')).toEqual(read('slipstream', 'ru'));
  expect(read('future-school', 'ru')).toEqual(read('__proto__', 'ru'));
  expect(read('__proto__', 'ru').heading).toContain('Подготовка');
  expect(read('future-school', 'xx').supportedChoice).toContain('Matchday');
  expect(read('future-school', 'en').courtCue).toBe('');
});

it('uses the current real mode and receiving-side availability for school Live setup links', () => {
  const live = { live: true, rivalName: 'Opponent', champion: false } as const;
  for (const school of ['slipstream', 'kiln', 'bedrock']) {
    expect(schoolLivePreparation(school, live, true)).toBe(true);
    expect(schoolLivePreparation(school, { ...live, champion: true }, true)).toBe(true);
    expect(schoolLivePreparation(school, { ...live, live: false }, true)).toBe(false);
    expect(schoolLivePreparation(school, { ...live, arenaEvent: 'glass' }, true)).toBe(false);
    expect(schoolLivePreparation(school, null, true)).toBe(false);
    expect(schoolLivePreparation(school, undefined, true)).toBe(false);
  }
  expect(schoolLivePreparation('slipstream', live, false)).toBe(false);
  expect(schoolLivePreparation('kiln', live, false)).toBe(true);
  expect(schoolLivePreparation('bedrock', live, false)).toBe(true);
  expect(schoolLivePreparation('tide', live, true)).toBe(false);
});
