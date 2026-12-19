import { describe, expect, it } from 'vitest';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { d23RivalPolicyForOrdinaryLive } from './d23RivalAdapter';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import {
  PracticePoint,
  RACKET_D23_RPG_V2,
  replayPoint,
  type Style,
} from './simulation';
import { styleForRival } from './sportingSetup';
import { getRivalProfile } from '../../core/match/rivalProfiles';

const BASE_BUILDS = physicalBuildsV1(stageSetup('intermediate').setup);
const SEEDS = Array.from({ length: 40 }, (_, i) => 211 + i * 19);
const SERVERS = ['alex', 'mateo', 'mia', 'leo'] as const;

function runPairPlan(frontierIndex: number, rivalName: string, nearStyle: Style) {
  const rival = FRONTIERS[frontierIndex]!.ordinaryRivals.find(r => r.name === rivalName)!;
  const farStyle = styleForRival(getRivalProfile(rival.name, rival.axes).styleKind);
  const policy = d23RivalPolicyForOrdinaryLive({
    champion: false,
    frontierIndex,
    rivalName,
  }, true)!;
  const decisions: Record<string, number> = {};
  let farStrokes = 0;
  let lobs = 0;
  let firstPoint: PracticePoint | undefined;

  for (let i = 0; i < SEEDS.length; i++) {
    const p = new PracticePoint(
      'serve',
      SEEDS[i]!,
      { near: nearStyle, far: farStyle },
      { ...BASE_BUILDS, alex: { ...BASE_BUILDS.alex!, progression: { endurance: 0, angle: false } } },
      'near',
      { server: SERVERS[i % 4]!, attempt: 1, deuce: i % 2 === 0 },
      RACKET_D23_RPG_V2,
      undefined,
      policy,
    );
    while (!p.result && p.tick < 2400) p.step(null);
    firstPoint ??= p;
    for (const e of p.events) {
      if (e.kind !== 'stroke' || (e.actor !== 'mia' && e.actor !== 'leo') || e.incoming <= 0) continue;
      farStrokes += 1;
      if (e.action === 'lob') lobs += 1;
      if (e.rivalDecision) decisions[e.rivalDecision] = (decisions[e.rivalDecision] ?? 0) + 1;
    }
  }
  return { policy, decisions, farStrokes, lobs, firstPoint: firstPoint! };
}

describe('D3 broad multi-pair counterplay matrix on unified RACKET_D23_RPG_V2', () => {
  it('produces active profile-true rivalDecision distributions across all 7 non-neutral ordinary pairs and zero for neutral Mia & Leo', () => {
    const neutral = runPairPlan(0, 'Mia & Leo', 'balanced');
    expect(Object.keys(neutral.decisions)).toHaveLength(0);
    expect(replayPoint(neutral.firstPoint.replayData()).replayData()).toEqual(neutral.firstPoint.replayData());

    const nonNeutralPairs: Array<[number, string, readonly string[]]> = [
      [0, 'Nora & Sam', ['deep_corner', 'pressure_lob']],
      [1, 'Lina & Hugo', ['front_corner', 'deep_corner', 'smash']],
      [1, 'Rafa & Bea', ['pressure_lob', 'deep_corner', 'bandeja']],
      [2, 'Marcos & Elena', ['front_corner']],
      [2, 'Nadia & Victor', ['deep_corner', 'pressure_lob', 'bandeja']],
      [3, 'Bruno & Alba', ['front_corner', 'deep_corner', 'smash']],
      [3, 'Santi & Clara', ['deep_corner', 'smash', 'bandeja']],
    ];

    for (const [frontierIndex, rivalName, allowedIntents] of nonNeutralPairs) {
      const attacking = runPairPlan(frontierIndex, rivalName, 'attacking');
      const totalDecisions = Object.values(attacking.decisions).reduce((a, b) => a + b, 0);
      expect(totalDecisions, `${rivalName} should fire real rival decisions`).toBeGreaterThan(0);
      for (const intent of Object.keys(attacking.decisions)) {
        expect(allowedIntents, `${rivalName} fired unexpected intent ${intent}`).toContain(intent);
      }
      expect(replayPoint(attacking.firstPoint.replayData()).replayData()).toEqual(attacking.firstPoint.replayData());
    }
  });

  it('connects player tactic choice (Net pressure vs Defend) to distinct live rival counterplay on lob-specialist pairs', () => {
    for (const [frontierIndex, rivalName] of [[0, 'Nora & Sam'], [1, 'Rafa & Bea']] as const) {
      const vsNet = runPairPlan(frontierIndex, rivalName, 'attacking');
      const vsDefend = runPairPlan(frontierIndex, rivalName, 'defensive');
      const netLobRate = (vsNet.decisions.pressure_lob ?? 0) / Math.max(1, vsNet.farStrokes);
      const defLobRate = (vsDefend.decisions.pressure_lob ?? 0) / Math.max(1, vsDefend.farStrokes);
      // Pushing the net against lob specialists triggers a higher rate of pressure-lob counterplay per far stroke than defending deep.
      expect(vsNet.decisions.pressure_lob ?? 0).toBeGreaterThan(0);
      expect(netLobRate, `${rivalName}: pressure_lob rate vs Net (${netLobRate.toFixed(4)}) vs Defend (${defLobRate.toFixed(4)})`).toBeGreaterThan(defLobRate);
    }
  });

  it('distinguishes net-attacker front-corner pressure from control/retriever deep placement in the same v2 kernel', () => {
    const linaHugo = runPairPlan(1, 'Lina & Hugo', 'attacking');
    const nadiaVictor = runPairPlan(2, 'Nadia & Victor', 'attacking');
    expect(linaHugo.decisions.front_corner ?? 0).toBeGreaterThan(0);
    expect(nadiaVictor.decisions.front_corner ?? 0).toBe(0);
    expect((nadiaVictor.decisions.deep_corner ?? 0) + (nadiaVictor.decisions.bandeja ?? 0) + (nadiaVictor.decisions.pressure_lob ?? 0))
      .toBeGreaterThan(0);
  });
});
