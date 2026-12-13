import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { advanceBall, type Ball, type Finish } from '../../src/experimental/livePractice/ball';
import { LiveSet } from '../../src/experimental/livePractice/liveSet';
import { PHYSICAL_POWER_V1_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer } from '../../src/experimental/liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { playLiveSet } from '../../src/experimental/liveSettlement/driver';
import { verifyLiveRecord } from '../../src/experimental/liveSettlement/record';
import { startCoach, startHomeProgram, toggleHomeProgram } from '../../src/experimental/v10c/development';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { buyHomeTrainingEquipment, housingCost, improveDeltaHome, lockDeltaTactic, prepareDeltaMatch, startDeltaStudy, type DeltaState } from '../../src/experimental/w19/deltaEngine';
import { WaveX2Athlete } from '../../src/experimental/waveX2/WaveX2Athlete';
import { WaveX2Home } from '../../src/experimental/waveX2/WaveX2Home';
import { nextMatch, rematchSelection, type T } from '../../src/experimental/waveX2/waveX2Model';
import { firstServes, pointFeedback } from '../../src/experimental/waveX3/playtestFeedback';

const now = 1796800400007;
const en: T = text => text;
const ru: T = (_, text) => text;
const names = { alex: 'Alex', mateo: 'Sofia', mia: 'Nora', leo: 'Sam' };
const error = { actor: 'mateo', team: 'near', kind: 'forced_error', action: 'forehand' } as const;
const noop = () => {};
const home = (state: DeltaState, playtest = true, t = en) => renderToStaticMarkup(
  <WaveX2Home state={state} playtest={playtest} ru={t === ru} t={t} disabled={false} busyPlay={false}
    onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} />,
);
const training = (state: DeltaState, playtest = true) => renderToStaticMarkup(
  <WaveX2Athlete state={state} playtest={playtest} ru={false} t={en} disabled={false} tab="training"
    onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
    onBuyHomeEquipment={noop} onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop} />,
);

describe('Private set feedback', () => {
  const ball: Ball = { x: 0, y: 0.1, z: 2, vx: 0, vy: -2, vz: 0, hitter: 'near', bounced: false, offGlass: false };
  const endings: [Finish, Partial<Ball>, string][] = [
    ['second_bounce', { bounced: true, z: -2 }, 'Second bounce'],
    ['own_floor', {}, 'own side'],
    ['direct_wall', { x: 4.9, vx: 10, z: -7 }, 'before bounce'],
    ['own_mesh', { x: 4.9, vx: 10 }, 'own fence'],
    ['net', { z: 0.1, vz: -10 }, 'net'],
    ['out', { x: 4.9, vx: 10, y: 5 }, 'Ball out'],
  ];
  it.each(endings)('explains %s using the sporting result and mapped athlete', (reason, patch, detail) => {
    const result = advanceBall({ ...ball, ...patch }, 0.1)!;
    expect(result.reason).toBe(reason);
    const winner = reason === 'second_bounce';
    const line = pointFeedback(result, winner ? { ...error, kind: 'winner' } : error, undefined, names, 'Nora & Sam', en);
    expect(line.title).toBe(winner ? 'Point · Alex & Sofia' : 'Point · Nora & Sam');
    expect(line.detail).toContain(detail);
    expect(line.detail).toContain('Sofia');
    expect(pointFeedback(result, undefined, undefined, {}, '', ru).detail).not.toContain('Sofia');
  });
  it('does not blame either pair for a winning ball that goes out or hits the net after bouncing', () => {
    for (const patch of [{ x: 4.9, vx: 10, y: 5 }, { z: -0.1, vz: 10 }]) {
      const result = advanceBall({ ...ball, ...patch, bounced: true }, 0.1)!;
      expect(result.winner).toBe('near');
      expect(pointFeedback(result, error, undefined, names, 'Nora & Sam', en).detail).not.toMatch(/Sofia|Nora|Sam|error/);
    }
    expect(pointFeedback({ winner: 'far', reason: 'unknown' as Finish }, undefined, undefined, {}, '', en))
      .toEqual({ title: 'Point · Opponents', detail: '' });
  });
  it('separates the unscored first fault and scored double fault', () => {
    const set = new LiveSet('near');
    const result = { reason: 'service_fault', winner: 'far' } as const;
    const server = { ...error, actor: set.next().server, kind: 'service_fault', action: 'serve' } as const;
    expect(set.record(result)).toBeUndefined();
    expect(pointFeedback(result, server, 'fault', names, 'Nora & Sam', en))
      .toEqual({ title: 'First serve fault', detail: 'Alex · Second serve' });
    expect(set.record(result)?.doubleFault).toBe(true);
    expect(set.history).toHaveLength(1);
    expect(pointFeedback(result, server, 'double', names, 'Nora & Sam', en))
      .toEqual({ title: 'Point · Nora & Sam', detail: 'Alex · Double fault' });
  });
  it('recounts first serves from replay and prepares the named rematch separately from Home rotation', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    await career.write(await career.open(now), { type: 'prepare', args: [false, 'balanced'] });
    const { save } = await career.open();
    const record = playLiveSet(preparedLiveSetup(save.delta)!, PHYSICAL_POWER_V1_SCALE, 'wander');
    const replay = verifyLiveRecord(record);
    if (!replay.ok) throw Error(replay.reason);
    expect(record.outcome.winner).toBe('far');
    const serves = replay.points.map(p => p.events.find(e => e.kind === 'serve')!);
    const count = (ours: boolean) => {
      const pair = serves.filter(s => ['alex', 'mateo'].includes(s.actor) === ours);
      return { in: pair.filter(s => s.attempt === 1).length, total: pair.length };
    };
    expect(firstServes(record)).toEqual({ ours: count(true), theirs: count(false) });
    expect(firstServes({ ...record, outcomeDigest: 'invalid' })).toBeUndefined();
    expect((await career.settle(record, save.reservation!, now)).status).toBe('applied');
    const state = (await career.open()).save.delta;
    const result = { rival: record.setup.rivalName, champion: record.setup.champion };
    const same = rematchSelection(state, result, true)!;
    const next = nextMatch(state);
    const prepare = (selection: { champion: boolean; ordinaryName?: string }) =>
      preparedLiveSetup(lockDeltaTactic(prepareDeltaMatch(state, selection.champion, 'balanced', undefined, false, selection.ordinaryName), 'balanced'))!;
    expect(prepare(same).rivalName).toBe(result.rival);
    expect(prepare(next).rivalName).toBe(next.rivalName);
    expect(next.rivalName).not.toBe(result.rival);
    expect(home(state)).toContain('Next set');
    expect(rematchSelection(state, { ...result, champion: true }, true)).toBeUndefined();
    expect(rematchSelection(state, { ...result, arenaEvent: 'glass' }, true)).toBeUndefined();
  });
});

