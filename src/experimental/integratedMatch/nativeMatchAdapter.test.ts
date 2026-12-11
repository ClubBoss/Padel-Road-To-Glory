import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { simulatePracticeMatch } from '../../core/match/practiceMatch';
import { createArchiveCareer } from '../v10g/sportFirst';
import {
  buildEquipmentCoverageReport,
  mapNativeArchiveToEquipmentLoadout,
  resolveNativeActorIdentity,
} from './contract';
import {
  COURT_WORLD,
  computeCourtStageRect,
  getCourtCalibration,
  linearToPerspectiveT,
  perspectiveTToLinear,
  projectCourtToStage,
} from './courtProjection';
import {
  buildLiveNativeMatchFrame,
  buildPr77ContactProbeFrame,
  buildPr77ObservedSampleFrame,
  buildPr77Point2Frame,
  EXPECTED_PR77_FIXTURE_SHA256,
  getStrokeContactPhase,
  summarizeHeroContribution,
  type Pr77ContactProbe,
  type Pr77ObservedSamplesFixture,
  type Pr77Point2Fixture,
} from './nativeMatchAdapter';

const FIXTURE_DIR = path.resolve(process.cwd(), 'tests/fixtures/pr77');

function readFixtureRaw(file: string): Buffer {
  return fs.readFileSync(path.join(FIXTURE_DIR, file));
}

