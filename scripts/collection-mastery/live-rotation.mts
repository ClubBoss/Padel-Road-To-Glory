/** Earned-career evidence for the converged profile: Manual Glass Counter V4 + Regional rotation + Career Reputation.
 * A Quick career from the deterministic harness is marked for this profile in disposable memory, then every ranked match is a
 * full signed Live set through the real authority, with a reload after every write. A scripted player, not a human.
 * Run: npx tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/collection-mastery/live-rotation.mts <seedOffset> <startSet> <regionals> <out.json> [glass|auto|compare] [world]
 * `world` runs the Career World TEST block too: the player always works on the first open mentor lesson and queues every drill place.
 * `compare` settles nothing: it replays the same ordinary setups under V3 and V4 with the same deliberate gesture. */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { playCareer } from '../economy-pilot/playable';
import { BASE_SEED } from '../economy-pilot/trace';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer, type CandidateAction } from '../../src/experimental/liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from '../../src/experimental/liveSettlement/candidateSave';
import { incExtension, type IncSave } from '../../src/experimental/incrementalV02/extension';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { D23_MANUAL_GLASS_CAREER_KERNEL, LiveMatchRecorder, verifyLiveRecord } from '../../src/experimental/liveSettlement/record';
import { restoreCheckpoint } from '../../src/experimental/liveSettlement/isolation';
import { CONVERGENCE_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { rankedCupAccess, rankedCupBinding, rankedRegionalCupAccess, type RankedCupTier } from '../../src/experimental/longTerm/rankedCup';
import { rankedEventBinding } from '../../src/experimental/longTerm/rankedWorld';
import { rebuildReviewKey, respecPriceCents } from '../../src/lib/legacies/specializationRebuild';
import { availableSp, techniqueEquippedV1 } from '../../src/lib/legacies/progression';
import { readSetForm, rememberSetForm } from '../../src/experimental/careerWorld/model';
import { nextLessons } from '../../src/experimental/careerWorld/lessons';
import { cupTitles, nextDeeds, rankFor, renown } from '../../src/experimental/careerReputation/model';

const [off = '0', start = '150', regionals = '6', out, mode = 'glass', layer] = process.argv.slice(2), worldOn = layer === 'world';
let form: ReturnType<typeof readSetForm> | undefined;
const make = (a: MemoryAuthority, reputation = true) => new CandidateCareer(a, true, true, { ...incExtension('phase2-200', 2, 'rpg3', reputation, reputation && worldOn), ...(worldOn && reputation ? { verified: (record, points) => { rememberSetForm(record, points); form = readSetForm(points); } } : {}) }, true, false, {
  integratedRpgV1: true, integratedDepthPilot: true, staminaCareer: true, crownMastery: true, equipmentMastery: true, outfitStyles: true, outfitPacing: true,
  techniqueMastery: true, athleteDevelopment: 3, clubRevisit: true, economyPilot: true, incremental3: true, a633Career: 2, premiumJourney: 3, controlJourney: true,
  visionLongTerm: 7, rankedRosterPolicy: 2, partnerGrowthV1: 1, upgradeTarget: 2, regionalRotationV1: 1, manualServiceCareer: 4 });
let source: IncSave | undefined;
await playCareer(BASE_SEED + Number(off), 'returning', 'rpg3', Number(start), 'mixed', s => { source = s; }, [Number(start)], .6, 'top', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: worldOn, queue: worldOn });
const a = new MemoryAuthority();
await a.adopt(CANDIDATE_SLOT, encodeCandidate({ ...source!, manualServiceCareerV1: 4, regionalRotationV1: 1 } as never));
let s = await make(a).open();
const g = make(a), inc = () => (s.save as IncSave).inc!, log0 = inc().career!.log.length, startSeq = s.save.delta.matchSeq;
const act = async (action: CandidateAction) => { const status = await g.write(s, action); assert.equal(status, 'applied', JSON.stringify(action)); s = await make(a).open(); };
if (s.save.delta.development?.home) await act({ type: 'advance', now: s.save.delta.clockMs + 1_200_000 }); // Ranked events wait for a running drill, as for a player.
if (s.save.delta.tour?.active) await act({ type: 'cancelTour' });

