/**
 * Road to the Crown TEST: whole careers with development, every set played on court and settled by the career's own
 * writes. Training, trainers, cases, upgrades and skill points are only what the career itself earns and allows.
 * Same career identities as the three no-upgrade careers of docs/pre-crown-road-test.md, so the brackets are the same.
 * Run: node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/qa/pre-crown-careers.ts <none|normal|optimized|late|farm> <career 0-2> [sets at most] [rating law] [clubs]
 *
 * none: nothing is spent, trained, worn or chosen. Its sets are split by event. none and normal play the three tactics in turn.
 * normal: 60% of Cash into the home, weakest attribute in training, strongest kit worn, skill points in turn.
 * optimized: 90% of Cash into the home, the same training and kit, skill points into one shape, and for each pair the
 * tactic its style asks for (chosen as a person does: prepare, read the pair, discard, prepare again).
 *
 * late: as none until set 150, then as normal. It shows whether a career that was never developed can still be saved.
 * farm: as optimized, but never enters an Open. The weakest pair of the club is played in ordinary sets, with the tactic that
 * suits it, until the gate opens: the best case for a player who looks for cheap rating.
 *
 * With a rating law (fixed, eased, rival or hybrid) the career is the Unified Alpha TEST (docs/unified-alpha-challenge.md): balanced
 * gear, the skill web instead of talents and technique slots, and a rating under that law. normal buys skills in every
 * school in turn, optimized finishes two schools first. Skills are bought between two home exercises, as the game asks.
 * The clubs are as strong as the field of roadFields.ts that is named last (card, even, ladder or champions).
 */
import { appendFileSync } from 'node:fs';
import { playCareer, type PreCrownPlay } from '../economy-pilot/playable';
import { ROAD_MARKS } from './pre-crown-strength';
import { claimedMasteryCopies } from '../../src/experimental/bplus/manualMerge';
import { masteryLevel } from '../../src/experimental/bplus/equipmentMastery';
import { archiveModel, ARCHIVE_SLOTS } from '../../src/experimental/bplus/archive';
import { kitItems, kitPoints } from '../../src/experimental/bplus/kitPoints';
import { livingLevel, LIVING_AXES } from '../../src/experimental/livingHome/rules';
import { trackLevel } from '../../src/experimental/incrementalV02/state';
import { TRACKS } from '../../src/experimental/incrementalV02/economy';
import { ROAD_SIZES, ROAD_TITLE_AT } from '../../src/experimental/longTerm/preCrownRoad';
import { allocate, availableSp, learnTechniqueV1, permanentRank, techniqueEquippedCountV1, techniqueEquippedV1, techniqueLearnedV1, toggleTechniqueV1, type Axis, type RpgState } from '../../src/lib/legacies/progression';
import { TECHNIQUE_ADMITTED_IDS_V1 } from '../../src/experimental/athleteMastery9/techniqueRegistryV1';
import { ALPHA_ROAD_FIELD, isRoadField, type RoadFieldId } from '../../src/experimental/longTerm/roadFields';
import { pairsOf } from '../../src/experimental/liveSettlement/threePairRoster';
import { RATING_LAWS, type RatingLawId } from '../../src/experimental/liveSettlement/ratingLaws';
import { buySkillRank } from '../../src/experimental/skillWeb/careerPlan';
import { NODES } from '../../src/experimental/skillWeb/manifest';
import type { IncSave } from '../../src/experimental/incrementalV02/extension';
import type { MatchPlan } from '../../src/core/match/rallyTrace';

const [strategy = 'normal', which = '0', cap = '600', law, field] = process.argv.slice(2);
if (field !== undefined && !isRoadField(field)) throw new Error('clubs: card, even, ladder or champions');
/** With SETUPS=<file> every prepared set is kept, for rival-calibration.ts. */
const setupsTo = process.env.SETUPS;
if (law !== undefined && !(RATING_LAWS as readonly string[]).includes(law)) throw new Error(`rating law: ${RATING_LAWS.join(', ')}`);
const MARKS = law === undefined ? ROAD_MARKS : { ...ROAD_MARKS, unifiedAlphaTestV1: 1, skillWeb: 2, rarityPoolV1: 7, equipmentBalanceV1: 1, ratingLaw: law as RatingLawId, ...(field ? { roadField: field as RoadFieldId } : {}) } as const;
if (!['none', 'normal', 'optimized', 'late', 'farm'].includes(strategy)) throw new Error('strategy: none, normal, optimized, late or farm');
/** The set from which a `late` career starts to train, dress and learn. */
const LATE = 150;
let idle = strategy === 'none' || strategy === 'late';
const optimized = strategy === 'optimized' || strategy === 'farm', born = Date.UTC(2026, 11, 28, 8) + Number(which) * 7_919_000;

