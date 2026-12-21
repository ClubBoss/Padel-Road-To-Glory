import { describe, expect, it } from 'vitest';
import { d23RivalPolicyForOrdinaryLive, d23RivalProfileBrief, d23RivalProfilePair } from './d23RivalAdapter';
import type { OpponentPolicyV1, OpponentProfileId } from './opponentPolicyV1';
import {
  PracticePoint,
  RACKET_CONVERGENCE_V1,
  RACKET_D23_RIVAL_PROFILES_V1,
  replayPoint,
  type PracticeEvent,
  type Style,
} from './simulation';
import { matchupRead } from '../waveX2/matchupRead';

type StrokeEvent = Extract<PracticeEvent, { kind: 'stroke' }>;

function simulateBatch(
  policy: OpponentPolicyV1 | undefined,
  nearStyle: Style,
  farStyle: Style,
  seeds: readonly number[],
  scenario: 'serve' | 'high' | 'coverage' | 'glass' = 'serve',
  receiver: 'near' | 'far' = 'near',
) {
  const strokes: StrokeEvent[] = [];
  const points: PracticePoint[] = [];
  for (const seed of seeds) {
    const serve = scenario === 'serve'
      ? { server: (seed % 2 === 0 ? 'alex' : 'mia') as 'alex' | 'mia', attempt: 1 as const, deuce: seed % 4 < 2 }
      : undefined;
    const p = new PracticePoint(
      scenario,
      seed,
      { near: nearStyle, far: farStyle },
      {},
      receiver,
      serve,
      policy ? RACKET_D23_RIVAL_PROFILES_V1 : RACKET_CONVERGENCE_V1,
      undefined,
      policy,
    );
    while (!p.result && p.tick < 2400) p.step(null);
    points.push(p);
    for (const e of p.events) {
      if (e.kind === 'stroke' && (e.actor === 'mia' || e.actor === 'leo') && e.incoming > 0) strokes.push(e);
    }
  }
  return { strokes, points };
}

const SEEDS = Array.from({ length: 24 }, (_, i) => 101 + i * 17);

