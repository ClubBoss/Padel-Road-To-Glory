/**
 * One consolidated measurement of the skill web TEST (docs/skill-web). Early, middle and late builds at the same earned
 * points, with and without the new effects. Auto plays every point; stamina carries from point to point.
 * Run: bun scripts/skill-web/report.ts [points]
 */
import { heroBuild, type CourtAxes } from '../../src/experimental/skillWeb/courtHooks';
import { nodeOf } from '../../src/experimental/skillWeb/manifest';
import { costOf, grow, planProblems, pointsAt, type Athlete, type Plan } from '../../src/experimental/skillWeb/progression';
import { PracticePoint, RACKET_SPORTING_CHOICE_CAREER_V1, type Build } from '../../src/experimental/livePractice/simulation';
import { fullStamina, staminaAfterAttempt, type StaminaV1 } from '../../src/experimental/livePractice/unifiedStamina';

const POINTS = Number(process.argv[2] ?? 4000);
type Wanted = readonly (readonly [string, number])[];
const core = (a: string, b: string): Wanted => [[`${a}_foundation`, 3], [`${b}_foundation`, 3]];
const BUILDS: Readonly<Record<string, Wanted>> = {
  'attack (Fire + Air)': [...core('fire', 'air'), ['fire_flat_drive', 1], ['air_net_rush', 1], ['fire_clean_transfer', 1], ['fire_heavy_contact', 2],
    ['fire_foundation', 5], ['air_foundation', 5], ['hybrid_overhead_finish', 2], ['fire_flat_drive', 2], ['fire_efficient_drive', 1], ['air_net_rush', 2], ['air_light_feet', 1],
    ['fire_clean_transfer', 3], ['fire_heavy_contact', 3], ['air_quick_recovery', 3], ['hybrid_overhead_finish', 3], ['fire_flat_drive', 3], ['air_net_rush', 3],
    ['water_foundation', 5], ['earth_foundation', 5], ['water_calm_hands', 3], ['water_line_discipline', 3], ['earth_grounded_stance', 3], ['earth_rally_reserve', 3]],
  'defence (Earth + Air)': [...core('earth', 'air'), ['earth_grounded_stance', 1], ['earth_rally_reserve', 1], ['air_quick_recovery', 1], ['earth_reset_lob', 1],
    ['earth_foundation', 5], ['air_foundation', 5], ['hybrid_court_wall', 2], ['earth_reset_lob', 2], ['earth_economy_lob', 1], ['earth_grounded_stance', 3], ['earth_rally_reserve', 3],
    ['air_quick_recovery', 3], ['air_net_rush', 2], ['air_light_feet', 1], ['hybrid_court_wall', 3], ['earth_reset_lob', 3],
    ['water_foundation', 5], ['fire_foundation', 5], ['water_calm_hands', 3], ['water_line_discipline', 3], ['fire_clean_transfer', 3], ['fire_heavy_contact', 3]],
  'control (Water + Earth)': [...core('water', 'earth'), ['water_soft_angle', 1], ['water_calm_hands', 1], ['water_line_discipline', 1], ['earth_reset_lob', 1],
    ['water_foundation', 5], ['earth_foundation', 5], ['hybrid_patient_bandeja', 2], ['water_soft_angle', 2], ['water_fine_touch', 1], ['water_calm_hands', 3], ['water_line_discipline', 3],
    ['earth_grounded_stance', 3], ['earth_rally_reserve', 3], ['hybrid_patient_bandeja', 3], ['water_soft_angle', 3], ['earth_reset_lob', 3], ['earth_economy_lob', 1],
    ['air_foundation', 5], ['fire_foundation', 5], ['air_quick_recovery', 3], ['fire_clean_transfer', 3], ['hybrid_moving_placement', 3]],
};
const STAGES = [{ name: 'early', level: 25, own: 8 }, { name: 'mid', level: 55, own: 14 }, { name: 'late', level: 100, own: 20 }] as const;
const axes = (v: number): CourtAxes => ({ power: v, agility: v, control: v, endurance: 2 });
const athlete = (level: number, v: number): Athlete => ({ level, own: { power: v, agility: v, control: v, endurance: v } });

/** The same build idea with only what the game already has: skill ranks and learned techniques. */
const plainOf = (wanted: Wanted): Wanted => [...wanted.filter(([id]) => nodeOf(id)!.status === 'existing'),
  ...['fire', 'air', 'water', 'earth'].map(s => [`${s}_foundation`, 5] as const)];

