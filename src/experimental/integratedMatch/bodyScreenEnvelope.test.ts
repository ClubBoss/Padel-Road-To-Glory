import { expect, it } from 'vitest';
import { inBodyScreenEnvelope } from './bodyScreenEnvelope';

const athlete = { foot: {x:100,y:140}, localDrawX:-18,localDrawY:-56,drawW:36,drawH:56,leanRad:0 };
it('keeps protection aligned with the actual foot-pivot during a leaned compact stroke', () => {
  expect(inBodyScreenEnvelope({...athlete,leanRad:.18}, {x:118,y:90})).toBe(true);
  expect(inBodyScreenEnvelope(athlete, {x:118,y:90})).toBe(false);
  expect(inBodyScreenEnvelope({...athlete,leanRad:-.18}, {x:82,y:90})).toBe(true);
});
it('rejects open space beyond the drawn sprite and respects its actual lower edge', () => {
  const cut = {...athlete,localDrawX:-9,drawW:20,localDrawY:-62};
  expect(inBodyScreenEnvelope(cut,{x:114,y:100})).toBe(false);
  expect(inBodyScreenEnvelope(cut,{x:100,y:137})).toBe(false);
  expect(inBodyScreenEnvelope(cut,{x:100,y:129})).toBe(true);
  expect(inBodyScreenEnvelope(cut,{x:100,y:72})).toBe(false);
});
