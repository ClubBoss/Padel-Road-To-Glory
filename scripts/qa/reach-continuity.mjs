/**
 * Foot continuity, contact separation and (optionally) matched normal-speed video and frame
 * sheets for the shared stroke reach, over fixed kernel seeds. Presentation-only: it never feeds input.
 * DEV_URL=http://127.0.0.1:4190 OUT=/abs/dir [VIDEO=1] [SHEETS=1] [SEEDS=1,2,3] node scripts/qa/reach-continuity.mjs
 */
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const base = process.env.DEV_URL ?? 'http://127.0.0.1:4190';
const out = resolve(process.env.OUT ?? 'output/reach-continuity');
const seeds = (process.env.SEEDS ?? '1,2,3,4,5,6').split(',').map(Number);
const label = process.env.LABEL ?? 'run';
const viewports = [[320, 568], [393, 852], [430, 932]];
await mkdir(out, { recursive: true });

const setup = `
  const [{ PracticePoint, STEP }, { LocomotionTracker, resolveAll }, { practiceFrame }, { courtFirstStage },
    { computeCourtStageRect }, { PadelMatchRenderer }, { loadPadelSpritePack }] = await Promise.all([
    import('/src/experimental/livePractice/simulation.ts'), import('/src/experimental/livePractice/locomotion.ts'),
    import('/src/experimental/livePractice/practiceFrame.ts'), import('/src/experimental/livePractice/LivePractice.tsx'),
    import('/src/experimental/integratedMatch/courtProjection.ts'), import('/src/experimental/integratedMatch/PadelMatchRenderer.ts'),
    import('/src/experimental/integratedMatch/spriteAtlas.ts')]);
  const pack = await loadPadelSpritePack();`;

