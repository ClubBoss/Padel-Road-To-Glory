import { describe, expect, it } from 'vitest';
import { availableSp } from '../../lib/legacies/progression';
import { archiveBonus, archiveModel, ARCHIVE_SLOTS } from '../bplus/archive';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer, type CandidateAction } from '../liveSettlement/candidateCareer';
import { encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, deltaFrontier, postCrownOrdinaryLivePair } from '../w19/deltaEngine';
import { developmentPreparationTarget, preparationChoice } from './rematchPreparation';
import { mirrorReturnCarry, restoreReturnCarry, returnNotice } from './returnCarry';

class Mem implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
}

// DISPOSABLE ENGINEERING FIXTURE: a career played to four titles with verified Auto Live sets through the real
// authority. Nothing is minted; owned gear comes from earned cases only.
describe('earn → develop → prepare → play, across a return', () => {
  it('carries rival, plan, side and an owned-gear choice into the frozen ordinary Live setup, then retires the plan', async () => {
    const store = new MemoryAuthority();
    const opts = { crownSeries: true, signedTrial: true, integratedRpgV1: true, integratedDepthPilot: true, staminaCareer: true, crownMastery: true } as const;
    const g = new CandidateCareer(store, true, true, incExtension('phase2-200', 2), true, true, opts);
    let now = 1797000023000;
    const open = () => g.open(now);
    const write = async (action: CandidateAction) => g.write(await open(), action);
    const play = async (prepare: CandidateAction) => {
      expect(await write(prepare)).toBe('applied');
      const prep = await open();
      const setup = preparedLiveSetup(prep.save.delta, prep.save.rpg)!;
      const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
      while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); }
      const record = rec.build();
      expect(verifyLiveRecord(record)).toMatchObject({ ok: true });
      if (setup.heroMasteryV1 !== undefined || setup.racketVariantV1 !== undefined)
        expect(await g.write(prep, { type: 'checkpoint', checkpoint: rec.checkpoint(), finished: record })).toBe('applied');
      expect(await g.settle(record, prep.save.reservation!)).toMatchObject({ status: 'applied' });
      now += 60_000;
      return { setup, record };
    };
    for (let i = 0; i < 90 && (await open()).save.delta.cleared < FRONTIERS.length; i += 1) {
      for (let k = 0; k < 4; k += 1) {
        const r = (await open()).save.rpg!;
        const step = !r.learnedAngle ? 'learn-angle' : !r.activeAngle ? 'toggle-angle' : undefined;
        if (step && await write({ type: step }) === 'applied') continue;
        if (availableSp(r) <= 0 || await write({ type: 'allocate', axis: 'control' }) !== 'applied') break;
      }
      now += 30 * 60 * 1000;
      await write({ type: 'advance', now });
      await play({ type: 'prepare', args: [canPlayChampion((await open()).save.delta), 'balanced'] });
    }
    const earned = (await open()).save;
    expect(earned.delta.cleared).toBe(FRONTIERS.length);

    // PREPARE: the player's own choice, as the Matchday stores it (a navigation hint, not a draft).
    const rival = deltaFrontier(earned.delta).ordinaryRivals.map(p => p.name).find(name => postCrownOrdinaryLivePair(earned.delta, name))!;
    const intent = { rivalName: rival, champion: false };
    const target = developmentPreparationTarget(earned.delta, intent, 'live', 'net_pressure', 'right', true)!;
    expect(target).toMatchObject({ rival, plan: 'net_pressure', side: 'right', seq: earned.delta.matchSeq });
    const tab = new Mem(), durable = new Mem(), ns = 'ns';
    tab.setItem(ns + ':rematch-preparation-v1', JSON.stringify(target));
    mirrorReturnCarry(ns, tab, durable);

    // DEVELOP with owned equipment: one earned, unworn model, through the existing equip action.
    const before = archiveBonus(earned.delta.archive!.equipped);
    const owned = earned.delta.archive!.owned.filter(id => archiveModel(id).slot !== 'racket' && earned.delta.archive!.equipped[archiveModel(id).slot] !== id);
    const pick = owned.sort((a, b) => Object.values(archiveModel(b).bonus).reduce((x, y) => x + y) - Object.values(archiveModel(a).bonus).reduce((x, y) => x + y))[0]!;
    expect(ARCHIVE_SLOTS).toContain(archiveModel(pick).slot);
    expect(await write({ type: 'equip', model: pick })).toBe('applied');
    const geared = (await open()).save;
    const after = archiveBonus(geared.delta.archive!.equipped);

    // RETURN: a fresh session gets the same plan back, and it still applies to the authoritative career.
    const warm = new CandidateCareer(store, true, true, incExtension('phase2-200', 2), true, true, opts);
    expect((await warm.open(now)).row.payload).toBe(encodeCandidate(geared));
    const restored = restoreReturnCarry(ns, new Mem(), durable)!;
    expect(restored).toEqual(target);
    const stillValid = Boolean(preparationChoice(geared.delta, restored, true, true));
    expect(stillValid).toBe(true);
    expect(returnNotice(geared.delta, restored, stillValid)).toMatchObject({ status: 'kept', rival, plan: 'net_pressure', side: 'right' });

    // PLAY: the restored choice is what the ordinary Live setup freezes.
    const { setup, record } = await play({ type: 'prepare', postCrownLive: true, courtSideV1: restored.side,
      args: [false, restored.plan!, undefined, false, restored.rival] });
    expect(setup.rivalName).toBe(rival);
    expect(setup.courtSideV1).toBe('right');
    expect(setup.styles.near).toBe('attacking');
    expect(record.setup).toEqual(setup);
    // The worn-gear change shown before the set is exactly the change in the frozen hero (no claim from UI or score).
    const hero = setup.athletes[0].effective, base = geared.delta.athlete.axes;
    for (const axis of ['power', 'agility'] as const)
      expect(Math.round((hero[axis] - base[axis]) * 100)).toBe(Math.round(after[axis] * 100));
    expect(after.power + after.agility + after.control).toBeGreaterThan(before.power + before.agility + before.control);

    // NEXT DECISION: the used plan no longer applies after reopening; nothing is prepared or spent automatically.
    const next = (await new CandidateCareer(store, true, true, incExtension('phase2-200', 2), true, true, opts).open(now)).save;
    expect(next.delta.draft).toBeFalsy();
    expect(next.delta.archive!.equipped).toEqual(geared.delta.archive!.equipped);
    expect(preparationChoice(next.delta, restored, true, true)).toBeUndefined();
    expect(returnNotice(next.delta, restored, false)).toMatchObject({ status: 'stale', reason: 'set-played' });
  }, 300_000);
});
