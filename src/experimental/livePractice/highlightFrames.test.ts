import { expect, it } from 'vitest';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import type { PracticeEvent } from './simulation';
import { CourtHighlights, highlightMerit } from './highlightFrames';

const point = (reason: 'service_fault' | 'second_bounce'): PracticeEvent =>
  ({ kind: 'point', tick: 240, winner: 'near', reason });

it('selects completed rallies, never a service fault or a one-hit point', () => {
  expect(highlightMerit([], 12, true)).toBeUndefined();
  expect(highlightMerit([point('service_fault')], 12, true)).toBeUndefined();
  expect(highlightMerit([point('second_bounce')], 1, true)).toBeUndefined();
  expect(highlightMerit([point('second_bounce')], 3, true)?.label).toBe('Decisive rally');
});

it('keeps a bounded snapshot of the best earned exchange and leaves the input frame intact', () => {
  const clips = new CourtHighlights(), frame = { readyServer: { server: 'alex' }, nearPairChaser: 'alex' } as MatchRenderFrame;
  for (let tick = 0; tick <= 600; tick++) clips.sample(tick, frame);
  const best = clips.complete([point('second_bounce')], 8, false);
  expect(best?.frames).toHaveLength(61);
  expect(best?.frames[0]?.tick).toBe(420);
  expect(best?.frames.at(-1)?.tick).toBe(600);
  expect(best?.frames[0]?.frame.readyServer).toBeUndefined();
  expect(best?.frames[0]?.frame.nearPairChaser).toBeUndefined();
  expect(frame.readyServer?.server).toBe('alex');
  expect(frame.nearPairChaser).toBe('alex');
  clips.begin();
  for (let tick = 0; tick <= 15; tick++) clips.sample(tick, frame);
  expect(clips.complete([point('second_bounce')], 2, true)).toBeUndefined();
  expect(clips.complete([point('second_bounce')], 9, true)?.label).toBe('Decisive rally');
  expect(best?.frames).toHaveLength(61);
});

it('names only a terminal winner from the same frozen replay cast, not a generic fallback or last error', () => {
  const clips = new CourtHighlights();
  const frame = {actors:[{id:'mia',displayName:'Nadia Silva',team:'far'}]} as unknown as MatchRenderFrame;
  for(let tick=0;tick<=15;tick+=3) clips.sample(tick,frame);
  const stroke = {kind:'stroke',actor:'mia',tick:10,action:'volley_fh',incoming:12,offGlass:false} as PracticeEvent;
  const end = {kind:'point',tick:15,winner:'far',reason:'second_bounce',terminal:{kind:'winner',actor:'mia',team:'far',action:'volley_fh'}} as const;
  expect(clips.complete([stroke,end],5,false)?.finish).toBe('Winning shot · Nadia · Volley');
});
