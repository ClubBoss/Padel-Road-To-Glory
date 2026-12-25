/**
 * What is really felt on court late in a career: how strong each kind of rival is, and what a build, a technique, a partner and the kit change.
 * Whole careers from the economy pilot, then real sets by Auto from the prepared setup.
 *
 *   npm run -s match:depth -- --late [--sets=20]          every kind of late set at several points of a career: ratings and sets won
 */
import { playCareer, newGame } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../src/experimental/liveSettlement/candidateSave';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';
import type { IncSave } from '../src/experimental/incrementalV02/extension';
import type { CandidateAction } from '../src/experimental/liveSettlement/candidateCareer';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import { courtLawBuilds, PLAN_EDGE_SKILL } from '../src/experimental/livePractice/courtLaw';
import { TOUR_GAP } from '../src/experimental/livePractice/depthLaw';
import { ratingOf, strengthOfCourt } from '../src/experimental/livePractice/playerFormula';

const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const SETS = Number(arg('sets', '20')), FROM = Number(arg('from', '0')), CAREERS = Number(arg('careers', '2'));

const ONLY = arg('only', '') ? arg('only', '').split(',') : undefined;

export async function careerAt(seed: number, marks: readonly number[]) {
  const saves: IncSave[] = [];
  await playCareer(seed, 'returning', 'rpg3', Math.max(...marks), 'mixed', s => { if (marks.includes(s.delta.matchSeq)) saves.push(s); }, marks, .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true });
  return saves;
}
export async function setupOf(save: IncSave, action: unknown): Promise<SportingSetup | string> {
  const a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(save));
  const c = newGame(a, 'rpg3', false, false, 2, true, true, true, true), r = await c.writeSnapshot(await c.open(save.delta.athlete.createdAtMs), action as CandidateAction);
  if (r.status !== 'applied') return r.status;
  return preparedLiveSetup(r.snapshot.save.delta, r.snapshot.save.rpg) ?? 'none';
}
export function ratingsOf(setup: SportingSetup) {
  const { alex, mateo, mia } = courtLawBuilds(setup), edge = PLAN_EDGE_SKILL[setup.styles.far][setup.styles.near];
  const elo = (b: { power: number; agility: number; control: number }, off = 0) => ratingOf(strengthOfCourt({ power: b.power, agility: b.agility - off, control: b.control - off }));
  return `${elo(alex!, edge)}/${elo(mateo!, edge)}/${elo(mia!)}`;
}
export function play(setup: SportingSetup) {
  const r = new LiveMatchRecorder(setup, CONVERGENCE_SCALE); let points = 0, won = 0, ticks = 0;
  while (!r.finished) { const p = r.newPoint(); while (!p.result && r.withinBudget(p)) p.step(null, null); points++; ticks += p.tick; won += Number(p.result?.winner === 'near'); r.complete(p); }
  return { points, won, ticks, win: Number(r.set.winner === 'near') };
}
const LATE: Record<string, unknown> = {
  bruno: { type: 'prepare', args: [false, 'balanced', undefined, false, 'Bruno & Alba'], postCrownLive: true, courtSideV1: 'right' },
  santi: { type: 'prepare', args: [false, 'balanced', undefined, false, 'Santi & Clara'], postCrownLive: true, courtSideV1: 'right' },
  veteran: { type: 'prepare', args: [false, 'balanced', undefined, false, 'Mia & Leo'], postCrownLive: true, revisitClub: 0, courtSideV1: 'right' },
  glass: { type: 'prepare', args: [true, 'balanced', 'glass', false], lateLive: true },
  overhead: { type: 'prepare', args: [true, 'balanced', 'overhead', false], lateLive: true },
  precision: { type: 'prepare', args: [true, 'balanced', 'precision', false], lateLive: true },
};
const ELITE = ['glass', 'overhead', 'precision'];
async function late() {
  const marks = arg('marks', '60,100,150,200,300').split(',').map(Number);
  for (let i = FROM; i < FROM + CAREERS; i++) for (const save of await careerAt(BASE_SEED + i, marks)) {
    const s = save.delta, out: string[] = [], kinds: [string, SportingSetup][] = [];
    // A tour in progress only closes the ordinary door here; it is set aside to ask about each kind of set.
    const free = { ...save, delta: { ...s, localWins: 2, tour: s.tour ? { ...s.tour, active: undefined } : s.tour } } as IncSave;
    for (const [name, action] of Object.entries(LATE)) {
      const setup = await setupOf(name.length === 5 || name === 'veteran' ? free : free, action);
      if (typeof setup === 'string') { out.push(`${name} ${setup}`); continue; }
      // An elite cup has the same three pairs; it needs an open elite tour, so its rivals are derived from the ordinary cup here.
      if (ELITE.includes(name) && setup.depthLawV1) kinds.push([`elite ${name}`, { ...setup, depthLawV1: { ...setup.depthLawV1, rise: setup.depthLawV1.rise + (TOUR_GAP.elite - TOUR_GAP.arena) / 58.26 } }]);
      kinds.push([name, setup]);
    }
    for (const [name, setup] of kinds) {
      const law = ratingsOf(setup); let won = 0, points = 0, sets = 0;
      for (let k = 0; k < SETS; k++) { const r = play({ ...setup, seed: `${setup.seed}d${k}` }); won += r.won; points += r.points; sets += r.win; }
      out.push(`${name} ${law} ${SETS ? `${sets}/${SETS} ${(100 * won / points).toFixed(0)}%` : ''}`);
    }
    console.log(`career ${i} set ${s.matchSeq} cleared ${s.cleared} axes ${Object.values(s.athlete.axes)} ranks ${Object.values(save.rpg!.ranks ?? {})}: ${out.join(' | ')}`);
  }
}


