/**
 * How points end along a career: rally length, winners and errors, by set of the career. Auto plays both pairs.
 *
 *   node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/early-rallies.ts --capture=<file> [--from=0] [--careers=2] [--to=40]
 *   node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/early-rallies.ts --measure=<file> [--sets=20] [--bands=1-1,2-3,4-10] [--law=on|off]
 *
 * `--capture` plays whole careers on court and keeps every prepared set; `--measure` replays the kept sets with other seeds.
 */
import { appendFileSync, readFileSync } from 'node:fs';
import { playCareer } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';
import { STEP } from '../src/experimental/livePractice/simulation';

const arg = (name: string, fallback = '') => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
type Kept = { career: number; n: number; setup: SportingSetup };

async function capture(file: string) {
  const from = Number(arg('from', '0')), to = Number(arg('to', '40'));
  for (let i = from; i < from + Number(arg('careers', '2')); i++) {
    let wins = 0, crown = 0; const tries: string[] = [];
    let last: { champion: boolean; club: number } | undefined, before = 0;
    await playCareer(BASE_SEED + i, 'returning', 'rpg3', to, 'mixed', (s, n) => {
      const won = s.delta.wins > before; before = s.delta.wins; wins += Number(won); tries.push(`${last!.champion ? 'T' : ''}${last!.club + 1}${won ? '+' : '-'}`); if (!crown && s.delta.cleared === 4) crown = n;
    }, Array.from({ length: to }, (_, k) => k + 1), .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true, court: true, season: 8,
      onSet: (setup, n) => { last = { champion: setup.champion, club: setup.frontierIndex }; if (file !== '-') appendFileSync(file, `${JSON.stringify({ career: i, n, setup } satisfies Kept)}\n`); } });
    console.log(`career ${i}: wins ${wins}/${to}, Crown at ${crown || '-'}: ${tries.join(' ')}`);
  }
}

export type Count = Record<string, number>;
const add = (c: Count, key: string, by = 1) => { c[key] = (c[key] ?? 0) + by; };
export function count(setup: SportingSetup, c: Count): void {
  const r = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!r.finished) {
    const p = r.newPoint();
    while (!p.result && r.withinBudget(p)) p.step(null, null);
    const serves = p.events.filter(e => e.kind === 'serve'), fault = p.result?.reason === 'service_fault';
    add(c, 'ticks', p.tick);
    // A first fault is not a point: the second serve follows.
    if (fault && serves.at(-1)?.attempt === 1) { add(c, 'firstFault'); r.complete(p); continue; }
    add(c, 'points'); add(c, 'hits', p.hits); add(c, 'won', Number(p.result?.winner === 'near'));
    if (p.hits <= 3) add(c, 'short'); if (p.hits >= 9) add(c, 'long');
    if (!p.result) add(c, 'stuck');
    const strokes = p.events.filter(e => e.kind === 'stroke'), end = p.events.find(e => e.kind === 'point'), final = strokes.at(-1);
    for (const e of strokes) if (e.kind === 'stroke') { add(c, 'strokes'); add(c, `s:${e.action}`); add(c, 'stretch', e.stretch); }
    if (end?.kind === 'point' && end.terminal) {
      add(c, end.terminal.kind); add(c, `r:${end.reason}`);
      if (end.terminal.team === 'near') add(c, end.terminal.kind === 'winner' ? 'ourWinner' : 'ourError');
      if (end.terminal.kind.endsWith('error') && final?.kind === 'stroke') { add(c, `e:${final.action}`); if (final.stretch > .5) add(c, 'stretchedError'); if (strokes.length === 2) add(c, 'returnError'); }
      if (end.terminal.kind === 'winner') add(c, `w:${end.terminal.action}`);
    }
    r.complete(p);
  }
  add(c, 'sets'); add(c, 'wins', Number(r.set.winner === 'near'));
}
const pct = (a = 0, b = 1) => `${(100 * a / b).toFixed(0)}%`;
export function row(c: Count): string {
  const e = (c.unforced_error ?? 0) + (c.forced_error ?? 0);
  return `strokes ${(c.hits! / c.points!).toFixed(1)} (<=3 ${pct(c.short, c.points)}, >=9 ${pct(c.long, c.points)}) ${(c.ticks! * STEP / c.points!).toFixed(1)} s | winners ${pct(c.winner, c.points)} errors ${pct(e, c.points)} double ${pct(c.service_fault, c.points)} first faults ${pct(c.firstFault, c.points)} net ${pct(c['r:net'], c.points)} return ${pct(c.returnError, c.points)} | points ${pct(c.won, c.points)} sets ${pct(c.wins, c.sets)} of ${c.sets} | ${(c.points! / c.sets!).toFixed(0)} points ${(c.ticks! * STEP / c.sets! / 60).toFixed(1)} min${c.stuck ? ` STUCK ${c.stuck}` : ''}`;
}
/** `--law=on` or `off` plays the kept sets with or without rally law 1, whatever they were frozen with. */
function under(k: Kept): Kept {
  const law = arg('law'), { rallyLawV1, ...plain } = k.setup;
  return law === 'off' ? { ...k, setup: plain } : law === 'on' ? { ...k, setup: { ...k.setup, rallyLawV1: 1 } } : k;
}
function measure(file: string) {
  const kept = readFileSync(file, 'utf8').trim().split('\n').map(l => under(JSON.parse(l) as Kept)), sets = Number(arg('sets', '20'));
  const bands = arg('bands', '1-1,2-3,4-6,7-10,11-15,16-20,21-30,31-40').split(',').map(b => b.split('-').map(Number) as [number, number]);
  // `--clubs`: by club and kind of set instead of the number of the set, e.g. `--bands=1-0,1-1`: club 1 ordinary, club 1 title. Every pair once a career.
  const clubs = process.argv.includes('--clubs');
  for (const [a, b] of bands) {
    const met = new Set<string>(), c: Count = {}, rows = kept.filter(k => clubs ? k.setup.frontierIndex === a - 1 && k.setup.champion === (b === 1) && !met.has(`${k.career}${k.setup.rivalName}`) && Boolean(met.add(`${k.career}${k.setup.rivalName}`)) : k.n >= a && k.n <= b);
    for (const k of rows) for (let i = 0; i < Math.max(1, Math.round(clubs ? sets : sets / (b - a + 1))); i++) count({ ...k.setup, seed: `${k.setup.seed}r${i}` }, c);
    if (!c.points) continue;
    console.log(clubs ? `club ${a}${b ? ' title' : ''}`.padEnd(12) : `sets ${a}-${b}`.padEnd(12), row(c));
    if (process.argv.includes('--raw')) console.log(JSON.stringify(Object.fromEntries(Object.entries(c).filter(([k]) => /:|Error|our|stretch/.test(k)).sort((x, y) => y[1] - x[1]).map(([k, v]) => [k, Math.round(v * 1000 / c.points!) / 1000]))));
  }
}
if (arg('capture')) void capture(arg('capture'));
if (arg('measure')) measure(arg('measure'));
