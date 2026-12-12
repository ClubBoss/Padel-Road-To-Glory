// Usage: node scripts/wave2-balance-summary.mjs wave2-balance.json
import { readFileSync } from 'node:fs';

const report = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const percent = n => n === null ? '—' : (100 * n).toFixed(1) + '%';
const dec = n => Number.isFinite(n) ? n.toFixed(1) : '—';
const avg = samples => samples.reduce((total, n) => total + n, 0) / samples.length;
const median = samples => {
  const sorted = [...samples].sort((a, b) => a - b);
  const i = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2;
};
const line = values => console.log('| ' + values.join(' | ') + ' |');
const rates = result => [result.pointRate, result.gameRate, result.setRate].map(percent).join(' / ');
const modeScores = result => Object.entries(result.scores).sort((a, b) => b[1] - a[1]).slice(0, 3)
  .map(([score, count]) => score + ' × ' + count).join(', ');

console.log('### Matched sporting cells\n');
line(['Fixture', 'Rival', 'Pair gap', 'Discovery sets C / L', 'Holdout point / game / set C', 'Holdout point / game / set L',
  'Assist point / game / set', 'Holdout pairs', 'Discordant C / L', 'Most common scores C', 'Most common scores L']);
line(Array(11).fill('---'));
for (const [index, { cell, gap, canonical, live, assisted, canonicalOnly, liveOnly }] of report.holdout.entries()) {
  const discovery = report.discovery[index];
  line([cell.id, report.traces.find(trace => trace.id === cell.id)?.setup.rivalName ?? '—', dec(gap), percent(discovery.canonical.setRate) + ' / ' + percent(discovery.live.setRate),
    rates(canonical), rates(live), assisted ? rates(assisted) : '—', canonical.n, canonicalOnly + ' / ' + liveOnly, modeScores(canonical), modeScores(live)]);
}
console.log('');
const base = report.holdout.filter(c => /^s\d-/.test(c.cell.id) && c.cell.id !== 's4-top-gear');
for (const [id, cells] of [['All 12 baseline rival fixtures', base], ['Eight ordinary baseline rivals', base.filter(c => c.cell.rival !== 'champion')],
  ['Four baseline title opponents', base.filter(c => c.cell.rival === 'champion')]]) {
  const total = (key, field) => cells.reduce((count, c) => count + c[key][field], 0);
  const combine = key => [total(key, 'pointsFor') / (total(key, 'pointsFor') + total(key, 'pointsAgainst')),
    total(key, 'gamesFor') / (total(key, 'gamesFor') + total(key, 'gamesAgainst')), total(key, 'wins') / total(key, 'n')];
  const measures = ['cashPerSet', 'xpPerSet', 'earnedPerSet', 'ppPerSet', 'eligibilityRate'];
  const reward = key => measures.map(field => avg(cells.map(c => c[key][field])).toFixed(2)).join(' / ');
  console.log(id + '. C ' + combine('canonical').map(percent).join(' / ') + ', L ' + combine('live').map(percent).join(' / ')
    + '. Cash cents / XP / earned cases / PP / eligibility per set C ' + reward('canonical') + ', L ' + reward('live') + '.');
}
const traceSeconds = report.traces.map(({ live }) => live.record.attempts.reduce((total, attempt) => total + attempt.ticks, 0) / 60);
console.log('One trace per completed fixture: ' + traceSeconds.length + ' live samples. Median ' + dec(median(traceSeconds) / 60)
  + ' minutes of kernel time at 1×, range ' + dec(Math.min(...traceSeconds) / 60) + '–' + dec(Math.max(...traceSeconds) / 60)
  + '. Match presentation delays and clock, input and device overhead are outside that tally.');
console.log('\n### Progression milestones\n');
for (const profile of ['ordinary', 'low-engagement']) {
  const rows = report.progression.filter(row => row.profile === profile);
  console.log('**' + profile + '**\n');
  line(['Milestone', 'Canonical reached (median sets)', 'Live reached (median sets)']);
  line(['---', '---', '---']);
  const reached = (metric, engine) => {
    const cohort = rows.filter(row => row.engine === engine);
    const observed = cohort.flatMap(row => row.milestones[metric] ?? []);
    return observed.length + '/' + cohort.length + (observed.length ? ' (' + median(observed) + ')' : '');
  };
  for (const metric of ['firstWin', 'qualification', 'title1', 'title2', 'title3', 'title4', 'earnedCase', 'sportCase', 'threeOwned', 'sixEquipped', 'tier2Owned']) {
    line([metric, reached(metric, 'canonical'), reached(metric, 'live')]);
  }
  console.log('');
  line(['Sets', 'Mode', 'Runs', 'Stage', 'Wins', 'Cash cents', 'XP', 'Eligible sets', 'PP spent', 'Earned / purchased cases', 'Unique items']);
  line(Array(11).fill('---'));
  for (const sets of [12, 24, 48]) {
    for (const engine of ['canonical', 'live']) {
      const checkpoints = rows.filter(row => row.engine === engine).flatMap(row => row.checkpoints.find(c => c.sets === sets) ?? []);
      const mean = key => dec(avg(checkpoints.map(c => c[key])));
      line([sets, engine, checkpoints.length, ...['stage', 'wins', 'matchCash', 'matchXp', 'eligibleSets', 'ppSpent'].map(mean),
        mean('earnedCases') + ' / ' + mean('sportCases'), mean('uniqueOwned')]);
    }
  }
  console.log('');
}
