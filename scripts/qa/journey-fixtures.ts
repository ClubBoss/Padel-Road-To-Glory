import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { prepareDeltaMatch, lockDeltaTactic, settleDeltaMatch, improveDeltaAxis, advanceDelta, canPlayChampion, createDelta, type DeltaState } from '../../src/experimental/w19/deltaEngine';
import { startHomeProgram } from '../../src/experimental/v10c/development';
import { archivePurchaseAllowed, buyArchiveCase } from '../../src/experimental/bplus/archive';
import { serializeDelta } from '../../src/experimental/w19/deltaStorage';

const now = 1_800_000_000_000;
const play = (s: DeltaState) => {
  const title = canPlayChampion(s);
  return settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s, title, 'balanced', title && s.cleared === 4 ? 'glass' : undefined), 'balanced'), 'balanced');
};
const fresh = Array.from({ length: 12 }, (_, i) => createArchiveCareer(now - i * 1000, 'sport-stable')).find(s => play(s).last?.match.winner === 'player_pair');
if (!fresh) throw new Error('fixture seeds no longer produce a first career win');

const packet = (s: DeltaState) => ({ raw: serializeDelta(s), seq: s.matchSeq, cash: s.athlete.economy.cashCents,
  housing: s.housing, wins: s.wins, player: s.athlete.createdAtMs, cases: s.archive!.cases.length, ppHalf: s.archive!.ppHalf });
let progressed = fresh;
let loss, prize, duplicate;
const axes = ['power', 'agility', 'control'] as const;
for (let i = 0; i < 90; i += 1) {
  const axis = axes[i % axes.length]!;
  progressed = advanceDelta(startHomeProgram(progressed, axis, true), progressed.clockMs + 5 * 60_000);
  progressed = improveDeltaAxis(progressed, axis);
  const next = play(progressed);
  if (next.matchSeq > progressed.matchSeq && next.last?.match.winner === 'opponent_pair' && progressed.wins > 0) loss ??= packet(progressed);
  progressed = next;
  const request = { kind: 'sport' } as const;
  for (const tier of [1, 2, 3, 4] as const) {
    if (!archivePurchaseAllowed(progressed, tier, request, progressed.archive!.revision)) continue;
    const opened = buyArchiveCase(progressed, tier, request, progressed.archive!.revision);
    const receipt = opened.archive!.cases.at(-1)!;
    const out = { ...packet(progressed), tier, receipt };
    if (receipt.draws[0]!.duplicate) duplicate ??= out;
    else if (progressed.cleared > 0 && progressed.athlete.economy.cashCents >= 2500) prize ??= out;
    progressed = opened;
  }
  if (loss && prize && duplicate && progressed.cleared === 4) break;
}
if (!loss || !prize || !duplicate) throw new Error('matched loss, case and duplicate fixtures required');
writeFileSync(resolve(process.argv[2]!), JSON.stringify({ fresh: packet(fresh), loss, prize, duplicate, endgame: packet(progressed), legacy: serializeDelta(createDelta(prize.player + 30 * 60_000)) }));