const browser = await chromium.launch();
try {
  const report = { label, base, viewports: {} };
  for (const [width, height] of viewports) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(base + '/');
    const rows = await page.evaluate(async ({ seeds, width, height, setup }) => {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      const rowsOut = await new AsyncFunction('seeds', 'width', 'height', setup + `
        const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        const stage = courtFirstStage(width, height, computeCourtStageRect(width, height, 'Cplus'));
        const rows = [];
        for (const scenario of ['reach', 'glass', 'coverage']) for (const seed of seeds) {
          const p = new PracticePoint(scenario, seed); const tr = new LocomotionTracker(); const r = new PadelMatchRenderer();
          const prev = {};
          while (!p.result && p.tick < 2400) {
            p.step(null); const loc = resolveAll(tr, p);
            const frame = practiceFrame(p, 0, pack, [], 'en', loc, tr.ballTrail(p), 'off', undefined);
            const tel = r.render(ctx, frame, pack, width, height, stage, { reducedMotion: false, showContactOverlay: false, elapsedSec: p.tick * STEP });
            if (tel && tel.isStrikeEvent) rows.push({ kind: 'contact', scenario, seed, tick: p.tick, action: tel.action, sep: tel.separationStagePx });
            for (const a of frame.actors) {
              const m = r.actorMetricsMap.get(a.id); if (!m) continue;
              const rec = r.projectActorFoot(a, stage, frame.framing);
              const cur = { dx: m.foot.x, dy: m.foot.y, rx: rec.x, ry: rec.y };
              const pr = prev[a.id];
              if (pr) {
                const drawn = Math.hypot(cur.dx - pr.dx, cur.dy - pr.dy), recd = Math.hypot(cur.rx - pr.rx, cur.ry - pr.ry);
                rows.push({ kind: 'foot', scenario, seed, tick: p.tick, id: a.id, action: a.action, excess: drawn - recd });
              }
              prev[a.id] = cur;
            }
          }
        }
        return rows;`)(seeds, width, height);
      return rowsOut;
    }, { seeds, width, height, setup });
    const feet = rows.filter(r => r.kind === 'foot').map(r => r.excess).sort((a, b) => a - b);
    const contacts = rows.filter(r => r.kind === 'contact');
    report.viewports[`${width}x${height}`] = {
      frames: feet.length,
      footExcessPxMax: +feet.at(-1).toFixed(2),
      footExcessPxP99: +feet[Math.floor(feet.length * 0.99)].toFixed(2),
      framesOver4px: feet.filter(v => v > 4).length,
      contacts: contacts.length,
      separationMeanPx: +(contacts.reduce((s, c) => s + c.sep, 0) / contacts.length).toFixed(3),
      separationMaxPx: Math.max(...contacts.map(c => c.sep)),
      contactSeparations: contacts.map(c => [c.scenario, c.seed, c.tick, c.sep]),
    };
    await page.close();
  }
  await writeFile(resolve(out, `${label}-metrics.json`), JSON.stringify(report, null, 1));
  for (const [k, v] of Object.entries(report.viewports)) {
    console.log(label, k, JSON.stringify({ ...v, contactSeparations: undefined }));
  }

  if (process.env.VIDEO === '1') {
    // Real-time clip: the kernel advances at 60 Hz of wall clock, exactly as in play.
    const [width, height] = viewports[1];
    const ctxVideo = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, recordVideo: { dir: out, size: { width, height } } });
    const page = await ctxVideo.newPage();
    await page.goto(base + '/');
    await page.evaluate(async ({ setup, width, height, from, to, scenario, seed }) => {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      await new AsyncFunction('width', 'height', 'from', 'to', 'scenario', 'seed', setup + `
        const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
        canvas.style.cssText = 'position:fixed;inset:0;z-index:9999'; document.body.append(canvas);
        const ctx = canvas.getContext('2d');
        const stage = courtFirstStage(width, height, computeCourtStageRect(width, height, 'Cplus'));
        const p = new PracticePoint(scenario, seed); const tr = new LocomotionTracker(); const r = new PadelMatchRenderer();
        while (p.tick < from) { p.step(null); resolveAll(tr, p); }
        await new Promise(done => { let start;
          requestAnimationFrame(function loop(now) {
            start ??= now;
            const want = from + Math.floor((now - start) / (STEP * 1000));
            while (p.tick < want && !p.result) { p.step(null); resolveAll(tr, p); }
            const frame = practiceFrame(p, 0, pack, [], 'en', resolveAll(tr, p), tr.ballTrail(p), 'off', undefined);
            r.render(ctx, frame, pack, width, height, stage, { reducedMotion: false, showContactOverlay: false, elapsedSec: p.tick * STEP });
            if (p.tick >= to || p.result) done(); else requestAnimationFrame(loop);
          }); });`)(width, height, from, to, scenario, seed);
    }, { setup, width, height, from: +(process.env.FROM ?? 120), to: +(process.env.TO ?? 560), scenario: process.env.SCENARIO ?? 'reach', seed: +(process.env.SEED ?? 3) });
    const video = page.video(); await ctxVideo.close(); await video.saveAs(resolve(out, `${label}-normal-speed.webm`));
  }

  if (process.env.SHEETS === '1') {
    const [t0, t1] = [+(process.env.FROM ?? 155), +(process.env.TO ?? 170)];
    for (const [width, height] of viewports) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      await page.goto(base + '/');
      const dataUrl = await page.evaluate(async ({ setup, width, height, t0, t1, scenario, seed, actor }) => {
        const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
        return new AsyncFunction('width', 'height', 't0', 't1', 'scenario', 'seed', 'actor', setup + `
          const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
          const ctx = canvas.getContext('2d');
          const stage = courtFirstStage(width, height, computeCourtStageRect(width, height, 'Cplus'));
          const p = new PracticePoint(scenario, seed); const tr = new LocomotionTracker(); const r = new PadelMatchRenderer();
          const S = 3, CW = 110, CH = 130, crops = [];
          while (!p.result && p.tick < t1) {
            p.step(null); const loc = resolveAll(tr, p);
            const frame = practiceFrame(p, 0, pack, [], 'en', loc, tr.ballTrail(p), 'off', undefined);
            r.render(ctx, frame, pack, width, height, stage, { reducedMotion: false, showContactOverlay: false, elapsedSec: p.tick * STEP });
            if (p.tick >= t0) {
              // Fixed crop around the recorded foot, so a drawn foot jump shows as motion inside the crop.
              const rec = r.projectActorFoot(frame.actors.find(a => a.id === actor), stage, frame.framing);
              const c = document.createElement('canvas'); c.width = CW * S; c.height = CH * S;
              const cc = c.getContext('2d'); cc.imageSmoothingEnabled = false;
              cc.drawImage(canvas, rec.x - CW / 2, rec.y - CH * 0.8, CW, CH, 0, 0, CW * S, CH * S);
              cc.fillStyle = '#fff'; cc.font = '20px monospace'; cc.fillText('t' + p.tick, 4, 20);
              crops.push(c);
            }
          }
          const cols = Math.min(crops.length, 6), rows = Math.ceil(crops.length / cols);
          const sheet = document.createElement('canvas'); sheet.width = cols * CW * S; sheet.height = rows * CH * S;
          const sc = sheet.getContext('2d');
          crops.forEach((c, i) => sc.drawImage(c, (i % cols) * CW * S, Math.floor(i / cols) * CH * S));
          return sheet.toDataURL('image/png');`)(width, height, t0, t1, scenario, seed, actor);
      }, { setup, width, height, t0, t1, scenario: process.env.SCENARIO ?? 'reach', seed: +(process.env.SEED ?? 3), actor: process.env.ACTOR ?? 'mateo' });
      await writeFile(resolve(out, `${label}-sheet-${width}x${height}.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
      await page.close();
    }
  }
} finally { await browser.close(); }