/** What the athlete stands on court with, as far as the career says it. */
function state(save: IncSave) {
  const d = save.delta, archive = d.archive!, rpg = save.rpg!, copies = claimedMasteryCopies(archive), kit = kitPoints(kitItems(archive));
  return {
    attributes: Object.fromEntries(LIVING_AXES.map(a => [a, livingLevel(d, a)])),
    talent: Object.fromEntries(LIVING_AXES.map(a => [a, permanentRank(rpg, a)])),
    techniques: rpg.skillWebV1 ? Object.values(rpg.skillWebV1.ranks).reduce((a, b) => a + b, 0) : techniqueEquippedCountV1(rpg),
    kitPoints: Math.round((kit.power + kit.agility + kit.control) * 10) / 10,
    kit: ARCHIVE_SLOTS.map(slot => { const id = archive.equipped[slot]; return id ? `${archiveModel(id).grade[0]}${masteryLevel(copies.get(id) ?? 0)}` : '-'; }).join(' '),
    items: archive.owned.length,
    trainers: TRACKS.map(track => trackLevel(save.inc!, track)).join('/'),
    home: save.inc!.tier + 1,
  };
}
/** The skill web: every rank the athlete can have now, in the order of the strategy. */
const SCHOOLS = optimized ? ['water', 'earth', 'hybrid', 'air', 'fire'] : ['fire', 'air', 'water', 'earth', 'hybrid'];
const ORDER = SCHOOLS.map(school => NODES.filter(n => n.id.startsWith(school + '_')));
const WANTED = optimized ? ORDER.flat() : Array.from({ length: Math.max(...ORDER.map(o => o.length)) }, (_, i) => ORDER.flatMap(o => o[i] ?? [])).flat();
function buySkills(rpg: RpgState, save: IncSave): RpgState {
  const own = Object.fromEntries(LIVING_AXES.map(a => [a, livingLevel(save.delta, a)])) as Parameters<typeof buySkillRank>[2];
  let web = rpg.skillWebV1!;
  for (let bought = true; bought;) {
    bought = false;
    // One rank at a time, the lowest wanted rank first: nobody saves points for a later node.
    for (const rank of [1, 2, 3, 4, 5]) for (const node of WANTED) {
      if ((web.ranks[node.id] ?? 0) !== rank - 1) continue;
      const next = buySkillRank(web, rpg.xp, own, node.id, rank);
      if (next) { web = next; bought = true; }
    }
  }
  return web === rpg.skillWebV1 ? rpg : { ...rpg, skillWebV1: web };
}
const club = () => ({ sets: 0, wins: 0, waitingSets: 0, waitingWins: 0, titleSets: 0, titleWins: 0, openEntries: 0, openWon: 0, titleEntries: 0,
  failed: { open: 0, title: 0 }, champion: [0, 0], final: [0, 0], /** Power + agility + control of the pair met, set by set. */ strength: [] as number[], opponents: new Set<string>(), plans: {} as Record<string, number>, ratingIn: 0, ratingOut: 0,
  gateAtSet: 0, start: undefined as ReturnType<typeof state> | undefined, end: undefined as ReturnType<typeof state> | undefined });

/** The pair of the club that is easiest to beat: the lowest card. Every pair of a club has gained the same. */
const weakest = (save: IncSave): string => [...pairsOf(save.delta, save.delta.cleared)].sort((a, b) => sum(a.axes) - sum(b.axes))[0]!.name;
const sum = (a: Readonly<{ power: number; agility: number; control: number }>) => a.power + a.agility + a.control;

