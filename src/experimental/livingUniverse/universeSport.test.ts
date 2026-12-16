import { expect, it } from 'vitest';

import { getUniverseSport as read } from './universeSport';

it('offers distinct existing choices for four schools, not four variations of the same generic prompt', () => {
  const tide = read('tide','en');
  expect(tide?.supportedChoice).toContain('Train Control');
  expect(tide?.supportedChoice).toContain('Talents');
  expect(tide?.tip).toMatch(/equipped Soft Angle can shorten some prepared short diagonal volleys near the net/i);
  const slipstream = read('slipstream','en');
  expect(slipstream?.supportedChoice).toMatch(/Train Agility.*receiving side.*Live Matchday/);
  expect(slipstream?.tip).toMatch(/doesn’t change who serves/);
  const kiln = read('kiln','en');
  expect(kiln?.supportedChoice).toMatch(/Train Power.*Net pressure/);
  expect(kiln?.tip).toMatch(/doesn’t force an overhead/);
  const bedrock = read('bedrock','en');
  expect(bedrock?.supportedChoice).toMatch(/Endurance training.*when available/);
  expect(bedrock?.tip).toMatch(/sporting effect.*not established/);
  expect(new Set([tide?.heading,slipstream?.heading,kiln?.heading,bedrock?.heading]).size).toBe(4);
});

it('uses product RU labels and does not promise a match benefit in Bedrock', () => {
  expect(read('tide','ru-RU')?.supportedChoice).toContain('Тренировать контроль');
  expect(read('slipstream','ru')?.supportedChoice).toContain('Тренировать ловкость');
  expect(read('kiln','ru')?.supportedChoice).toContain('Тренировать силу');
  expect(read('bedrock','ru')?.supportedChoice).toContain('Развить выносливость');
  expect(read('bedrock','ru')?.tip).toContain('не подтверждён');
});

it('gives fail-closed copy for unknown schools and resolves current identity/axis aliases to one copy', () => {
  expect(read('  FIRE  ','EN')).toEqual(read('kiln','en'));
  expect(read('agility','ru')).toEqual(read('slipstream','ru'));
  expect(read('future-school','ru')).toEqual(read('__proto__','ru'));
  expect(read('__proto__','ru')?.heading).toContain('Подготовка');
  expect(read('future-school','xx')?.supportedChoice).toContain('Matchday');
  expect(read('future-school','en')?.tip).not.toContain('Soft Angle');
});
