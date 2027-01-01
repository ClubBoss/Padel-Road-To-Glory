/**
 * Road to the Crown TEST, cheap diagnostic: how often a court set is won against a club's champion by an athlete of a
 * given strength. These are what-if states for measuring the court, not careers: nothing of them is saved or paid.
 * Run: node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/qa/pre-crown-strength.ts [sets per cell] [mode]
 * mode: nothing or a club number (the grid of attributes and kit), `shape`, `shape talent` (same total, other shapes and
 * tactics at club 3), `harder [club]` (a champion with more on the card).
 */
import { newGame } from '../economy-pilot/playable';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';
import { CONVERGENCE_SCALE, type SportingSetup } from '../../src/experimental/livePractice/sportingSetup';
import { rivalPolicyForChampion } from '../../src/experimental/livePractice/d23RivalAdapter';
import { LAW_STYLES } from '../../src/experimental/livePractice/courtLaw';
import { archiveModelsFor, ARCHIVE_SLOTS, type ArchiveProgress } from '../../src/experimental/bplus/archive';
import { kitPoints } from '../../src/experimental/bplus/kitPoints';
import { rawKitPointsV7 } from '../../src/experimental/bplus/integerRarityPoolV7';
import { styleForPlan } from '../../src/experimental/livePractice/sportingSetup';
import type { MatchPlan } from '../../src/core/match/rallyTrace';
import { ROAD_TITLE_AT } from '../../src/experimental/longTerm/preCrownRoad';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';

export const ROAD_MARKS = { sportMasteryFreshV1: 1, arenaWinTourTestV1: 1, ratingTestV1: 1, preCrownTestV1: 1 } as const;
/** The profile a new ordinary career of the release build gets, with the road TEST. */
export const roadGame = (authority: MemoryAuthority) =>
  newGame(authority, 'rpg3', false, false, 2, true, true, true, true, false, true, false, false, false, true, ROAD_MARKS);

const sets = Number(process.argv[2]) || 200;
function playOut(setup: SportingSetup): LiveMatchRecorder {
  const set = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!set.finished) { const p = set.newPoint(); while (!p.result && set.withinBudget(p)) p.step(null, null); set.complete(p); }
  return set;
}
/**
 * Two real prepared sets of one fresh road career: its first Open set and its first Championship final. The career is
 * played on court by the ordinary writes until the final is due. The diagnostic only changes who stands on court.
 */
export async function realSetups(born: number): Promise<{ open: SportingSetup; final: SportingSetup }> {
  const career = roadGame(new MemoryAuthority());
  let snapshot = await career.open(born), open: SportingSetup | undefined;
  const write = async (action: Parameters<typeof career.writeSnapshot>[1], at: number) => {
    const result = await career.writeSnapshot(snapshot, action, at);
    if (result.status !== 'applied') throw new Error(`${action.type}: ${result.status}`);
    snapshot = result.snapshot;
  };
  for (let n = 1; n < 200; n++) {
    const at = born + n * 3_600_000;
    if (!snapshot.save.delta.roadV1!.active) await write({ type: 'road-enter', event: snapshot.save.ratingV1!.rating >= ROAD_TITLE_AT[0] ? 'title' : 'open' }, at);
    await write({ type: 'prepare', road: true, args: [false, 'balanced'] }, at);
    const setup = preparedLiveSetup(snapshot.save.delta, snapshot.save.rpg)!;
    open ??= setup;
    if (setup.champion) return { open, final: setup };
    await write({ type: 'rated-start', reservation: snapshot.save.reservation! }, at);
    const set = playOut(setup), record = set.build(), reservation = snapshot.save.reservation!;
    if (await career.write(snapshot, { type: 'checkpoint', checkpoint: set.checkpoint(), finished: record }) !== 'applied') throw new Error('checkpoint');
    if ((await career.settle(record, reservation, at)).status !== 'applied') throw new Error('settle');
    snapshot = await career.open(born);
  }
  throw new Error('no final');
}
export function winRate(setup: SportingSetup, n: number): number {
  let won = 0;
  for (let i = 0; i < n; i++) {
    won += Number(playOut({ ...setup, seed: `diag:${i}` }).build().outcome.winner === 'near');
  }
  return Math.round(100 * won / n);
}
type Axes = { power: number; agility: number; control: number };
const flat = (n: number): Axes => ({ power: n, agility: n, control: n });
export type Strength = Readonly<{ /** Which club's champion is met. */ chapter: number; /** Athlete's attributes with talent ranks. */ bare: number | Axes;
  /** A real worn kit: the first model of every slot of one grade, at a mastery level. */ kit?: Readonly<{ grade: 'common' | 'rare' | 'epic' | 'legendary'; level: 1 | 2 | 3 | 4 | 5 }>; far?: Axes; /** Talent points, as the shape law of the set reads them. */ ranks?: Axes }>;
/**
 * The same set with another athlete against a club's champion. The court builds the near pair from the kit law of the
 * setup (the athlete's bare attributes, the kit's points and the partner's step from the athlete), so that is what is
 * changed. Give a real Open set to meet the champion as an Open does, or a real title set for the Championship final.
 */
