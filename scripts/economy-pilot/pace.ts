/**
 * Does a long career run out of things to earn? Whole careers by simulated sets, read after every set.
 *
 *   npm run -s career:pace -- [--careers=3] [--sets=600] [--habit=returning|active] [--life=off] [--season=12]
 *
 * One line per hundred sets: home, Cash purchases, cases, new items, and the longest run of sets with none of the three.
 * Sponsor contracts and things for the home are taken as well unless --life=off, which shows the career without them.
 * --season is the number of sets a day for the daily cases of a new career; --season=0 plays a career from before them.
 * It shows dead stretches only. Whether the rewards are wanted, and what they do for return visits, is for people.
 */
import { playCareer } from './playable';
import { BASE_SEED } from './trace';

const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const sets = Number(arg('sets', '600')), habit = arg('habit', 'returning') as 'returning' | 'active';

async function main() {
  for (let i = 0; i < Number(arg('careers', '3')); i++) {
    const every = Array.from({ length: sets }, (_, k) => k + 1);
    const rows = await playCareer(BASE_SEED + i + Number(arg('from', '0')), habit, 'rpg3', sets, 'mixed', undefined, every, .9, 'collector', undefined, false, 2, true, false,
      { reputation: true, projects: true, clips: true, world: true, unified: true, life: arg('life', 'on') !== 'off', court: arg('court', 'off') !== 'off', ...(Number(arg('season', '12')) ? { season: Number(arg('season', '12')) } : {}) });
    const count = (n: number) => {
      const r = rows[n]!;
      return { bought: Object.values(r.trainerLevels).reduce((a, b) => a + b, 0) + r.home + r.wings, things: r.things, deals: r.deals, kept: r.dealsKept, dealCents: r.dealCents, earned: r.earnedCents, wins: r.wins, cases: r.paidCases, items: r.owned };
    };
    for (let from = 0; from < sets; from += 100) {
      const to = Math.min(sets, from + 100) - 1, a = count(from), b = count(to);
      let dry = 0, longest = 0;
      for (let n = from + 1; n <= to; n++) {
        const was = count(n - 1), now = count(n);
        dry = now.bought + now.cases + now.items + now.things + now.kept > was.bought + was.cases + was.items + was.things + was.kept ? 0 : dry + 1;
        longest = Math.max(longest, dry);
      }
      console.log(`${habit} court=${arg('court','off')} career ${i + Number(arg('from', '0'))} won ${b.wins - a.wins} sets ${from + 1}-${to + 1}: home ${rows[to]!.home}, purchases ${b.bought - a.bought}, cases ${b.cases - a.cases}, new items ${b.items - a.items}, longest empty run ${longest}, things ${b.things - a.things}, contracts kept ${b.kept - a.kept} of ${b.deals - a.deals}, earned $${Math.round((b.earned - a.earned) / 100)} (contracts $${Math.round((b.dealCents - a.dealCents) / 100)}), cash $${Math.round(rows[to]!.cash / 100)}`);
    }
  }
}
void main();
