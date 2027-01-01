/**
 * Unified Alpha TEST, the cheap comparison before any whole career (docs/unified-alpha-test.md).
 *
 * sample   Real prepared sets of a career are played again on court by Auto against the same pair with another strength. The
 *          athlete, gear, skills, tactic and partner are those the career had then. What-if sets: nothing is saved or paid.
 * forecast From those results: how often a set is won by the athlete of that day against a pair of a given strength. With that
 *          chance many roads are walked by the real draws, gates and rating law. A forecast, not a career: it assumes the
 *          athlete that the sampled career had in each club, so it says little about careers that stay in a club much longer.
 *
 * SETUPS=<file> ... scripts/qa/pre-crown-careers.ts <strategy> <career> 600 hybrid card      keeps the sets of a career
 * node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/qa/road-forecast.ts sample <file> <sets> <highest rise> <salt>
 * ... road-forecast.ts forecast <samples> <law> <field,field,...> [roads]
 * ... road-forecast.ts roles <file> <club 1-4> <field> <sets> [nothing,training,gear,skills,everything]
 */
import { readFileSync } from 'node:fs';
import { LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';
import { ratingStep, type RatingLawId } from '../../src/experimental/liveSettlement/ratingLaws';
import { rivalEase } from '../../src/experimental/livePractice/courtLaw';
import { ELO_PER_X, LAW_SPAN, ratingOf, strengthOf } from '../../src/experimental/livePractice/playerFormula';
import { CONVERGENCE_SCALE, type SportingSetup } from '../../src/experimental/livePractice/sportingSetup';
import { ROAD_TITLE_AT, freshRoad, roadChampionAxes, roadEnter, roadNext, roadRole, roadSettle, type RoadV1 } from '../../src/experimental/longTerm/preCrownRoad';
import { ROAD_FIELDS, roadPoints, roadRise, type RoadFieldId } from '../../src/experimental/longTerm/roadFields';
import { hash } from '../../src/experimental/longTerm/npcWorld';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import type { PrimaryAxes } from '../../src/core/types';

const UNIT = 100 / LAW_SPAN * ELO_PER_X;
/** The pair's level on the court's own rating scale: card, club ease and what the club gained. */
const level = (axes: Readonly<PrimaryAxes>, club: number, final: boolean, rise: number): number => {
  const ease = rivalEase(club, final);
  return ratingOf(strengthOf({ power: axes.power - ease, agility: axes.agility - ease, control: axes.control - ease })) + rise * UNIT;
};
export function wonByAuto(setup: SportingSetup): boolean {
  const set = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!set.finished) { const p = set.newPoint(); while (!p.result && set.withinBudget(p)) p.step(null, null); set.complete(p); }
  return set.build().outcome.winner === 'near';
}
type Row = Readonly<{ n: number; club: number; final: boolean; setup: SportingSetup }>;
type Sample = Readonly<{ n: number; club: number; level: number; won: number }>;

function sample(file: string, sets: number, most: number, salt: string) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map(x => JSON.parse(x) as Row);
  for (let i = 0; i < sets; i++) {
    const row = rows[hash('row', salt, i) % rows.length]!, rise = row.club ? hash('rise', salt, i) % (most * 10 + 1) / 10 : 0;
    const won = wonByAuto({ ...row.setup, seed: `road:${salt}:${i}`, depthLawV1: { ...row.setup.depthLawV1!, rise } });
    process.stdout.write(JSON.stringify({ n: row.n, club: row.club, level: Math.round(level(row.setup.athletes[2]!.effective, row.club, row.final, rise)), won: Number(won) }) + '\n');
  }
}

/** What each part of an athlete is worth: the same sets with one part taken away, against the pairs of a field. */
function roles(file: string, club: number, field: RoadFieldId, sets: number, without: readonly string[]) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map(x => JSON.parse(x) as Row).filter(r => r.club === club - 1);
  for (const part of without) {
    let won = 0;
    for (let i = 0; i < sets; i++) {
      const row = rows[hash('role', i) % rows.length]!, s = row.setup, kit = s.kitLawV1!, champion = s.roadFoeV1?.id === 'champion';
      const rise = roadRise(field, club - 1, row.final ? 'final' : champion ? 'champion' : 'pair'), all = part === 'everything';
      // Without home training an athlete of this club has about 14 of each attribute from sets alone (the `none` careers).
      const bare = all || part === 'training' ? { power: Math.min(kit.bare.power, [5, 7, 10, 14][club - 1]!), agility: Math.min(kit.bare.agility, [6, 8, 11, 14][club - 1]!), control: Math.min(kit.bare.control, [5, 7, 10, 14][club - 1]!) } : kit.bare;
      const gear = all || part === 'gear' ? { unifiedKitV1: [], gearEnduranceV2: 0 } : {}, points = all || part === 'gear' ? { power: 0, agility: 0, control: 0 } : kit.points;
      const skills = all || part === 'skills' ? { skillWebV1: { ...s.skillWebV1!, ranks: {} }, depthLawV1: { ...s.depthLawV1!, rise, ranks: { power: 0, agility: 0, control: 0 } }, techniqueLoadoutV1: { ...s.techniqueLoadoutV1!, active: [] }, progression: { endurance: s.progression!.endurance, angle: false } } : { depthLawV1: { ...s.depthLawV1!, rise } };
      won += Number(wonByAuto({ ...s, ...gear, ...skills, kitLawV1: { ...kit, bare, points }, seed: `role:${i}` } as SportingSetup));
    }
    console.log(`${file.split('/').pop()} club ${club} ${field} | without ${part.padEnd(10)} ${Math.round(100 * won / sets)}% of ${sets} sets`);
  }
}