export function withStrength(setup: SportingSetup, x: Strength): SportingSetup {
  const [hero, partner, a, b] = setup.athletes, champion = FRONTIERS[x.chapter]!.champion, name = champion.name, kit = setup.kitLawV1!;
  const bare = typeof x.bare === 'number' ? flat(x.bare) : x.bare, far = x.far ?? champion.axes, { roadFoeV1: _foe, thirdPairV1: _third, ...plain } = setup;
  return { ...plain, frontierIndex: x.chapter, rivalName: name, styles: { ...setup.styles, far: LAW_STYLES[name]! },
    ...(setup.champion ? {} : { roadFoeV1: { id: 'champion', name, style: 'power' as const, axes: far } }), opponentPolicyV1: rivalPolicyForChampion(name)!,
    ...(setup.depthLawV1 && x.ranks ? { depthLawV1: { ...setup.depthLawV1, ranks: x.ranks } } : {}),
    ...dressed(x.kit), kitLawV1: { ...kit, bare, points: kitPoints(dressed(x.kit).unifiedKitV1.map(item => ({ ...item, integerV7: 1 as const }))) },
    athletes: [hero, partner, { ...a, name: name.split(' & ')[0]!, permanent: far, effective: far }, { ...b, name: name.split(' & ')[1]!, permanent: far, effective: far }] };
}

/** The kit of a setup with its court endurance, as a prepared set freezes it. */
export function dressed(x: Strength['kit']): { unifiedKitV1: NonNullable<SportingSetup['unifiedKitV1']>; gearEnduranceV2: number } {
  const models = archiveModelsFor({ rarityPoolV1: 7 } as ArchiveProgress);
  const unifiedKitV1 = x ? ARCHIVE_SLOTS.flatMap(slot => models.find(m => m.slot === slot && m.grade === x.grade) ?? []).map(m => ({ id: m.id, level: x.level })) : [];
  return { unifiedKitV1, gearEnduranceV2: rawKitPointsV7(unifiedKitV1.map(item => ({ ...item, integerV7: 1 as const }))).endurance };
}

async function main() {
  const { open, final } = await realSetups(Date.UTC(2026, 11, 28, 8));
  console.log(`sets per cell ${sets}; Auto, balanced plan; athlete without talent points`);
  // Third word "harder": what a stronger champion card would do to a developed athlete and to one who never develops.
  if (process.argv[3] === 'harder') {
    for (const chapter of process.argv[4] ? [Number(process.argv[4]) - 1] : [2, 3]) for (const add of [0, 2, 4, 6]) {
      const card = FRONTIERS[chapter]!.champion.axes, far = { power: card.power + add, agility: card.agility + add, control: card.control + add };
      const rate = (bare: number, kit?: Strength['kit']) => winRate(withStrength(final, { chapter, bare, kit, far }), sets);
      console.log(`club ${chapter + 1} | champion +${add} each | developed (attributes with talent 22, epic kit) ${rate(22, { grade: 'epic', level: 1 })}% | part developed (19, rare kit) ${rate(19, { grade: 'rare', level: 1 })}% | never develops (16, no kit) ${rate(16)}%`);
    }
    return;
  }
  // Third word "shape": what a shape of the same total is worth at club 3, and what each tactic does.
  if (process.argv[3] === 'shape') {
    const level = 19, cell = (name: string, x: Strength, plan?: MatchPlan) => {
      const set = (base: SportingSetup) => { const y = withStrength(base, x); return plan ? { ...y, styles: { ...y.styles, near: styleForPlan(plan) } } : y; };
      console.log(`club 3 | ${name} | open ${winRate(set(open), sets)}% final ${winRate(set(final), sets)}%`);
    };
    const even = { chapter: 2, bare: level };
    if (process.argv[4] === 'talent') {
      cell('no talent points', even);
      cell('2/2/2 talent points', { ...even, ranks: flat(2) });
      for (const a of ['power', 'agility', 'control'] as const) cell(`6 talent points in ${a}`, { ...even, ranks: { ...flat(0), [a]: 6 } });
      return;
    }
    cell('even 19/19/19', even);
    for (const a of ['power', 'agility', 'control'] as const) cell(`${a} +6, others -3`, { chapter: 2, bare: { ...flat(level - 3), [a]: level + 6 } });
    for (const plan of ['net_pressure', 'patient_defense'] as const) cell(`even, plan ${plan}`, even, plan);
    return;
  }
  const only = process.argv[3] === undefined ? undefined : Number(process.argv[3]) - 1;
  const gear = [['no kit', undefined], ['rare I', { grade: 'rare', level: 1 }], ['legendary V', { grade: 'legendary', level: 5 }]] as const;
  for (let chapter = 0; chapter < 4; chapter++) {
    if (only !== undefined && chapter !== only) continue;
    const champion = FRONTIERS[chapter]!.champion.axes, sum = champion.power + champion.agility + champion.control;
    for (const level of [[6, 10, 14], [10, 16, 22], [13, 19, 25], [16, 22, 28]][chapter]!) {
      console.log(`club ${chapter + 1} champion ${sum} | athlete ${level} each | ` + gear.map(([name, kit]) =>
        `${name}: open ${winRate(withStrength(open, { chapter, bare: level, kit }), sets)}% final ${winRate(withStrength(final, { chapter, bare: level, kit }), sets)}%`).join(' | '));
    }
  }
}
if (process.argv[1]?.endsWith('pre-crown-strength.ts')) void main();