describe('D3 reusable 6-profile opponent behavior (RACKET_D23_RIVAL_PROFILES_V1)', () => {
  it('keeps all_rounder byte-for-byte identical to unmarked convergence and enforces replay kernel identity', () => {
    const base = simulateBatch(undefined, 'balanced', 'balanced', SEEDS.slice(0, 8));
    const allRounder = simulateBatch({ version: 1, far: ['all_rounder', 'all_rounder'] }, 'balanced', 'balanced', SEEDS.slice(0, 8));
    for (let i = 0; i < base.points.length; i++) {
      expect(allRounder.points[i]!.events).toEqual(base.points[i]!.events);
      expect(allRounder.points[i]!.result).toEqual(base.points[i]!.result);
      expect(replayPoint(allRounder.points[i]!.replayData()).replayData()).toEqual(allRounder.points[i]!.replayData());
    }
    const sample = allRounder.points[0]!.replayData();
    expect(() => replayPoint({ ...sample, racketVersion: RACKET_CONVERGENCE_V1 })).toThrow('Opponent policy kernel mismatch');
    expect(() => replayPoint({ ...sample, opponentPolicyV1: undefined })).toThrow('Unsupported opponent policy point');
  });

  it('makes lob_specialist and defensive_retriever produce more legal lobs against net pressure than all_rounder', () => {
    const baseline = simulateBatch({ version: 1, far: ['all_rounder', 'all_rounder'] }, 'attacking', 'defensive', SEEDS);
    const noraSam = simulateBatch({ version: 1, far: ['defensive_retriever', 'lob_specialist'] }, 'attacking', 'defensive', SEEDS);
    const rafaBea = simulateBatch({ version: 1, far: ['lob_specialist', 'control_player'] }, 'attacking', 'balanced', SEEDS);
    const baselineBalanced = simulateBatch({ version: 1, far: ['all_rounder', 'all_rounder'] }, 'attacking', 'balanced', SEEDS);

    const lobRate = (list: StrokeEvent[]) => {
      const ground = list.filter(s => !s.offGlass && (s.action === 'forehand' || s.action === 'backhand' || s.action === 'lob'));
      return ground.filter(s => s.action === 'lob').length / Math.max(1, ground.length);
    };
    expect(lobRate(noraSam.strokes)).toBeGreaterThan(lobRate(baseline.strokes));
    expect(lobRate(rafaBea.strokes)).toBeGreaterThan(lobRate(baselineBalanced.strokes));

    // Deterministic replay holds for every modified rally.
    for (const p of [...noraSam.points.slice(0, 6), ...rafaBea.points.slice(0, 6)]) {
      expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
    }
  });

  it('differentiates power_finisher smashes from control_player bandejas on high overheads', () => {
    const highSeeds = Array.from({ length: 16 }, (_, i) => 11 + i * 13);
    const power = simulateBatch({ version: 1, far: ['power_finisher', 'power_finisher'] }, 'balanced', 'balanced', highSeeds, 'high', 'far');
    const control = simulateBatch({ version: 1, far: ['control_player', 'control_player'] }, 'balanced', 'balanced', highSeeds, 'high', 'far');

    const smashes = (list: StrokeEvent[]) => list.filter(s => s.action === 'smash').length;
    const bandejas = (list: StrokeEvent[]) => list.filter(s => s.action === 'bandeja').length;

    expect(smashes(power.strokes)).toBeGreaterThan(smashes(control.strokes));
    expect(bandejas(control.strokes)).toBeGreaterThan(bandejas(power.strokes));

    for (const p of [...power.points.slice(0, 4), ...control.points.slice(0, 4)]) {
      expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
    }
  });

  it('differentiates net_attacker front-corner volleys from power_finisher deep-corner volleys', () => {
    const run = (profile: OpponentProfileId) => {
      const p = new PracticePoint('coverage', 3, { near: 'balanced', far: 'balanced' }, {}, 'far', undefined,
        RACKET_D23_RIVAL_PROFILES_V1, undefined, { version: 1, far: [profile, profile] });
      while (!p.result && p.tick < 740) p.step(null);
      return p;
    };
    const net = run('net_attacker');
    const power = run('power_finisher');
    const hit = (p: PracticePoint) => p.events.find((e): e is StrokeEvent => e.kind === 'stroke' && e.tick === 630)!;
    expect(hit(net)).toMatchObject({ actor: 'mia', action: 'volley_bh', target: { z: 3.7 } });
    expect(hit(power)).toMatchObject({ actor: 'mia', action: 'volley_bh', target: { z: 8.72 } });
    expect(replayPoint(net.replayData()).replayData()).toEqual(net.replayData());
    expect(replayPoint(power.replayData()).replayData()).toEqual(power.replayData());
  });

  it('maps all 12 named club pairs (8 ordinary + 4 champions) and gives contextual EN/RU matchup reads', () => {
    const en = (e: string) => e;
    const ru = (_e: string, r: string) => r;
    const pairs = [
      'Mia & Leo', 'Nora & Sam', 'Inez & Dani',
      'Lina & Hugo', 'Rafa & Bea', 'Camila & Diego',
      'Marcos & Elena', 'Nadia & Victor', 'Valeria & Tomas',
      'Bruno & Alba', 'Santi & Clara', 'Helena & Marco',
    ];
    for (const name of pairs) {
      expect(d23RivalProfilePair(name)).toHaveLength(2);
    }
    expect(d23RivalProfileBrief('Mia & Leo', en)).toBeUndefined();
    expect(d23RivalProfileBrief('Nora & Sam', en)).toContain('glass');
    expect(d23RivalProfileBrief('Lina & Hugo', en)).toContain('smash');
    expect(d23RivalProfileBrief('Rafa & Bea', ru)).toContain('бандех');

    const netVsNora = matchupRead('net_pressure', 'defensive', en, d23RivalPolicyForOrdinaryLive({rivalName:'Nora & Sam',frontierIndex:0,champion:false},true));
    const netVsLina = matchupRead('net_pressure', 'attacking', en, d23RivalPolicyForOrdinaryLive({rivalName:'Lina & Hugo',frontierIndex:1,champion:false},true));
    const defVsNora = matchupRead('patient_defense', 'defensive', en, d23RivalPolicyForOrdinaryLive({rivalName:'Nora & Sam',frontierIndex:0,champion:false},true));
    expect(netVsNora).not.toBe(netVsLina);
    expect(netVsNora).not.toBe(defVsNora);
    expect(matchupRead('net_pressure', 'balanced', ru, d23RivalPolicyForOrdinaryLive({rivalName:'Rafa & Bea',frontierIndex:1,champion:false},true))).toContain('свеч');
  });
});
