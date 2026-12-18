import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { LiveSet } from '../livePractice/liveSet';
import { clubExhibitionRally } from '../livePractice/clubExhibitionRally';
import { canPlayClubExhibition, canUseClubRivalChoices, clubExhibitionEnabled, clubExhibitionSetup } from './clubExhibition';
import type { DeltaState } from '../w19/deltaEngine';

const base = initializeFunctionalWorld(createArchiveCareer(1700000000000, 'sport-stable'));
const withMeeting = (state: DeltaState, rival: string, won = false) =>
  ({ ...state, world: recordCareerWorld(state, rival, false, won), matchSeq: state.matchSeq + 1 });
const advanced = withMeeting({ ...base, cleared: 1, titles: 1 }, 'Mia & Leo');

describe('standalone club exhibition', () => {
  it('requires the opt-in flag and a recorded ordinary, represented pair from a passed non-Arena club', () => {
    expect(clubExhibitionEnabled('')).toBe(false);
    expect(clubExhibitionEnabled('?clubExhibition1=0')).toBe(false);
    expect(clubExhibitionEnabled('?clubExhibition1=1')).toBe(true);
    expect(canPlayClubExhibition(advanced, 0, 'Mia & Leo')).toBe(true);
    expect(canPlayClubExhibition(advanced, 0, 'Nora & Sam')).toBe(false);
    expect(canPlayClubExhibition(withMeeting(advanced, 'Nora & Sam'), 0, 'Nora & Sam')).toBe(true);
    expect(canPlayClubExhibition({ ...advanced, cleared: 0 }, 0, 'Mia & Leo')).toBe(false);
    expect(canPlayClubExhibition(withMeeting(advanced, 'Inez & Dani'), 0, 'Inez & Dani')).toBe(false);
    expect(canPlayClubExhibition(withMeeting({ ...advanced, cleared: 4 }, 'Bruno & Alba'), 3, 'Bruno & Alba')).toBe(false);
    expect(canPlayClubExhibition(withMeeting({ ...advanced, cleared: 3 }, 'Marcos & Elena'), 2, 'Marcos & Elena')).toBe(false); // no native identity
    expect(canPlayClubExhibition({ ...advanced, draft: {} as NonNullable<DeltaState['draft']> }, 0, 'Mia & Leo')).toBe(false);
    expect(canPlayClubExhibition({ ...advanced, tour: { active: {} } as NonNullable<DeltaState['tour']> }, 0, 'Mia & Leo')).toBe(false);
  });

  it('runs a new ordinary short set to a real scored result using the exact remembered rival without touching the career', () => {
    const before = JSON.stringify(advanced);
    const loaded = clubExhibitionSetup(advanced, 0, 'Mia & Leo', 'patient_defense')!;
    expect(loaded.setup).toMatchObject({
      rivalName: 'Mia & Leo', frontierIndex: 0, champion: false, partnerId: 'partner_mateo',
      styles: { near: 'defensive' },
    });
    expect(loaded.setup.athletes[0].permanent).toEqual(advanced.athlete.axes);
    expect(loaded.setup.bo3Leg).toBeUndefined();
    expect(loaded.setup.athletes[2].name).toBe('Mia & Leo');
    const set = new LiveSet();
    let hits = 0;
    for (let i = 0; i < 200 && !set.winner; i++) {
      const point = clubExhibitionRally(loaded, set, i);
      for (let tick = 0; tick < 4000 && !point.result; tick++) point.step(null);
      expect(point.result).toBeDefined();
      set.record(point.result!, point.hits);
      hits += point.hits;
    }
    expect(hits).toBeGreaterThan(set.history.length);
    expect(set.winner).toBeDefined();
    expect(Math.max(set.games.near, set.games.far)).toBeGreaterThanOrEqual(4);
    expect(JSON.stringify(advanced)).toBe(before);
  });
});

it('changes only the near style for two selected plans; the live rally receives the selected style', () => {
  const official = 'balanced' as const;
  const before = JSON.stringify({ state: advanced, official });
  const attacking = clubExhibitionSetup(advanced, 0, 'Mia & Leo', 'net_pressure')!;
  const defending = clubExhibitionSetup(advanced, 0, 'Mia & Leo', 'patient_defense')!;
  expect(attacking.setup.styles.near).toBe('attacking');
  expect(defending.setup.styles.near).toBe('defensive');
  expect(attacking).toEqual({ ...defending, setup: { ...defending.setup, styles: { ...defending.setup.styles, near: 'attacking' } } });
  const nearNet = clubExhibitionRally(attacking, new LiveSet(), 0);
  const deeper = clubExhibitionRally(defending, new LiveSet(), 0);
  expect(nearNet.seed).toBe(deeper.seed);
  expect(nearNet.serve).toEqual(deeper.serve);
  expect(nearNet.styles).toEqual({ ...deeper.styles, near: 'attacking' });
  expect(deeper.styles.near).toBe('defensive');
  expect(JSON.stringify({ state: advanced, official })).toBe(before);
});

