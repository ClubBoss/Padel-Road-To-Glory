import { describe, expect, it } from 'vitest';
import coreManifest from '../../assets/integrated-match/prebaked/manifest.json';
import regionalManifestRaw from '../../assets/integrated-match/regional/manifest.json';
import { computeCourtStageRect } from './courtProjection';
import { DEFAULT_HERO_EQUIPMENT, DEFAULT_PARTNER_EQUIPMENT, DEFAULT_RIVAL_EQUIPMENT } from './contract';
import { PadelMatchRenderer, type MatchRenderFrame } from './PadelMatchRenderer';
import { buildRegionalBanksFromSource, resolveRegionalIdentity, validateRegionalSpriteManifest } from './regionalSprites';
import type { IdentityActionBank, PadelSpritePack, ProcessedSprite } from './spriteAtlas';
import { stageSetup } from '../livePractice/careerSetup';
import { LocomotionTracker, resolveAll } from '../livePractice/locomotion';
import { practiceFrame, type ContactEvent } from '../livePractice/practiceFrame';
import { DEFAULT_SEED, PracticePoint, RACKET_CONVERGENCE_V1 } from '../livePractice/simulation';
import { CONVERGENCE_SCALE, setupBuilds } from '../livePractice/sportingSetup';

describe('Regional contact-anchored sprite banks (in-engine renderer proof)', () => {
  type ManifestKey = keyof typeof coreManifest.frames;
  function corePose(id: string): ProcessedSprite {
    const frame = coreManifest.frames[id as ManifestKey];
    if (!frame) throw new Error('Missing core frame ' + id);
    return { ...frame, canvas: { id } as unknown as HTMLCanvasElement } as ProcessedSprite;
  }
  type RawBank = Readonly<Record<string, { frames: readonly string[]; status: string; contactProgress: number; wristArcRad: number }>>;
  function coreBank(raw: RawBank): IdentityActionBank {
    return Object.fromEntries(Object.entries(raw).map(([action, entry]) =>
      [action, { ...entry, frames: entry.frames.map(corePose) }])) as unknown as IdentityActionBank;
  }

  const lineup = coreManifest.layout;
  const manifest = validateRegionalSpriteManifest(regionalManifestRaw);
  const regionalBanks = buildRegionalBanksFromSource(
    manifest,
    (id, rec) => ({ id, rect: { x: rec.x, y: rec.y, w: rec.tw, h: rec.th } }) as unknown as HTMLCanvasElement,
  );

  const corePack = {
    courtImage: { naturalWidth: coreManifest.court.w, naturalHeight: coreManifest.court.h },
    alexByJersey: { starter: { navy: coreBank(lineup.alexByJersey.starter.navy) } },
    alexFrontHero: corePose(lineup.alexFrontHero),
    mateo: coreBank(lineup.mateo),
    mia: coreBank(lineup.mia),
    leo: coreBank(lineup.leo),
    nora: coreBank(lineup.nora),
    sam: coreBank(lineup.sam),
    regional: regionalBanks,
    rackets: {
      backyard: { cream: { upright: corePose(lineup.rackets.backyard.cream.upright), angled: corePose(lineup.rackets.backyard.cream.angled) } },
      northglass: { cream: { upright: corePose(lineup.rackets.northglass.cream.upright), angled: corePose(lineup.rackets.northglass.cream.angled) } },
    },
    coverage: [],
    ready: true,
  } as unknown as PadelSpritePack;

  const empty = () => undefined;
  const paint = new Proxy({} as Record<PropertyKey, unknown>, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === 'measureText') return () => ({ width: 24 });
      if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => ({ addColorStop: empty });
      return empty;
    },
    set(target, key, val) { target[key] = val; return true; },
  }) as unknown as CanvasRenderingContext2D;

  it('validates original Regional banks without substituting another named athlete', () => {
    expect(manifest.schema).toBe('padel-regional-sprites/1');
    expect(regionalBanks.lina).toBeDefined();
    expect(regionalBanks.hugo).toBeDefined();
    expect(regionalBanks.rafa).toBeDefined();
    expect(regionalBanks.bea).toBeDefined();
    expect(resolveRegionalIdentity('Lina')).toBe('lina');
    expect(resolveRegionalIdentity('Уго')).toBe('hugo');
    expect(resolveRegionalIdentity('Rafa')).toBe('rafa');
    expect(resolveRegionalIdentity('Беа')).toBe('bea');
    expect(resolveRegionalIdentity('Mia')).toBeUndefined();
    expect(resolveRegionalIdentity('Nora')).toBeUndefined();
    for (const actor of Object.keys(regionalBanks) as Array<keyof typeof regionalBanks>) {
      const bank = regionalBanks[actor]!;
      expect(bank.serve.status).toBe('registered');
      expect(bank.forehand.status).toBe('registered');
      expect(bank.backhand.status).toBe('registered');
      expect(bank.bandeja.status).toBe('registered');
      expect(bank.smash.status).toBe('registered');
      expect(bank.glass_recover_fh.status).toBe('registered');
      expect(bank.glass_recover_bh.status).toBe('registered');
    }
  });

  it('meets tight in-engine contact residuals at 320px and 393px across serve, groundstroke, low backhand, overhead, and glass return', () => {
    type PointMode = ConstructorParameters<typeof PracticePoint>[0];
    const cases: Array<{ label: string; scenario: PointMode; serve?: { server: 'mia' | 'leo'; attempt: 1; deuce: boolean }; seed: number }> = [
      { label: 'serve-a', scenario: 'serve', serve: { server: 'mia', attempt: 1, deuce: true }, seed: DEFAULT_SEED },
      { label: 'serve-b', scenario: 'serve', serve: { server: 'leo', attempt: 1, deuce: false }, seed: DEFAULT_SEED },
      { label: 'low-backhand', scenario: 'wide', seed: DEFAULT_SEED },
      { label: 'overhead', scenario: 'high', seed: DEFAULT_SEED },
      { label: 'glass-return', scenario: 'glass', seed: DEFAULT_SEED },
      { label: 'low-forehand', scenario: 'reach', seed: DEFAULT_SEED },
    ];
    const setup = stageSetup('early').setup;
    const pairs: Array<[string, string]> = [['Lina', 'Hugo']];
    if (regionalBanks.rafa && regionalBanks.bea) pairs.push(['Rafa', 'Bea']);

    for (const [nameA, nameB] of pairs) {
      const names = { alex: 'Alex', mateo: 'Mateo', mia: nameA, leo: nameB };
      const rows: Array<{ cssWidth: number; label: string; actor: string; shot: string; controlPx: number; regionalPx: number; poseStatus: string }> = [];

      for (const cssWidth of [320, 393]) {
        const cssHeight = 560;
        const stage = computeCourtStageRect(cssWidth, cssHeight, 'Cplus');

        for (const [idx, c] of cases.entries()) {
          const point = new PracticePoint(
            c.scenario,
            c.seed,
            setup.styles,
            setupBuilds(setup, CONVERGENCE_SCALE),
            c.serve ? 'near' : 'far',
            c.serve,
            RACKET_CONVERGENCE_V1,
          );
          const tracker = new LocomotionTracker(true, true, true);
          const baselineRenderer = new PadelMatchRenderer();
          const regionalRenderer = new PadelMatchRenderer();

          while (!point.result && point.tick < 1200) {
            point.step(null);
            const loc = resolveAll(tracker, point);
            const contacts = point.events.filter((e): e is ContactEvent => e.kind === 'surface');
            const baseFrame = practiceFrame(point, idx, corePack, contacts, 'en', loc, [], 'off', undefined, 'premium-v1');
            const regFrame = practiceFrame(
              point, idx, corePack, contacts, 'en', loc, [], 'off',
              { names, equipment: { racket: 'backyard', jersey: 'starter', overgrip: 'cream', wristband: 'navy' } },
              'premium-v1', false, false, true, true, false, true,
            );
            const options = { reducedMotion: false, showContactOverlay: false, elapsedSec: point.tick / 60 };
            const baseRes = baselineRenderer.render(paint, baseFrame, corePack, cssWidth, cssHeight, stage, options);
            const regRes = regionalRenderer.render(paint, regFrame, corePack, cssWidth, cssHeight, stage, options);

            if ((regRes?.actorId === 'mia' || regRes?.actorId === 'leo') && regRes.exactImpact) {
              expect(baseRes?.exactImpact).toBe(true);
              expect(regRes.kernelContact?.tick).toBe(baseRes?.kernelContact?.tick);
              rows.push({
                cssWidth,
                label: c.label,
                actor: regRes.actorId === 'mia' ? nameA : nameB,
                shot: regRes.shot,
                controlPx: baseRes!.separationStagePx,
                regionalPx: regRes.separationStagePx,
                poseStatus: regRes.poseStatus,
              });
              break;
            }
          }
        }
      }

      expect(rows).toHaveLength(cases.length * 2);
      for (const r of rows) {
        expect(r.poseStatus).toBe('registered');
        // Strict contact acceptance: every representative far-court pose (serve, low backhand,
        // low forehand, overhead, glass return) must align tightly (<= 5.0 stage px)!
        expect(r.regionalPx, `${r.actor} ${r.label} (${r.shot}) @ ${r.cssWidth}px`).toBeLessThanOrEqual(5.0);
      }
    }
  });
  it('cuts only a Regional far-side label when it overlaps the reconstructed live ball', () => {
    for (const [nameA, nameB] of [['Rafa', 'Bea'], ['Lina', 'Hugo']] as const) {
      for (const cssWidth of [320, 393]) {
        const cssHeight = 560;
        const stage = computeCourtStageRect(cssWidth, cssHeight, 'Cplus');
        // Place the live ball right in front of rival A's feet where the nameplate sits (reconstructing the ~3.33-3.38 s occlusion).
        const actorPos = { mode: 'world-3d' as const, x: -2.15, z: -5.6, jumpY: 0 };
        const ballPos = { mode: 'world-3d' as const, x: -2.15, y: 0.08, z: -4.65 };
        const baseFrame: MatchRenderFrame = {
          source: 'live-practice',
          coordinateMode: 'world-3d',
          framing: 'Cplus',
          phase: 0,
          pointIndex: 1,
          strokeIndex: 2,
          shot: 'forehand',
          activeActorId: null,
          isHoldingPoint: false,
          visualMode: 'premium-v1',
          continuousPresentation: true,
          wave1Readability: true,
          ordinaryCourtFx: true,
          venue: { frontierIndex: 1 },
          actors: [
            { id: 'alex', identity: 'alex', identitySupported: true, isHero: true, displayName: 'Alex', team: 'near', handedness: 'right', position: { mode: 'world-3d', x: -2, z: 5.5, jumpY: 0 }, action: 'ready', actionProgress: 0, stridePhase: 0, equipment: DEFAULT_HERO_EQUIPMENT },
            { id: 'mateo', identity: 'mateo', identitySupported: true, isHero: false, displayName: 'Mateo', team: 'near', handedness: 'right', position: { mode: 'world-3d', x: 2, z: 5.5, jumpY: 0 }, action: 'ready', actionProgress: 0, stridePhase: 0, equipment: DEFAULT_PARTNER_EQUIPMENT },
            { id: 'mia', identity: 'unknown', identitySupported: false, isHero: false, displayName: nameA, team: 'far', handedness: 'right', position: actorPos, action: 'ready', actionProgress: 0, stridePhase: 0, equipment: DEFAULT_RIVAL_EQUIPMENT },
            { id: 'leo', identity: 'unknown', identitySupported: false, isHero: false, displayName: nameB, team: 'far', handedness: 'right', position: { mode: 'world-3d', x: 2.3, z: -5.6, jumpY: 0 }, action: 'ready', actionProgress: 0, stridePhase: 0, equipment: DEFAULT_RIVAL_EQUIPMENT },
          ],
          ball: { position: ballPos, visible: true, trail: [], trailColor: '#fff3a6', squash: 1 },
        };

        const run = (pack: PadelSpritePack, frame: MatchRenderFrame, elapsedSec: number) => {
          const texts: Array<{ label: string; y: number }> = [];
          const clips: string[] = [];
          const ctx = new Proxy({
            measureText: (t: string) => ({ width: t.length * 5.2 }),
            fillText: (label: string, _x: number, y: number) => { texts.push({ label, y }); },
            clip: (mode: string) => { clips.push(mode); },
            createRadialGradient: () => ({ addColorStop: empty }),
            createLinearGradient: () => ({ addColorStop: empty }),
          } as Record<PropertyKey, unknown>, {
            get(t, k) { return k in t ? t[k] : empty; },
            set(t, k, v) { t[k] = v; return true; },
          }) as unknown as CanvasRenderingContext2D;
          const r = new PadelMatchRenderer();
          r.render(ctx, frame, pack, cssWidth, cssHeight, stage, {
            reducedMotion: true, showContactOverlay: false, elapsedSec,
          });
          return { texts, clips };
        };

        const nonRegionalPack = { ...corePack, regional: undefined } as unknown as PadelSpritePack;
        const fallback = run(nonRegionalPack, baseFrame, 0.2);
        const regional = run(corePack, baseFrame, 0.2);
        const preServe = run(corePack, { ...baseFrame, strokeIndex: 0 }, 0.2);

        const fbPlate = fallback.texts.find(t => t.label === nameA)!;
        const regPlate = regional.texts.find(t => t.label === nameA)!;
        const prePlate = preServe.texts.find(t => t.label === nameA)!;
        const wrongVenue = run(corePack, { ...baseFrame, venue: { frontierIndex: 0 } }, 0.2);
        const hiddenBall = run(corePack, { ...baseFrame, ball: { ...baseFrame.ball, visible: false } }, 0.2);
        const holding = run(corePack, { ...baseFrame, isHoldingPoint: true }, 0.2);
        expect(regPlate.y).toBe(fbPlate.y);
        expect(prePlate.y).toBe(fbPlate.y);
        expect(regional.texts).toEqual(fallback.texts);
        expect(regional.clips.filter(mode => mode === 'evenodd'), `${nameA} @ ${cssWidth}px`).toHaveLength(1);
        for (const negative of [fallback, preServe, wrongVenue, hiddenBall, holding]) {
          expect(negative.clips).not.toContain('evenodd');
        }
      }
    }
  });

});
