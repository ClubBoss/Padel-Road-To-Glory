/**
 * Is equipment worth having, does a career without it still walk to the Crown, and is the partner of the athlete's own level?
 * Hundreds of careers with the real rewards, cases, training and settlement; only the rally is replaced by the measured win curve
 * of docs/player-formula-1.md. `npm run -s career:court -- --gear=none|first|best` plays the same question on court.
 *
 *   npm run -s gear:value -- [--careers=60] [--sets=120] [--law=1|0] [--from=0]      careers by habit: sets to the Crown
 *   npm run -s gear:value -- --late [--careers=4] [--sets=300]                       after the Crown: what opened cases add to the kit
 *   npm run -s gear:value -- --items                                                each item: rating points it adds in its slot
 */
import { newGame, playCareer } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { ARCHIVE_SLOTS, archiveModel, archivePurchaseAllowed, archiveTier, buyArchiveCase, equipArchiveModel, type ArchiveLoadout, type ModelId } from '../src/experimental/bplus/archive';
import { itemPoints, kitItems, kitPoints } from '../src/experimental/bplus/kitPoints';
import { ordinaryAthlete } from '../src/experimental/careerWorld/courtNumbers';
import { ordinaryKitBonus } from '../src/experimental/waveX2/gearCompare';
import { incExtension, type IncSave } from '../src/experimental/incrementalV02/extension';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { advanceCandidate } from '../src/experimental/liveSettlement/candidateCareer';
import { kitLawOf } from '../src/experimental/liveSettlement/deltaAdapter';
import { courtLawAxis, courtLawBuilds, LAW_STYLES, matchFormat, PLAN_EDGE_SKILL } from '../src/experimental/livePractice/courtLaw';
import { dressedCourt } from '../src/experimental/livePractice/kitLaw';
import { ratingOf, strengthOfCourt, winChance, worthAt, type PlayerType } from '../src/experimental/livePractice/playerFormula';
import { PARTNER_TYPE, typeOfPair } from '../src/experimental/livePractice/playerTypes';
import type { PrimaryAxes } from '../src/core/types';
import { getPartnerGrowth } from '../src/core/progression/partnerGrowth';
import { Mulberry32Rng } from '../src/adapters/rng/prng';
import { startHomeProgram } from '../src/experimental/v10c/development';
import { canPlayChampion, deltaRival, improveDeltaAxis, lockDeltaTactic, prepareDeltaMatch, settleDeltaSportingScore, type DeltaState } from '../src/experimental/w19/deltaEngine';
import { allocate, availableSp, creditSet, type RpgState } from '../src/lib/legacies/progression';

const arg = (name: string, fallback: number) => Number(process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback);
const AXES = ['power', 'agility', 'control'] as const;
/** `none` wears nothing, `first` keeps the first item of each slot, `free` wears the best but never opens a bought case, `best` opens everything. */
const HABITS = ['none', 'first', 'free', 'best'] as const;
type Habit = typeof HABITS[number];
const worth = (id: ModelId) => { const p = itemPoints({ id, level: 1 }); return AXES.reduce((sum, a) => sum + p[a], 0); };
/** A short match is decided by less than a set: the share of the rating gap that shows. */
const SHOWN = { points3: .4, games1: .5, games2: .7, games3: .85, set: 1 } as const;
/** Careers played on court win a little less often than the curve at equal ratings: 42 of 100 sets. */
const HOUSE = 40;