/** Chance = 1 / (1 + e^-(a - c·level/100)) with its own a and c in every club: gradient ascent on the log-likelihood. */
function fit(samples: readonly Sample[]) {
  const laws = FRONTIERS.map((_, club) => {
    const own = samples.filter(s => s.club === club), mid = own.reduce((t, s) => t + s.level, 0) / own.length, w = [0, .3];
    for (let step = 0; step < 4000; step++) {
      const g = [0, 0];
      for (const s of own) { const x = (mid - s.level) / 100, miss = s.won - 1 / (1 + Math.exp(-(w[0]! + w[1]! * x))); g[0]! += miss; g[1]! += miss * x; }
      w[0]! += g[0]! / own.length; w[1]! += .5 * g[1]! / own.length;
    }
    return (level: number) => 1 / (1 + Math.exp(-(w[0]! + w[1]! * (mid - level) / 100)));
  });
  return (club: number, level: number) => laws[club]!(level);
}
const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const MOST = 600;
function forecast(file: string, law: RatingLawId, fields: readonly RoadFieldId[], roads: number) {
  const samples = readFileSync(file, 'utf8').trim().split('\n').map(x => JSON.parse(x) as Sample), chance = fit(samples);
  const off = samples.reduce((s, x) => s + x.won - chance(x.club, x.level), 0) / samples.length;
  console.log(`${file.split('/').pop()}: ${samples.length} sets, won ${Math.round(100 * samples.reduce((s, x) => s + x.won, 0) / samples.length)}%, fit off by ${(100 * off).toFixed(1)} points`);
  for (const field of fields) {
    const total: number[] = [], clubs = FRONTIERS.map(() => ({ sets: [] as number[], won: 0, played: 0, titles: [] as number[] }));
    let stuck = 0;
    for (let k = 0; k < roads; k++) {
      const athlete = { createdAtMs: Date.UTC(2026, 11, 28, 8) + k * 7_919_000 };
      let road: RoadV1 = freshRoad(field), rating = 0, club = 0, n = 0, from = 0, titles = 0;
      while (club < FRONTIERS.length && n < MOST) {
        if (!road.active) { const title = rating >= ROAD_TITLE_AT[club]!; titles += Number(title); road = roadEnter(road, title ? 'title' : 'open', club); }
        const next = roadNext({ athlete, cleared: club, roadV1: road, clubRatingV1: { pairs: 3 } })!, role = roadRole({ champion: next.champion, roadGameV1: next.mark });
        const regular = FRONTIERS[club]!.ordinaryRivals[0].axes, axes = next.champion ? roadChampionAxes('title', club) : next.mark.foe?.axes ?? regular;
        const won = hash('set', k, ++n, law) / 2 ** 32 < chance(club, level(axes, club, next.champion, roadRise(field, club, role)));
        rating = ratingStep(law, rating, won ? 'won' : 'lost', axes.power + axes.agility + axes.control + roadPoints(field, club, role), field).rating;
        clubs[club]!.played++; clubs[club]!.won += Number(won);
        road = roadSettle(road, next.mark, n, won)!;
        if (won && next.champion) { clubs[club]!.sets.push(n - from); clubs[club]!.titles.push(titles); titles = 0; from = n; club++; }
      }
      if (club < FRONTIERS.length) stuck++; total.push(n);
    }
    const sorted = [...total].sort((a, b) => a - b);
    console.log(`${law} ${field.padEnd(10)} Crown after ${median(total)} sets (middle half ${sorted[Math.floor(roads / 4)]}-${sorted[Math.floor(roads * 3 / 4)]}), not there in ${MOST}: ${Math.round(100 * stuck / roads)}% | ` +
      clubs.map((c, i) => `club ${i + 1}: ${c.sets.length ? median(c.sets) : '-'} sets, won ${Math.round(100 * c.won / Math.max(1, c.played))}%, Championships ${c.titles.length ? (c.titles.reduce((a, b) => a + b, 0) / c.titles.length).toFixed(1) : '-'}`).join(' | '));
  }
}
const [mode, file, a, b, c, d] = process.argv.slice(2);
if (mode === 'sample') sample(file!, Number(a), Number(b), c ?? '0');
else if (mode === 'roles') roles(file!, Number(a), b as RoadFieldId, Number(c), (d ?? 'nothing,training,gear,skills,everything').split(','));
else if (mode === 'forecast') forecast(file!, a as RatingLawId, (b ?? Object.keys(ROAD_FIELDS).join()).split(',') as RoadFieldId[], Number(c) || 200);
else if (process.argv[1]?.endsWith('road-forecast.ts')) throw new Error('mode: sample, forecast or roles');
