import { expect, it, vi } from 'vitest';
import { CandidateCareer } from './candidateCareer';
import { MemoryAuthority } from './authority';
import { incExtension } from '../incrementalV02/extension';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { canPlayChampion, CLUB_RATING, inviteDeltaTrial, type DeltaState } from '../w19/deltaEngine';
import { DAILY_WINS, dailyWinsLeft, dayOfClock, grantDailyCase, validArchive } from '../bplus/archive';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { CANDIDATE_SLOT, encodeCandidate } from './candidateSave';
import { titleProgress } from '../waveX2/waveX2Model';

const NOW = Date.UTC(2026, 11, 30, 10), DAY = 86_400_000;
const opts = { integratedRpgV1: true, integratedDepthPilot: true, staminaCareer: true, crownMastery: true, equipmentMastery: true,
  outfitStyles: true, outfitPacing: true, techniqueMastery: true, athleteDevelopment: 3, clubRevisit: true, economyPilot: true, incremental3: true,
  a633Career: 2, premiumJourney: 3, controlJourney: true, visionLongTerm: 7, rankedRosterPolicy: 2, partnerGrowthV1: 1, upgradeTarget: 2, regionalRotationV1: 1,
  unifiedPremiumTestV1: 1, racketRolesV1: 1, rarityOverlapV1: 1, worldDrawV1: 1, manualServiceCareer: 6, club4ChangeoverV1: 1, unifiedCareerWorldV1: 1 } as const;
const make = (db: MemoryAuthority, season: boolean) => new CandidateCareer(db, true, true, incExtension('phase2-200', 2, 'rpg3', true, true, true), true, false, { ...opts, ...(season ? { clubSeasonV1: 1 as const } : {}) });

it('plays a new career from the first set to the club title: rating, cases of the day, reload, one payment', async () => {
  const db = new MemoryAuthority(), game = make(db, true), fresh = await game.open(NOW);
  expect(fresh.save.delta.clubRatingV1).toEqual({ points: 0, open: false, pairs: 3 });
  expect(fresh.save.delta.archive?.dailyWinsV1).toEqual({ day: 0, used: 0 });
  expect(await game.write(fresh, { type: 'develop', change: (s: DeltaState) => ({ ...s, clubRatingV1: { points: 8, open: true, pairs: 3 } }) })).toBe('rejected');
  expect(await game.write(fresh, { type: 'develop', change: (s: DeltaState) => ({ ...s, archive: { ...s.archive!, dailyWinsV1: { day: 9, used: 1 } } }) })).toBe('rejected');
  let points = 0, open = false, wins = 0, titled = false;
  for (let i = 0; i < 40 && !titled; i++) {
    const before = await game.open(), champion = canPlayChampion(before.save.delta);
    expect(champion).toBe(open);
    if (!open) expect(titleProgress(before.save.delta).needed - titleProgress(before.save.delta).wins).toBe(Math.ceil((8 - points) / 6));
    expect(await game.write(before, { type: 'prepare', args: [champion, 'balanced'] })).toBe('applied');
    const prep = await game.open(), rec = new LiveMatchRecorder(preparedLiveSetup(prep.save.delta, prep.save.rpg)!, CONVERGENCE_SCALE);
    while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); }
    const record = rec.build(), won = record.outcome.winner === 'near', at = NOW + i * 60_000;
    expect(await game.write(prep, { type: 'checkpoint', checkpoint: rec.checkpoint(), finished: record })).toBe('applied');
    expect(await game.settle(record, prep.save.reservation!, at)).toMatchObject({ status: 'applied' });
    const after = (await make(db, true).open()).save.delta;
    wins += Number(won);
    expect(after.archive!.dailyWinsV1).toEqual(wins ? { day: dayOfClock(at), used: Math.min(DAILY_WINS, wins) } : { day: 0, used: 0 });
    expect(after.archive!.cases.some(c => c.seq === i + 1)).toBe(won);
    expect(await game.settle(record, prep.save.reservation!, at + DAY)).toMatchObject({ status: 'duplicate' });
    expect((await make(db, true).open()).save.delta).toEqual(after);
    if (champion && won) { expect(after.clubRatingV1).toEqual({ points: 0, open: false, pairs: 3 }); expect(after.cleared).toBe(1); titled = true; continue; }
    points = Math.max(0, Math.min(CLUB_RATING.open, points + (won ? CLUB_RATING.win : -CLUB_RATING.loss))); open ||= points === CLUB_RATING.open;
    expect(after.clubRatingV1).toEqual({ points, open, pairs: 3 });
  }
  expect(titled).toBe(true);
}, 120_000);

