/**
 * Original procedural pixel-art canvas generator for Padel: Road to Glory.
 * Draws crisp nearest-neighbor 16-bit padel rackets (wall rack & shop icons),
 * sports gear bag + ball tube, and athletic off-home vignettes (court drills, park run, gym).
 * 100% original code-authored pixel art — zero poker imagery, zero external URLs.
 */

import type Phaser from 'phaser';
import type { RacketSpecs } from '../../core/types';

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): string {
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return key;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  tex.refresh();
  return key;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawRacketOnWall(
  ctx: CanvasRenderingContext2D,
  style: RacketSpecs['visualStyle'],
) {
  // Wooden wall pegboard mounted neatly on upper-left apartment wall
  px(ctx, 8, 12, 48, 38, '#1B141D');
  px(ctx, 10, 14, 44, 34, '#6E452F');
  px(ctx, 11, 15, 42, 3, '#8F5E42');
  px(ctx, 11, 45, 42, 2, '#4A2B1D');

  // Metal hanger hooks + tennis/padel ball tube silhouette on right side of rack
  px(ctx, 41, 20, 9, 24, '#1B141D');
  px(ctx, 42, 21, 7, 22, '#355A7A');
  px(ctx, 43, 22, 5, 5, '#D7E058'); // yellow padel ball 1
  px(ctx, 43, 29, 5, 5, '#D7E058'); // yellow padel ball 2
  px(ctx, 43, 36, 5, 5, '#C4CE45'); // yellow padel ball 3
  px(ctx, 41, 19, 9, 2, '#E8A449'); // lid

  // Active Padel Racket silhouette (differs visibly by shape & colorway!)
  const palettes: Record<
    RacketSpecs['visualStyle'],
    { rim: string; face: string; accent: string; grip: string }
  > = {
    starter: { rim: '#5A6075', face: '#8C94AA', accent: '#E8D8B8', grip: '#2D2936' },
    light_control: { rim: '#247E73', face: '#48B5A3', accent: '#D8FFF4', grip: '#F2EFE9' },
    balanced_hybrid: { rim: '#A36624', face: '#E8A449', accent: '#FFF1CE', grip: '#262333' },
    heavy_power: { rim: '#8C282B', face: '#D9534F', accent: '#FFD27D', grip: '#1D1A24' },
  };
  const pal = palettes[style];

  // Outline & head shape
  if (style === 'heavy_power') {
    // Diamond head (wider near top)
    px(ctx, 15, 16, 20, 10, '#16111A');
    px(ctx, 17, 26, 16, 6, '#16111A');
    px(ctx, 20, 32, 10, 4, '#16111A');

    px(ctx, 16, 17, 18, 8, pal.rim);
    px(ctx, 18, 25, 14, 6, pal.rim);
    px(ctx, 18, 18, 14, 7, pal.face);
    px(ctx, 20, 25, 10, 5, pal.face);
    px(ctx, 20, 19, 10, 2, pal.accent);
  } else if (style === 'balanced_hybrid') {
    // Teardrop head
    px(ctx, 17, 16, 16, 5, '#16111A');
    px(ctx, 15, 20, 20, 10, '#16111A');
    px(ctx, 18, 30, 14, 5, '#16111A');

    px(ctx, 18, 17, 14, 4, pal.rim);
    px(ctx, 16, 21, 18, 9, pal.rim);
    px(ctx, 19, 30, 12, 4, pal.rim);
    px(ctx, 18, 20, 14, 9, pal.face);
    px(ctx, 20, 22, 10, 2, pal.accent);
  } else {
    // Round head (Starter & Light Control)
    px(ctx, 17, 16, 16, 4, '#16111A');
    px(ctx, 15, 19, 20, 12, '#16111A');
    px(ctx, 17, 30, 16, 5, '#16111A');

    px(ctx, 18, 17, 14, 3, pal.rim);
    px(ctx, 16, 20, 18, 10, pal.rim);
    px(ctx, 18, 30, 14, 4, pal.rim);
    px(ctx, 18, 19, 14, 11, pal.face);
    px(ctx, 20, 20, 10, 2, pal.accent);
  }

  // Iconic padel perforated drilling holes
  const holes: [number, number][] = [
    [20, 22],
    [24, 22],
    [28, 22],
    [22, 25],
    [26, 25],
    [20, 28],
    [24, 28],
    [28, 28],
  ];
  for (const [hx, hy] of holes) {
    px(ctx, hx, hy, 2, 2, '#1B1624');
  }

  // Throat bridge & overgrip handle
  px(ctx, 22, 34, 6, 4, '#16111A');
  px(ctx, 23, 35, 4, 3, pal.rim);
  px(ctx, 23, 38, 4, 9, '#16111A');
  px(ctx, 24, 38, 2, 8, pal.grip);
  px(ctx, 23, 46, 4, 2, pal.accent);
}

function drawSportsBag(ctx: CanvasRenderingContext2D) {
  // Padel thermo-bag leaning neatly beside apartment doorway
  px(ctx, 4, 12, 36, 22, '#17121E');
  px(ctx, 6, 14, 32, 18, '#284A6E');
  px(ctx, 8, 15, 28, 6, '#3B6A9C');
  px(ctx, 10, 21, 24, 2, '#E8A449'); // zipper stripe
  // Handle peeking out of bag pocket
  px(ctx, 30, 8, 6, 6, '#17121E');
  px(ctx, 31, 9, 4, 4, '#D7E058'); // spare padel ball tucked in mesh pocket
  // Carry straps
  px(ctx, 14, 10, 14, 4, '#17121E');
  px(ctx, 16, 11, 10, 2, '#B5ADA4');
}

function drawOffHomeAthleticVignette(
  ctx: CanvasRenderingContext2D,
  kind: 'court' | 'park' | 'gym',
) {
  const w = 230;
  const h = 172;
  // Warm sky/twilight wall
  px(ctx, 0, 0, w, h, '#1C2236');

  if (kind === 'court') {
    // Twilight municipal padel court with blue turf, glass backwall, and yellow ball bounce
    px(ctx, 0, 0, w, 62, '#242A48');
    // Court floodlight posts
    px(ctx, 28, 12, 6, 54, '#141726');
    px(ctx, 20, 8, 22, 8, '#FFF0BA');
    px(ctx, 196, 12, 6, 54, '#141726');
    px(ctx, 188, 8, 22, 8, '#FFF0BA');
    // Panoramic glass wall panel
    px(ctx, 16, 42, 198, 44, '#365878');
    px(ctx, 20, 46, 190, 36, '#4D7BA3');
    for (let x = 52; x < 200; x += 36) {
      px(ctx, x, 42, 3, 44, '#243B54');
    }
    // Blue padel artificial turf
    px(ctx, 0, 86, w, 86, '#235B8C');
    px(ctx, 0, 90, w, 78, '#2C6FA8');
    // Crisp white service lines
    px(ctx, 16, 94, 198, 3, '#F2F6FA');
    px(ctx, 16, 146, 198, 3, '#F2F6FA');
    px(ctx, 114, 94, 3, 55, '#F2F6FA');
    // Athlete practicing wall rally
    px(ctx, 96, 102, 16, 26, '#17121E');
    px(ctx, 98, 104, 12, 12, '#F5C9A3');
    px(ctx, 98, 101, 12, 5, '#2C1D24');
    px(ctx, 97, 116, 14, 12, '#4EA87E');
    // Racket & bouncing padel ball
    px(ctx, 114, 108, 10, 12, '#E8A449');
    px(ctx, 134, 88, 6, 6, '#D9E84E');
  } else if (kind === 'park') {
    // Golden-hour neighborhood park running track
    px(ctx, 0, 0, w, 74, '#333457');
    px(ctx, 0, 48, w, 26, '#D98E54');
    // Tree silhouettes
    for (let x = 14; x < 210; x += 42) {
      px(ctx, x + 8, 56, 8, 26, '#3D2722');
      px(ctx, x, 36, 24, 24, '#2E5B42');
      px(ctx, x + 4, 30, 16, 10, '#447F5B');
    }
    // Warm clay jogging path
    px(ctx, 0, 82, w, 90, '#46704C');
    px(ctx, 0, 108, w, 38, '#9E6B4B');
    px(ctx, 0, 124, w, 4, '#C48D68');
    // Jogging athlete silhouette
    px(ctx, 102, 92, 14, 28, '#17121E');
    px(ctx, 104, 94, 10, 9, '#F5C9A3');
    px(ctx, 104, 91, 10, 4, '#2C1D24');
    px(ctx, 103, 103, 12, 12, '#537CD6');
    px(ctx, 102, 115, 14, 10, '#2B283A');
  } else {
    // Warm neighborhood training gym with kettlebells & shoulder rack
    px(ctx, 0, 0, w, 104, '#2D283E');
    px(ctx, 0, 104, w, 68, '#3B364C');
    // Rubber gym mat
    px(ctx, 26, 118, 178, 38, '#232030');
    px(ctx, 30, 122, 170, 30, '#2E3B4E');
    // Dumbbell rack on back wall
    px(ctx, 32, 74, 68, 28, '#181421');
    px(ctx, 38, 80, 14, 8, '#8E96AB');
    px(ctx, 58, 80, 14, 8, '#E8A449');
    px(ctx, 78, 80, 14, 8, '#62BF94');
    // Athlete doing core & overhead conditioning
    px(ctx, 116, 94, 16, 30, '#17121E');
    px(ctx, 118, 96, 12, 10, '#F5C9A3');
    px(ctx, 117, 106, 14, 14, '#D95F59');
    px(ctx, 112, 86, 24, 6, '#E8A449'); // resistance band / overhead bar
  }
}

export interface PadelProceduralTextures {
  racketWall: Record<RacketSpecs['visualStyle'], string>;
  sportsBag: string;
  vignetteCourt: string;
  vignettePark: string;
  vignetteGym: string;
}

export function ensurePadelProceduralTextures(scene: Phaser.Scene): PadelProceduralTextures {
  const styles: RacketSpecs['visualStyle'][] = [
    'starter',
    'light_control',
    'balanced_hybrid',
    'heavy_power',
  ];
  const racketWall = {} as Record<RacketSpecs['visualStyle'], string>;
  for (const s of styles) {
    racketWall[s] = makeCanvas(scene, `padel_rack_${s}`, 64, 60, (ctx) =>
      drawRacketOnWall(ctx, s),
    );
  }
  return {
    racketWall,
    sportsBag: makeCanvas(scene, 'padel_sports_bag', 44, 38, drawSportsBag),
    vignetteCourt: makeCanvas(scene, 'padel_vig_court', 230, 172, (ctx) =>
      drawOffHomeAthleticVignette(ctx, 'court'),
    ),
    vignettePark: makeCanvas(scene, 'padel_vig_park', 230, 172, (ctx) =>
      drawOffHomeAthleticVignette(ctx, 'park'),
    ),
    vignetteGym: makeCanvas(scene, 'padel_vig_gym', 230, 172, (ctx) =>
      drawOffHomeAthleticVignette(ctx, 'gym'),
    ),
  };
}