describe('Private Home and Training', () => {
  it('keeps gear optional, persists purchases and credits effort without spending XP', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const start = await career.open(now);
    const s = start.save.delta;
    expect(s.athlete.economy.cashCents).toBe(18500);
    expect(training(s).match(/60s · 12 → 18 effort/g)).toHaveLength(1);
    for (const axis of ['power', 'agility', 'control'] as const) {
      expect(training(s)).toContain('wx-axis-' + axis);
      const active = training(startHomeProgram(s, axis));
      expect(active).toContain('wx-home-gear-' + axis);
      expect(active).toContain('wx-train-ext-' + axis);
      expect(active).toContain('wx-coach-' + axis);
      expect(active).toContain('wx-improve-' + axis);
      expect(active).toContain('wx-home-toggle');
      expect(active).toContain('wx-home-cancel');
      expect(training(s, false)).toContain('wx-train-' + axis);
    }
    expect(training(s, false)).not.toContain('wx-drill-gear');
    expect(startHomeProgram(s, 'power').development?.home?.effort).toBe(12);
    expect(await career.write(start, { type: 'develop', change: d => buyHomeTrainingEquipment(d, 'power') })).toBe('applied');
    const owned = await career.open();
    const d = owned.save.delta;
    expect(d.athlete.economy.cashCents).toBe(16500);
    expect(training(d)).toContain('Owned');
    expect(training(d)).not.toContain('wx-home-gear-power');
    expect(buyHomeTrainingEquipment(d, 'power')).toBe(d);
    expect(startHomeProgram(d, 'power', true).development?.home?.effort).toBe(90);
    expect(startHomeProgram(d, 'agility').development?.home?.effort).toBe(12);
    await career.write(owned, { type: 'train', axis: 'power' });
    const running = await career.open();
    expect(home(running.save.delta)).toContain('Drill · Power · 60s');
    expect(home(toggleHomeProgram(running.save.delta))).toContain('Power · Paused');
    expect(home(startCoach(running.save.delta, 'control'))).toContain('Coach · Control · 30s');
    await career.write(running, { type: 'advance', now: now + 60000 });
    const done = (await career.open()).save.delta;
    expect(done.development?.home).toBeNull();
    expect(done.development?.effort.power).toBe(18);
    expect(done.xp).toBe(s.xp);
    expect(home(done)).toContain('No active drill');
  });
  it('only increases future study rewards and keeps comparator copy intact', () => {
    const s = createArchiveCareer(now, 'sport-stable');
    const running = startDeltaStudy(s);
    const upgraded = improveDeltaHome(running);
    expect(upgraded.study).toEqual(running.study);
    expect(startDeltaStudy(improveDeltaHome(s)).study!.xp).toBe(running.study!.xp + 4);
    expect([0, 1, 2].map(housing => housingCost({ ...s, housing }))).toEqual([2500, 7000, 18000]);
    expect(home(s)).toContain('New Film Study +4 XP');
    expect(home(s, true, ru)).toContain('Новый разбор +4 XP');
    expect(home(s, false)).not.toContain('wx-study-benefit');
  });
});