type Row = { seq: number; kind: string; rival: string; won: boolean; score: unknown; asked: number; counters: number; counterPoints: number; form?: typeof form; points: number; pointsWon: number; cash: number; newDeeds: string[] };
const equipped = () => techniqueEquippedV1(s.save.rpg!, 'glass_counter');
const claims: unknown[] = [], rows: Row[] = [], maxPoint: number[] = [];
/** One point. The scripted player waits for the ball to come off the glass, then asks for a counter in one direction. */
const playPoint = (rec: LiveMatchRecorder, manual: boolean) => {
  const p = rec.newPoint(); let held = false, steps = 0, asked = 0;
  while (!p.result && rec.withinBudget(p)) {
    const me = p.athletes[0]!, was = held;
    held = manual && (Boolean(p.hits > 1 && p.ball.offGlass && p.ball.hitter !== 'near' && !me.stroke) || Boolean(held && me.stroke?.explicit && !me.stroke.madeContact)); if (held && !was) asked++;
    p.step(null, held ? { x: .55, y: -.75 } : null, held ? { held: true } : undefined); steps++;
  }
  assert(p.result, 'point ran out of budget');
  const used = p.events.filter(e => e.kind === 'stroke' && e.technique === 'glass_counter' && e.requested === 'pressure').length;
  rec.complete(p);
  return { mine: p.result!.winner === 'near', used, asked, steps };
};
const live = async (kind: string, action: CandidateAction) => {
  await act(action);
  const setup = preparedLiveSetup(s.save.delta, s.save.rpg!)!, reservation = s.save.reservation!, before = s.save.delta, deeds = inc().career!.log.length;
  let rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE), asked = 0, counters = 0, counterPoints = 0, points = 0, pointsWon = 0;
  while (!rec.finished) {
    const q = playPoint(rec, equipped()); points++; pointsWon += Number(q.mine); asked += q.asked; counters += q.used; counterPoints += Number(q.used > 0 && q.mine); maxPoint.push(q.steps);
    if (rec.attempts.length === 1 && !rec.finished) { // Leave the match after its first point and come back.
      const cp = rec.checkpoint(); await act({ type: 'checkpoint', checkpoint: cp });
      rec = restoreCheckpoint(s.save.interrupted!.checkpoint, setup, CONVERGENCE_SCALE)!; assert.deepEqual(rec.checkpoint(), cp);
    }
  }
  const record = rec.build(); assert.equal(verifyLiveRecord(record).ok, true); assert.equal(record.kernelVersion === D23_MANUAL_GLASS_CAREER_KERNEL, kind === 'ordinary'); // Ranked events keep their own protected kernel.
  await act({ type: 'checkpoint', checkpoint: rec.checkpoint(), finished: record });
  assert.equal((await g.settle(record, reservation)).status, 'applied'); assert.equal((await g.settle(record, reservation)).status, 'duplicate');
  claims.push(await a.claim(record.slot)); s = await make(a).open();
  assert.equal(s.save.delta.matchSeq, before.matchSeq + 1);
  if (worldOn) {
    const w = inc().world!, m = w.rivals[setup.rivalName]!, row = w.form.at(-1)!;
    assert.equal(w.path?.[0], w.seq, 'the last Live set is drawn from its verified points');
    assert.equal(w.seq, s.save.delta.matchSeq); assert.equal(row[0], w.seq); assert(row[1] > 0); assert.deepEqual(m.last, [w.seq, record.outcome.winner === 'near' ? 1 : 0, record.outcome.finalScore.gamesPlayer, record.outcome.finalScore.gamesOpponent]);
    const open = w.active ? undefined : nextLessons(s.save.delta, w, rankFor(renown(inc().career))).filter(x => !x.lock).sort((x, y) => y.lesson.mentor % 2 - x.lesson.mentor % 2)[0]; // Sofia's and Marco's first lessons need no fixed plan.
    if (open) await act({ type: 'ext', op: { op: 'world-lesson', id: open.lesson.id } });
  }
  rows.push({ seq: s.save.delta.matchSeq, kind, rival: setup.rivalName, won: s.save.delta.wins > before.wins, score: record.outcome.finalScore, asked, counters, counterPoints, form, points, pointsWon, cash: s.save.delta.athlete.economy.cashCents - before.athlete.economy.cashCents, newDeeds: inc().career!.log.slice(deeds).map(([id]) => id) });
};
const world = async () => { await act({ type: 'ranked-world-start' }); do { const b = rankedEventBinding(s.save.rankedWorldV1)!; await live('mini', { type: 'prepare-ranked-world', ordinal: b.ordinal, leg: b.leg, plan: 'balanced', courtSideV1: 'right' }); } while (s.save.rankedWorldV1?.active); };
const cup = async (tier: RankedCupTier) => { await act({ type: 'ranked-cup-start', tier }); do { const b = rankedCupBinding(s.save.rankedCupV1)!; await live(tier, { type: 'prepare-ranked-cup', ordinal: b.ordinal, leg: b.leg, plan: 'balanced', courtSideV1: 'right' }); } while (s.save.rankedCupV1?.active); };
const regional = () => rankedRegionalCupAccess(s.save.delta, s.save.rankedWorldV1, s.save.rankedCupV1, 1);