/** Counts of what a set looks like for Alex, so that a difference is visible and not only won. */
type Look = Record<'sets' | 'win' | 'points' | 'won' | 'rally' | 'strokes' | 'smash' | 'lob' | 'volley' | 'winners' | 'errors' | 'speed' | 'net' | 'ticks' | 'tech' | 'run', number>;
export function look(setup: SportingSetup, sets: number, from = 0): Look {
  const n = Object.fromEntries('sets win points won rally strokes smash lob volley winners errors speed net ticks tech run'.split(' ').map(k => [k, 0])) as Look;
  for (let k = from; k < from + sets; k++) {
    const r = new LiveMatchRecorder({ ...setup, seed: `${setup.seed}b${k}` }, CONVERGENCE_SCALE);
    while (!r.finished) {
      const p = r.newPoint();
      while (!p.result && r.withinBudget(p)) { p.step(null, null); n.net += Number(Math.abs(p.athletes[0]!.z) < 4); }
      n.points++; n.won += Number(p.result?.winner === 'near'); n.rally += p.hits; n.ticks += p.tick; n.run += p.athletes[0]!.travel;
      for (const e of p.events) {
        if (e.kind === 'stroke' && e.actor === 'alex') { n.strokes++; n.speed += e.speed; n.tech += Number(Boolean(e.technique || e.tendency || e.softAngle));
          n.smash += Number(e.action === 'smash'); n.lob += Number(e.action === 'lob'); n.volley += Number(e.action === 'volley_fh' || e.action === 'volley_bh'); }
        if (e.kind === 'point' && e.terminal?.actor === 'alex') { if (e.terminal.kind === 'winner') n.winners++; else n.errors++; }
      }
      r.complete(p);
    }
    n.sets++; n.win += Number(r.set.winner === 'near');
  }
  return n;
}
export const line = (n: Look) => `points ${(100 * n.won / n.points).toFixed(1)}% sets ${n.win}/${n.sets} | rally ${(n.rally / n.points).toFixed(1)} | Alex: smash ${(100 * n.smash / n.strokes).toFixed(1)}% lob ${(100 * n.lob / n.strokes).toFixed(0)}% volley ${(100 * n.volley / n.strokes).toFixed(0)}% net ${(100 * n.net / n.ticks).toFixed(0)}% | winners ${(n.winners / n.sets).toFixed(1)} errors ${(n.errors / n.sets).toFixed(1)} a set | technique ${(n.tech / n.sets).toFixed(1)} | run ${(n.run / n.points).toFixed(1)} m`;

/** Rivals moved as a whole to a wanted rating, so that differences are read in an open match and not in a walkover. */
export function against(setup: SportingSetup, rating: number): SportingSetup {
  const shift = (d: number): SportingSetup => ({ ...setup, athletes: setup.athletes.map((x, i) => i < 2 ? x : { ...x, effective: { power: x.effective.power + d, agility: x.effective.agility + d, control: x.effective.control + d } }) as unknown as SportingSetup['athletes'] });
  let low = -12, high = 60;
  for (let i = 0; i < 30; i++) { const mid = (low + high) / 2; if (Number(ratingsOf(shift(mid)).split('/')[2]) < rating) low = mid; else high = mid; }
  return shift(low);
}
/** Ordinary Auto strokes of Alex by action: which balls a technique could be used on. */
function balls(setup: SportingSetup) { const n: Record<string, number> = {}; for (let k = 0; k < 20; k++) { const r = new LiveMatchRecorder({ ...setup, seed: `${setup.seed}b${k}` }, CONVERGENCE_SCALE);
  while (!r.finished) { const p = r.newPoint(); while (!p.result && r.withinBudget(p)) p.step(null, null); for (const e of p.events) if (e.kind === 'stroke' && e.actor === 'alex') n[e.action] = (n[e.action] ?? 0) + 1 / 20; r.complete(p); } } return n; }
