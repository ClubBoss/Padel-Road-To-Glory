/**
 * How many sets of a long career bring nothing new: npm run -s career:news -- [first career] [careers] [sets]
 * Every set is played on court by Auto and whoever calls is always answered. The bot never takes a lesson and never changes
 * partner, so a person meets more than it does. With `--road` it enters the cups and the World League as soon as they open and plays tours
 * in between, and a pair that has come is played before the next event; without it, tours only. `--keep=<folder>` goes on from the careers that career-road saved at the Crown.
 * New is: a chapter, a deed, an award, a star, an item, a home step, a scene of a person, a kept contract or a thing for the home;
 * a pair met for the first time, a return with another game, the Crown lost or won back, an episode of an old rival,
 * a pair of the list beaten, more games taken off a pair of the list than ever before (first round). A plain defence against a known pair and a lost rematch are not new.
 * `--no-list` plays the two regulars between calls, as before the list; `--no-tours` never starts an optional Arena tour; `--season` starts a career with daily cases.
 */
import { playFeats } from '../src/experimental/careerWorld/feats';
import { rivalBook, starTally } from '../src/experimental/careerWorld/rivalStars';
import { peopleOf, storyCount } from '../src/experimental/careerWorld/storyline';
import { pairList } from '../src/experimental/careerWorld/ladder';
import { readFileSync, writeFileSync } from 'node:fs';
import { divisionWins } from '../src/experimental/longTerm/rankedWorld';
import type { IncSave } from '../src/experimental/incrementalV02/extension';
import { playCareer } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';