// The technique opens only after one signed ordinary Live set, exactly as for a player.
await live('ordinary', { type: 'prepare', args: [false, 'balanced', undefined, false, 'Bruno & Alba'], postCrownLive: true, courtSideV1: 'right' });
if (mode !== 'auto') {
  const ranks = s.save.rpg!.ranks, spent = Object.values(ranks).reduce((x, y) => x + y, 0);
  // A respec only refunds points; the plan then spends every one of them again.
  const plan = { power: 0, agility: 3, control: 0, endurance: 0 }; let left = spent + availableSp(s.save.rpg!) - 4; // One point stays free to equip the technique.
  for (const k of ['endurance', 'control', 'power', 'agility'] as const) { const add = Math.min(left, 5 - plan[k]); plan[k] += add; left -= add; }
  assert.equal(left, 0);
  if (s.save.delta.training || s.save.delta.development?.home || s.save.delta.development?.coach) await act({ type: 'advance', now: s.save.delta.clockMs + 3_600_000 });
  const axes = Object.keys(plan) as (keyof typeof plan)[], kept = Object.fromEntries(axes.map(k => [k, Math.min(plan[k], ranks[k])])) as typeof plan;
  await act({ type: 'respec-v2', after: kept, reviewed: rebuildReviewKey(s.save.rpg!, s.save.delta.athlete.createdAtMs, s.save.delta.matchSeq), paidCents: respecPriceCents(s.save.rpg!) });
  for (const k of ['agility', ...axes.filter(x => x !== 'agility')] as const) while (s.save.rpg!.ranks[k] < plan[k]) await act({ type: 'allocate', axis: k });
  await act({ type: 'learn-technique-v1', id: 'glass_counter' });
  if (!techniqueEquippedV1(s.save.rpg!, 'glass_counter')) await act({ type: 'toggle-technique-v1', id: 'glass_counter' });
  assert(techniqueEquippedV1(s.save.rpg!, 'glass_counter'));
}

