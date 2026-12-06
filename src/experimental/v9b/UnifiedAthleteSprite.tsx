import type { CSSProperties } from 'react';
import type { RacketSpecs } from '../../core/types';
import type { AthleteArt, AthletePose } from '../../game/assets/livingAthleteArt';
import { MasterclassAthlete } from '../w19/visual/MasterclassAthlete';
import {
  isHeroAthleteArt,
  isRivalAthleteArt,
  mapAthletePoseToUnifiedState,
  resolveLiveSemanticAppearance,
  V9B_ASSETS,
  V9B_CANVAS,
  V9B_SOCKETS,
  type SemanticEquipmentAppearance,
  type V9bCourtRole,
  type V9bRenderContext,
  type V9bVisualMode,
} from './types';
import { useV9bVisual } from './v9bVisualContext';

export interface UnifiedAthleteSpriteProps {
  athlete: AthleteArt;
  pose: AthletePose;
  scale?: number;
  flip?: boolean;
  className?: string;
  phase?: 'a' | 'b';
  racketStyle?: RacketSpecs['visualStyle'];
  championShirt?: boolean;
  workshopEdition?: 'original' | 'placement' | 'overhead';
  gearLevel?: number;
  kitStage?: number;
  /** Semantic context for exact scale & Mode B court polish. */
  context?: V9bRenderContext;
  /** Active hitter cue in court match. */
  isActiveHitter?: boolean;
  /** Explicit court team role ensuring opponent pairs never collide visually with partner sprites. */
  courtRole?: V9bCourtRole;
  /** Optional explicit visual mode override (defaults to V9bVisualContext). */
  modeOverride?: V9bVisualMode;
  /** Optional explicit semantic appearance override. */
  appearanceOverride?: SemanticEquipmentAppearance;
}

function resolveKitStageFromArt(athlete: AthleteArt, explicitKit?: number): number {
  if (explicitKit !== undefined) return explicitKit;
  if (athlete === 'hero_pro') return 3;
  if (athlete === 'hero_club') return 2;
  return 1;
}

function isDefaultClubKit(app: SemanticEquipmentAppearance): boolean {
  return (
    app.outfit === 'club_teal' &&
    app.racket === 'obsidian_teardrop' &&
    app.footwear === 'club_white_teal' &&
    !app.headband
  );
}

/**
 * Renders the 8-layer modular Direction B paper-doll rig directly in canonical 512x640 SVG space.
 * Ground pivot (256, 616) is pre-translated to (0, 0) by the parent transform.
 */
function ModularAlexLayers({
  appearance,
  racketAngleOffset = 0,
  modeBHighlight = false,
}: {
  appearance: SemanticEquipmentAppearance;
  racketAngleOffset?: number;
  modeBHighlight?: boolean;
}) {
  const torso = V9B_SOCKETS.torso_hip;
  const hand = V9B_SOCKETS.right_hand_grip;
  const wrist = V9B_SOCKETS.right_wrist;
  const head = V9B_SOCKETS.forehead_band;
  const feet = V9B_SOCKETS.feet_pair;

  const racketX = hand.x - hand.width * hand.anchorX;
  const racketY = hand.y - hand.height * hand.anchorY;
  const racketAngle = hand.rotationDeg + racketAngleOffset;

  return (
    <g data-v9b-rig="modular-8-layer" data-v9b-outfit={appearance.outfit} data-v9b-racket={appearance.racket} data-v9b-footwear={appearance.footwear}>
      {/* Z-02: Neutral empty-hand base body */}
      <image href={V9B_ASSETS.baseBody} x={0} y={0} width={512} height={640} preserveAspectRatio="xMidYMid meet" />

      {/* Z-03: Ankle footwear layer */}
      <image
        href={V9B_ASSETS.footwear[appearance.footwear]}
        x={feet.x - feet.width * feet.anchorX}
        y={feet.y - feet.height * feet.anchorY}
        width={feet.width}
        height={feet.height}
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Z-04: Hollow apparel / kit layer */}
      <image
        href={V9B_ASSETS.outfits[appearance.outfit]}
        x={torso.x - torso.width * torso.anchorX}
        y={torso.y - torso.height * torso.anchorY}
        width={torso.width}
        height={torso.height}
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Z-05: Foreground right arm */}
      <image href={V9B_ASSETS.frontArm} x={0} y={0} width={512} height={640} preserveAspectRatio="xMidYMid meet" />

      {/* Z-06: Socketed padel racket pivoting from right hand grip */}
      <g
        transform={`rotate(${racketAngle} ${hand.x} ${hand.y})`}
        style={
          modeBHighlight
            ? ({ filter: 'drop-shadow(0 0 8px rgba(244, 200, 122, 0.72)) brightness(1.08)' } as CSSProperties)
            : undefined
        }
      >
        <image
          href={V9B_ASSETS.rackets[appearance.racket]}
          x={racketX}
          y={racketY}
          width={hand.width}
          height={hand.height}
          preserveAspectRatio="xMidYMid meet"
        />
      </g>

      {/* Z-07: Hand fingers closing physically over the racket grip */}
      <image href={V9B_ASSETS.gripFingers} x={0} y={0} width={512} height={640} preserveAspectRatio="xMidYMid meet" />

      {/* Z-08: Independent wristband & headband sockets */}
      {appearance.wristband && (
        <g transform={`rotate(${wrist.rotationDeg} ${wrist.x} ${wrist.y})`}>
          <image
            href={V9B_ASSETS.accessories.wristband}
            x={wrist.x - wrist.width * wrist.anchorX}
            y={wrist.y - wrist.height * wrist.anchorY}
            width={wrist.width}
            height={wrist.height}
            preserveAspectRatio="xMidYMid meet"
          />
        </g>
      )}
      {appearance.headband && (
        <g transform={`rotate(${head.rotationDeg} ${head.x} ${head.y})`}>
          <image
            href={V9B_ASSETS.accessories.headband}
            x={head.x - head.width * head.anchorX}
            y={head.y - head.height * head.anchorY}
            width={head.width}
            height={head.height}
            preserveAspectRatio="xMidYMid meet"
          />
        </g>
      )}
    </g>
  );
}