function sha256(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

describe('Integrated Match Presentation — Internal Native-Trace Gate', () => {
  it('verifies verbatim SHA-256 digests of all three immutable PR77 reference fixtures', () => {
    expect(sha256(readFixtureRaw('native_point_2_af3b4958.json'))).toBe(
      EXPECTED_PR77_FIXTURE_SHA256.point2,
    );
    expect(sha256(readFixtureRaw('native_observed_samples_d6736f51.json'))).toBe(
      EXPECTED_PR77_FIXTURE_SHA256.observedSamples,
    );
    expect(sha256(readFixtureRaw('native_contact_probes_599a3039.json'))).toBe(
      EXPECTED_PR77_FIXTURE_SHA256.contactProbes,
    );
  });

  it('calibrates 20x10m projection net landmarks identically across Framing B, C, and Cplus', () => {
    for (const framing of ['B', 'C', 'Cplus'] as const) {
      const stage = computeCourtStageRect(393, 620, framing);
      const cal = getCourtCalibration(framing);

      expect(perspectiveTToLinear(linearToPerspectiveT(0.5, framing), framing)).toBeCloseTo(0.5, 5);
      const netBase = projectCourtToStage(0, 0, 0, stage, framing);
      const netTop = projectCourtToStage(0, COURT_WORLD.NET_HEIGHT_CENTER, 0, stage, framing);

      expect(netBase.y).toBeCloseTo(stage.y + cal.netBaseY * stage.height, 2);
      expect(netTop.y).toBeCloseTo(stage.y + cal.netTopY * stage.height, 2);
    }

    // Framing C devotes strictly more vertical stage span to the 20x10m playable court than Framing B;
    // Framing Cplus preserves bold athlete readability (>= C) while expanding stage height via taller crop.
    const calB = getCourtCalibration('B');
    const calC = getCourtCalibration('C');
    const calCplus = getCourtCalibration('Cplus');
    expect(calC.nearY - calC.farY).toBeGreaterThan(calB.nearY - calB.farY);
    expect(calC.crop.athleteHeightRatio).toBeLessThan(calB.crop.athleteHeightRatio);
    expect(calCplus.crop.athleteHeightRatio).toBeGreaterThanOrEqual(calC.crop.athleteHeightRatio);
  });

  it('replays PR77 point2 chronologically without premature score or winner reveal', () => {
    const point2 = JSON.parse(
      readFixtureRaw('native_point_2_af3b4958.json').toString('utf8'),
    ) as Pr77Point2Fixture;
    const beforeJson = JSON.stringify(point2);

    // Mid-rally stroke 4/8: outcome and scoreAfter MUST remain withheld!
    const mid = buildPr77Point2Frame(point2, 0.52);
    expect(mid.coordinateMode).toBe('native-300x330');
    expect(mid.strokeIndex).toBe(4);
    expect(mid.outcome).toBeUndefined();
    expect(mid.visibleScore).toBeUndefined();
    expect(mid.diagnostics.missingFields).toContain('scoreBeforePoint');
    expect(mid.diagnostics.missingFields).toContain('authoredIndividualActorId');

    // End of rally (stroke 8/8, final phase >= 0.88): outcome and scoreAfter reveal truthfully
    const end = buildPr77Point2Frame(point2, 0.99);
    expect(end.strokeIndex).toBe(7);
    expect(end.outcome?.winningPair).toBe('opponent_pair');
    expect(end.outcome?.scoreLabel).toBe('15–15');
    expect(end.visibleScore?.pointDisplayPlayer).toBe('15');
    expect(end.visibleScore?.pointDisplayOpponent).toBe('15');

    // Deterministic & strictly read-only
    const midRepeat = buildPr77Point2Frame(point2, 0.52);
    expect(midRepeat).toEqual(mid);
    expect(JSON.stringify(point2)).toBe(beforeJson);
  });

  it('preserves PR77 observed samples and contact probes verbatim with honest missing-field flags', () => {
    const samples = JSON.parse(
      readFixtureRaw('native_observed_samples_d6736f51.json').toString('utf8'),
    ) as Pr77ObservedSamplesFixture;
    const probes = JSON.parse(
      readFixtureRaw('native_contact_probes_599a3039.json').toString('utf8'),
    ) as Pr77ContactProbe[];

    const exactSample = buildPr77ObservedSampleFrame(samples, 11);
    expect(exactSample.diagnostics.interpolatedBetweenSamples).toBe(false);
    expect(exactSample.ball.position.mode).toBe('native-300x330');
    if (exactSample.ball.position.mode === 'native-300x330') {
      expect(exactSample.ball.position.x).toBe(samples.samples[11]!.ball[0]);
      expect(exactSample.ball.position.y).toBe(samples.samples[11]!.ball[1]);
    }
    expect(exactSample.glass?.active).toBe(true);
    expect(exactSample.contact?.exactImpactMeasured).toBe(false);

    const interpSample = buildPr77ObservedSampleFrame(samples, 1.5);
    expect(interpSample.diagnostics.interpolatedBetweenSamples).toBe(true);

    const probe0 = buildPr77ContactProbeFrame(probes, samples, 0);
    expect(probe0.contact?.isStrikeEvent).toBe(false);
    expect(probe0.contact?.exactImpactMeasured).toBe(false);
    expect(probe0.diagnostics.missingFields).toContain('registeredFlagNull');
    if (probe0.ball.position.mode === 'native-300x330') {
      expect(probe0.ball.position.x).toBe(probes[0]!.ball[0]);
      expect(probe0.ball.position.y).toBe(probes[0]!.ball[1]);
    }
  });

  it('drives natural underhand serve (hold -> drop -> turf bounce -> approximate waist strike -> flight) with honest provenance', () => {
    const career = createArchiveCareer(1_700_000_000_000, 'sport-stable');
    const match = simulatePracticeMatch(
      career.athlete,
      'integrated-gate-seed-1',
      { name: 'Mia & Leo', axes: { power: 4, agility: 4, control: 4 } },
      'balanced',
      undefined,
      false,
      undefined,
      true,
      'causal_v4',
    );
    const frozenSnapshot = JSON.stringify(match);

    const serveStroke = match.events[0]!.rally!.strokes[0]!;
    expect(serveStroke.shot).toBe('serve');

    const holdFrame = buildLiveNativeMatchFrame({
      match,
      pointIndex: 0,
      strokeIndex: 0,
      phase: 0.06,
      holding: false,
      reducedMotion: false,
      framing: 'C',
    });
    const dropFrame = buildLiveNativeMatchFrame({
      match,
      pointIndex: 0,
      strokeIndex: 0,
      phase: 0.28,
      holding: false,
      reducedMotion: false,
      framing: 'C',
    });
    const bounceFrame = buildLiveNativeMatchFrame({
      match,
      pointIndex: 0,
      strokeIndex: 0,
      phase: 0.36,
      holding: false,
      reducedMotion: false,
      framing: 'C',
    });
    const strikeFrame = buildLiveNativeMatchFrame({
      match,
      pointIndex: 0,
      strokeIndex: 0,
      phase: getStrokeContactPhase('serve'),
      holding: false,
      reducedMotion: false,
      framing: 'C',
    });
    const flightFrame = buildLiveNativeMatchFrame({
      match,
      pointIndex: 0,
      strokeIndex: 0,
      phase: 0.72,
      holding: false,
      reducedMotion: false,
      framing: 'C',
    });

    expect(holdFrame.ball.serveSubPhase).toBe('ready_hold');
    expect(dropFrame.ball.serveSubPhase).toBe('drop');
    expect(bounceFrame.ball.serveSubPhase).toBe('bounce_rise');
    expect(strikeFrame.ball.serveSubPhase).toBe('strike_flight');
    expect(flightFrame.ball.serveSubPhase).toBe('strike_flight');

    // Ball physically drops to turf and rebounds — never suspended static in mid-air!
    if (
      holdFrame.ball.position.mode === 'world-3d' &&
      dropFrame.ball.position.mode === 'world-3d' &&
      bounceFrame.ball.position.mode === 'world-3d' &&
      strikeFrame.ball.position.mode === 'world-3d'
    ) {
      expect(holdFrame.ball.position.y).toBeGreaterThan(0.95);
      expect(dropFrame.ball.position.y).toBeLessThan(holdFrame.ball.position.y);
      expect(bounceFrame.ball.position.y).toBeLessThan(0.35);
      expect(bounceFrame.floorBounces?.length).toBeGreaterThan(0);
      expect(strikeFrame.ball.position.y).toBeGreaterThan(bounceFrame.ball.position.y);
      expect(strikeFrame.ball.position.y).toBeLessThanOrEqual(1.0); // Approximate presentation strike height
    }

    // Strike event fires ONLY at presentation strike window, and explicitly discloses presentation-derived origin
    expect(holdFrame.contact?.isStrikeEvent).toBe(false);
    expect(dropFrame.contact?.isStrikeEvent).toBe(false);
    expect(strikeFrame.contact?.isStrikeEvent).toBe(true);
    expect(strikeFrame.contact?.measurementOrigin).toBe('presentation-derived');
    expect(strikeFrame.contact?.nativeImpactTimestampRecorded).toBe(false);
    expect(strikeFrame.contact?.exactImpactMeasured).toBe(false);
    expect(strikeFrame.diagnostics.missingFields).toContain('nativeIndividualActorId');
    expect(strikeFrame.diagnostics.missingFields).toContain('nativePhysicalImpactTimestamp');
    expect(flightFrame.contact?.isStrikeEvent).toBe(false);

    // Truthful score chronology: score is 0-0 during point 0 rally, updates only during holding
    expect(strikeFrame.visibleScore?.pointDisplayPlayer).toBe('0');
    expect(strikeFrame.visibleScore?.pointDisplayOpponent).toBe('0');
    expect(strikeFrame.outcome).toBeUndefined();

    const resolvedFrame = buildLiveNativeMatchFrame({
      match,
      pointIndex: 1,
      strokeIndex: 0,
      phase: 0.4,
      holding: true,
      reducedMotion: false,
      framing: 'C',
    });
    expect(resolvedFrame.outcome?.winningPair).toBe(match.events[0]!.winningPair);
    expect(resolvedFrame.visibleScore).toEqual(match.events[0]!.scoreAfter);
    expect(resolvedFrame.contact).toBeUndefined();

    // Native PracticeMatch object was NEVER mutated
    expect(JSON.stringify(match)).toBe(frozenSnapshot);
  });

  it('discloses four-athlete identity, honest equipment slot coverage, and real hero contribution', () => {
    expect(resolveNativeActorIdentity('Alex', true, 'near')).toEqual({
      identity: 'alex',
      supported: true,
    });
    expect(resolveNativeActorIdentity('Mateo Vega', false, 'near')).toEqual({
      identity: 'mateo',
      supported: true,
    });
    expect(resolveNativeActorIdentity('Mia', false, 'far')).toEqual({
      identity: 'mia',
      supported: true,
    });
    expect(resolveNativeActorIdentity('Nora', false, 'far')).toEqual({
      identity: 'nora',
      supported: true,
    });
    // Unauthored roster identities stay explicitly unsupported!
    expect(resolveNativeActorIdentity('Yara', false, 'far')).toEqual({
      identity: 'unknown',
      supported: false,
    });
    expect(resolveNativeActorIdentity('Diego', false, 'near')).toEqual({
      identity: 'unknown',
      supported: false,
    });

    const eq = mapNativeArchiveToEquipmentLoadout({
      racket: '1:racket:common',
      jersey: '1:jersey:common',
      overgrip: '1:overgrip:common',
      wristband: '1:wristband:common',
      shoes: '1:shoes:common',
      shorts: '1:shorts:common',
    });
    expect(eq.racket).toBe('backyard');
    expect(eq.jersey).toBe('backyard');
    expect(eq.overgrip).toBe('coral');
    expect(eq.wristband).toBe('amber');

    const report = buildEquipmentCoverageReport(eq);
    expect(report).toHaveLength(6);
    expect(report.find((r) => r.channel === 'racket')?.renderMode).toBe('authored_geometry');
    expect(report.find((r) => r.channel === 'jersey')?.renderMode).toBe('palette_layer');
    expect(report.find((r) => r.channel === 'shorts')?.renderMode).toBe('unsupported');
    expect(report.find((r) => r.channel === 'shoes')?.renderMode).toBe('unsupported');

    // Hero contribution counts only actual recorded player-side strokes
    const career = createArchiveCareer(1_700_000_000_000, 'sport-stable');
    const match = simulatePracticeMatch(
      career.athlete,
      'integrated-gate-seed-contrib',
      { name: 'Mia & Leo', axes: { power: 4, agility: 4, control: 4 } },
      'balanced',
      undefined,
      false,
      undefined,
      true,
      'causal_v4',
    );
    const contrib = summarizeHeroContribution(match, match.events.length);
    const totalPlayerPairStrokes = match.events.reduce(
      (sum, ev) => sum + (ev.rally?.strokes.filter((s) => s.pair === 'player_pair').length ?? 0),
      0,
    );
    expect(contrib.heroStrokes + contrib.partnerStrokes).toBe(totalPlayerPairStrokes);
    expect(contrib.attributionBasis).toBe('court-side-inferred');
    expect(contrib.perkAttributionBasis).toBe('pair-level');
  });

  it('guarantees zero ball rewind, zero actor teleport, and planted hitter feet across every consecutive stroke boundary', () => {
    const career = createArchiveCareer(1_700_000_000_000, 'sport-stable');
    const scenarios = [
      { seed: 'cont-seed-bal-mia', rival: 'Mia & Leo', plan: 'balanced' as const },
      { seed: 'cont-seed-net-mia', rival: 'Mia & Leo', plan: 'net_pressure' as const },
      { seed: 'cont-seed-def-nora', rival: 'Nora & Sam', plan: 'patient_defense' as const },
      { seed: 'cont-seed-net-nora', rival: 'Nora & Sam', plan: 'net_pressure' as const },
    ];

    let checkedBoundaries = 0;
    let maxBallBoundaryJumpM = 0;
    let maxActorBoundaryJumpM = 0;
    let maxHitterFootSlideM = 0;

    for (const sc of scenarios) {
      const match = simulatePracticeMatch(
        career.athlete,
        sc.seed,
        { name: sc.rival, axes: { power: 5, agility: 5, control: 5 } },
        sc.plan,
        undefined,
        false,
        undefined,
        true,
        'causal_v4',
      );

      for (let p = 0; p < Math.min(12, match.events.length); p++) {
        const strokes = match.events[p]?.rally?.strokes ?? [];
        if (strokes.length < 2) continue;

        for (let s = 0; s < strokes.length; s++) {
          const cp = getStrokeContactPhase(strokes[s]!.shot);

          // Check planted hitter feet across contact window (zero foot sliding!)
          const preStrike = buildLiveNativeMatchFrame({
            match,
            pointIndex: p,
            strokeIndex: s,
            phase: cp,
            holding: false,
            reducedMotion: false,
            framing: 'Cplus',
          });
          const postStrike = buildLiveNativeMatchFrame({
            match,
            pointIndex: p,
            strokeIndex: s,
            phase: Math.min(0.67, cp + 0.12),
            holding: false,
            reducedMotion: false,
            framing: 'Cplus',
          });
          const hitterPre = preStrike.actors.find((a) => a.id === preStrike.activeActorId)!;
          const hitterPost = postStrike.actors.find((a) => a.id === postStrike.activeActorId)!;
          expect(hitterPre.kinematics?.isPlanted).toBe(true);
          if (hitterPre.position.mode === 'world-3d' && hitterPost.position.mode === 'world-3d') {
            const slide = Math.hypot(
              hitterPost.position.x - hitterPre.position.x,
              hitterPost.position.z - hitterPre.position.z,
            );
            maxHitterFootSlideM = Math.max(maxHitterFootSlideM, slide);
            expect(slide).toBeLessThan(0.001);
          }

          // Check boundary transition s (phase=1.0) -> s+1 (phase=0.0)
          if (s + 1 < strokes.length) {
            const endCurr = buildLiveNativeMatchFrame({
              match,
              pointIndex: p,
              strokeIndex: s,
              phase: 1.0,
              holding: false,
              reducedMotion: false,
              framing: 'Cplus',
            });
            const startNext = buildLiveNativeMatchFrame({
              match,
              pointIndex: p,
              strokeIndex: s + 1,
              phase: 0.0,
              holding: false,
              reducedMotion: false,
              framing: 'Cplus',
            });

            if (endCurr.ball.position.mode === 'world-3d' && startNext.ball.position.mode === 'world-3d') {
              const ballJump = Math.hypot(
                startNext.ball.position.x - endCurr.ball.position.x,
                startNext.ball.position.y - endCurr.ball.position.y,
                startNext.ball.position.z - endCurr.ball.position.z,
              );
              maxBallBoundaryJumpM = Math.max(maxBallBoundaryJumpM, ballJump);
              expect(ballJump).toBeLessThan(0.001);
            }

            for (const actorEnd of endCurr.actors) {
              const actorStart = startNext.actors.find((a) => a.id === actorEnd.id)!;
              if (actorEnd.position.mode === 'world-3d' && actorStart.position.mode === 'world-3d') {
                const actorJump = Math.hypot(
                  actorStart.position.x - actorEnd.position.x,
                  actorStart.position.z - actorEnd.position.z,
                );
                maxActorBoundaryJumpM = Math.max(maxActorBoundaryJumpM, actorJump);
                expect(actorJump).toBeLessThan(0.001);
              }
            }
            checkedBoundaries++;
          }
        }

        // Check transition from final stroke (phase=1.0) into holding resolution (phase=0.0)
        const lastEnd = buildLiveNativeMatchFrame({
          match,
          pointIndex: p,
          strokeIndex: strokes.length - 1,
          phase: 1.0,
          holding: false,
          reducedMotion: false,
          framing: 'Cplus',
        });
        const holdStart = buildLiveNativeMatchFrame({
          match,
          pointIndex: p + 1,
          strokeIndex: 0,
          phase: 0.0,
          holding: true,
          reducedMotion: false,
          framing: 'Cplus',
        });
        for (const actorEnd of lastEnd.actors) {
          const actorHold = holdStart.actors.find((a) => a.id === actorEnd.id)!;
          if (actorEnd.position.mode === 'world-3d' && actorHold.position.mode === 'world-3d') {
            const holdJump = Math.hypot(
              actorHold.position.x - actorEnd.position.x,
              actorHold.position.z - actorEnd.position.z,
            );
            expect(holdJump).toBeLessThan(0.001);
          }
        }
      }
    }

    expect(checkedBoundaries).toBeGreaterThan(80);
    expect(maxBallBoundaryJumpM).toBeLessThan(0.001);
    expect(maxActorBoundaryJumpM).toBeLessThan(0.001);
    expect(maxHitterFootSlideM).toBeLessThan(0.001);
  });
});