if (mode === 'compare') {
  const total: Record<string, { sets: number; won: number; points: number; pointsWon: number; counters: number; counterPoints: number }> = {};
  for (const rival of ['Bruno & Alba', 'Santi & Clara']) {
    await act({ type: 'prepare', args: [false, 'balanced', undefined, false, rival], postCrownLive: true, courtSideV1: 'right' });
    const setup = preparedLiveSetup(s.save.delta, s.save.rpg!)!;
    for (let k = 0; k < Number(regionals); k++) for (const [name, version, manual] of [['auto-v4', 4, false], ['glass-v3', 3, true], ['glass-v4', 4, true]] as const) {
      const rec = new LiveMatchRecorder({ ...setup, seed: setup.seed + ':' + k, manualServiceCareerV1: version }, CONVERGENCE_SCALE), t = total[name] ??= { sets: 0, won: 0, points: 0, pointsWon: 0, counters: 0, counterPoints: 0 };
      while (!rec.finished) { const q = playPoint(rec, manual); t.points++; t.pointsWon += Number(q.mine); t.counters += q.used; t.counterPoints += Number(q.used > 0 && q.mine); }
      t.sets++; t.won += Number(rec.build().outcome.winner === 'near');
    }
    await act({ type: 'discard' });
  }
  console.log(JSON.stringify({ off, start, plan: s.save.rpg!.ranks, total })); process.exit(0);
}
let minis = 0, opens = 0; const editions: string[][] = [];
while (!rankedCupAccess(s.save.delta, s.save.rankedWorldV1).ready && minis < 12) { await world(); minis++; }
while (!regional().ready && opens < 25) { await cup('open'); opens++; }
const reason = regional();
for (let i = 0; i < Number(regionals) && reason.ready; i++) {
  const offered = regional(); assert(offered.ready);
  if (i === 1) { // Withdrawing before the first match must not reroll the draw.
    await act({ type: 'ranked-cup-start', tier: 'regional' }); await act({ type: 'ranked-cup-cancel', ordinal: s.save.rankedCupV1!.active!.ordinal }); assert.deepEqual(regional(), offered);
  }
  await cup('regional');
  const done = s.save.rankedCupV1!.completed.at(-1)!; assert.deepEqual(done.roster, offered.roster);
  editions.push(done.roster.map(r => r.name));
}
for (const rival of ['Bruno & Alba', 'Santi & Clara', 'Bruno & Alba']) await live('ordinary', { type: 'prepare', args: [false, 'balanced', undefined, false, rival], postCrownLive: true, courtSideV1: 'right' });
await assert.rejects(make(a, false).open()); // The profile without reputation refuses this save.
const titles = cupTitles(s.save.rankedCupV1), logged = new Map(inc().career!.log);
for (const tier of ['open', 'regional'] as const) { assert.equal(logged.has(`cup-${tier}-1`), Boolean(titles[tier])); if (titles[tier]) { const kind = rows.filter(r => r.kind === tier), first = kind.find((r, i) => i > 0 && r.won && kind[i - 1]!.won && kind[i - 1]!.seq === r.seq - 1)!; assert(logged.get(`cup-${tier}-1`)! >= first.seq); } }
const deeds = inc().career!.log.length, result = { off, mode, start: startSeq, end: s.save.delta.matchSeq, minis, opens, regional: reason.ready ? 'ready' : reason.reason, editions, rows, longestPoint: Math.max(0, ...maxPoint),
  ...(worldOn ? { world: inc().world } : {}), deeds: [log0, deeds], renown: renown(inc().career), next: nextDeeds(s.save.delta, inc()).slice(0, 3).map(d => d.deed.id), veterans: s.save.delta.world!.rivals };
if (out) { writeFileSync(out, JSON.stringify(result)); writeFileSync(out + '.carrier', JSON.stringify({ payload: s.row.payload, claims })); } // The carrier is a QA clone, never a player save.
console.log(JSON.stringify({ off, mode, sets: rows.length, minis, opens, regional: result.regional, titles, newDeeds: rows.flatMap(r => r.newDeeds), editions, won: rows.filter(r => r.won).length, asked: rows.reduce((n, r) => n + r.asked, 0), counters: rows.reduce((n, r) => n + r.counters, 0), deeds: result.deeds, next: result.next }));
