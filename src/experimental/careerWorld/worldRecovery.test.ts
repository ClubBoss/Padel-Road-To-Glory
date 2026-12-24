import { expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { MemoryAuthority } from '../liveSettlement/authority';
import { DEEDS, rankFor, renown, type CareerBlock } from '../careerReputation/model';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { passiveCapacity, validInc } from '../incrementalV02/state';
import { freshWorldBlock } from './model';

it('recovers only a damaged World journal without losing legitimately banked perk income', async () => {
  const extension = incExtension('phase2-200', 2, 'rpg3', true, true, true);
  const initial = extension.prepareInitial!((await newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true).open(6423)).save) as IncSave;
  const career: CareerBlock = { v: 1, log: [], perks: [], projects: 0 };
  for (const d of DEEDS) {
    if (rankFor(renown(career)) >= 2) break;
    career.log.push([d.id, 1]);
  }
  career.perks = ['dawn-drills', 'reliable-agent'];
  const d = { ...initial.delta, matchSeq: 1 };
  const inc = { ...initial.inc!, fans: 10000, fansFrom:{matches:10000,content:0}, seen: {...initial.inc!.seen,matchSeq:1}, career,
    world: { ...freshWorldBlock(d), singleDrillOnly: true as const } };
  const max = passiveCapacity(inc, d), base = passiveCapacity({...inc,career:{...career,perks:[]}}, d);
  expect(max).toBeGreaterThan(base);
  const reference = extension.reconcile({...initial,unifiedCareerWorldV1:1,delta:d,inc:{...inc,bankCents:max}} as IncSave) as IncSave;
  expect(validInc(reference.inc, d)).toBe(true);
  const bad = { ...reference, inc:{ ...reference.inc!, world:{ ...reference.inc!.world!, titles:[['bad']] } } } as unknown as IncSave;
  const actual = extension.reconcile(bad) as IncSave;
  expect(actual.inc!.bankCents).toBe(reference.inc!.bankCents);
  expect(actual.delta).toEqual(reference.delta);
  expect(actual.inc).toEqual(reference.inc);
  expect(actual.incQuarantine?.at(-1)?.refundedCents).toBe(0);
  expect(extension.reconcile(actual)).toEqual(actual);
  // Corruption in the economy itself must still go through existing salvage.
  const both = extension.reconcile({ ...bad,inc:{ ...bad.inc!,fans:-1 } } as IncSave) as IncSave;
  expect(both.inc!.recovered).toBeGreaterThan(0);
  expect(both.inc!.fans).toBeGreaterThanOrEqual(0);
});