async function main() {
  const living: { train?: false; gear?: false } = idle ? { train: false, gear: false } : {};
  const clubs = Array.from({ length: 4 }, club);
  let total = 0, cleared = 0, rating = 0, event = -1;
  /** Every set: club, event, won, strength of the pair, rating after it. Another law can be read from the same results. */
  const log: (readonly [club: number, kind: 'P' | 'O' | 'C', won: 0 | 1, foe: number, rating: number])[] = [];
  const play: PreCrownPlay = {
    marks: MARKS,
    ...(optimized ? { plan: (far: string): MatchPlan => far === 'attacking' ? 'patient_defense' : far === 'defensive' ? 'net_pressure' : 'balanced' } : {}),
    perks(rpg, n, save) {
      if (idle) return rpg;
      if (rpg.skillWebV1) return buySkills(rpg, save);
      let next = rpg;
      for (const id of TECHNIQUE_ADMITTED_IDS_V1) {
        next = learnTechniqueV1(next, id);
        if (techniqueLearnedV1(next, id) && !techniqueEquippedV1(next, id)) next = toggleTechniqueV1(next, id);
      }
      const axis: Axis = optimized ? 'control' : (['power', 'agility', 'control'] as const)[(n - 1) % 3]!;
      return availableSp(next) > 0 ? allocate(next, axis) : next;
    },
    enter: save => save.ratingV1!.rating >= ROAD_TITLE_AT[save.delta.cleared]! ? 'title' : strategy === 'farm' ? { pair: weakest(save) } : 'open',
    note({ n, mark, won, plan, setup, save }) {
      if (strategy === 'late' && n === LATE - 1) { idle = false; living.train = undefined; living.gear = undefined; }
      // An ordinary set counts as a waiting set, like a set of an Open.
      const chapter = mark?.chapter ?? setup.frontierIndex, row = clubs[chapter]!, kind = mark?.kind ?? 'open', rounds = Math.log2(ROAD_SIZES[chapter]!);
      if (setupsTo) appendFileSync(setupsTo, JSON.stringify({ strategy, career: Number(which) + 1, n, club: chapter, kind, final: Boolean(setup.champion), won, setup }) + '\n');
      if (!row.start) { row.start = state(save); row.ratingIn = rating; }
      total = n; row.sets++; row.wins += Number(won); row.plans[plan] = (row.plans[plan] ?? 0) + 1; row.opponents.add(setup.rivalName);
      const far = setup.athletes[2]!.effective; row.strength.push(far.power + far.agility + far.control);
      if (kind === 'open') { row.waitingSets++; row.waitingWins += Number(won); } else { row.titleSets++; row.titleWins += Number(won); }
      if (kind === 'title' && !row.gateAtSet) row.gateAtSet = row.sets;
      if (mark && mark.edition !== event) { event = mark.edition; if (kind === 'open') row.openEntries++; else row.titleEntries++; }
      if (setup.champion) { row.final[0]!++; row.final[1]! += Number(won); } else if (mark?.foe?.id === 'champion') { row.champion[0]!++; row.champion[1]! += Number(won); }
      if (!won) row.failed[kind]++; else if (kind === 'open' && mark?.round === rounds - 1) row.openWon++;
      rating = save.ratingV1!.rating; log.push([chapter, !mark ? 'P' : kind === 'open' ? 'O' : 'C', won ? 1 : 0, save.ratingV1!.log.at(-1)!.foe ?? 0, rating]); row.ratingOut = rating; cleared = save.delta.cleared; row.end = state(save);
      if (n % 25 === 0) process.stderr.write(`${strategy} ${which}: set ${n}, club ${cleared + 1}, rating ${rating}\n`);
    },
  };
  await playCareer(born, 'returning', 'rpg3', Number(cap), 'mixed', undefined, [], strategy === 'none' || strategy === 'late' ? 0 : optimized ? .9 : .6, 'collector', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true, life: true, court: true, living, main: true, season: 12, v7: true, preCrown: play });
  process.stdout.write(JSON.stringify({ strategy, ...(law ? { law, field: field ?? ALPHA_ROAD_FIELD } : {}), career: Number(which) + 1, sets: total, cleared, rating, clubs: clubs.map(c => ({ ...c, opponents: c.opponents.size })), ...(law ? { log } : {}) }) + '\n');
}
void main();
