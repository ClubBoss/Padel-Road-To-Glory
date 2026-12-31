import { afterEach, expect, it } from 'vitest';
import { addShotStar, readShotStars } from './shotStars';

const map = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); } } });
afterEach(() => map.clear());

it('keeps the star another tab has earned meanwhile', () => {
  addShotStar(7, [], 'lob');
  expect(addShotStar(7, [], 'smash')).toEqual(['lob', 'smash']);
  expect(readShotStars(7)).toEqual(['lob', 'smash']);
  expect(readShotStars(8)).toEqual([]);
  expect(addShotStar(8, [], 'glass')).toEqual(['glass']);
});

it('keeps old local notes compatible and records chronology only for actual new practice writes',async()=>{
  const {readShotProgress}=await import('./shotStars');
  expect(readShotProgress(7,JSON.stringify({id:7,shots:['glass']}))).toEqual({shots:['glass'],after:{}});
  addShotStar(7,[],'lob',3);addShotStar(7,[],'smash',4);addShotStar(7,[],'lob',5);
  expect(readShotProgress(7)).toEqual({shots:['lob','smash'],after:{lob:3,smash:4}});
  expect(readShotProgress(8)).toEqual({shots:[],after:{}});
  expect(readShotProgress(7,JSON.stringify({id:7,shots:['lob'],after:{lob:-1,smash:3}}))).toEqual({shots:['lob'],after:{}});
});