type Result = { won: number; fired: Map<string, number>; used: Map<string, number>; contacts: number };
function play(build: Build, rival: number): Result {
  const out: Result = { won: 0, fired: new Map(), used: new Map(), contacts: 0 };
  const count = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
  const hooks = build.skillTest;
  const hero: Build = hooks ? { ...build, skillTest: { ...hooks, contact: c => {
    const m = hooks.contact(c);
    if (m.arc !== 1) count(out.fired, 'faster or higher flight');
    if (m.spread !== 1) count(out.fired, 'less scatter');
    if (m.skill > 0) count(out.fired, 'fewer misses');
    if (m.energy !== 1) count(out.fired, 'cheaper technique');
    if (m.recoveryCut) count(out.fired, 'quicker recovery');
    if (m.bite) count(out.fired, 'later rival read');
    return m;
  } } } : build;
  const other = { power: rival, agility: rival, control: rival, shotSkill: 1 as const };
  const servers = ['alex', 'mia', 'mateo', 'leo'] as const;
  let stamina: StaminaV1 = fullStamina();
  for (let i = 0; i < POINTS; i++) {
    if (i % 60 === 0) stamina = fullStamina(); // a new set
    const server = servers[Math.floor(i / 5) % 4]!;
    const point = new PracticePoint('serve', 7000 + i, { near: 'balanced', far: 'balanced' },
      { alex: hero, mateo: other, mia: other, leo: other }, server === 'alex' || server === 'mateo' ? 'far' : 'near',
      { server, deuce: i % 2 === 0, attempt: 1 }, RACKET_SPORTING_CHOICE_CAREER_V1, undefined,
      { version: 1, far: ['all_rounder', 'defensive_retriever'] }, stamina);
    while (!point.result && point.tick < 12_000) point.step(null);
    if (point.result?.winner === 'near') out.won++;
    for (const e of point.events) if (e.kind === 'stroke' && e.actor === 'alex') { out.contacts++; if (e.technique) count(out.used, e.technique); }
    stamina = staminaAfterAttempt(point.athletes, true);
  }
  return out;
}
const pct = (n: number, of: number) => (100 * n / Math.max(1, of)).toFixed(1) + '%';
const shares = (m: Map<string, number>, of: number) => [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, of)}`).join(', ') || 'none';

function row(label: string, plan: Plan, level: number, own: number, detail = false) {
  const problems = planProblems(plan, athlete(level, own));
  if (problems.length) throw new Error(label + ': ' + problems.join('; '));
  const r = play(heroBuild(plan, axes(own)), own + 3);
  console.log(`| ${label} | ${costOf(plan.ranks)}/${pointsAt(level)} | ${pct(r.won, POINTS)} |`);
  if (detail) console.log(`  techniques per hero contact: ${shares(r.used, r.contacts)}\n  effects per hero contact: ${shares(r.fired, r.contacts)}`);
}

console.log(`${POINTS} points per row, Auto, same seeds. 95% noise on one row is about ±${(196 * Math.sqrt(.25 / POINTS)).toFixed(1)} points.\n`);
for (const stage of STAGES) {
  console.log(`\n${stage.name}: Lv ${stage.level}, own attributes ${stage.own}, rivals ${stage.own + 3}\n| build | points | points won |\n|---|---|---|`);
  row('no skills at all', { ranks: {}, active: [] }, stage.level, stage.own);
  for (const [name, wanted] of Object.entries(BUILDS)) {
    row(`${name}, existing only`, grow(plainOf(wanted), athlete(stage.level, stage.own)), stage.level, stage.own);
    row(`${name}, with new effects`, grow(wanted, athlete(stage.level, stage.own)), stage.level, stage.own, stage.name === 'late');
  }
}
console.log('\nlate: one version against the other (same build, only the exclusive node swapped)\n| build | points | points won |\n|---|---|---|');
const late = athlete(100, 20);
for (const [build, a, b] of [['attack (Fire + Air)', 'fire_efficient_drive', 'fire_deep_pressure'], ['attack (Fire + Air)', 'air_light_feet', 'air_first_step'],
  ['control (Water + Earth)', 'water_fine_touch', 'water_easy_touch'], ['defence (Earth + Air)', 'earth_economy_lob', 'earth_deep_reset']] as const) {
  for (const pick of [a, b]) row(`${build}: ${nodeOf(pick)!.name}`, grow(BUILDS[build]!.map(([id, r]) => [id === a ? pick : id, r] as const), late), 100, 20);
}
