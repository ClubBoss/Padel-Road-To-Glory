#!/usr/bin/env node
/**
 * Art Lab Sprite Extraction & Alpha Cutout Pipeline
 * Spins up an ephemeral local HTTP bridge + headless Chromium HTML5 Canvas via playwright-cli to:
 * 1. Chroma-key #FF00FF backgrounds with BFS border flood-fill + interior hole cleanup + edge despill.
 * 2. Split Victory/Defeat dual pose sheets cleanly down the middle gap.
 * 3. Normalize all full-body sprites to identical 512x640 height & feet baseline (y=616) for fair scale comparison.
 * 4. Extract close-up identity portraits (320x320).
 * 5. Extract nearest-neighbor Control sprites from public/assets/w08/athletes.png.
 * 6. Extract regional modular equipment PNG layers for Finalist A & Finalist B.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const OUT_DIR = path.resolve('public/assets/art-lab');
fs.mkdirSync(OUT_DIR, { recursive: true });

const IMG_DIR = path.resolve('src/assets/images');
const SESSION = 'art_lab_extract';

function toDataUri(filePath, mime = 'image/jpeg') {
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

const sources = {
  dir_a_base: toDataUri(path.join(IMG_DIR, 'dir_a_refined_pixel_1796552542894.jpg')),
  dir_b_base: toDataUri(path.join(IMG_DIR, 'dir_b_stylized_2d_1796552545871.jpg')),
  dir_c_base: toDataUri(path.join(IMG_DIR, 'dir_c_stylized_25d_1796552545983.jpg')),
  dir_a_poses: toDataUri(path.join(IMG_DIR, 'final_a_poses_1796552580981.jpg')),
  dir_b_poses: toDataUri(path.join(IMG_DIR, 'final_b_poses_1796552584902.jpg')),
  dir_a_sofia: toDataUri(path.join(IMG_DIR, 'final_a_partner_sofia_1796552586124.jpg')),
  dir_b_sofia: toDataUri(path.join(IMG_DIR, 'final_b_partner_sofia_1796552586479.jpg')),
  dir_a_prokit: toDataUri(path.join(IMG_DIR, 'final_a_pro_kit_1796552662885.jpg')),
  dir_b_prokit: toDataUri(path.join(IMG_DIR, 'final_b_pro_kit_1796552663353.jpg')),
  control_sheet: toDataUri(path.resolve('public/assets/w08/athletes.png'), 'image/png'),
};

const savedFiles = [];
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><body>Art Lab Extractor</body></html>');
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

        // 2-pass magenta fringe despill on boundary pixels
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

      function normalizeFullBody(srcCanvas, opts = {}) {
        const targetW = opts.targetW || 512;
        const targetH = opts.targetH || 640;
        const feetY = opts.feetY || 616;
        const maxCharH = opts.maxCharH || 564;
        const maxCharW = opts.maxCharW || 472;
        const pixelated = Boolean(opts.pixelated);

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
        ctx.imageSmoothingEnabled = !pixelated;
        if (!pixelated) ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(srcCanvas, b.minX, b.minY, b.bw, b.bh, dx, dy, drawW, drawH);
        return { canvas: out, bounds: { dx, dy, drawW, drawH } };
      }

      function extractPortrait(normCanvas, opts = {}) {
        const b = getBounds(normCanvas);
        const size = 320;
        const cropSize = Math.round(b.bh * (opts.headRatio || 0.35));
        const cx = Math.round((b.minX + b.maxX) / 2 + (opts.offsetX || 0));
        const sx = Math.max(0, Math.min(normCanvas.width - cropSize, Math.round(cx - cropSize / 2)));
        const sy = Math.max(0, Math.round(b.minY - cropSize * 0.08));

        const out = document.createElement('canvas');
        out.width = size;
        out.height = size;
        const ctx = out.getContext('2d');
        ctx.imageSmoothingEnabled = !opts.pixelated;
        ctx.drawImage(normCanvas, sx, sy, cropSize, cropSize, 0, 0, size, size);
        return out.toDataURL('image/png');
      }

      function splitDualPose(img) {
        const keyed = chromaKeyCanvas(img);
        const ctx = keyed.getContext('2d', { willReadFrequently: true });
        const { width: w, height: h } = keyed;
        const d = ctx.getImageData(0, 0, w, h).data;

        let bestX = Math.floor(w / 2);
        let bestCount = Infinity;
        for (let x = Math.floor(w * 0.42); x <= Math.floor(w * 0.58); x++) {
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

      function extractModularLayers(baseNorm, proNorm) {
        const w = proNorm.width;
        const h = proNorm.height;
        const b = getBounds(proNorm);
        const proCtx = proNorm.getContext('2d', { willReadFrequently: true });
        const baseCtx = baseNorm.getContext('2d', { willReadFrequently: true });
        const pd = proCtx.getImageData(0, 0, w, h).data;
        const bd = baseCtx.getImageData(0, 0, w, h).data;

        function makeLayer(predicate) {
          const out = document.createElement('canvas');
          out.width = w;
          out.height = h;
          const octx = out.getContext('2d');
          const oimg = octx.createImageData(w, h);
          const od = oimg.data;
          for (let y = 0; y < h; y++) {
            const relY = (y - b.minY) / b.bh;
            for (let x = 0; x < w; x++) {
              const relX = (x - b.minX) / b.bw;
              const i = (y * w + x) * 4;
              const a = pd[i + 3];
              if (a < 15) continue;
              const diff =
                Math.abs(pd[i] - bd[i]) +
                Math.abs(pd[i + 1] - bd[i + 1]) +
                Math.abs(pd[i + 2] - bd[i + 2]);
              if (predicate(x, y, relX, relY, pd[i], pd[i + 1], pd[i + 2], a, diff)) {
                od[i] = pd[i];
                od[i + 1] = pd[i + 1];
                od[i + 2] = pd[i + 2];
                od[i + 3] = a;
              }
            }
          }
          octx.putImageData(oimg, 0, 0);
          return out.toDataURL('image/png');
        }

        // Shoes: bottom 15.2% of character height (clean ankle cut below calves)
        const shoes = makeLayer((_x, _y, _rx, ry) => ry >= 0.852);

        // Headband + Wristband: forehead band & wrist cuff pixels (coral/gold tones only)
        const accessory = makeLayer((_x, _y, rx, ry, r, g, bl, _a, diff) => {
          const isWarmBand = r > 155 && (r - bl) > 45;
          const inHeadband = ry >= 0.068 && ry <= 0.145 && rx >= 0.24 && rx <= 0.62 && diff > 40 && isWarmBand;
          const inWristband = ry >= 0.435 && ry <= 0.515 && rx >= 0.17 && rx <= 0.38 && diff > 35 && isWarmBand;
          return inHeadband || inWristband;
        });

        // Tighter rotated teardrop mask for the held padel racket (crimson rim + dark perforated carbon face)
        const inRacketMask = (rx, ry, r, g, bl) => {
          const dx = (rx - 0.775) / 0.215;
          const dy = (ry - 0.392) / 0.105;
          const ang = -0.58;
          const ux = dx * Math.cos(ang) - dy * Math.sin(ang);
          const uy = dx * Math.sin(ang) + dy * Math.cos(ang);
          const inHead = ux * ux + uy * uy <= 1.02;

          // Keep only racket colors (dark carbon/black outline/holes or deep crimson rim) - exclude cream shirt & bright skin
          const isCream = r > 195 && g > 170 && bl > 110;
          const isWarmSkin = r > 165 && g > 95 && bl > 45 && (r - g) < 75;
          if (inHead && !isCream && !isWarmSkin) return true;

          // Throat + grip shaft
          const tdx = (rx - 0.565) / 0.105;
          const tdy = (ry - 0.468) / 0.048;
          const tux = tdx * Math.cos(ang) - tdy * Math.sin(ang);
          const tuy = tdx * Math.sin(ang) + tdy * Math.cos(ang);
          const inThroat = tux * tux + tuy * tuy <= 1.0;
          const isRacketTone = (r < 90 && g < 90 && bl < 100) || (r > 110 && r < 185 && g < 75 && bl < 75);
          return inThroat && isRacketTone;
        };

        const racket = makeLayer((_x, _y, rx, ry, r, g, bl) => inRacketMask(rx, ry, r, g, bl));

        // Outfit: championship cream/terracotta polo + charcoal shorts, keeping cream shoulders intact
        const outfit = makeLayer((_x, _y, rx, ry, r, g, bl) => {
          if (ry < 0.21 || ry > 0.715) return false;
          if (inRacketMask(rx, ry, r, g, bl)) return false;
          // Cream fabric has high G (>175) and high B (>115) — never treat cream fabric as skin!
          const isCreamFabric = r > 195 && g > 175 && bl > 110;
          if (isCreamFabric) return true;
          const isSkin = r > 145 && g > 85 && bl > 40 && r > g && g > bl && (r - bl) > 45 && (r - g) < 78 && g < 168;
          if (isSkin && (ry > 0.355 || (ry < 0.285 && rx > 0.34 && rx < 0.56))) return false;
          if (ry > 0.65 && isSkin) return false;
          return true;
        });

        return { shoes, accessory, racket, outfit };
      }

      const info = {};

      const normA = normalizeFullBody(chromaKeyCanvas(await loadImg(srcs.dir_a_base)));
      await savePng('dir_a_alex_base.png', normA.canvas.toDataURL('image/png'));
      await savePng('dir_a_alex_portrait.png', extractPortrait(normA.canvas, { headRatio: 0.34, offsetX: -12 }));
      info.dirA = normA.bounds;

      const normB = normalizeFullBody(chromaKeyCanvas(await loadImg(srcs.dir_b_base)));
      await savePng('dir_b_alex_base.png', normB.canvas.toDataURL('image/png'));
      await savePng('dir_b_alex_portrait.png', extractPortrait(normB.canvas, { headRatio: 0.34, offsetX: -8 }));
      info.dirB = normB.bounds;

      const normC = normalizeFullBody(chromaKeyCanvas(await loadImg(srcs.dir_c_base)));
      await savePng('dir_c_alex_base.png', normC.canvas.toDataURL('image/png'));
      await savePng('dir_c_alex_portrait.png', extractPortrait(normC.canvas, { headRatio: 0.34, offsetX: -6 }));
      info.dirC = normC.bounds;

      const normAPro = normalizeFullBody(chromaKeyCanvas(await loadImg(srcs.dir_a_prokit)));
      await savePng('dir_a_alex_prokit.png', normAPro.canvas.toDataURL('image/png'));
      const layersA = extractModularLayers(normA.canvas, normAPro.canvas);
      await savePng('dir_a_layer_shoes_pro.png', layersA.shoes);
      await savePng('dir_a_layer_accessory_pro.png', layersA.accessory);
      await savePng('dir_a_layer_racket_pro.png', layersA.racket);
      await savePng('dir_a_layer_outfit_pro.png', layersA.outfit);

      const normBPro = normalizeFullBody(chromaKeyCanvas(await loadImg(srcs.dir_b_prokit)));
      await savePng('dir_b_alex_prokit.png', normBPro.canvas.toDataURL('image/png'));
      const layersB = extractModularLayers(normB.canvas, normBPro.canvas);
      await savePng('dir_b_layer_shoes_pro.png', layersB.shoes);
      await savePng('dir_b_layer_accessory_pro.png', layersB.accessory);
      await savePng('dir_b_layer_racket_pro.png', layersB.racket);
      await savePng('dir_b_layer_outfit_pro.png', layersB.outfit);

      const splitA = splitDualPose(await loadImg(srcs.dir_a_poses));
      await savePng('dir_a_alex_victory.png', normalizeFullBody(splitA.left).canvas.toDataURL('image/png'));
      await savePng('dir_a_alex_defeat.png', normalizeFullBody(splitA.right).canvas.toDataURL('image/png'));
      info.splitA = { splitX: splitA.splitX, splitOpaquePixels: splitA.splitOpaquePixels };

      const splitB = splitDualPose(await loadImg(srcs.dir_b_poses));
      await savePng('dir_b_alex_victory.png', normalizeFullBody(splitB.left).canvas.toDataURL('image/png'));
      await savePng('dir_b_alex_defeat.png', normalizeFullBody(splitB.right).canvas.toDataURL('image/png'));
      info.splitB = { splitX: splitB.splitX, splitOpaquePixels: splitB.splitOpaquePixels };

      const normASofia = normalizeFullBody(chromaKeyCanvas(await loadImg(srcs.dir_a_sofia)), { maxCharH: 548 });
      await savePng('dir_a_sofia.png', normASofia.canvas.toDataURL('image/png'));
      await savePng('dir_a_sofia_portrait.png', extractPortrait(normASofia.canvas, { headRatio: 0.35 }));

      const normBSofia = normalizeFullBody(chromaKeyCanvas(await loadImg(srcs.dir_b_sofia)), { maxCharH: 548 });
      await savePng('dir_b_sofia.png', normBSofia.canvas.toDataURL('image/png'));
      await savePng('dir_b_sofia_portrait.png', extractPortrait(normBSofia.canvas, { headRatio: 0.35 }));

      // Control sprites from canonical athletes.png (48x52 frames, nearest-neighbor)
      const imgCtrl = await loadImg(srcs.control_sheet);
      function sliceCtrl(row, col) {
        const c = document.createElement('canvas');
        c.width = 48;
        c.height = 52;
        c.getContext('2d').drawImage(imgCtrl, col * 48, row * 52, 48, 52, 0, 0, 48, 52);
        return normalizeFullBody(c, { pixelated: true, maxCharH: 548 }).canvas.toDataURL('image/png');
      }
      await savePng('control_alex_base.png', sliceCtrl(0, 1));
      await savePng('control_alex_prokit.png', sliceCtrl(2, 1));
      await savePng('control_alex_victory.png', sliceCtrl(0, 6));
      await savePng('control_alex_defeat.png', sliceCtrl(0, 7));
      await savePng('control_sofia.png', sliceCtrl(4, 1));
      await savePng('control_rival_a.png', sliceCtrl(7, 1));
      await savePng('control_rival_b.png', sliceCtrl(8, 1));

      return info;
    });
    return JSON.stringify(meta);
  }`;

  const out = await pw(['run-code', script], { timeout: 120_000 });
  const parsed = extractResultJson(out);
  console.log('Saved', savedFiles.length, 'PNG sprites to public/assets/art-lab/');
  console.log('Metadata:', JSON.stringify(parsed, null, 2));
} finally {
  try {
    await pw(['close']);
  } catch {
    // ignore
  }
  server.close();
}
