import {
  COURT_WORLD,
  projectCourtToStage,
  type CourtFramingMode,
  type StageRect,
} from '../integratedMatch/courtProjection';

export type CourtSurroundKind = 'municipal' | 'regional_clay' | 'coastal' | 'champions_arena';

export function visualWorldCourtSurroundKind(frontierIndex: number): CourtSurroundKind {
  if (frontierIndex <= 0) return 'municipal';
  if (frontierIndex === 1) return 'regional_clay';
  if (frontierIndex === 2) return 'coastal';
  return 'champions_arena';
}

/**
 * Coastal Masters (Stage 2) & Champions Arena (Stage 3) architectural court surrounds.
 *
 * Strictly paints OUTSIDE the calibrated 20×10 m playing turf and glass enclosure
 * so ball visibility, white lines, glass rebounds, net clearance, and projection
 * remain 100% untouched while carrying the true venue architecture from Career
 * and Matchday directly onto the live court.
 */
export function renderVisualWorldCourtSurround(
  ctx: CanvasRenderingContext2D,
  stage: StageRect,
  framing: CourtFramingMode,
  frontierIndex: number,
  options: { readonly reducedMotion: boolean; readonly elapsedSec: number },
): void {
  if (frontierIndex !== 2 && frontierIndex !== 3) return;

  const fl = projectCourtToStage(-COURT_WORLD.HALF_W, 0, -COURT_WORLD.HALF_L, stage, framing);
  const fr = projectCourtToStage(COURT_WORLD.HALF_W, 0, -COURT_WORLD.HALF_L, stage, framing);
  const nl = projectCourtToStage(-COURT_WORLD.HALF_W, 0, COURT_WORLD.HALF_L, stage, framing);
  const nr = projectCourtToStage(COURT_WORLD.HALF_W, 0, COURT_WORLD.HALF_L, stage, framing);
  const flTop = projectCourtToStage(-COURT_WORLD.HALF_W, 4.0, -COURT_WORLD.HALF_L, stage, framing);
  const frTop = projectCourtToStage(COURT_WORLD.HALF_W, 4.0, -COURT_WORLD.HALF_L, stage, framing);
  const nlTop = projectCourtToStage(-COURT_WORLD.HALF_W, 3.0, COURT_WORLD.HALF_L, stage, framing);
  const nrTop = projectCourtToStage(COURT_WORLD.HALF_W, 3.0, COURT_WORLD.HALF_L, stage, framing);
  const horizonY = Math.min(flTop.y, frTop.y) + 2;
  const skyH = Math.max(24, horizonY - stage.y);

  ctx.save();
  ctx.beginPath();
  ctx.rect(stage.x, stage.y, stage.width, stage.height);
  ctx.clip();

  if (frontierIndex === 2) {
    // ===== STAGE 2: COASTAL MASTERS (Sunset Ocean, Striped Lighthouse, Boardwalk Decks) =====
    const farGlassW = fr.x - fl.x;
    const farGlassH = Math.max(0, fl.y - horizonY);
    if (farGlassW > 0 && farGlassH > 0) {
      ctx.fillStyle = 'rgba(32, 92, 118, 0.28)';
      ctx.fillRect(fl.x, horizonY, farGlassW, farGlassH);
    }

    // Wooden seaside boardwalk aprons flanking left & right exterior margins
    const deckGrad = ctx.createLinearGradient(0, horizonY, 0, stage.y + stage.height);
    deckGrad.addColorStop(0, '#785033');
    deckGrad.addColorStop(0.55, '#624028');
    deckGrad.addColorStop(1, '#472d1b');
    ctx.fillStyle = deckGrad;

    ctx.beginPath();
    ctx.moveTo(stage.x, horizonY);
    ctx.lineTo(flTop.x - 1, horizonY);
    ctx.lineTo(fl.x - 2, fl.y);
    ctx.lineTo(nl.x - 3, nl.y);
    ctx.lineTo(stage.x, stage.y + stage.height);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(stage.x + stage.width, horizonY);
    ctx.lineTo(frTop.x + 1, horizonY);
    ctx.lineTo(fr.x + 2, fr.y);
    ctx.lineTo(nr.x + 3, nr.y);
    ctx.lineTo(stage.x + stage.width, stage.y + stage.height);
    ctx.closePath();
    ctx.fill();

    // Boardwalk plank seams
    ctx.strokeStyle = 'rgba(34, 20, 12, 0.36)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      const ly = fl.y + (nl.y - fl.y) * t;
      const lx = fl.x + (nl.x - fl.x) * t;
      const rx = fr.x + (nr.x - fr.x) * t;
      ctx.beginPath();
      ctx.moveTo(stage.x, ly);
      ctx.lineTo(lx - 3, ly);
      ctx.moveTo(rx + 3, ly);
      ctx.lineTo(stage.x + stage.width, ly);
      ctx.stroke();
    }

    // Near boardwalk apron below near baseline
    const nearApronY = Math.max(nl.y, nr.y) + 1;
    if (nearApronY < stage.y + stage.height) {
      ctx.fillStyle = '#4a2f1c';
      ctx.fillRect(stage.x, nearApronY, stage.width, stage.y + stage.height - nearApronY);
    }

    // Sunset Mediterranean sky & sea horizon above far glass
    const seaSplitY = stage.y + skyH * 0.66;
    const sky = ctx.createLinearGradient(0, stage.y, 0, seaSplitY);
    sky.addColorStop(0, '#1e3c5c');
    sky.addColorStop(0.55, '#4b7896');
    sky.addColorStop(1, '#e8b67a');
    ctx.fillStyle = sky;
    ctx.fillRect(stage.x, stage.y, stage.width, Math.max(12, seaSplitY - stage.y));

    // Warm sunset sun + golden sea reflection
    const sunX = stage.x + stage.width * 0.8;
    const sunR = Math.max(10, Math.min(22, stage.width * 0.055));
    ctx.fillStyle = 'rgba(255, 224, 144, 0.35)';
    ctx.beginPath();
    ctx.arc(sunX, seaSplitY, sunR * 1.65, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffe69c';
    ctx.beginPath();
    ctx.arc(sunX, seaSplitY, sunR, Math.PI, 0);
    ctx.fill();

    // Sea water strip
    const seaGrad = ctx.createLinearGradient(0, seaSplitY, 0, horizonY);
    seaGrad.addColorStop(0, '#1e5878');
    seaGrad.addColorStop(1, '#12384f');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(stage.x, seaSplitY, stage.width, Math.max(8, horizonY - seaSplitY));

    // Shimmering sun-path water highlights
    ctx.fillStyle = 'rgba(255, 218, 138, 0.45)';
    for (let i = 0; i < 4; i++) {
      const rw = sunR * (1.8 - i * 0.3);
      const ry = seaSplitY + 3 + i * 4;
      if (ry < horizonY - 2) ctx.fillRect(sunX - rw / 2, ry, rw, 1.5);
    }

    // Rocky headland & iconic red-and-white striped coastal lighthouse (left)
    const lhX = stage.x + stage.width * 0.16;
    const lhBaseY = seaSplitY + 6;
    ctx.fillStyle = '#25423a';
    ctx.beginPath();
    ctx.moveTo(lhX - 28, lhBaseY);
    ctx.quadraticCurveTo(lhX, seaSplitY - 12, lhX + 30, lhBaseY);
    ctx.closePath();
    ctx.fill();

    const lhW = Math.max(8, stage.width * 0.028);
    const lhH = Math.min(skyH * 0.56, 38);
    const lhTop = seaSplitY - lhH;
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(lhX - lhW / 2, lhTop, lhW, lhH);
    ctx.fillStyle = '#c44236';
    for (let s = 0; s < 3; s++) {
      ctx.fillRect(lhX - lhW / 2, lhTop + 4 + s * (lhH / 3.4), lhW, Math.max(3, lhH / 7));
    }
    ctx.fillStyle = '#ffe9a3';
    ctx.fillRect(lhX - lhW * 0.55, lhTop - 5, lhW * 1.1, 5);
    ctx.fillStyle = '#c44236';
    ctx.beginPath();
    ctx.moveTo(lhX - lhW * 0.7, lhTop - 5);
    ctx.lineTo(lhX, lhTop - 11);
    ctx.lineTo(lhX + lhW * 0.7, lhTop - 5);
    ctx.closePath();
    ctx.fill();

    // Subtle lighthouse beacon sweep (static under reducedMotion)
    const sweepAlpha = options.reducedMotion ? 0.12 : 0.09 + 0.05 * Math.sin(options.elapsedSec * 1.4);
    ctx.fillStyle = `rgba(255, 240, 184, ${sweepAlpha})`;
    ctx.beginPath();
    ctx.moveTo(lhX + lhW * 0.5, lhTop - 3);
    ctx.lineTo(lhX + stage.width * 0.34, lhTop - 14);
    ctx.lineTo(lhX + stage.width * 0.34, lhTop + 8);
    ctx.closePath();
    ctx.fill();

    // White harbor promenade railing along far glass horizon
    ctx.strokeStyle = 'rgba(235, 246, 250, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(stage.x, horizonY - 2);
    ctx.lineTo(stage.x + stage.width, horizonY - 2);
    ctx.stroke();

    // Crisp teal-white coastal glass rails on exterior edges
    ctx.strokeStyle = 'rgba(136, 228, 232, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(flTop.x - 1, flTop.y);
    ctx.lineTo(nlTop.x - 2, Math.min(nl.y, nlTop.y + 42));
    ctx.moveTo(frTop.x + 1, frTop.y);
    ctx.lineTo(nrTop.x + 2, Math.min(nr.y, nrTop.y + 42));
    ctx.stroke();
  } else {
    // ===== STAGE 3: CHAMPIONS ARENA (Night Stadium Bowl, Tiered Crowd, Jumbotron & Gold Trim) =====
    const farGlassW = fr.x - fl.x;
    const farGlassH = Math.max(0, fl.y - horizonY);
    if (farGlassW > 0 && farGlassH > 0) {
      ctx.fillStyle = 'rgba(18, 28, 62, 0.34)';
      ctx.fillRect(fl.x, horizonY, farGlassW, farGlassH);
    }

    // Royal-indigo championship stadium aprons flanking court exterior
    const apronGrad = ctx.createLinearGradient(0, horizonY, 0, stage.y + stage.height);
    apronGrad.addColorStop(0, '#182448');
    apronGrad.addColorStop(0.55, '#121a36');
    apronGrad.addColorStop(1, '#0b1024');
    ctx.fillStyle = apronGrad;

    ctx.beginPath();
    ctx.moveTo(stage.x, horizonY);
    ctx.lineTo(flTop.x - 1, horizonY);
    ctx.lineTo(fl.x - 2, fl.y);
    ctx.lineTo(nl.x - 3, nl.y);
    ctx.lineTo(stage.x, stage.y + stage.height);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(stage.x + stage.width, horizonY);
    ctx.lineTo(frTop.x + 1, horizonY);
    ctx.lineTo(fr.x + 2, fr.y);
    ctx.lineTo(nr.x + 3, nr.y);
    ctx.lineTo(stage.x + stage.width, stage.y + stage.height);
    ctx.closePath();
    ctx.fill();

    // Near royal apron below near baseline
    const nearApronY = Math.max(nl.y, nr.y) + 1;
    if (nearApronY < stage.y + stage.height) {
      ctx.fillStyle = '#0c1228';
      ctx.fillRect(stage.x, nearApronY, stage.width, stage.y + stage.height - nearApronY);
    }

    // Night arena upper bowl + illuminated spectator tiers above far glass
    const bowlGrad = ctx.createLinearGradient(0, stage.y, 0, horizonY);
    bowlGrad.addColorStop(0, '#090d1c');
    bowlGrad.addColorStop(0.6, '#121a36');
    bowlGrad.addColorStop(1, '#1a274d');
    ctx.fillStyle = bowlGrad;
    ctx.fillRect(stage.x, stage.y, stage.width, skyH);

    // Tiered spectator rows (pixel-crisp seated silhouettes)
    const seatPalette = ['#f2c265', '#6fd8cf', '#e8826a', '#9ab2f0'];
    const seatTop = stage.y + Math.max(14, skyH * 0.24);
    for (let row = 0; row < 5; row++) {
      const ry = seatTop + row * ((horizonY - seatTop - 8) / 5);
      ctx.fillStyle = row % 2 === 0 ? 'rgba(26, 38, 72, 0.72)' : 'rgba(18, 27, 54, 0.72)';
      ctx.fillRect(stage.x, ry, stage.width, 4);
      for (let x = stage.x + 6; x < stage.x + stage.width - 6; x += 9) {
        ctx.fillStyle = seatPalette[(Math.floor(x) + row * 3) % seatPalette.length]!;
        ctx.fillRect(x, ry + 1, 3, 2);
      }
    }

    // Golden LED perimeter ribbon just above far glass
    ctx.fillStyle = '#1c2c57';
    ctx.fillRect(stage.x, horizonY - 7, stage.width, 7);
    ctx.fillStyle = 'rgba(246, 206, 118, 0.85)';
    ctx.fillRect(stage.x, horizonY - 6, stage.width, 2);

    // Overhead steel lighting truss & central championship jumbotron
    const trussY = stage.y + Math.max(6, skyH * 0.14);
    ctx.fillStyle = '#1e2845';
    ctx.fillRect(stage.x, trussY, stage.width, 4);

    const jumboW = Math.min(76, stage.width * 0.24);
    const jumboH = Math.min(26, skyH * 0.44);
    const jumboX = stage.x + (stage.width - jumboW) / 2;
    const jumboY = stage.y + 3;
    ctx.fillStyle = '#0c1326';
    ctx.fillRect(jumboX, jumboY, jumboW, jumboH);
    ctx.strokeStyle = '#f5c366';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(jumboX, jumboY, jumboW, jumboH);
    // Golden championship cup icon inside jumbotron
    const cx = jumboX + jumboW / 2;
    const cy = jumboY + jumboH / 2;
    ctx.fillStyle = '#ffd666';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 5);
    ctx.lineTo(cx + 6, cy - 5);
    ctx.lineTo(cx + 4, cy + 2);
    ctx.lineTo(cx - 4, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 2, cy + 2, 4, 4);
    ctx.fillRect(cx - 5, cy + 5, 10, 2);

    // Dual golden edge rails flanking court sides
    ctx.strokeStyle = 'rgba(246, 206, 118, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(fl.x - 2, fl.y);
    ctx.lineTo(nl.x - 3, nl.y);
    ctx.moveTo(fr.x + 2, fr.y);
    ctx.lineTo(nr.x + 3, nr.y);
    ctx.stroke();
  }

  ctx.restore();
}
