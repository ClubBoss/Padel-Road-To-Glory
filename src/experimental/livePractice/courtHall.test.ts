import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { computeCourtStageRect } from '../integratedMatch/courtProjection';
import { HALL_URLS, hallArtMayAppear, hallClub, loadHallArt } from './hallArt';
import { courtFirstStage, courtHallEnabled, courtHallStage } from './LivePractice';

const base = (w: number, h: number) => courtFirstStage(w, h, computeCourtStageRect(w, h, 'Cplus'));
it('grows only in height, inside the free portrait space, and leaves wide screens alone', () => {
  for (const [w, h] of [[320, 568], [375, 667], [390, 844], [393, 852], [430, 932]] as const) {
    const old = base(w, h), hall = courtHallStage(h, old);
    expect([hall.x, hall.width]).toEqual([old.x, old.width]);
    expect(hall.height).toBeGreaterThanOrEqual(old.height);
    expect(hall.height).toBeLessThanOrEqual(old.height * 1.2 + 1e-9);
    expect(hall.y + hall.height).toBeLessThanOrEqual(h);
  }
  expect(courtHallStage(844, base(390, 844)).height / base(390, 844).height).toBeCloseTo(1.2, 5);
  expect(courtHallStage(800, base(1280, 800))).toEqual(base(1280, 800));
});
it('is the default view of the Career Reputation TEST only and can be switched off there', () => {
  const test = '?manualServiceCareer1=4&collectionMastery1=2&visualPilot1=1&careerReputation1=1';
  expect(courtHallEnabled(test)).toBe(true);
  expect(courtHallEnabled(test + '&courtHall1=0')).toBe(false);
  expect(courtHallEnabled(test + '&courtHall1=1')).toBe(true);
  expect(courtHallEnabled('?courtHall1=1')).toBe(false);
  expect(courtHallEnabled(test.replace('Career1=4', 'Career1=6') + '&courtHall1=1')).toBe(false);
  expect(courtHallEnabled(test + '&courtHall1=1&courtHall1=0')).toBe(false);
  expect(courtHallEnabled('?manualServiceCareer1=4&collectionMastery1=2&visualPilot1=1')).toBe(false);
  expect(courtHallEnabled('?careerReputation1=1')).toBe(false);
  expect(courtHallEnabled('')).toBe(false);
});

afterEach(() => vi.unstubAllGlobals());
const picture = (w: number, h: number, ok = true) => vi.stubGlobal('Image', class { src = ''; naturalWidth = w; naturalHeight = h; decode() { return ok ? Promise.resolve() : Promise.reject(new Error('broken')); } });
it('gives every later club its own hall and keeps the brick hall as the first club and the fallback', async () => {
  expect(HALL_URLS[0]).toBeUndefined(); expect(new Set(HALL_URLS.slice(1)).size).toBe(3);
  expect(hallClub({ frontierIndex: 2 }, { frontierIndex: 3 } as never)).toBe(2);
  expect(hallClub(undefined, { frontierIndex: 3, clubRevisitV1: { club: 1 } } as never)).toBe(1);
  expect(hallClub(undefined, { frontierIndex: 3 } as never)).toBe(3);
  expect(hallClub(undefined, undefined)).toBe(0);
  picture(896, 1200); expect(await loadHallArt(0)).toBeUndefined(); expect(await loadHallArt(2)).toMatchObject({ src: HALL_URLS[2] });
  picture(800, 600); expect(await loadHallArt(1)).toBeUndefined();
  picture(896, 1200, false); expect(await loadHallArt(3)).toBeUndefined();
});
it('ships each hall at the calibrated court size', () => {
  for (const name of ['clay', 'coast', 'arena']) {
    const b = readFileSync(`src/assets/integrated-match/court-halls/${name}.webp`);
    expect(b.toString('latin1', 12, 16)).toBe('VP8 ');
    expect([b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]).toEqual([896, 1200]);
    expect(b.length).toBeLessThan(270_000);
  }
});

it('admits late art at a ready serve, without swapping the playing surface in flight', () => {
  expect(hallArtMayAppear('ready', true)).toBe(true);
  expect(hallArtMayAppear('paused', true)).toBe(true);
  for (const phase of ['loading', 'live', 'paused', 'ended', 'error']) {
    expect(hallArtMayAppear(phase, false)).toBe(false);
  }
  expect(hallArtMayAppear('live', true)).toBe(false);
});
