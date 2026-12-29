/** Late-career QA carriers: a disposable career played on court by Auto until the Crown and a few sets beyond.
 * Every step is a legal game action (collect, buy, wear, develop, allocate) and every set is settled with its claim;
 * nothing is granted or edited. Usage: tsx atlas-crown-carriers.mts <empty folder> [career number] [set cap] */
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { newGame } from '../economy-pilot/playable';
import { BASE_SEED } from '../economy-pilot/trace';
import { archiveModel } from '../../src/experimental/bplus/archive';
import { configOf } from '../../src/experimental/incrementalV02/state';
import { TRACKS, globalOrdinal, movePrice, price, tierCap } from '../../src/experimental/incrementalV02/economy';
import type { IncSave } from '../../src/experimental/incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import type { CandidateAction } from '../../src/experimental/liveSettlement/candidateCareer';
import { CANDIDATE_SLOT } from '../../src/experimental/liveSettlement/candidateSave';
import type { ClaimRow } from '../../src/experimental/liveSettlement/claims';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import { canPlayChampion, improveDeltaAxis, prepareDeltaMatch } from '../../src/experimental/w19/deltaEngine';
import { availableSp } from '../../src/lib/legacies/progression';

const out = process.argv[2]!, number = Number(process.argv[3] ?? 0), cap = Number(process.argv[4] ?? 90), MINUTE = 60_000;
const AXES = ['power', 'agility', 'control'] as const;
async function main() {
  assert(out, 'Give an output folder'); mkdirSync(out, { recursive: true }); assert(!readdirSync(out).some(f => f.startsWith('crown')), 'Do not overwrite carriers');
  const seed = BASE_SEED + number, authority = new MemoryAuthority(), claims: ClaimRow[] = [];
  const g = newGame(authority, 'rpg3', false, false, 2, true, true, true, true, false);
  let s = await g.open(seed);
  const save = () => s.save as IncSave;
  const act = async (action: CandidateAction) => { const done = await g.write(s, action) === 'applied'; if (done) s = await g.open(save().delta.clockMs); return done; };
  const keep = async (name: string) => { const row = await authority.read(CANDIDATE_SLOT); writeFileSync(join(out, `${name}.json`), JSON.stringify({ row, claims })); console.log(name, 'set', save().delta.matchSeq, 'claims', claims.length, 'home', save().inc!.tier + 1); };
  let after = -1;
  for (let n = 1; n <= cap && after < 6; n++) {
    await act({ type: 'advance', now: save().delta.clockMs + 5 * MINUTE + (n % 12 === 0 ? 480 * MINUTE : 0) });
    await act({ type: 'ext', op: { op: 'collect' } }); await act({ type: 'ext', op: { op: 'content' } });
    let budget = save().delta.athlete.economy.cashCents * .6;
    for (;;) {
      const inc = save().inc!, cfg = configOf(inc), track = TRACKS.filter(k => inc.local[k] < tierCap(cfg, inc.tier)).sort((a, b) => inc.local[a] - inc.local[b])[0];
      const cost = track ? price(cfg, globalOrdinal(cfg, inc.tier, inc.local[track])) : movePrice(cfg, inc.tier);
      if (cost === null || cost > budget || !await act({ type: 'ext', op: track ? { op: 'buy', track, count: 1 } : { op: 'move' } })) break;
      budget -= cost;
    }
    for (const axis of AXES) if (improveDeltaAxis(save().delta, axis) !== save().delta) await act({ type: 'develop', change: state => improveDeltaAxis(state, axis) });
    while (availableSp(save().rpg!) > 0 && await act({ type: 'allocate', axis: AXES[n % 3]! }));
    while (await act({ type: 'buy' }));
    for (const id of save().delta.archive?.owned ?? []) {
      const worth = (model: typeof id) => Object.values(archiveModel(model).bonus).reduce((a, b) => a + b, 0), worn = save().delta.archive!.equipped[archiveModel(id).slot];
      if (!worn || worth(id) > worth(worn)) await act({ type: 'equip', model: id });
    }
    const before = save().delta, crowned = before.cleared >= FRONTIERS.length;
    const action = crowned ? { type: 'prepare', args: [false, 'balanced', undefined, false, prepareDeltaMatch(before, false, 'balanced').draft?.rivalName], postCrownLive: true } : { type: 'prepare', args: [canPlayChampion(before), 'balanced'] };
    assert(await act(action as unknown as CandidateAction), `prepare refused at set ${n}`);
    const recorder = new LiveMatchRecorder(preparedLiveSetup(save().delta, save().rpg!)!, CONVERGENCE_SCALE), reservation = save().reservation!;
    while (!recorder.finished) { const point = recorder.newPoint(); while (!point.result && recorder.withinBudget(point)) point.step(null, null); recorder.complete(point); }
    const record = recorder.build();
    assert(await act({ type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: record }));
    assert.equal((await g.settle(record, reservation)).status, 'applied');
    const claim = await authority.claim(record.slot); assert(claim?.state === 'applied'); claims.push(claim);
    s = await g.open(save().delta.clockMs);
    if (!crowned && canPlayChampion(save().delta) && save().delta.cleared === FRONTIERS.length - 1) await keep('crown-call');
    if (save().delta.cleared >= FRONTIERS.length) { after++; if (after === 0) await keep('crown-won'); if (after === 6) await keep('crown-after'); }
  }
  console.log('career', number, 'sets', save().delta.matchSeq, 'clubs', save().delta.cleared);
}
void main();