function ratings(d: DeltaState, rpg: RpgState, champion: boolean, law: boolean) {
  const rival = deltaRival(d, champion), athlete = ordinaryAthlete(d, rpg), old = ordinaryKitBonus(d.archive, d.archive!.equipped), dressed = { power: athlete.axes.power + old.power, agility: athlete.axes.agility + old.agility, control: athlete.axes.control + old.control }, partner = getPartnerGrowth(d.athlete, d.athlete.selectedPartnerId).effectiveAxes;
  const far = LAW_STYLES[rival.name] ?? 'balanced', b = courtLawBuilds({ courtLawV1: 1, shotSkillV1: 1, partnerMannerV1: 1, partnerId: d.athlete.selectedPartnerId, rivalName: rival.name, frontierIndex: Math.min(3, d.cleared), champion, chemistry: 50,
    styles: { near: 'balanced', far }, athletes: [dressed, partner, rival.axes, rival.axes].map(effective => ({ effective })), ...(law ? { kitLawV1: kitLawOf(d, rpg, d.archive!.equipped, d.athlete.selectedPartnerId) } : {}) });
  // The balanced plan's edge is no part of a player, and a type's perk is worth what was paid for it.
  const edge = PLAN_EDGE_SKILL[far].balanced, mates = PARTNER_TYPE[d.athlete.selectedPartnerId]!, foes = typeOfPair(rival.name, far);
  const elo = (x: typeof b.alex, plan: number, type?: PlayerType) => { const own = strengthOfCourt({ power: x!.power, agility: x!.agility - plan, control: x!.control - plan }); return ratingOf(own + (type ? worthAt(type, own + worthAt(type, own)) : 0)); };
  return { alex: elo(b.alex, edge), mate: elo(b.mateo, edge, mates), rival: elo(b.mia, 0, foes) };
}
async function career(seed: number, habit: Habit, sets: number, law: boolean, toCrown: boolean) {
  const ext = incExtension('phase2-200', 2, 'rpg3', true, true, true), luck = new Mulberry32Rng(`${seed}:gear-value`), gaps: number[] = [];
  let save = (await newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true, true).open(seed)).save as IncSave, crown = 0, run = 0, longest = 0;
  for (let n = 1; n <= sets && !(toCrown && crown); n++) {
    if (n % 6 === 0) save = { ...save, delta: startHomeProgram(save.delta, AXES[n / 6 % 3]!) };
    save = ext.reconcile(ext.advanced(save, advanceCandidate(save, save.delta.clockMs + 300_000 + (n % 12 ? 0 : 28_800_000), ext.progression?.(save)))) as IncSave;
    let d = save.delta, rpg = save.rpg!;
    for (let k = 0; k < 3; k++) d = improveDeltaAxis(d, AXES[(n + k) % 3]!);
    if (availableSp(rpg) > 0) rpg = allocate(rpg, AXES[n % 3]!);
    const tier = archiveTier(d.cleared);
    while (habit === 'best' && archivePurchaseAllowed(d, tier, { kind: 'sport' }, d.archive!.revision)) d = buyArchiveCase(d, tier, { kind: 'sport' }, d.archive!.revision);
    if (habit !== 'none') for (const id of d.archive!.owned) {
      const worn = d.archive!.equipped[archiveModel(id).slot];
      if (!worn || habit !== 'first' && worth(id) > worth(worn)) d = equipArchiveModel(d, id, d.archive!.revision);
    }
    const champion = d.cleared < 4 && canPlayChampion(d), r = ratings(d, rpg, champion, law), format = matchFormat({ courtLawV1: 1, seq: n, frontierIndex: Math.min(3, d.cleared), champion });
    gaps.push(r.mate - r.alex);
    const won = luck.next() < winChance((r.alex + r.mate) / 2 - HOUSE, (r.alex + r.mate) / 2 - HOUSE + ((r.rival - (r.alex + r.mate) / 2 + HOUSE) * SHOWN[format]));
    if (d.cleared < 4) {
      const draft = lockDeltaTactic(prepareDeltaMatch(d, champion, 'balanced'), 'balanced'), marked = { ...draft, draft: { ...draft.draft!, courtLawV1: 1 as const } };
      d = settleDeltaSportingScore(marked, { winner: won ? 'player_pair' : 'opponent_pair', finalScore: { setsPlayer: Number(won), setsOpponent: Number(!won), gamesPlayer: won ? 6 : 4, gamesOpponent: won ? 4 : 6 } } as never);
      if (d.matchSeq !== n) throw new Error(`set ${n} did not settle`);
    }
    rpg = creditSet(rpg, { id: `gear:${n}`, won }); run = won ? 0 : run + 1; longest = Math.max(longest, run);
    save = ext.reconcile({ ...save, delta: d, rpg }) as IncSave;
    if (d.cleared === 4 && !crown) crown = n;
  }
  return { crown, longest, gaps };
}
const middle = (x: number[], q = .5) => [...x].sort((a, b) => a - b)[Math.floor((x.length - 1) * q)]!;

