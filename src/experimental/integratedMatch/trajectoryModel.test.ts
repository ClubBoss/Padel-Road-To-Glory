import { describe, expect, it } from 'vitest';
import { simulatePracticeMatch } from '../../core/match/practiceMatch';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { COURT_WORLD } from './courtProjection';
import {
  buildLiveNativeMatchFrame,
  buildStrokeFlightSpec,
  getIntegratedStrokeAudioCues,
  getStrokeContactPhase,
  integratedStrokeDurationMs,
} from './nativeMatchAdapter';
import {
  evaluateFipSurfaceSequence,
  minimumNetClearanceY,
  validateFlightPlan,
} from './trajectoryModel';

const DEFAULT_IDENTITIES = {
  'player_pair:left': 'mateo',
  'player_pair:right': 'alex',
  'opponent_pair:left': 'mia',
  'opponent_pair:right': 'leo',
} as const;

describe('Sporting Authenticity — FIP Rules 3, 6-9 / 12-14 Trajectory & Contact Validation', () => {
  it('uses official FIP Rule 3 physical ball diameter/radius separate from net clearance safety margin', () => {
    // FIP 2026 Rule 3: diameter 6.35–6.77 cm -> radius 3.175–3.385 cm
    expect(COURT_WORLD.BALL_DIAMETER).toBeGreaterThanOrEqual(0.0635);
    expect(COURT_WORLD.BALL_DIAMETER).toBeLessThanOrEqual(0.0677);
    expect(COURT_WORLD.BALL_RADIUS).toBeCloseTo(COURT_WORLD.BALL_DIAMETER / 2, 6);
    expect(COURT_WORLD.NET_CLEARANCE_SAFETY_MARGIN).toBeGreaterThan(0);
    expect(minimumNetClearanceY(0)).toBeCloseTo(0.88 + COURT_WORLD.BALL_RADIUS, 6);
  });

  it('enforces FIP legal and illegal surface-contact ordering including serve-to-fence and return-of-serve exceptions', () => {
    // Legal rally sequences
    expect(evaluateFipSurfaceSequence([], { isServe: false, receiverVolleyed: true }).legalForContinuation).toBe(true);
    expect(
      evaluateFipSurfaceSequence([{ surface: 'floor', side: 'opponent' }], { isServe: false }).legalForContinuation,
    ).toBe(true);
    expect(
      evaluateFipSurfaceSequence(
        [
          { surface: 'floor', side: 'opponent' },
          { surface: 'glass', side: 'opponent' },
        ],
        { isServe: false },
      ).legalForContinuation,
    ).toBe(true);
    expect(
      evaluateFipSurfaceSequence(
        [
          { surface: 'floor', side: 'opponent' },
          { surface: 'fence', side: 'opponent' },
        ],
        { isServe: false },
      ).legalForContinuation,
    ).toBe(true);
    // Own glass -> opponent floor is legal on rally shots (FIP Rule 12)
    expect(
      evaluateFipSurfaceSequence(
        [
          { surface: 'glass', side: 'hitter' },
          { surface: 'floor', side: 'opponent' },
        ],
        { isServe: false },
      ).legalForContinuation,
    ).toBe(true);
    // Legal serve: diagonal box floor bounce -> optional glass
    expect(
      evaluateFipSurfaceSequence(
        [
          { surface: 'floor', side: 'opponent', inServiceBox: true },
          { surface: 'glass', side: 'opponent' },
        ],
        { isServe: true },
      ).legalForContinuation,
    ).toBe(true);

    // Illegal sequences
    expect(
      evaluateFipSurfaceSequence([{ surface: 'floor', side: 'hitter' }], { isServe: false }).legalForContinuation,
    ).toBe(false);
    expect(
      evaluateFipSurfaceSequence([{ surface: 'fence', side: 'hitter' }], { isServe: false }).legalForContinuation,
    ).toBe(false);
    expect(
      evaluateFipSurfaceSequence([{ surface: 'glass', side: 'opponent' }], { isServe: false }).legalForContinuation,
    ).toBe(false);
    expect(
      evaluateFipSurfaceSequence([{ surface: 'fence', side: 'opponent' }], { isServe: false }).legalForContinuation,
    ).toBe(false);
    expect(
      evaluateFipSurfaceSequence([{ surface: 'net', side: 'net' }], { isServe: false }).legalForContinuation,
    ).toBe(false);
    // Double bounce ends point
    expect(
      evaluateFipSurfaceSequence(
        [
          { surface: 'floor', side: 'opponent' },
          { surface: 'floor', side: 'opponent' },
        ],
        { isServe: false },
      ).legalForContinuation,
    ).toBe(false);
    // FIP Rule 6 serve-to-fence exception: serve bouncing into opponent fence is a FAULT!
    expect(
      evaluateFipSurfaceSequence(
        [
          { surface: 'floor', side: 'opponent', inServiceBox: true },
          { surface: 'fence', side: 'opponent' },
        ],
        { isServe: true },
      ).legalForContinuation,
    ).toBe(false);
    // FIP Rule 6 serve outside diagonal box is a FAULT!
    expect(
      evaluateFipSurfaceSequence([{ surface: 'floor', side: 'opponent', inServiceBox: false }], {
        isServe: true,
      }).legalForContinuation,
    ).toBe(false);
    // FIP Rule 7: return of serve cannot be volleyed before first bounce!
    expect(
      evaluateFipSurfaceSequence([], { isServe: true, receiverVolleyed: true }).legalForContinuation,
    ).toBe(false);
  });

  it('eliminates all continuing own-floor bounces, net-clearance failures, and terminal-winner landing gaps on audited seed 1797018920512:delta:1', () => {
    const career = createArchiveCareer(1_797_018_920_512, 'sport-stable');
    const draft = prepareDeltaMatch(career, false, 'balanced');
    const match = draft.draft!.choices.balanced;

    expect(match.seed).toBe('1797018920512:delta:1');
    expect(match.events).toHaveLength(65);
    const totalStrokes = match.events.reduce((sum, ev) => sum + (ev.rally?.strokes.length ?? 0), 0);
    expect(totalStrokes).toBe(377);

    let servesChecked = 0;
    let airVolleysChecked = 0;
    let rearGlassChecked = 0;
    let terminalWinnersChecked = 0;
    let terminalErrorsChecked = 0;

    for (let p = 0; p < match.events.length; p++) {
      const ev = match.events[p]!;
      const strokes = ev.rally?.strokes ?? [];
      const finish = ev.rally?.finish ?? (ev.shotType === 'unforced_error' ? 'error' : 'winner');

      for (let s = 0; s < strokes.length; s++) {
        const st = strokes[s]!;
        const isLast = s === strokes.length - 1;
        const isError = isLast && finish === 'error';
        const plan = buildStrokeFlightSpec(strokes, s, DEFAULT_IDENTITIES, 'Cplus', isError);
        const verdict = validateFlightPlan(plan, 96);

        expect(verdict.valid, `P${p + 1} S${s + 1} (${st.shot}) violations: ${verdict.violations.join(', ')}`).toBe(
          true,
        );

        if (st.shot === 'serve') {
          servesChecked++;
          const floorKnot = plan.knots.find((k) => k.kind === 'floor_bounce')!;
          expect(floorKnot).toBeDefined();
          expect(floorKnot.courtHalf).toBe('opponent');
          expect(Math.abs(floorKnot.z)).toBeLessThanOrEqual(COURT_WORLD.SERVICE_LINE_Z);
          // Diagonal receiving box check
          const serverLeft = st.from.startsWith('left');
          expect(floorKnot.x * (serverLeft ? 1 : -1)).toBeGreaterThan(0);
          expect(verdict.netCrossY!).toBeGreaterThanOrEqual(verdict.netRequiredPhysicalY!);
        }

        if (plan.pattern === 'air_to_volley_or_overhead') {
          airVolleysChecked++;
          expect(plan.knots.some((k) => k.kind === 'floor_bounce')).toBe(false);
          const cues = getIntegratedStrokeAudioCues(strokes, s, 1, finish, 'Cplus');
          const contactMs = Math.round(
            getStrokeContactPhase(st.shot) * integratedStrokeDurationMs(st, strokes[s + 1], 1),
          );
          const postContactCues = cues.filter((c) => c.delayMs >= contactMs);
          expect(postContactCues.filter((c) => c.tone === 'bounce').length).toBe(0);
        }

        if (plan.pattern === 'floor_to_rear_glass_recovery') {
          rearGlassChecked++;
          const fk = plan.knots.find((k) => k.kind === 'floor_bounce')!;
          const gk = plan.knots.find((k) => k.kind === 'rear_glass')!;
          expect(fk.courtHalf).toBe('opponent');
          expect(gk.courtHalf).toBe('opponent');
          expect(fk.u).toBeLessThan(gk.u);
        }

        if (isLast && !isError) {
          terminalWinnersChecked++;
          const fk = plan.knots.find((k) => k.kind === 'floor_bounce');
          const settle = plan.knots.find((k) => k.kind === 'second_bounce_settle');
          expect(fk?.courtHalf).toBe('opponent');
          expect(settle?.courtHalf).toBe('opponent');
          // Ball settles cleanly on opponent's turf (zero mid-air disappearance!)
          expect(verdict.endY).toBeCloseTo(COURT_WORLD.BALL_RADIUS, 4);
          // Holding frame keeps ball visibly resting on the opponent's turf at start of resolution
          const holdStart = buildLiveNativeMatchFrame({
            match,
            pointIndex: p + 1,
            strokeIndex: 0,
            phase: 0.1,
            holding: true,
            reducedMotion: false,
            framing: 'Cplus',
          });
          expect(holdStart.ball.visible).toBe(true);
          expect(holdStart.ball.opacity).toBe(1);
          if (holdStart.ball.position.mode === 'world-3d') {
            expect(holdStart.ball.position.y).toBeCloseTo(COURT_WORLD.BALL_RADIUS, 4);
          }
        }

        if (isError) {
          terminalErrorsChecked++;
          // Unspecified native error: neutral open-air resolution with ZERO invented fault surfaces!
          expect(plan.pattern).toBe('terminal_error_neutral');
          expect(plan.terminalCauseOrigin).toBe('neutral-unspecified-error');
          expect(plan.knots.some((k) => k.surface !== 'air')).toBe(false);
          expect(verdict.firstFloorHalf).toBeNull();
          expect(verdict.netCrossY).toBeNull();
          expect(plan.sampleAt(1.0).opacity).toBe(0);
          // Zero invented post-contact surface audio cues on unspecified error
          const errCues = getIntegratedStrokeAudioCues(strokes, s, 1, 'error', 'Cplus');
          const contactMs = Math.round(
            getStrokeContactPhase(st.shot) * integratedStrokeDurationMs(st, undefined, 1),
          );
          expect(errCues.filter((c) => c.delayMs >= contactMs)).toHaveLength(0);
          const frame = buildLiveNativeMatchFrame({
            match,
            pointIndex: p,
            strokeIndex: s,
            phase: 0.75,
            holding: false,
            reducedMotion: false,
            framing: 'Cplus',
          });
          expect(frame.diagnostics.missingFields).toContain('nativeTerminalFaultSurface');
        }
      }
    }

    // Specific regression checks from Atlas §47.170 & §47.171:
    // 1. Point 2, Stroke 2 (return right_back -> left_net followed by Mateo volley): zero own-court bounce & clears net!
    const p2Strokes = match.events[1]!.rally!.strokes;
    const p2s2 = buildStrokeFlightSpec(p2Strokes, 1, DEFAULT_IDENTITIES, 'Cplus', false);
    expect(p2s2.pattern).toBe('air_to_volley_or_overhead');
    const p2s2Val = validateFlightPlan(p2s2, 120);
    expect(p2s2Val.valid).toBe(true);
    expect(p2s2Val.firstFloorHalf).toBeNull();
    expect(p2s2Val.netCrossY!).toBeGreaterThanOrEqual(minimumNetClearanceY(-1.242));

    // 2. Point 20, Stroke 5 -> 6 (glass_return -> volley): zero own-court bounce & clears net!
    const p20Strokes = match.events[19]!.rally!.strokes;
    const p20GlassSetup = buildStrokeFlightSpec(p20Strokes, 4, DEFAULT_IDENTITIES, 'Cplus', false);
    const p20GlassReply = buildStrokeFlightSpec(p20Strokes, 5, DEFAULT_IDENTITIES, 'Cplus', false);
    expect(p20GlassSetup.pattern).toBe('floor_to_rear_glass_recovery');
    expect(p20GlassReply.pattern).toBe('air_to_volley_or_overhead');
    expect(validateFlightPlan(p20GlassSetup).valid).toBe(true);
    expect(validateFlightPlan(p20GlassReply).valid).toBe(true);

    // 3. Point 48 (unforced_error lob): neutral resolution with ZERO invented fault surfaces (no net/glass/floor contact)!
    const p48Strokes = match.events[47]!.rally!.strokes;
    const p48Last = buildStrokeFlightSpec(p48Strokes, p48Strokes.length - 1, DEFAULT_IDENTITIES, 'Cplus', true);
    expect(p48Last.pattern).toBe('terminal_error_neutral');
    expect(p48Last.knots.every((k) => k.surface === 'air')).toBe(true);
    expect(validateFlightPlan(p48Last).valid).toBe(true);

    expect(servesChecked).toBe(65);
    expect(airVolleysChecked).toBeGreaterThan(50);
    expect(rearGlassChecked).toBe(12);
    expect(terminalWinnersChecked).toBe(55);
    expect(terminalErrorsChecked).toBe(10);
  });

  it('maintains 100% FIP trajectory validity and zero boundary jumps across representative multi-seed corpus', () => {
    const career = createArchiveCareer(1_735_000_000_000, 'sport-stable');
    const specs = [
      { seed: 'fip-mia-bal', rival: 'Mia & Leo', plan: 'balanced' as const, side: 'right' as const },
      { seed: 'fip-mia-net', rival: 'Mia & Leo', plan: 'net_pressure' as const, side: 'right' as const },
      { seed: 'fip-mia-def', rival: 'Mia & Leo', plan: 'patient_defense' as const, side: 'left' as const },
      { seed: 'fip-nora-bal', rival: 'Nora & Sam', plan: 'balanced' as const, side: 'right' as const },
      { seed: 'fip-nora-net', rival: 'Nora & Sam', plan: 'net_pressure' as const, side: 'left' as const },
      { seed: 'fip-nora-def', rival: 'Nora & Sam', plan: 'patient_defense' as const, side: 'right' as const },
    ];

    let totalValidated = 0;
    let maxBallBoundaryJumpM = 0;

    for (const sp of specs) {
      const match = simulatePracticeMatch(
        { ...career.athlete, preferredSide: sp.side },
        sp.seed,
        { name: sp.rival, axes: { power: 5, agility: 5, control: 5 } },
        sp.plan,
        undefined,
        false,
        undefined,
        true,
        'causal_v4',
      );
      const ids =
        sp.rival === 'Nora & Sam'
          ? { ...DEFAULT_IDENTITIES, 'opponent_pair:left': 'nora' as const, 'opponent_pair:right': 'sam' as const }
          : DEFAULT_IDENTITIES;

      for (let p = 0; p < match.events.length; p++) {
        const ev = match.events[p]!;
        const strokes = ev.rally?.strokes ?? [];
        const finish = ev.rally?.finish ?? (ev.shotType === 'unforced_error' ? 'error' : 'winner');
        for (let s = 0; s < strokes.length; s++) {
          const isError = s === strokes.length - 1 && finish === 'error';
          const plan = buildStrokeFlightSpec(strokes, s, ids, 'Cplus', isError);
          expect(validateFlightPlan(plan).valid).toBe(true);
          totalValidated++;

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
              const jump = Math.hypot(
                startNext.ball.position.x - endCurr.ball.position.x,
                startNext.ball.position.y - endCurr.ball.position.y,
                startNext.ball.position.z - endCurr.ball.position.z,
              );
              maxBallBoundaryJumpM = Math.max(maxBallBoundaryJumpM, jump);
              expect(jump).toBeLessThan(0.001);
            }
          }
        }
      }
    }

    expect(totalValidated).toBeGreaterThan(1000);
    expect(maxBallBoundaryJumpM).toBeLessThan(0.001);
  });
});
