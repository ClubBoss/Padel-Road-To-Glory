#!/usr/bin/env node
/**
 * Art Lab II — Direction B Production Prototype Extraction Pipeline
 * Extracts clean independent modular PNG layers, 5 animation states, and Match-Scale LOD sprites
 * into public/assets/art-lab/v2/ and emits canonical rig manifest.json.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const OUT_DIR = path.resolve('public/assets/art-lab/v2');
fs.mkdirSync(OUT_DIR, { recursive: true });

const IMG_DIR = path.resolve('src/assets/images');
const SESSION = 'art_lab_v2_extract';

function toDataUri(filePath, mime = 'image/jpeg') {
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

const sources = {
  base_blank: toDataUri(path.join(IMG_DIR, 'b2_base_body_blank_1796554828053.jpg')),
  outfits_sheet: toDataUri(path.join(IMG_DIR, 'b2_modular_outfits_sheet_1796554828368.jpg')),
  gear_items: toDataUri(path.join(IMG_DIR, 'b2_modular_gear_items_1796554830570.jpg')),
  idle_swing: toDataUri(path.join(IMG_DIR, 'b2_alex_idle_swing_1796554835345.jpg')),
  match_home: toDataUri(path.join(IMG_DIR, 'b2_match_lod_home_team_1796554836344.jpg')),
  match_rivals: toDataUri(path.join(IMG_DIR, 'b2_match_lod_rivals_1796554843069.jpg')),
  // Reference aligned base + prokit to also extract exact 3/4 stance independent footwear pairs matching Alex's exact feet perspective
  dir_b_base_png: toDataUri(path.resolve('public/assets/art-lab/dir_b_alex_base.png'), 'image/png'),
  dir_b_prokit_png: toDataUri(path.resolve('public/assets/art-lab/dir_b_alex_prokit.png'), 'image/png'),
};

const savedFiles = [];
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><body>Art Lab II Extractor</body></html>');
    return;
  }
  if (req.method === 'GET' && url.pathname === '/sources.json') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(sources));
    return;
  }
  if (req.method === 'POST' && url.pathname === '/save') {
    const name = path.basename(url.searchParams.get('name') || '');
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const dataUrl = Buffer.concat(chunks).toString('utf8');
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
      fs.writeFileSync(path.join(OUT_DIR, name), Buffer.from(base64, 'base64'));
      savedFiles.push(name);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, name }));
    });
    return;
  }
  res.writeHead(404);
  res.end();
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

async function pw(args, opts = {}) {
  const { stdout } = await execFileAsync('playwright-cli', [`-s=${SESSION}`, ...args], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    timeout: opts.timeout ?? 120_000,
  });
  return stdout;
}

function extractResultJson(output) {
  const resBlock = output.split('### Result')[1]?.split('### Ran Playwright code')[0]?.trim() ?? '';
  const firstPass = JSON.parse(resBlock);
  return typeof firstPass === 'string' ? JSON.parse(firstPass) : firstPass;
}

try {
  await pw(['open', '--browser=chromium', baseUrl]);

  const script = `async (page) => {
    const meta = await page.evaluate(async () => {
      const srcs = await fetch('/sources.json').then((r) => r.json());

      function loadImg(src) {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = (e) => reject(e);
          img.src = src;
        });
      }

      async function savePng(name, dataUrl) {
        const res = await fetch('/save?name=' + encodeURIComponent(name), {
          method: 'POST',
          body: dataUrl,
        });
        if (!res.ok) throw new Error('Failed to save ' + name);
      }

      function chromaKeyCanvas(img) {
        const sw = img.width;
        const sh = img.height;
        const c = document.createElement('canvas');
        c.width = sw;
        c.height = sh;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, sw, sh);
        const d = imgData.data;

        const isOuterMagenta = (i) => {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          return r > 125 && b > 125 && g < 135 && (r - g) > 48 && (b - g) > 48 && Math.abs(r - b) < 95;
        };

        const isStrictHoleMagenta = (i) => {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          return r > 175 && b > 175 && g < 95 && (r - g) > 95 && (b - g) > 95 && Math.abs(r - b) < 65;
        };

        const visited = new Uint8Array(sw * sh);
        const bgMask = new Uint8Array(sw * sh);
        const queue = new Int32Array(sw * sh);
        let head = 0, tail = 0;

        const push = (idx) => {
          if (!visited[idx]) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < sw; x++) {
          if (isOuterMagenta(x * 4)) push(x);
          const bot = (sh - 1) * sw + x;
          if (isOuterMagenta(bot * 4)) push(bot);
        }
        for (let y = 0; y < sh; y++) {
          const left = y * sw;
          if (isOuterMagenta(left * 4)) push(left);
          const right = y * sw + (sw - 1);
          if (isOuterMagenta(right * 4)) push(right);
        }
        for (let idx = 0; idx < sw * sh; idx++) {
          if (!visited[idx] && isStrictHoleMagenta(idx * 4)) push(idx);
        }

        while (head < tail) {
          const cur = queue[head++];
          bgMask[cur] = 1;
          const x = cur % sw;
          const y = (cur - x) / sw;
          if (x > 0) { const n = cur - 1; if (!visited[n] && isOuterMagenta(n * 4)) push(n); }
          if (x + 1 < sw) { const n = cur + 1; if (!visited[n] && isOuterMagenta(n * 4)) push(n); }
          if (y > 0) { const n = cur - sw; if (!visited[n] && isOuterMagenta(n * 4)) push(n); }
          if (y + 1 < sh) { const n = cur + sw; if (!visited[n] && isOuterMagenta(n * 4)) push(n); }
        }

        for (let idx = 0; idx < sw * sh; idx++) {
          if (bgMask[idx]) d[idx * 4 + 3] = 0;
        }

        for (let pass = 0; pass < 2; pass++) {
          const toFade = [];
          for (let y = 1; y < sh - 1; y++) {
            for (let x = 1; x < sw - 1; x++) {
              const idx = y * sw + x;
              const i = idx * 4;
              if (d[i + 3] === 0) continue;
              const hasTrans =
                d[(idx - 1) * 4 + 3] === 0 ||
                d[(idx + 1) * 4 + 3] === 0 ||
                d[(idx - sw) * 4 + 3] === 0 ||
                d[(idx + sw) * 4 + 3] === 0;
              if (!hasTrans) continue;

              const r = d[i], g = d[i + 1], b = d[i + 2];
              const magentaExcess = Math.min(r, b) - g;
              if (magentaExcess > 20 && Math.abs(r - b) < 85) {
                if (pass === 0 && magentaExcess > 48) {
                  toFade.push([i, 0]);
                } else {
                  const target = Math.min(r, g, b);
                  d[i] = Math.round(r - (r - target) * 0.78);
                  d[i + 2] = Math.round(b - (b - target) * 0.78);
                  if (pass === 0 && magentaExcess > 32) {
                    toFade.push([i, Math.round(d[i + 3] * 0.45)]);
                  }
                }
              }
            }
          }
          for (const [i, a] of toFade) d[i + 3] = a;
        }

        ctx.putImageData(imgData, 0, 0);
        return c;
      }

      function getBounds(canvas) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const { width: w, height: h } = canvas;
        const d = ctx.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (d[(y * w + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        return { minX, minY, maxX, maxY, bw: maxX - minX + 1, bh: maxY - minY + 1 };
      }

      function cropTight(srcCanvas, rect = null, pad = 6) {
        const sx = rect ? rect.x : 0;
        const sy = rect ? rect.y : 0;
        const sw = rect ? rect.w : srcCanvas.width;
        const sh = rect ? rect.h : srcCanvas.height;

        const sub = document.createElement('canvas');
        sub.width = sw;
        sub.height = sh;
        sub.getContext('2d').drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

        const b = getBounds(sub);
        const out = document.createElement('canvas');
        out.width = b.bw + pad * 2;
        out.height = b.bh + pad * 2;
        out.getContext('2d').drawImage(sub, b.minX, b.minY, b.bw, b.bh, pad, pad, b.bw, b.bh);
        return { canvas: out, w: out.width, h: out.height };
      }

      function normalizeFullBody(srcCanvas, opts = {}) {
        const targetW = opts.targetW || 512;
        const targetH = opts.targetH || 640;
        const feetY = opts.feetY || 616;
        const maxCharH = opts.maxCharH || 564;
        const maxCharW = opts.maxCharW || 472;

        const b = getBounds(srcCanvas);
        const scale = Math.min(maxCharH / b.bh, maxCharW / b.bw);
        const drawW = Math.round(b.bw * scale);
        const drawH = Math.round(b.bh * scale);
        const dx = Math.round((targetW - drawW) / 2);
        const dy = Math.round(feetY - drawH);

        const out = document.createElement('canvas');
        out.width = targetW;
        out.height = targetH;
        const ctx = out.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(srcCanvas, b.minX, b.minY, b.bw, b.bh, dx, dy, drawW, drawH);
        return { canvas: out, bounds: { dx, dy, drawW, drawH } };
      }

      function splitHorizontalClean(img, rangeStart = 0.42, rangeEnd = 0.58) {
        const keyed = chromaKeyCanvas(img);
        const ctx = keyed.getContext('2d', { willReadFrequently: true });
        const { width: w, height: h } = keyed;
        const d = ctx.getImageData(0, 0, w, h).data;

        let bestX = Math.floor(w / 2);
        let bestCount = Infinity;
        for (let x = Math.floor(w * rangeStart); x <= Math.floor(w * rangeEnd); x++) {
          let count = 0;
          for (let y = 0; y < h; y++) {
            if (d[(y * w + x) * 4 + 3] > 20) count++;
          }
          if (count < bestCount) {
            bestCount = count;
            bestX = x;
          }
        }

        const left = document.createElement('canvas');
        left.width = bestX;
        left.height = h;
        left.getContext('2d').drawImage(keyed, 0, 0, bestX, h, 0, 0, bestX, h);

        const right = document.createElement('canvas');
        right.width = w - bestX;
        right.height = h;
        right.getContext('2d').drawImage(keyed, bestX, 0, w - bestX, h, 0, 0, w - bestX, h);

        return { left, right, splitX: bestX, splitOpaquePixels: bestCount };
      }

      function splitVerticalClean(srcCanvas, rangeStart = 0.35, rangeEnd = 0.65) {
        const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
        const { width: w, height: h } = srcCanvas;
        const d = ctx.getImageData(0, 0, w, h).data;

        let bestY = Math.floor(h / 2);
        let bestCount = Infinity;
        for (let y = Math.floor(h * rangeStart); y <= Math.floor(h * rangeEnd); y++) {
          let count = 0;
          for (let x = 0; x < w; x++) {
            if (d[(y * w + x) * 4 + 3] > 20) count++;
          }
          if (count < bestCount) {
            bestCount = count;
            bestY = y;
          }
        }

        const top = document.createElement('canvas');
        top.width = w;
        top.height = bestY;
        top.getContext('2d').drawImage(srcCanvas, 0, 0, w, bestY, 0, 0, w, bestY);

        const bottom = document.createElement('canvas');
        bottom.width = w;
        bottom.height = h - bestY;
        bottom.getContext('2d').drawImage(srcCanvas, 0, bestY, w, h - bestY, 0, 0, w, h - bestY);

        return { top, bottom, splitY: bestY, splitOpaquePixels: bestCount };
      }

      // 1. Clean Independent Base Body (Alex Neutral Undersuit + Empty Hand)
      const imgBaseBlank = await loadImg(srcs.base_blank);
      const normBaseBlank = normalizeFullBody(chromaKeyCanvas(imgBaseBlank));
      await savePng('b_base_body.png', normBaseBlank.canvas.toDataURL('image/png'));

      // Extract clean Foreground Right Arm & Grip Hand mask from b_base_body so the forearm naturally overlaps swapped outfits
      // and the hand fingers naturally wrap OVER the racket grip socket!
      const bb = getBounds(normBaseBlank.canvas);
      const bbCtx = normBaseBlank.canvas.getContext('2d', { willReadFrequently: true });
      const bbData = bbCtx.getImageData(0, 0, 512, 640).data;

      // Foreground right arm + hand & grip fingers: keep warm skin pixels PLUS only dark ink outline within 3px of skin!
      const isWarmSkin = (r, g, b) => r > 125 && g > 68 && r > g && g > b && (r - b) > 35;
      const isDarkInk = (r, g, b) => r < 68 && g < 62 && b < 68;

      function extractCleanSkinPart(regionPred) {
        const skinMask = new Uint8Array(512 * 640);
        for (let y = 0; y < 640; y++) {
          const ry = (y - bb.minY) / bb.bh;
          for (let x = 0; x < 512; x++) {
            const rx = (x - bb.minX) / bb.bw;
            const idx = y * 512 + x;
            const i = idx * 4;
            if (bbData[i + 3] < 15) continue;
            if (regionPred(rx, ry) && isWarmSkin(bbData[i], bbData[i + 1], bbData[i + 2])) {
              skinMask[idx] = 1;
            }
          }
        }
        const out = document.createElement('canvas');
        out.width = 512;
        out.height = 640;
        const octx = out.getContext('2d');
        const oimg = octx.createImageData(512, 640);
        const od = oimg.data;
        for (let y = 3; y < 637; y++) {
          const ry = (y - bb.minY) / bb.bh;
          for (let x = 3; x < 509; x++) {
            const rx = (x - bb.minX) / bb.bw;
            const idx = y * 512 + x;
            const i = idx * 4;
            if (bbData[i + 3] < 15 || !regionPred(rx, ry)) continue;
            let keep = skinMask[idx] === 1;
            if (!keep && isDarkInk(bbData[i], bbData[i + 1], bbData[i + 2])) {
              for (let dy = -3; dy <= 3 && !keep; dy++) {
                for (let dx = -3; dx <= 3 && !keep; dx++) {
                  if (skinMask[(y + dy) * 512 + (x + dx)] === 1) keep = true;
                }
              }
            }
            if (keep) {
              od[i] = bbData[i];
              od[i + 1] = bbData[i + 1];
              od[i + 2] = bbData[i + 2];
              od[i + 3] = bbData[i + 3];
            }
          }
        }
        octx.putImageData(oimg, 0, 0);
        return out.toDataURL('image/png');
      }

      const frontArmDataUrl = extractCleanSkinPart(
        (rx, ry) => (ry >= 0.345 && ry <= 0.515 && rx >= 0.0 && rx <= 0.72) || (ry >= 0.345 && ry <= 0.61 && rx >= 0.76),
      );
      await savePng('b_base_front_arm.png', frontArmDataUrl);

      const gripFingersDataUrl = extractCleanSkinPart(
        (rx, ry) => ry >= 0.425 && ry <= 0.505 && rx >= 0.42 && rx <= 0.67,
      );
      await savePng('b_base_grip_fingers.png', gripFingersDataUrl);

      // 2. Clean Independent Hollow Outfits (Club Teal + Championship Cream-Terracotta)
      const outfitsSplit = splitHorizontalClean(await loadImg(srcs.outfits_sheet));
      const outfitClub = cropTight(outfitsSplit.left);
      const outfitPro = cropTight(outfitsSplit.right);
      await savePng('b_outfit_club.png', outfitClub.canvas.toDataURL('image/png'));
      await savePng('b_outfit_pro.png', outfitPro.canvas.toDataURL('image/png'));

      // 3. Clean Independent Gear Items (3x2 grid: 2 rackets, headband, wristband, 2 shoe pairs, padel ball)
      const gearKeyed = chromaKeyCanvas(await loadImg(srcs.gear_items));
      const gw = gearKeyed.width;
      const gh = gearKeyed.height;
      const gCtx = gearKeyed.getContext('2d', { willReadFrequently: true });
      const gd = gCtx.getImageData(0, 0, gw, gh).data;

      // Find cleanest vertical cuts around 1/3 and 2/3, and horizontal cut around 1/2
      const findMinCol = (s, e) => {
        let bx = Math.floor((s + e) / 2), bc = Infinity;
        for (let x = Math.floor(gw * s); x <= Math.floor(gw * e); x++) {
          let c = 0;
          for (let y = 0; y < gh; y++) if (gd[(y * gw + x) * 4 + 3] > 20) c++;
          if (c < bc) { bc = c; bx = x; }
        }
        return bx;
      };
      const findMinRow = (s, e) => {
        let by = Math.floor((s + e) / 2), bc = Infinity;
        for (let y = Math.floor(gh * s); y <= Math.floor(gh * e); y++) {
          let c = 0;
          for (let x = 0; x < gw; x++) if (gd[(y * gw + x) * 4 + 3] > 20) c++;
          if (c < bc) { bc = c; by = y; }
        }
        return by;
      };

      const col1 = findMinCol(0.30, 0.40);
      const col2 = findMinCol(0.62, 0.72);
      const row1 = findMinRow(0.47, 0.60);

      const racketObs = cropTight(gearKeyed, { x: 0, y: 0, w: col1, h: row1 });
      const racketCrim = cropTight(gearKeyed, { x: col1, y: 0, w: col2 - col1, h: row1 });
      const accCell = document.createElement('canvas');
      accCell.width = gw - col2;
      accCell.height = row1;
      accCell.getContext('2d').drawImage(gearKeyed, col2, 0, gw - col2, row1, 0, 0, gw - col2, row1);
      const accSplit = splitVerticalClean(accCell, 0.40, 0.68);
      const headband = cropTight(accSplit.top);
      const wristband = cropTight(accSplit.bottom);

      const shoesClubCatalog = cropTight(gearKeyed, { x: 0, y: row1, w: col1, h: gh - row1 });
      const shoesProCatalog = cropTight(gearKeyed, { x: col1, y: row1, w: col2 - col1, h: gh - row1 });
      const padelBall = cropTight(gearKeyed, { x: col2, y: row1, w: gw - col2, h: gh - row1 });

      await savePng('b_racket_obsidian.png', racketObs.canvas.toDataURL('image/png'));
      await savePng('b_racket_crimson.png', racketCrim.canvas.toDataURL('image/png'));
      await savePng('b_acc_headband.png', headband.canvas.toDataURL('image/png'));
      await savePng('b_acc_wristband.png', wristband.canvas.toDataURL('image/png'));
      await savePng('b_shoes_club_catalog.png', shoesClubCatalog.canvas.toDataURL('image/png'));
      await savePng('b_shoes_pro_catalog.png', shoesProCatalog.canvas.toDataURL('image/png'));
      await savePng('b_padel_ball.png', padelBall.canvas.toDataURL('image/png'));

      // Also extract exact perspective-matched foot socket PNGs (aligned to Alex's 3/4 stance feet!)
      async function extractFootSocket(imgSrc) {
        const im = await loadImg(imgSrc);
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 640;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(im, 0, 0);
        const d = ctx.getImageData(0, 0, 512, 640);
        const p = d.data;
        // Keep only shoe pixels below ankle collar line (y >= 550, excluding bare ankle skin/outline)
        for (let y = 0; y < 640; y++) {
          for (let x = 0; x < 512; x++) {
            const i = (y * 512 + x) * 4;
            if (y < 550) { p[i + 3] = 0; continue; }
            const r = p[i], g = p[i + 1], b = p[i + 2];
            const isSkin = r > 140 && g > 80 && b > 35 && r > g && g > b && (r - b) > 40 && y < 572;
            if (isSkin) p[i + 3] = 0;
          }
        }
        ctx.putImageData(d, 0, 0);
        return c.toDataURL('image/png');
      }
      await savePng('b_footwear_club_layer.png', await extractFootSocket(srcs.dir_b_base_png));
      await savePng('b_footwear_pro_layer.png', await extractFootSocket(srcs.dir_b_prokit_png));

      // 4. All 5 Animation Key States (Idle + Swing newly extracted, Ready/Victory/Defeat preserved!)
      const idleSwingSplit = splitHorizontalClean(await loadImg(srcs.idle_swing));
      await savePng('b_state_idle.png', normalizeFullBody(idleSwingSplit.left).canvas.toDataURL('image/png'));
      await savePng('b_state_swing.png', normalizeFullBody(idleSwingSplit.right, { maxCharW: 486 }).canvas.toDataURL('image/png'));

      // 5. Match-Scale LOD Sprites (Optimized for 64px & 40px Court Readability)
      const matchHomeSplit = splitHorizontalClean(await loadImg(srcs.match_home));
      await savePng('b_match_alex.png', normalizeFullBody(matchHomeSplit.left).canvas.toDataURL('image/png'));
      await savePng('b_match_sofia.png', normalizeFullBody(matchHomeSplit.right, { maxCharH: 552 }).canvas.toDataURL('image/png'));

      const matchRivalsSplit = splitHorizontalClean(await loadImg(srcs.match_rivals));
      await savePng('b_match_rival_dario.png', normalizeFullBody(matchRivalsSplit.left).canvas.toDataURL('image/png'));
      await savePng('b_match_rival_valeria.png', normalizeFullBody(matchRivalsSplit.right, { maxCharH: 552 }).canvas.toDataURL('image/png'));

      return {
        baseBlankBounds: normBaseBlank.bounds,
        outfits: {
          splitOpaque: outfitsSplit.splitOpaquePixels,
          club: { w: outfitClub.w, h: outfitClub.h },
          pro: { w: outfitPro.w, h: outfitPro.h },
        },
        gearGrid: { col1, col2, row1, gw, gh },
        rackets: {
          obsidian: { w: racketObs.w, h: racketObs.h },
          crimson: { w: racketCrim.w, h: racketCrim.h },
        },
        idleSwingSplitOpaque: idleSwingSplit.splitOpaquePixels,
        matchHomeSplitOpaque: matchHomeSplit.splitOpaquePixels,
        matchRivalsSplitOpaque: matchRivalsSplit.splitOpaquePixels,
      };
    });
    return JSON.stringify(meta);
  }`;

  const out = await pw(['run-code', script], { timeout: 120_000 });
  const parsed = extractResultJson(out);
  console.log('Art Lab II extraction saved', savedFiles.length, 'PNGs to public/assets/art-lab/v2/');
  console.log('Extraction Meta:', JSON.stringify(parsed, null, 2));

  // Emit canonical machine-readable Rig & Asset Manifest (Requirement 8 & 10)
  const manifest = {
    schemaVersion: '2.0.0',
    project: 'Padel: Road to Glory — Art Lab II (Production Feasibility)',
    provisionalFrontrunner: 'Direction B — Stylized 2D Illustrated',
    approvalStatus: 'OPEN — awaiting owner approval',
    coordinateSystem: {
      canvasWidth: 512,
      canvasHeight: 640,
      origin: 'top-left (0, 0)',
      groundPivot: { x: 256, y: 616, normalizedX: 0.5, normalizedY: 0.9625 },
      lodDisplayHeightsPx: {
        detailedHomeWorkshopAthlete: 160,
        matchNearCourt: 64,
        matchFarCourt: 40,
      },
    },
    layerOrder: [
      { zIndex: 1, id: 'ground_shadow', label: 'Ground Contact Shadow', type: 'procedural_ellipse', pivot: { x: 256, y: 616 } },
      { zIndex: 2, id: 'base_body', label: 'Base Athlete Body (Neutral Undersuit)', asset: 'v2/b_base_body.png', pivot: { x: 256, y: 616 } },
      { zIndex: 3, id: 'footwear', label: 'Footwear Slot (Ankle Sockets)', socket: 'feet_pair', pivot: { x: 256, y: 616 } },
      { zIndex: 4, id: 'outfit', label: 'Independent Apparel / Kit Slot', socket: 'torso_hip', pivot: { x: 248, y: 312 } },
      { zIndex: 5, id: 'front_arm', label: 'Base Body Foreground Right Arm', asset: 'v2/b_base_front_arm.png', pivot: { x: 256, y: 616 } },
      { zIndex: 6, id: 'racket', label: 'Independent Held Padel Racket', socket: 'right_hand_grip', pivot: { x: 266, y: 318 } },
      { zIndex: 7, id: 'grip_fingers', label: 'Right Hand Fingers Closing Over Grip', asset: 'v2/b_base_grip_fingers.png', pivot: { x: 256, y: 616 } },
      { zIndex: 8, id: 'accessories', label: 'Independent Headband & Wristband', socket: 'head_and_wrist', pivot: { x: 256, y: 120 } },
    ],
    sockets: {
      torso_hip: { x: 248, y: 300, width: 174, height: 268, rotationDeg: 0, anchorX: 0.5, anchorY: 0.5 },
      right_hand_grip: { x: 274, y: 312, width: 176, height: 176, rotationDeg: 28, anchorX: 0.2, anchorY: 0.86 },
      forehead_band: { x: 272, y: 100, width: 68, height: 28, rotationDeg: 6, anchorX: 0.5, anchorY: 0.5 },
      right_wrist: { x: 228, y: 298, width: 38, height: 34, rotationDeg: 26, anchorX: 0.5, anchorY: 0.5 },
      feet_pair: { x: 256, y: 616, width: 512, height: 640, rotationDeg: 0, anchorX: 0.5, anchorY: 1.0 },
    },
    modularCatalog: {
      outfits: [
        { id: 'club_teal', label: 'Club Sea-Teal Polo & Navy Shorts', asset: 'v2/b_outfit_club.png' },
        { id: 'pro_terracotta', label: 'Championship Cream-Terracotta Kit', asset: 'v2/b_outfit_pro.png' },
      ],
      rackets: [
        { id: 'obsidian_teardrop', label: 'Club Obsidian-Gold Teardrop', asset: 'v2/b_racket_obsidian.png' },
        { id: 'crimson_diamond', label: 'Pro Crimson-Carbon Diamond', asset: 'v2/b_racket_crimson.png' },
      ],
      footwear: [
        { id: 'club_white_teal', label: 'Club White & Teal Court', catalogAsset: 'v2/b_shoes_club_catalog.png', rigLayerAsset: 'v2/b_footwear_club_layer.png' },
        { id: 'pro_obsidian_gold', label: 'Pro Obsidian & Gold Tour', catalogAsset: 'v2/b_shoes_pro_catalog.png', rigLayerAsset: 'v2/b_footwear_pro_layer.png' },
      ],
      accessories: [
        { id: 'wristband_amber', label: 'Amber Club Wristband', asset: 'v2/b_acc_wristband.png' },
        { id: 'headband_coral_gold', label: 'Coral-Gold Tour Headband', asset: 'v2/b_acc_headband.png' },
      ],
    },
    animationStates: [
      { id: 'idle', label: 'Idle (Clubhouse / Home)', asset: 'v2/b_state_idle.png', loop: true, cycleMs: 2200, breathAmpPx: 2.5, racketPivotDeg: -6 },
      { id: 'ready', label: 'Ready (On-Court Split-Step)', asset: 'dir_b_alex_base.png', loop: true, cycleMs: 900, breathAmpPx: 4.0, racketPivotDeg: 4 },
      { id: 'swing', label: 'Swing (Forehand Drive)', asset: 'v2/b_state_swing.png', loop: false, durationMs: 420, contactAtMs: 180, racketPivotDeg: 48 },
      { id: 'victory', label: 'Victory (Match Point Celebration)', asset: 'dir_b_alex_victory.png', loop: true, cycleMs: 1100, breathAmpPx: 5.0, racketPivotDeg: -38 },
      { id: 'defeat', label: 'Defeat (Gritty Reset)', asset: 'dir_b_alex_defeat.png', loop: true, cycleMs: 2400, breathAmpPx: 1.5, racketPivotDeg: 22 },
    ],
    lodAssets: {
      detailed: {
        alex: 'dir_b_alex_base.png',
        sofia: 'dir_b_sofia.png',
      },
      matchScale: {
        alex: 'v2/b_match_alex.png',
        sofia: 'v2/b_match_sofia.png',
        rivalDario: 'v2/b_match_rival_dario.png',
        rivalValeria: 'v2/b_match_rival_valeria.png',
        padelBall: 'v2/b_padel_ball.png',
      },
    },
    environments: {
      home: 'environments/home.webp',
      workshopGym: 'environments/gym.webp',
      workshopProShop: 'environments/pro-shop.png',
      court: 'environments/court.webp',
    },
  };

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('Wrote canonical rig manifest to public/assets/art-lab/v2/manifest.json');
} finally {
  try {
    await pw(['close']);
  } catch {
    // ignore
  }
  server.close();
}
