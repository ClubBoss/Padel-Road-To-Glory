import assert from 'node:assert/strict';
import { equipArchiveModel } from '../../src/experimental/bplus/archive';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import {
  improveDeltaAxis,
  lockDeltaTactic,
  prepareDeltaMatch,
  settleDeltaMatch,
  type DeltaState,
} from '../../src/experimental/w19/deltaEngine';

// This carrier only accepts synthetic transitions in this script. It has no runtime entry point.
type BetaEvent = { day: 0 | 1 | 7 } & (
  | { kind: 'first_session' | 'return' | 'gear_equipped' | 'attribute_upgraded' }
  | { kind: 'match_started' | 'reward_received'; match: number }
  | { kind: 'match_ended'; match: number; outcome: 'win' | 'loss' }
);

const events = new Map<string, BetaEvent>();
function record(event: BetaEvent) {
  const identity = 'match' in event ? event.match : event.day;
  const key = `${event.kind}:${identity}`;
  const previous = events.get(key);
  if (previous) {
    assert.deepEqual(event, previous, 'conflicting repeat');
    return;
  }
  events.set(key, event);
}

function recordOutcome(before: DeltaState, after: DeltaState) {
  if (after.matchSeq === before.matchSeq) return;
  assert.equal(after.matchSeq, before.matchSeq + 1);
  assert(after.last);
  record({ kind: 'match_ended', day: 0, match: after.matchSeq,
    outcome: after.last.match.winner === 'player_pair' ? 'win' : 'loss' });
  if (after.archive!.cases.length > before.archive!.cases.length) {
    record({ kind: 'reward_received', day: 0, match: after.matchSeq });
  }
}

function launch(state: DeltaState) {
  const draft = lockDeltaTactic(prepareDeltaMatch(state, false, 'balanced'), 'balanced');
  assert(draft.draft?.selected);
  record({ kind: 'match_started', day: 0, match: draft.draft.seq });
  return draft;
}

const fresh = createArchiveCareer(1_800_000_000_000, 'sport-stable');
record({ kind: 'first_session', day: 0 });
const prepared = launch(fresh);
const settled = settleDeltaMatch(prepared, 'balanced');
recordOutcome(prepared, settled);
recordOutcome(prepared, settled); // Duplicate observation after reload.
const retried = settleDeltaMatch(settled, 'balanced');
assert.equal(retried, settled);
recordOutcome(settled, retried); // Actual second settlement attempt.

const receipt = settled.archive?.cases.at(-1);
assert(receipt?.kind === 'earned');
const item = receipt.draws[0]!.id;
const equipped = equipArchiveModel(settled, item, settled.archive!.revision);
assert(Object.values(equipped.archive!.equipped).includes(item));
record({ kind: 'gear_equipped', day: 0 });
const upgraded = improveDeltaAxis(equipped, 'control');
assert.equal(upgraded.athlete.axes.control, equipped.athlete.axes.control + 1);
record({ kind: 'attribute_upgraded', day: 0 });
launch(upgraded);

// Simulated day-1 return and reload, no synthetic session on day 7.
record({ kind: 'return', day: 1 });
record({ kind: 'return', day: 1 });
const packet = [...events.values()];
assert.deepEqual(packet.map(row => row.kind), [
  'first_session', 'match_started', 'match_ended', 'reward_received',
  'gear_equipped', 'attribute_upgraded', 'match_started', 'return',
]);
const envelope = {
  schemaVersion: 1,
  synthetic: true,
  events: packet,
  counts: {
    firstSession: 1,
    firstMatchStarted: 1,
    firstMatchEnded: 1,
    firstReward: 1,
    secondMatchStarted: 1,
    returnedDay1: Number(packet.some(row => row.kind === 'return' && row.day === 1)),
    returnedDay7: Number(packet.some(row => row.kind === 'return' && row.day === 7)),
  },
};
assert.equal(envelope.counts.returnedDay1, 1);
assert.equal(envelope.counts.returnedDay7, 0);
console.log(JSON.stringify(envelope, null, 2));
