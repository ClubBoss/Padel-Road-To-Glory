import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LiveSet } from '../livePractice/liveSet';
import { liveSetStatus } from '../livePractice/goldenPoint';
import { MatchPlayback } from '../livePractice/playbackSpeed';
import { STEP } from '../livePractice/simulation';
import { createDelta } from '../w19/deltaEngine';
import { CareerNumbers, rivalExtremes } from './Numbers';
import { CourtSharpness, keyPoint, readKeyPoints, screenKeeper, writeKeyPoints } from './phoneCourt';

const manual = { input: false, commitment: false };
const open = { games: [0, 0], points: ['0', '0'], tieBreak: false, golden: false, server: 'alex', attempt: 1 } as unknown as NonNullable<Parameters<typeof keyPoint>[0]>;
describe('key points only', () => {
  it('stops at break, golden, set and late tie-break points and at no other', () => {
    expect(keyPoint(liveSetStatus(new LiveSet()))).toBe(false);
    expect(keyPoint({ ...open, points: ['40', '30'] })).toBe(false);
    expect(keyPoint({ ...open, points: ['30', '40'] })).toBe(true);
    expect(keyPoint({ ...open, points: ['40', '40'], golden: true })).toBe(true);
    expect(keyPoint({ ...open, setPoint: 'near' })).toBe(true);
    expect(keyPoint({ ...open, tieBreak: true, points: ['4', '3'] })).toBe(false);
    expect(keyPoint({ ...open, tieBreak: true, points: ['5', '3'] })).toBe(true);
    expect(keyPoint({ ...open, setPoint: 'near', winner: 'near' })).toBe(false);
  });
  it('passes over points in whole ticks and gives the court back at a touch', () => {
    const p = new MatchPlayback(); let ticks = 0;
    p.rush(2); expect(p.rushing).toBe(false);
    p.select(3, manual); p.rush(2);
    expect(p.run(STEP * 10.01, 1, () => true, () => { ticks++; return true; })).toBe(ticks); expect(ticks).toBe(60);
    expect(p.delay(600)).toBe(100);
    expect(p.takeover({ input: true, commitment: false })).toBe(true); expect([p.speed, p.rushing]).toEqual([1, false]);
    p.select(3, manual); p.rush(2); p.select(2, manual); expect(p.rushing).toBe(false);
  });
  it('remembers the choice and survives blocked storage', () => {
    const box = new Map<string, string>(), s = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) };
    expect(readKeyPoints(s)).toBe(false); writeKeyPoints(true, s); expect(readKeyPoints(s)).toBe(true);
    const no = { getItem: () => { throw Error('blocked'); }, setItem: () => { throw Error('blocked'); } };
    expect(readKeyPoints(no)).toBe(false); expect(() => writeKeyPoints(true, no)).not.toThrow();
  });
});
describe('a phone that cannot keep up', () => {
  const run = (c: CourtSharpness, ms: number, n: number, dpr = 3) => Array.from({ length: n }, () => c.frame(ms, Math.min(c.cap, dpr))).filter(Boolean).length;
  it('lowers sharpness step by step and stops at the last one', () => {
    const c = new CourtSharpness();
    expect(run(c, 16, 200)).toBe(0); expect(c.cap).toBe(2);
    expect(run(c, 40, 40)).toBe(1); expect(c.cap).toBe(1.5);
    expect(run(c, 40, 400)).toBe(2); expect(c.cap).toBe(1);
  });
  it('ignores a pause and skips levels the screen does not have', () => {
    const c = new CourtSharpness(); expect(run(c, 5000, 200)).toBe(0);
    expect(run(c, 40, 40, 1)).toBe(0); expect(run(c, 40, 40, 1.5)).toBe(1); expect(c.cap).toBe(1.25);
  });
});
describe('the screen stays on during a set', () => {
  it('asks once, asks again after the browser let go, and releases at the end', async () => {
    let done = () => {}; const release = vi.fn(async () => {}), request = vi.fn(async () => ({ release, addEventListener: (_: 'release', f: () => void) => { done = f; } }));
    const keep = screenKeeper({ wakeLock: { request } });
    keep(true); keep(true); await Promise.resolve(); await Promise.resolve(); expect(request).toHaveBeenCalledTimes(1);
    done(); keep(true); await Promise.resolve(); await Promise.resolve(); expect(request).toHaveBeenCalledTimes(2);
    keep(false); keep(false); expect(release).toHaveBeenCalledTimes(1);
  });
  it('is quiet where the browser cannot or will not', async () => {
    const request = vi.fn(async () => { throw Error('no'); }), keep = screenKeeper({ wakeLock: { request } });
    keep(true); await Promise.resolve(); keep(true); expect(request).toHaveBeenCalledTimes(1); expect(() => { const k = screenKeeper({}); k(true); k(false); }).not.toThrow();
  });
});
describe('career in numbers', () => {
  const base = createDelta(0), row = (played: number, won: number) => ({ played, won });
  const state = { ...base, matchSeq: 20, wins: 12, cleared: 2, world: { ...base.world, rivals: { 'Mia & Leo': row(9, 8), 'Inez & Dani': row(7, 1), 'Yara & Noa': row(4, 2) } } } as unknown as typeof base;
  it('names the easiest and the hardest pair only from the record', () => {
    expect(rivalExtremes(state)).toMatchObject({ best: { name: 'Mia & Leo' }, hard: { name: 'Inez & Dani' }, met: 3, beaten: 3 });
    expect(rivalExtremes(base)).toEqual({ met: 0, beaten: 0 });
  });
  it('shows an untouched athlete without growth', () => {
    const html = renderToStaticMarkup(<CareerNumbers state={state} ru t={(_, r) => r} />);
    expect(html).toContain('60%'); expect(html).toContain('Выиграно сетов: 12 из 20'); expect(html).not.toContain('data-dir="up"');
  });
});