function items() {
  // An athlete in the middle of the third club: what the item adds to an empty slot, and its share of the best item of that slot.
  const bare = { power: 13, agility: 12, control: 12 }, zero = { power: 0, agility: 0, control: 0 }, base = strengthOfCourt(dressedCourt(bare, zero));
  for (const slot of ARCHIVE_SLOTS) console.log(slot.padEnd(10), [1, 2, 3, 4].map(tier => ['common', 'rare', 'epic', ...(tier > 2 ? ['legendary'] : [])].map(grade => {
    const at = (level: 1 | 5) => Math.round((strengthOfCourt(dressedCourt(bare, itemPoints({ id: `${tier}:${slot}:${grade}` as ModelId, level }))) - base) * 13.4);
    return `${grade[0]} +${at(1)}/${at(5)}`; }).join(' ')).join(' | '));
}
/** Whole simulated careers: the best kit from free cases only against the kit from all opened ones, in rating points on court. */
async function late(careers: number, sets: number) {
  const marks = [10, 25, 50, 100, 150, 200, 300].filter(n => n <= sets), best = (ids: readonly ModelId[]) => ids.reduce<ArchiveLoadout>((kit, id) => { const slot = archiveModel(id).slot, worn = kit[slot]; return !worn || worth(id) > worth(worn) ? { ...kit, [slot]: id } : kit; }, {});
  const rows = marks.map(() => [] as number[][]);
  for (let i = 0; i < careers; i++) await playCareer(BASE_SEED + i, 'returning', 'rpg3', sets, 'mixed', save => {
    const at = marks.indexOf(save.delta.matchSeq); if (at < 0) return;
    const d = save.delta, p = d.archive!, bare = ordinaryAthlete(d, save.rpg, {}).axes, elo = (axes: PrimaryAxes) => 13.4 * strengthOfCourt(axes), none = elo(dressedCourt(bare, { power: 0, agility: 0, control: 0 }));
    const gifts = p.cases.filter(c => c.kind === 'earned'), free = best(gifts.flatMap(c => c.draws.map(x => x.id))), all = best(p.owned);
    const before = (kit: ArchiveLoadout, cases: typeof p.cases) => { const g = ordinaryKitBonus({ ...p, cases }, kit); return elo({ power: courtLawAxis(bare.power + g.power), agility: courtLawAxis(bare.agility + g.agility), control: courtLawAxis(bare.control + g.control) }) - none; };
    const now = (kit: ArchiveLoadout, cases: typeof p.cases) => elo(dressedCourt(bare, kitPoints(kitItems({ ...p, cases }, kit)))) - none;
    rows[at]!.push([p.cases.length - gifts.length, before(free, gifts), before(all, p.cases), now(free, gifts), now(all, p.cases)]);
  }, marks, .6, 'top', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: true, unified: true });
  const mean = (at: number, k: number) => Math.round(rows[at]!.reduce((sum, r) => sum + r[k]!, 0) / rows[at]!.length);
  marks.forEach((n, at) => console.log(`set ${String(n).padStart(3)}: cases opened ${mean(at, 0)} | kit added before the curve: free +${mean(at, 1)}, opened +${mean(at, 2)} | kit law 1: free +${mean(at, 3)}, opened +${mean(at, 4)}`));
}
async function main() {
  if (process.argv.includes('--late')) return late(arg('careers', 4), arg('sets', 300));
  if (process.argv.includes('--items')) return items();
  const careers = arg('careers', 60), sets = arg('sets', 120), law = arg('law', 1) === 1, from = arg('from', 0);
  for (const habit of HABITS) {
    const rows = []; for (let i = from; i < from + careers; i++) rows.push(await career(BASE_SEED + i, habit, sets, law, true));
    const done = rows.map(r => r.crown || sets + 1), gaps = rows.flatMap(r => r.gaps);
    console.log(`${habit.padEnd(5)} Crown after ${middle(done)} sets (quarter ${middle(done, .25)}-${middle(done, .75)}), not in ${sets}: ${rows.filter(r => !r.crown).length} of ${careers}, longest losing run ${middle(rows.map(r => r.longest))}, partner against Alex ${middle(gaps, .05)}..${middle(gaps, .95)}`);
  }
}
void main();