it('leaves an earlier career on its own rules and keeps the two kinds of save apart', async () => {
  const olderDb = new MemoryAuthority(), older = await make(olderDb, false).open(NOW), newer = await make(new MemoryAuthority(), true).open(NOW);
  // The game of today opens a career that began before: nothing is added to it.
  const now = await make(olderDb, true).open(NOW + DAY);
  expect(now.row).toEqual(older.row);
  expect(now.save.delta.clubRatingV1).toBeUndefined();
  expect(dailyWinsLeft(now.save.delta, NOW)).toBeUndefined();
  expect(titleProgress(now.save.delta)).toEqual({ wins: 0, needed: 2, ready: false });
  expect(make(new MemoryAuthority(), false).readForeign(newer.row.payload)).toBeNull();
});

it('gives one common case a win, five a day, nothing for a loss or a clock moved back', async () => {
  const start = (await make(new MemoryAuthority(), true).open(NOW)).save.delta;
  const play = (s: DeltaState, won: boolean, day: number) => {
    const p = s.archive!, h = p.economyPilotHistory!;
    return grantDailyCase(s, { ...s, matchSeq: s.matchSeq + 1, wins: s.wins + Number(won), archive: { ...p, economyPilotHistory: { ...h, wins: h.wins + Number(won) } } }, day);
  };
  let s = start;
  for (let i = 0; i < 7; i++) s = play(s, true, 100);
  expect(s.archive!.cases).toHaveLength(DAILY_WINS);
  expect(play(s, false, 101).archive!.cases).toHaveLength(DAILY_WINS);
  expect(play(s, true, 99).archive!.dailyWinsV1).toEqual({ day: 100, used: 5 });
  expect(play(s, true, 101).archive!.dailyWinsV1).toEqual({ day: 101, used: 1 });
  let grades = 0, pp = 0; s = start;
  for (let i = 0; i < 2000; i++) s = play(s, true, 1 + Math.floor(i / 5));
  for (const c of s.archive!.cases) { expect(c.cashCents).toBe(0); expect(c.draws).toHaveLength(1); grades += Number(c.draws[0]!.id.includes(':rare')); pp += Number(c.ppHalf > 0); expect(c.draws[0]!.id).toMatch(/:(common|rare)/); }
  expect(s.archive!.cases).toHaveLength(2000);
  expect(grades / 2000).toBeGreaterThan(.03); expect(grades / 2000).toBeLessThan(.07);
  expect(pp / 2000).toBeGreaterThan(.17); expect(pp / 2000).toBeLessThan(.23);
  expect(validArchive({ ...start, archive: { ...start.archive!, dailyWinsV1: { day: 5, used: 6 } } })).toBe(false);
});

it('pays the case of the day for a Quick win after the Crown, with a partner on trial', async () => {
  const guest = (s: DeltaState) => Object.keys(PARTNERS_CATALOG).find(id => inviteDeltaTrial(s, id) !== s);
  let crowned: string | undefined;
  await playCareer(BASE_SEED, 'returning', 'rpg3', 260, 'mixed', save => {
    if (!crowned && save.delta.cleared === 4 && !save.delta.draft && !save.delta.tour?.active && guest(save.delta)) crowned = encodeCandidate(save);
  }, Array.from({ length: 260 }, (_, i) => i + 1), .9, 'collector', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: true, unified: true, life: true, season: 12 });
  expect(crowned).toBeDefined();
  const db = new MemoryAuthority(); await db.adopt(CANDIDATE_SLOT, crowned!);
  const game = make(db, true), day = (await game.open(NOW)).save.delta.archive!.dailyWinsV1!.day + 1;
  const at = day * DAY + 12 * 3600_000, clock = vi.spyOn(Date, 'now').mockReturnValue(at);
  let paid = false;
  for (let i = 0; i < 20 && !paid; i++) {
    const before = (await game.open()).save.delta;
    expect(await game.write(await game.open(), { type: 'develop', change: s => inviteDeltaTrial(s, guest(s)!) })).toBe('applied');
    expect(await game.write(await game.open(), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    expect(await game.write(await game.open(), { type: 'canonical' })).toBe('applied');
    const after = (await make(db, true).open()).save.delta;
    paid = after.wins > before.wins;
    expect(after.archive!.dailyWinsV1).toEqual(paid ? { day: dayOfClock(at), used: 1 } : before.archive!.dailyWinsV1);
    expect(after.archive!.cases.some(c => c.kind === 'daily' && c.seq === after.matchSeq)).toBe(paid);
  }
  clock.mockRestore();
  expect(paid).toBe(true);
}, 120_000);
