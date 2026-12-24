/**
 * The common tuning tool for shots and techniques (Career World TEST). Change or add a row in
 * src/experimental/livePractice/shotSkill.ts, run `npm run -s shots:table`, compare with docs/shot-skill-1.md.
 *
 *   npm run -s shots:table -- [--sets=12] [--from=0] [--off] [--levels=1,5,12,25,45,72] [--only=levels|career]
 *
 * Table 1: the hero at equal attribute levels against rivals of the same level; how often each shot is used, stays in play and wins.
 * Table 2: real careers at several set numbers; points and sets won. `--off` measures the law without the difficulty table.
 */
import { newGame, playCareer } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../src/experimental/liveSettlement/candidateSave';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import type { IncSave } from '../src/experimental/incrementalV02/extension';
import { missChance, SHOTS, type ShotId } from '../src/experimental/livePractice/shotSkill';
import { courtLawAxis } from '../src/experimental/livePractice/courtLaw';

const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const sets = Number(arg('sets') ?? 12), from = Number(arg('from') ?? 0), off = process.argv.includes('--off'), only = arg('only');
const levels = (arg('levels') ?? '1,5,12,25,45,72').split(',').map(Number);
type Tally = { used: number; missed: number; won: number };
const law = (s: SportingSetup): SportingSetup => { const { shotSkillV1: _mark, ...rest } = s; return off ? rest : { ...rest, shotSkillV1: 1 }; };

function play(setup: SportingSetup, shots: Map<string, Tally>) {
  const match = new LiveMatchRecorder(setup, CONVERGENCE_SCALE); let points = 0, won = 0, strokes = 0;
  while (!match.finished) {
    const p = match.newPoint(); while (!p.result && match.withinBudget(p)) p.step(null);
    if (!p.result) break;
    points++; won += Number(p.result.winner === 'near');
    for (const e of p.events) {
      if (e.kind === 'stroke') strokes++;
      if (e.kind === 'stroke' && e.actor === 'alex') { const id = e.technique ?? e.action.replace(/_[fb]h$/, ''), t = shots.get(id) ?? { used: 0, missed: 0, won: 0 }; t.used++; shots.set(id, t); }
      if (e.kind === 'point' && e.terminal?.actor === 'alex' && e.terminal.kind !== 'service_fault') {
        const last = [...p.events].reverse().find(x => x.kind === 'stroke'), t = last?.kind === 'stroke' ? shots.get(last.technique ?? last.action.replace(/_[fb]h$/, '')) : undefined;
        if (t) { if (e.terminal.kind === 'winner') t.won++; else t.missed++; }
      }
    }
    match.complete(p);
  }
  return { points, won, strokes, set: Number(match.set.winner === 'near') };
}
const pct = (a: number, b: number) => b ? (100 * a / b).toFixed(0).padStart(3) : '  -';

async function main() {
  const at = [1, 2, 4, 7, 10, 14, 19, 25, 31, 41], saves: { n: number; save: IncSave }[] = [];
  await playCareer(BASE_SEED, 'returning', 'rpg3', 47, 'mixed', (s, n) => { saves.push({ n, save: s }); }, at, .6, 'top', undefined, false, 2, true, false, { reputation: true, projects: true, world: true, unified: true });
  const setups: { n: number; setup: SportingSetup }[] = [];
  for (const { n, save } of saves) {
    if (save.delta.draft || save.delta.tour?.active) continue;
    const a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(save));
    const c = newGame(a, 'rpg3', false, false, 2, true, true, true, true), r = await c.writeSnapshot(await c.open(BASE_SEED), { type: 'prepare', args: [false, 'balanced', undefined, false, undefined] });
    const setup = r.status === 'applied' ? preparedLiveSetup(r.snapshot.save.delta, r.snapshot.save.rpg) : undefined;
    if (setup) setups.push({ n, setup: law(setup) });
  }
  if (only !== 'career') {
    const base = setups.slice(-3), rows = new Map<number, Map<string, Tally>>();
    for (const level of levels) {
      const shots = new Map<string, Tally>(); let points = 0, won = 0, strokes = 0; rows.set(level, shots);
      const axes = { power: level, agility: level, control: level };
      for (const { setup } of base) for (let k = from; k < from + sets; k++) {
        const r = play({ ...setup, seed: `${setup.seed}t${k}`, athletes: setup.athletes.map(x => ({ ...x, effective: axes })) as unknown as SportingSetup['athletes'] }, shots);
        points += r.points; won += r.won; strokes += r.strokes;
      }
      console.log(`LEVEL ${String(level).padStart(2)}  points won ${pct(won, points)}%  shots per point ${(strokes / points).toFixed(1)}`);
    }
    const ids = [...new Set([...rows.values()].flatMap(m => [...m.keys()]))].sort();
    console.log(`\nused% / in play% / wins%   ${levels.map(l => `L${l}`.padEnd(14)).join('')}`);
    for (const id of ids) console.log(id.padEnd(27), levels.map(l => { const m = rows.get(l)!, t = m.get(id), all = [...m.values()].reduce((v, x) => v + x.used, 0); return (t ? `${pct(t.used, all)} ${pct(t.used - t.missed, t.used)} ${pct(t.won, t.used)}` : '  -').padEnd(14); }).join(''));
    console.log(`\nrule: success% comfortable / fully stretched`);
    for (const [id, shot] of Object.entries(SHOTS) as [ShotId, (typeof SHOTS)[ShotId]][]) console.log(id.padEnd(27), levels.map(l => { const v = courtLawAxis(l), b = { power: v, agility: v, control: v }; return `${pct(1 - missChance(shot, b, 0), 1)}/${pct(1 - missChance(shot, b, 1), 1).trim()}`.padEnd(14); }).join(''));
  }
  if (only !== 'levels') for (const { n, setup } of setups) {
    const shots = new Map<string, Tally>(); let points = 0, won = 0, wins = 0, strokes = 0;
    for (let k = from; k < from + sets * 2; k++) { const r = play({ ...setup, seed: `${setup.seed}t${k}` }, shots); points += r.points; won += r.won; wins += r.set; strokes += r.strokes; }
    const e = setup.athletes[0]!.effective; console.log(`SET ${String(n).padStart(3)} ${setup.rivalName.padEnd(18)} P${e.power} A${e.agility} C${e.control}  points ${pct(won, points)}%  sets ${pct(wins, sets * 2)}%  shots/pt ${(strokes / points).toFixed(1)}`);
  }
}
void main();