it('rehearses either receiving role at the same seed without adding a stat or talent bonus', () => {
  const pinned = JSON.stringify(advanced);
  const left = clubExhibitionSetup(advanced, 0, 'Mia & Leo', 'balanced', 'left')!;
  const right = clubExhibitionSetup(advanced, 0, 'Mia & Leo', 'balanced', 'right')!;
  const realLeft = clubExhibitionRally(left, new LiveSet('far'), 0);
  const realRight = clubExhibitionRally(right, new LiveSet('far'), 0);
  const near = (point: typeof realLeft) => point.athletes.filter(actor => actor.team === 'near')
    .map(actor => [actor.id, actor.lane, actor.x, actor.z]);
  expect(realLeft.seed).toBe(realRight.seed);
  expect(realLeft.serve).toEqual(realRight.serve);
  expect(near(realLeft)).toEqual([['alex', -1, -2.4, 8], ['mateo', 1, 2.4, 2.6]]);
  expect(near(realRight)).toEqual([['alex', 1, 2.4, 2.6], ['mateo', -1, -2.4, 8]]);
  expect(realLeft.builds.alex?.progression).toEqual({ endurance: 0, angle: false });
  expect(right).toEqual({ ...left, setup: { ...left.setup, courtSideV1: 'right' },
    builds: { ...left.builds, alex: { ...left.builds.alex, courtSideV1: 'right' } } });
  expect(clubExhibitionSetup(advanced, 0, 'Mia & Leo', 'balanced')?.setup.courtSideV1).toBeUndefined();
  expect(JSON.stringify(advanced)).toBe(pinned);
});


it('opts into a recognized remembered retriever only, while preserving the same real match inputs', () => {
  const search = '?clubExhibition1=1&clubRivalChoices1=1';
  const earned = withMeeting(advanced, 'Nora & Sam');
  const saved = JSON.stringify(earned);
  expect(canUseClubRivalChoices(earned, 0, 'Nora & Sam', search)).toBe(true);
  expect(canUseClubRivalChoices(advanced, 0, 'Nora & Sam', search)).toBe(false);
  expect(canUseClubRivalChoices(earned, 0, 'Mia & Leo', search)).toBe(false);
  for (const wrong of ['?clubRivalChoices1=1', '?clubExhibition1=1', search+'&clubRivalChoices1=1', search+'&offline=pin']) {
    expect(canUseClubRivalChoices(earned, 0, 'Nora & Sam', wrong)).toBe(false);
  }
  const loaded = clubExhibitionSetup(earned, 0, 'Nora & Sam', 'balanced', 'left')!;
  const old = clubExhibitionRally(loaded, new LiveSet(), 0);
  const opted = clubExhibitionRally(loaded, new LiveSet(), 0, true);
  expect(old.clubRivalReply).toBeUndefined();
  expect(opted.clubRivalReply).toBe('lift');
  expect(opted.builds).toEqual(old.builds);
  expect(opted.serve).toEqual(old.serve);
  expect(opted.styles).toEqual(old.styles);
  expect(opted.seed).toBe(old.seed);
  expect(JSON.stringify(earned)).toBe(saved);
});

it('borrows two already-owned equal-budget kits only in an opted-in detached exhibition', () => {
  const equipped = advanced.archive!.equipped;
  const owned = [
    '1:racket:common', '3:shoes:common', '2:overgrip:rare', '4:wristband:common',
    '1:jersey:common', '4:shorts:common', '3:jersey:common', '2:shorts:common',
  ] as const;
  const state = { ...advanced, archive: { ...advanced.archive!, owned: [...owned], equipped } };
  const before = JSON.stringify(state);
  const search = '?clubExhibition1=1&clubGearTrial1=1';
  const hostname = '127.0.0.1';
  const project = (choice: 'reach' | 'placement') => clubExhibitionSetup(state, 0, 'Mia & Leo', 'balanced', undefined, { search, hostname, choice })!;
  expect(clubExhibitionSetup(state, 0, 'Mia & Leo', 'balanced', undefined, { search: '', hostname, choice: 'reach' })).toBeUndefined();
  expect(clubExhibitionSetup(advanced, 0, 'Mia & Leo', 'balanced', undefined, { search, hostname, choice: 'reach' })).toBeUndefined();
  expect(clubExhibitionSetup(state, 3, 'Bruno & Alba', 'balanced', undefined, { search, hostname, choice: 'reach' })).toBeUndefined();
  for (const rejectedHost of ['', 'example.com', 'localhost.example.com']) {
    expect(clubExhibitionSetup(state, 0, 'Mia & Leo', 'balanced', undefined,
      { search, hostname: rejectedHost, choice: 'reach' })).toBeUndefined();
  }
  for (const flag of ['clubGearTrial1', 'clubExhibition1']) {
    expect(clubExhibitionSetup(state, 0, 'Mia & Leo', 'balanced', undefined,
      { search: search + '&' + flag + '=1', hostname, choice: 'reach' })).toBeUndefined();
  }
  expect(clubExhibitionSetup(state, 0, 'Mia & Leo', 'balanced')).toBeDefined();
  const reach = project('reach'), placement = project('placement');
  expect(reach.setup.athletes.slice(1)).toEqual(placement.setup.athletes.slice(1));
  const [a, b] = [reach, placement].map(x => x.setup.athletes[0].effective);
  expect(a.power).toBe(b.power);
  expect(a.agility - b.agility).toBeCloseTo(.12, 2);
  expect(b.control - a.control).toBeCloseTo(.12, 2);
  expect(JSON.stringify(state)).toBe(before);
});
