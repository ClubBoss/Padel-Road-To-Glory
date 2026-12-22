/** Conservative challenger evidence: the same actual reducer careers as playable.ts, for the ordinary profile,
 * the Premium Economy pilot and the challenger, to 600 sets (checkpoints 30/100/300/600).
 * Run: node --import tsx scripts/economy-pilot/challenger.ts [out.json] */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playCareer, type Profile } from './playable';
import { BASE_SEED, type Habit } from './trace';

export const CHALLENGER_CHECKPOINTS = [30, 100, 300, 600] as const;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]!; };

export async function compareChallenger(horizon = 600, seeds = 3) {
  const rows: Awaited<ReturnType<typeof playCareer>> = [];
  for (const seed of Array.from({ length: seeds }, (_, i) => BASE_SEED + i))
    for (const habit of ['active', 'returning'] as Habit[])
      for (const profile of [false, true, 'challenger'] as Profile[])
        rows.push(...(await playCareer(seed, habit, profile, horizon, 'mixed')).filter(r => (CHALLENGER_CHECKPOINTS as readonly number[]).includes(r.sets)));
  const name = (p: unknown) => p === 'challenger' ? 'challenger' : p ? 'pilot' : 'baseline';
  const summary = CHALLENGER_CHECKPOINTS.filter(n => n <= horizon).flatMap(sets => (['active', 'returning'] as Habit[]).map(habit => {
    const pick = (p: string) => rows.filter(r => r.sets === sets && r.habit === habit && name(r.pilot) === p);
    const m = (p: string, f: (r: (typeof rows)[number]) => number) => median(pick(p).map(f));
    const of = (f: (r: (typeof rows)[number]) => number) => ({ baseline: m('baseline', f), pilot: m('pilot', f), challenger: m('challenger', f) });
    return { sets, habit,
      home: of(r => r.home), cashDollars: of(r => Math.round(r.cash / 100)), spentDollars: of(r => Math.round(r.spentCents / 100)),
      sponsorCentsH: of(r => r.sponsor), bonusEffort: of(r => r.bonusEffortTotal),
      axesSum: of(r => r.axes.power + r.axes.agility + r.axes.control), wins: of(r => r.wins),
      earnedPP: of(r => r.late + r.elitePP), level: of(r => r.level) };
  }));
  return { method: '3 seeds × active/returning × baseline/pilot/challenger actual reducer careers (playable.ts policy) to ' + horizon + ' sets; medians at 30/100/300/600; every checkpoint reloads and is refused by the other two profiles.', summary, rows };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = await compareChallenger();
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out.summary, null, 1));
}
