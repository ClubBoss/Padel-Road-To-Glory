/**
 * Road to the Crown TEST: whole careers with development, every set played on court and settled by the career's own
 * writes. Training, trainers, cases, upgrades and skill points are only what the career itself earns and allows.
 * Same career identities as the three no-upgrade careers of docs/pre-crown-road-test.md, so the brackets are the same.
 * Run: node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/qa/pre-crown-careers.ts <none|normal|optimized> <career 0-2> [sets at most]
 *
 * none: nothing is spent, trained, worn or chosen. Its sets are split by event. none and normal play the three tactics in turn.
 * normal: 60% of Cash into the home, weakest attribute in training, strongest kit worn, skill points in turn.
 * optimized: 90% of Cash into the home, the same training and kit, skill points into one shape, and for each pair the
 * tactic its style asks for (chosen as a person does: prepare, read the pair, discard, prepare again).
 */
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
import { allocate, availableSp, learnTechniqueV1, permanentRank, techniqueEquippedCountV1, techniqueEquippedV1, techniqueLearnedV1, toggleTechniqueV1, type Axis } from '../../src/lib/legacies/progression';
import { TECHNIQUE_ADMITTED_IDS_V1 } from '../../src/experimental/athleteMastery9/techniqueRegistryV1';
import type { IncSave } from '../../src/experimental/incrementalV02/extension';
import type { MatchPlan } from '../../src/core/match/rallyTrace';

const [strategy = 'normal', which = '0', cap = '600'] = process.argv.slice(2);
if (strategy !== 'none' && strategy !== 'normal' && strategy !== 'optimized') throw new Error('strategy: none, normal or optimized');
const none = strategy === 'none', optimized = strategy === 'optimized', born = Date.UTC(2026, 11, 28, 8) + Number(which) * 7_919_000;

/** What the athlete stands on court with, as far as the career says it. */
function state(save: IncSave) {
  const d = save.delta, archive = d.archive!, rpg = save.rpg!, copies = claimedMasteryCopies(archive), kit = kitPoints(kitItems(archive));
  return {
    attributes: Object.fromEntries(LIVING_AXES.map(a => [a, livingLevel(d, a)])),
    talent: Object.fromEntries(LIVING_AXES.map(a => [a, permanentRank(rpg, a)])),
    techniques: techniqueEquippedCountV1(rpg),
    kitPoints: Math.round((kit.power + kit.agility + kit.control) * 10) / 10,
    kit: ARCHIVE_SLOTS.map(slot => { const id = archive.equipped[slot]; return id ? `${archiveModel(id).grade[0]}${masteryLevel(copies.get(id) ?? 0)}` : '-'; }).join(' '),
    items: archive.owned.length,
    trainers: TRACKS.map(track => trackLevel(save.inc!, track)).join('/'),
    home: save.inc!.tier + 1,
  };
}
const club = () => ({ sets: 0, wins: 0, waitingSets: 0, waitingWins: 0, titleSets: 0, titleWins: 0, openEntries: 0, openWon: 0, titleEntries: 0,
  failed: { open: 0, title: 0 }, champion: [0, 0], final: [0, 0], /** Power + agility + control of the pair met, set by set. */ strength: [] as number[], opponents: new Set<string>(), plans: {} as Record<string, number>, ratingIn: 0, ratingOut: 0,
  gateAtSet: 0, start: undefined as ReturnType<typeof state> | undefined, end: undefined as ReturnType<typeof state> | undefined });

async function main() {
  const clubs = Array.from({ length: 4 }, club);
  let total = 0, cleared = 0, rating = 0, event = -1;
  const play: PreCrownPlay = {
    marks: ROAD_MARKS,
    ...(optimized ? { plan: (far: string): MatchPlan => far === 'attacking' ? 'patient_defense' : far === 'defensive' ? 'net_pressure' : 'balanced' } : {}),
    perks(rpg, n) {
      if (none) return rpg;
      let next = rpg;
      for (const id of TECHNIQUE_ADMITTED_IDS_V1) {
        next = learnTechniqueV1(next, id);
        if (techniqueLearnedV1(next, id) && !techniqueEquippedV1(next, id)) next = toggleTechniqueV1(next, id);
      }
      const axis: Axis = optimized ? 'control' : (['power', 'agility', 'control'] as const)[(n - 1) % 3]!;
      return availableSp(next) > 0 ? allocate(next, axis) : next;
    },
    enter: save => save.ratingV1!.rating >= ROAD_TITLE_AT[save.delta.cleared]! ? 'title' : 'open',
    note({ n, mark, won, plan, setup, save }) {
      const row = clubs[mark.chapter]!, kind = mark.kind, rounds = Math.log2(ROAD_SIZES[mark.chapter]!);
      if (!row.start) { row.start = state(save); row.ratingIn = rating; }
      total = n; row.sets++; row.wins += Number(won); row.plans[plan] = (row.plans[plan] ?? 0) + 1; row.opponents.add(setup.rivalName);
      const far = setup.athletes[2]!.effective; row.strength.push(far.power + far.agility + far.control);
      if (kind === 'open') { row.waitingSets++; row.waitingWins += Number(won); } else { row.titleSets++; row.titleWins += Number(won); }
      if (kind === 'title' && !row.gateAtSet) row.gateAtSet = row.sets;
      if (mark.edition !== event) { event = mark.edition; if (kind === 'open') row.openEntries++; else row.titleEntries++; }
      if (setup.champion) { row.final[0]!++; row.final[1]! += Number(won); } else if (mark.foe?.id === 'champion') { row.champion[0]!++; row.champion[1]! += Number(won); }
      if (!won) row.failed[kind]++; else if (kind === 'open' && mark.round === rounds - 1) row.openWon++;
      rating = save.ratingV1!.rating; row.ratingOut = rating; cleared = save.delta.cleared; row.end = state(save);
      if (n % 25 === 0) process.stderr.write(`${strategy} ${which}: set ${n}, club ${cleared + 1}, rating ${rating}\n`);
    },
  };
  await playCareer(born, 'returning', 'rpg3', Number(cap), 'mixed', undefined, [], none ? 0 : optimized ? .9 : .6, 'collector', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true, life: true, court: true, living: none ? { train: false, gear: false } : {}, main: true, season: 12, v7: true, preCrown: play });
  process.stdout.write(JSON.stringify({ strategy, career: Number(which) + 1, sets: total, cleared, rating, clubs: clubs.map(c => ({ ...c, opponents: c.opponents.size })) }) + '\n');
}
void main();
