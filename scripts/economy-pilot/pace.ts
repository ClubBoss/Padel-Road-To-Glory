/**
 * Does a long career run out of things to earn? Whole careers by simulated sets, read after every set.
 *
 *   npm run -s career:pace -- [--careers=3] [--sets=600] [--habit=returning|active] [--life=off] [--season=12]
 *
 * One line per hundred sets: home, Cash purchases, cases, new items, and the longest run of sets with none of the three.
 * Sponsor contracts and things for the home are taken as well unless --life=off, which shows the career without them.
 * --profile=v7 explicitly selects fresh ordinary V7 Live, with real calendar days (default 8 sets/day).
 * --pace-policy=investor|cash-saver compares named deterministic action policies; --out=<directory> saves per-set traces.
 * Legacy defaults and their historical benchmark clock stay unchanged.
 * --season is the number of sets a day for the daily cases of a new career; --season=0 plays a career from before them.
 * It shows dead stretches only. Whether the rewards are wanted, and what they do for return visits, is for people.
 */
import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { playCareer } from './playable';
import { BASE_SEED } from './trace';

const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const sets = Number(arg('sets', '600')), habit = arg('habit', 'returning') as 'returning' | 'active';

const v7=arg('profile','legacy')==='v7', pacePolicy=arg('pace-policy','investor');
const fromSeed=Number(arg('from','0')),countCareers=Number(arg('careers','3')),season=Number(arg('season',v7?'8':'12')),out=arg('out','');
if(v7){
  assert(['investor','cash-saver'].includes(pacePolicy),'Expected investor or cash-saver');
  assert([sets,countCareers,season].every(n=>Number.isSafeInteger(n)&&n>0)&&Number.isSafeInteger(fromSeed),'Invalid V7 sample sizes');
  assert(habit==='returning','V7 pace uses the declared returning daily calendar');
  assert(arg('court','on')==='on','V7 must use real Live court settlements');
  if(out)mkdirSync(out,{recursive:true});
}
async function main() {
  for (let i = 0; i < countCareers; i++) {
    const every = Array.from({ length: sets }, (_, k) => k + 1);
    const seed=BASE_SEED+i+fromSeed, investor=pacePolicy==='investor';
    const rows = await playCareer(seed, habit, 'rpg3', sets, 'mixed', undefined, every, v7&&!investor?0:.9, 'collector', undefined, false, 2, true, false,
      v7?{v7:true,main:true,living:{},reputation:true,projects:investor,clips:investor,world:true,unified:true,life:investor,court:true,crown:true,road:true,tours:true,list:true,season}
        :{ reputation: true, projects: true, clips: true, world: true, unified: true, life: arg('life', 'on') !== 'off', court: arg('court', 'off') !== 'off', ...(season ? { season } : {}) });
    if(v7){
      const last=rows.at(-1)!;assert(last.v7?.pool===7&&last.v7.taskPPEnrolled&&last.sets===sets);
      const counts=new Map<string,number>();for(const row of rows){assert(row.v7);const rival=row.v7.rival!;counts.set(rival,(counts.get(rival)??0)+1);}
      const summary={profile:'fresh-ordinary-v7',pacePolicy,seed,sets,habit,season,calendar:'seed date + 1 day per group; real settlement timestamps, no separate case clock',gearPolicy:'maximize raw four-axis item budget (not 3-axis readiness)',court:'Live Auto',share:investor ? .9 : 0,tactics:'mixed',wins:last.wins,losses:sets-last.wins,crownSet:rows.find(r=>r.clubs===4)?.sets??null,distinctPairs:counts.size,topPairs:[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5),steps:last.v7.steps,points:last.v7.points};
      if(out)writeFileSync(join(out,pacePolicy+'-'+seed+'.json'),JSON.stringify({summary,rows},null,2));
      console.log(JSON.stringify(summary));
      continue;
    }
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