/**
 * V9.B Unified Character SVG Renderer.
 * Drops directly into V8.D's (0, 0) ground-pivot SVG frames (DeltaLocation, RallyCourt,
 * MasterclassResultScene, DeltaStory). When visual mode === 'control', delegates 100%
 * to the unmodified V8.D MasterclassAthlete renderer.
 */
export function UnifiedAthleteSprite({
  athlete,
  pose,
  scale = 1,
  flip = false,
  className,
  phase = 'a',
  racketStyle,
  championShirt = false,
  workshopEdition,
  gearLevel,
  kitStage,
  context = 'location',
  isActiveHitter = false,
  courtRole,
  modeOverride,
  appearanceOverride,
}: UnifiedAthleteSpriteProps) {
  const ctx = useV9bVisual();
  const mode = modeOverride ?? ctx.mode;

  // Exact unmodified V8.D control renderer
  if (mode === 'control') {
    return (
      <MasterclassAthlete
        athlete={athlete}
        pose={pose}
        scale={scale}
        flip={flip}
        className={className}
        phase={phase}
        racketStyle={racketStyle}
        championShirt={championShirt}
      />
    );
  }

  const unifiedState = mapAthletePoseToUnifiedState(pose);
  const liveAppearance = resolveLiveSemanticAppearance({
    kitStage: resolveKitStageFromArt(athlete, kitStage),
    racketStyle,
    championShirt,
    workshopEdition,
    gearLevel,
  });
  const appearance = appearanceOverride ?? ctx.resolveEffectiveAppearance(liveAppearance);

  // Target 512x640 canvas height in V8.D's SVG units (where ground pivot is y=0, body spans ~88.4% of canvas height)
  const baseCanvasHeightSvg =
    context === 'court'
      ? 58 * ctx.courtScaleBoost
      : context === 'result'
        ? 52
        : context === 'story'
          ? 52
          : 55;
  const unitScale = baseCanvasHeightSvg / V9B_CANVAS.height;

  // Subtle grounded posture micro-adjustment per phase/pose (feet stay locked at y=0!)
  const postureScaleY =
    phase === 'b'
      ? 1.016
      : pose === 'ready' || pose === 'glass' || pose === 'serve'
        ? 0.975
        : pose === 'celebrate'
          ? 1.02
          : 1;
  const postureTiltDeg =
    pose === 'run' || pose === 'run_stride' || pose === 'step'
      ? 3
      : pose === 'overhead' || pose === 'volley'
        ? 5
        : pose === 'reset'
          ? -2
          : 0;

  // Mode B minimal court readability polish: crisp dark micro-rim + gentle contrast lift,
  // preserving exact Direction B proportions, face, and hairstyle.
  const modeFilterStyle: CSSProperties | undefined =
    mode === 'unified_b' && context === 'court'
      ? {
          filter: isActiveHitter
            ? 'drop-shadow(0 0 1.4px rgba(10,18,24,0.95)) drop-shadow(0 0 2.6px rgba(244,200,122,0.55)) contrast(1.07) saturate(1.06)'
            : 'drop-shadow(0 0 1.3px rgba(10,18,24,0.92)) drop-shadow(0 1px 1.6px rgba(0,0,0,0.45)) contrast(1.06) saturate(1.05)',
        }
      : mode === 'unified_a' && context === 'court'
        ? {
            filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.38))',
          }
        : undefined;

  const isHero = courtRole ? courtRole === 'hero' : isHeroAthleteArt(athlete);
  const isRival =
    courtRole === 'rival_left' || courtRole === 'rival_right'
      ? true
      : courtRole === 'partner'
        ? false
        : isRivalAthleteArt(athlete);

  // Determine exact visual source while keeping identity 100% consistent
  const renderSpriteBody = () => {
    if (isHero) {
      // Technical Control C: Match-LOD on court only (NOT default)
      if (mode === 'match_lod_c' && context === 'court' && (unifiedState === 'ready' || unifiedState === 'idle')) {
        return (
          <image
            href={V9B_ASSETS.technicalControlC.alexMatchLod}
            x={0}
            y={0}
            width={512}
            height={640}
            preserveAspectRatio="xMidYMid meet"
          />
        );
      }

      // Live 8-layer modular paper-doll rig on Ready, and also on Idle whenever non-default gear is equipped
      // so swapped outfits/rackets/footwear stay consistent across Home, Athlete, Workshop, and Court.
      const useModularRig =
        unifiedState === 'ready' ||
        (unifiedState === 'idle' && !isDefaultClubKit(appearance));

      if (useModularRig) {
        const racketAngleOffset =
          unifiedState === 'idle' ? -8 : pose === 'step' || pose === 'run' ? 6 : 0;
        return (
          <ModularAlexLayers
            appearance={appearance}
            racketAngleOffset={racketAngleOffset}
            modeBHighlight={mode === 'unified_b' && context === 'court' && isActiveHitter}
          />
        );
      }

      // Authentic keyframe pose artwork for Idle (default Club kit), Swing, Victory, Defeat
      return (
        <image
          href={V9B_ASSETS.poses[unifiedState]}
          x={0}
          y={0}
          width={512}
          height={640}
          preserveAspectRatio="xMidYMid meet"
        />
      );
    }

    if (isRival) {
      // Distinct Direction B rivals across the net (Plum-White Valeria left vs Indigo-Gold Dario right)
      const isLeftRival =
        courtRole === 'rival_left' ||
        (!courtRole && (athlete === 'rival_a' || athlete === 'mara'));
      const rivalSrc = isLeftRival
        ? V9B_ASSETS.cast.rivalValeria
        : V9B_ASSETS.cast.rivalDario;
      return (
        <image
          href={rivalSrc}
          x={0}
          y={0}
          width={512}
          height={640}
          preserveAspectRatio="xMidYMid meet"
        />
      );
    }

    // Partner / Club ally (Sofia / Mateo / Elena) — Detailed Direction B in Mode A & B; Match-LOD only in Control C
    const partnerSrc =
      mode === 'match_lod_c' && context === 'court'
        ? V9B_ASSETS.technicalControlC.sofiaMatchLod
        : V9B_ASSETS.cast.sofiaDetailed;

    return (
      <image
        href={partnerSrc}
        x={0}
        y={0}
        width={512}
        height={640}
        preserveAspectRatio="xMidYMid meet"
      />
    );
  };

  return (
    <g
      transform={`scale(${flip ? -scale : scale} ${scale})`}
      className={className}
      aria-hidden="true"
      data-masterclass-athlete={athlete}
      data-masterclass-pose={pose}
      data-v9b-mode={mode}
      data-v9b-state={unifiedState}
      data-v9b-appearance-source={isHero ? appearance.source : undefined}
    >
      <g
        transform={`rotate(${postureTiltDeg}) scale(1 ${postureScaleY}) scale(${unitScale}) translate(${-V9B_CANVAS.groundPivotX} ${-V9B_CANVAS.groundPivotY})`}
        style={modeFilterStyle}
      >
        {renderSpriteBody()}
      </g>
    </g>
  );
}
