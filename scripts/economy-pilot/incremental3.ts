/** RPG & Incremental 3.0 TEST evidence: the conservative challenger against the 3.0 candidate (Peak Mastery)
 * on the same actual reducer careers as playable.ts, to 1000 sets (checkpoints 30/100/300/600/1000).
 * Run: node --import tsx scripts/economy-pilot/incremental3.ts [out.json] */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playCareer, type Profile } from './playable';
import { BASE_SEED, type Habit } from './trace';

export const INCREMENTAL3_CHECKPOINTS = [30, 100, 300, 600, 1000] as const;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]!; };

export async function compareIncremental3(horizon = 1000, seeds = 3) {
  const rows: (Awaited<ReturnType<typeof playCareer>>[number] & { share?: number })[] = [];
  for (const seed of Array.from({ length: seeds }, (_, i) => BASE_SEED + i))
    for (const habit of ['active', 'returning'] as Habit[])
      for (const [profile, share] of [['challenger', .6], ['rpg3', .6], ['rpg3', 1]] as const)
        rows.push(...(await playCareer(seed, habit, profile as Profile, horizon, 'mixed', undefined, [600], share))
          .filter(r => (INCREMENTAL3_CHECKPOINTS as readonly number[]).includes(r.sets)).map(r => ({ ...r, share })));
  const summary = INCREMENTAL3_CHECKPOINTS.filter(n => n <= horizon).flatMap(sets => (['active', 'returning'] as Habit[]).map(habit => {
    const pick = (p: Profile, share = .6) => rows.filter(r => r.sets === sets && r.habit === habit && r.pilot === p && (r as { share?: number }).share === share);
    const of = (f: (r: (typeof rows)[number]) => number) => ({ challenger: median(pick('challenger').map(f)), rpg3: median(pick('rpg3').map(f)), rpg3Funded: median(pick('rpg3', 1).map(f)) });
    return { sets, habit, home: of(r => r.home), cashDollars: of(r => Math.round(r.cash / 100)), spentDollars: of(r => Math.round(r.spentCents / 100)),
      drills: of(r => r.drills), trainerEffort: of(r => r.bonusEffortTotal), axesSum: of(r => r.axes.power + r.axes.agility + r.axes.control),
      sponsorCentsH: of(r => r.sponsor), earnedPP: of(r => r.late + r.elitePP),
      wings: of(r => r.wings),
      owned: of(r => r.owned), legendaries: of(r => r.legendaries), mergeIIPlus: of(r => r.mergeIIPlus),
      peakTiers: of(r => (r.peak ?? []).reduce((n: number, x: number) => n + x, 0)),
      peakBest: of(r => Math.max(0, ...(r.peak ?? []))) };
  }));
  return { method: '3 seeds × active/returning × challenger, 3.0 and 3.0 with even funding of all Cash, on actual reducer careers (playable.ts policy: a short drill every 6 sets, lowest trainer first; 60% of Cash, or 100% for rpg3Funded) to ' + horizon + ' sets; medians; every checkpoint reloads and every other profile refuses it.', summary, rows };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = await compareIncremental3();
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out.summary));
}