const [from = 0, careers = 1, sets = 300] = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
const road = process.argv.includes('--road'), keep = process.argv.find(a => a.startsWith('--keep='))?.slice(7);
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
function counts(s: IncSave) {
  const inc = s.inc!, world = inc.world!;
  return {
    chapter: storyCount(s.delta), deed: inc.career?.log.length ?? 0, award: playFeats(s.delta, world).filter(f => f.have >= f.need).length,
    star: starTally(rivalBook(s.delta, world)).have, item: s.delta.archive?.owned.length ?? 0, home: inc.tier + (inc.legacyWings ?? 0) + (inc.career?.projects ?? 0),
    scene: sum(peopleOf(s.delta, world).map(p => p.open)), contract: sum(Object.values(world.deals?.kept ?? {})), thing: world.things?.own.length ?? 0, title: world.titles.length,
    list: pairList(s.delta, world)?.total ?? 0, games: pairList(s.delta, world)?.games ?? 0, evening: sum(Object.values(world.guests ?? {}).map(g => g[0])),
    // The first set in every event of the road, each new round reached there, and a set won on the way through a division.
    round: sum((['open', 'regional', 'national', 'world'] as const).map(tier => Math.max(0, ...(s.rankedCupV1 ? [...s.rankedCupV1.completed, ...(s.rankedCupV1.active ? [s.rankedCupV1.active] : [])] : []).filter(e => (e.tier ?? 'open') === tier).map(e => e.legs.length)))),
    division: sum(([3, 2, 1] as const).map(div => divisionWins(s.rankedWorldV1, div))),
  };
}
function tally(list: readonly string[]) {
  const seen = new Map<string, number>();
  for (const k of list) seen.set(k, (seen.get(k) ?? 0) + 1);
  return [...seen].map(([k, n]) => `${k} ${n}`).join(', ');
}
type Row = { seq: number; won: boolean; kind: string; news: string[] };
async function career(i: number) {
  const rows: Row[] = [], earned: number[] = [];
  let last: IncSave | undefined;
  const dump: unknown[] = [], dumpTo = process.argv.find(a => a.startsWith('--dump='))?.slice(7);
  const kept = keep ? JSON.parse(readFileSync(`${keep}/${i}.json`, 'utf8')) as { payload: string } : undefined;
  const note = (s: IncSave, n: number) => {
    const now = counts(s), old = last && counts(last), keys = Object.keys(now) as (keyof typeof now)[];
    const news: string[] = old ? keys.filter(k => now[k] > old[k]) : ['start'];
    const crown = s.inc!.world!.crown, was = last?.inc!.world!.crown, called = Boolean(crown && crown.n > (was?.n ?? 0));
    if (called) {
      const [id, row] = Object.entries(crown!.met).find(([, m]) => m[2] === crown!.n - 1)!, before = was?.met[id];
      if (!before) news.push('new pair'); else if (before[3] !== row[3]) news.push('new game');
      if (Boolean(crown!.holder) !== Boolean(was?.holder)) news.push('crown');
    }
    rows.push({ seq: n, won: s.delta.wins > (last?.delta.wins ?? 0), kind: called ? 'call' : counts(s).list > (old?.list ?? 0) ? 'list' : last?.delta.tour?.active ? 'tour' : 'plain', news });
    earned.push(s.delta.athlete.economy.lifetimeEarnedCents);
    if (dumpTo) {
      // The hook runs after the set is prepared, so the names are there.
      const d = s.delta;
      dump.push({ ...rows.at(-1), rival: names[n], now, cash: Math.round(d.athlete.economy.cashCents / 100), earned: Math.round(d.athlete.economy.lifetimeEarnedCents / 100),
        cups: s.inc!.world!.titles.filter(t => /^(cup|league)-/.test(t[0])).length, medals: d.arenaMedals?.length ?? 0, tour: d.tour?.active ? d.tour.active.format : undefined, completed: d.tour?.completed, defended: s.inc!.world!.crown?.n, pp: d.archive!.ppHalf / 2, owned: d.archive!.owned.length });
      writeFileSync(`${dumpTo}-${i}.json`, JSON.stringify(dump));
    }
    last = s;
  };
  const names: Record<number, string> = {};
  await playCareer(BASE_SEED + i, 'returning', 'rpg3', sets, 'mixed', note, Array.from({ length: sets }, (_, k) => k + 1), .9, 'collector', undefined, false, 2, true, false,
    { onSet: (setup, n) => { names[n] = setup.athletes.slice(2).map(a => (a as { name?: string; id?: string }).name ?? (a as { id?: string }).id).join(' & '); }, reputation: true, projects: true, clips: true, world: true, unified: true, life: true, court: true, crown: true, road, tours: road && !process.argv.includes('--no-tours'), callsFirst: road, start: kept?.payload, list: !process.argv.includes('--no-list'), ...(process.argv.includes('--season') ? { season: 12 } : {}) });
  for (let a = 0; a < sets; a += 100) {
    const part = rows.filter(r => r.seq > a && r.seq <= a + 100); if (part.length < 2) continue;
    const empty = part.filter(r => !r.news.length), cash = Math.round((earned[rows.indexOf(part.at(-1)!)]! - (earned[rows.indexOf(part[0]!) - 1] ?? earned[0]!)) / 100);
    console.log(`career ${i} sets ${part[0]!.seq}-${part.at(-1)!.seq}: empty ${empty.length} (${tally(empty.map(r => r.kind))}) | sets ${tally(part.map(r => r.kind))} | won ${part.filter(r => r.won).length} | Cash $${cash} | ${tally(part.flatMap(r => r.news))}`);
  }
  let run = 0, longest = 0;
  for (const r of rows.filter(r => r.seq > 60)) { run = r.news.length ? 0 : run + 1; longest = Math.max(longest, run); }
  console.log(`career ${i} longest empty run after set 60: ${longest}`);
  if (last) console.log(`career ${i} titles: ${last.inc!.world!.titles.filter(t => /^(cup|league)-/.test(t[0])).map(t => `${t[0]} at ${t[1]}`).join(', ')}`);
}
async function main() { for (let i = from; i < from + careers; i++) await career(i); }
void main();