async function builds() {
  const at = Number(arg('at', '150')), gap = Number(arg('gap', '0')), rival = arg('rival', 'santi');
  const save = (await careerAt(BASE_SEED + FROM, [at]))[0]!, s = save.delta;
  const free = { ...save, delta: { ...s, localWins: 2, tour: s.tour ? { ...s.tour, active: undefined } : s.tour } } as IncSave;
  const raw = await setupOf(free, LATE[rival]); if (typeof raw === 'string') throw new Error(raw);
  const [a, m] = ratingsOf(raw).split('/').map(Number) as [number, number, number], base = against(raw, Math.round((a + m) / 2) - gap);
  console.log(`set ${at} ${ratingsOf(raw)} -> ${ratingsOf(base)}`, JSON.stringify(raw.kitLawV1), JSON.stringify(raw.progression), JSON.stringify(raw.techniqueLoadoutV1));
  const law = base.kitLawV1!, ranks = save.rpg!.ranks, plain = { ...base, progression: { endurance: 0, angle: false }, techniqueLoadoutV1: { profile: 'ordinary-techniques-v2', active: [] } } as unknown as SportingSetup;
  const zero = { power: law.bare.power - ranks.power, agility: law.bare.agility - ranks.agility, control: law.bare.control - ranks.control };
  const bare = (x: Partial<Record<'power' | 'agility' | 'control', number>>, extra = {}): SportingSetup => ({ ...plain, ...extra, kitLawV1: { ...law, bare: { power: zero.power + (x.power ?? 0), agility: zero.agility + (x.agility ?? 0), control: zero.control + (x.control ?? 0) } }, ...(plain.depthLawV1 ? { depthLawV1: { ...plain.depthLawV1, ranks: { power: 0, agility: 0, control: 0, ...x } } } : {}) });
  const tech = (id: string): SportingSetup => ({ ...bare({ power: 3, agility: 3, control: 3 }), progression: { endurance: 0, angle: id === 'soft_angle', ...(id === 'net_rush' ? { tendency: 'net_attacker' } : {}), ...(id === 'soft_angle' ? { mastery: { angle: 3 } } : id === 'net_rush' ? { mastery: { rush: 3 } } : {}) },
    techniqueLoadoutV1: { profile: 'ordinary-techniques-v2', active: id === '-' ? [] : [{ id, tier: 3 }] } } as unknown as SportingSetup);
  // A partner is a real preparation of the same career, so that growth, manner and shots belong to them.
  const mates: [string, SportingSetup][] = [];
  if (process.argv.includes('--mates')) for (const id of ['partner_mateo', 'partner_sofia', 'partner_lucas']) for (const plan of ['net_pressure', 'balanced', 'patient_defense']) {
    const prepared = await setupOf({ ...free, delta: { ...free.delta, athlete: { ...free.delta.athlete, selectedPartnerId: id } } } as IncSave, { ...LATE[rival] as object, args: [false, plan, undefined, false, 'Santi & Clara'] });
    if (typeof prepared === 'string') console.log(id, plan, prepared); else mates.push([`${id.slice(8)} ${plan}`, against(prepared, Math.round((a + m) / 2) - gap)]);
  }
  const rows: [string, SportingSetup][] = [
    ...(process.argv.includes('--talents') ? [['ranks even', bare({ power: 3, agility: 3, control: 3 })], ['ranks 9 power', bare({ power: 9 })], ['ranks 9 agility', bare({ agility: 9 })], ['ranks 9 control', bare({ control: 9 })], ['ranks 9 endurance', { ...bare({}), progression: { endurance: 9, angle: false } }], ['no ranks', bare({})]] as [string, SportingSetup][] : []),
    ...(process.argv.includes('--tech') ? ['-', 'flat_drive', 'glass_counter', 'net_rush', 'overhead_finish', 'patient_bandeja', 'reset_lob', 'soft_angle'].map(id => [id, tech(id)] as [string, SportingSetup]) : []),
    ...mates,
  ];
  if (process.argv.includes('--balls')) console.log(balls(rows[0]![1]));
  for (const [name, setup] of rows.filter(r => !ONLY || ONLY.includes(r[0]))) console.log(name.padEnd(24), line(look(setup, SETS)));
}
if (process.argv.includes('--late')) void late();
if (process.argv.includes('--builds')) void builds();
/** The strength of an ordinary career by set: the mean of Alex and the partner, and Alex alone. */
async function curve() {
  const marks = [20, 25, 30, 40, 50, 60, 80, 100, 130, 160, 200, 250, 300, 400, 600].filter(n => n <= Number(arg('to', '300')));
  for (let i = FROM; i < FROM + CAREERS; i++) { const out: string[] = [];
    for (const save of await careerAt(BASE_SEED + i, marks)) { const s = save.delta, late = s.cleared === 4;
      const setup = await setupOf({ ...save, delta: { ...s, localWins: late ? 2 : s.localWins, tour: s.tour ? { ...s.tour, active: undefined } : s.tour } } as IncSave, late ? LATE.santi : { type: 'prepare', args: [false, 'balanced'] });
      if (typeof setup === 'string') { out.push(`${s.matchSeq}:${setup}`); continue; }
      const [a, b] = ratingsOf(setup).split('/').map(Number) as [number, number]; out.push(`${s.matchSeq}${late ? '' : '*'}:${Math.round((a + b) / 2)}(${a})`); }
    console.log(i, out.join(' ')); }
}
if (process.argv.includes('--curve')) void curve();
