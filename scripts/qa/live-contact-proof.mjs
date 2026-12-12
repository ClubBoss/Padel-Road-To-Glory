/** Render fixed PR79 Auto attempts through the native live adapter, including exact engine ticks. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT, 'package.json'));
const { chromium } = require('playwright');
const url = new URL('/', process.env.DEV_URL ?? 'http://127.0.0.1:4190');
if (process.env.RUNTIME_SPRITES === '1') url.searchParams.set('runtimeSprites', '1');
const output = resolve(process.env.OUT);
const fixtures = JSON.parse(await readFile(process.env.FIXTURES, 'utf8'));
assert.equal(fixtures.length, 4);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 460, height: 940 }, deviceScaleFactor: 1 });
  await page.goto(url.href);
  const cases = await page.evaluate(async ({ fixtures, requireKernelContact }) => {
    const [{ PracticePoint, STEP }, { LocomotionTracker, resolveAll }, { practiceFrame },
      { courtFirstStage }, { computeCourtStageRect }, { PadelMatchRenderer }, { loadPadelSpritePack }] = await Promise.all([
      import('/src/experimental/livePractice/simulation.ts'), import('/src/experimental/livePractice/locomotion.ts'),
      import('/src/experimental/livePractice/practiceFrame.ts'), import('/src/experimental/livePractice/LivePractice.tsx'),
      import('/src/experimental/integratedMatch/courtProjection.ts'), import('/src/experimental/integratedMatch/PadelMatchRenderer.ts'),
      import('/src/experimental/integratedMatch/spriteAtlas.ts'),
    ]);
    const contract = await import('/src/experimental/integratedMatch/contract.ts');
    const app = document.createElement('div');
    app.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0e141e;display:grid;place-items:center';
    const canvas = document.createElement('canvas');
    app.append(canvas);
    document.body.append(app);
    const context = canvas.getContext('2d');
    const render = new PadelMatchRenderer();
    const setSize = (width, height) => {
      canvas.width = width;
      canvas.height = height;
      return courtFirstStage(width, height, computeCourtStageRect(width, height, 'Cplus'));
    };
    const makePoint = trace => new PracticePoint(trace.scenario, trace.seed, trace.styles, trace.builds, trace.receiver, trace.serve);
    const exhibition = equipment => ({ equipment, names: { alex: 'Alex', mateo: 'Mateo', mia: 'Mia', leo: 'Leo' } });
    const buildFrame = (point, attempt, pack, locomotion, equipment) =>
      practiceFrame(point, attempt, pack, [], 'en', locomotion, [], 'off', exhibition(equipment));
    const draw = (frame, pack, stage, now) => render.render(context, frame, pack, canvas.width, canvas.height, stage,
      { reducedMotion: false, showContactOverlay: false, elapsedSec: now });
    function sampleGrip(frame, pack, stage, now) {
      const draws = [];
      const original = context.drawImage;
      context.drawImage = function(image, ...args) {
        if (args.length === 4 && args[0] < 0 && args[1] < 0) {
          const transform = this.getTransform();
          draws.push({ image, x: transform.e, y: transform.f, dx: args[0], dy: args[1], width: args[2], height: args[3] });
        }
        return original.call(this, image, ...args);
      };
      try {
        const telemetry = draw(frame, pack, stage, now);
        const actor = frame.actors.find(a => a.id === frame.activeActorId);
        const racketSet = actor && pack.rackets[actor.equipment.racket]?.[actor.equipment.overgrip];
        const candidates = draws.filter(d => racketSet && (d.image === racketSet.upright.canvas || d.image === racketSet.angled.canvas) &&
          Math.hypot(d.x - telemetry.sweetSpotStageX, d.y - telemetry.sweetSpotStageY) < d.height);
        // Native candidate telemetry names its actor-specific grip. PR83 uses the same
        // racket canvas for multiple actors, so match the draw to the nearest sweet spot.
        candidates.sort((a,b) => Math.hypot(a.x - telemetry.sweetSpotStageX, a.y - telemetry.sweetSpotStageY) -
          Math.hypot(b.x - telemetry.sweetSpotStageX, b.y - telemetry.sweetSpotStageY));
        const grip = telemetry.gripStageX === undefined ? candidates[0] : { x: telemetry.gripStageX, y: telemetry.gripStageY };
        if (!grip) throw new Error('Grip draw was not measured');
        return { ...telemetry, grip: { x: grip.x, y: grip.y }, kit: actor.equipment, progress: actor.actionProgress };
      } finally { context.drawImage = original; }
    }
    const results = [];
    const fallback = { ...contract.DEFAULT_HERO_EQUIPMENT, jersey: 'club_slate', wristband: 'amber', racket: 'graphite_pro', overgrip: 'coral' };
    for (const [kit, equipment] of [['starter', contract.DEFAULT_HERO_EQUIPMENT], ['fallback', fallback]]) {
      const pack = await loadPadelSpritePack(equipment);
      for (const fixture of fixtures) {
        const point = makePoint(fixture.trace);
        const tracker = new LocomotionTracker();
        const wanted = new Set([fixture.contact.tick]);
        if (kit === 'starter' && fixture.attempt === 1) {
          for (const family of ['volley_fh', 'bandeja', 'glass_recover_fh']) {
            wanted.add(fixture.trace.events.find(event => event.kind === 'stroke' && event.action === family).tick);
          }
          for (const event of fixture.trace.events.filter(event => event.kind === 'stroke').slice(0, 2)) wanted.add(event.tick);
        }
        while (!point.result && point.tick < fixture.trace.ticks) {
          point.step(null);
          const locomotion = resolveAll(tracker, point);
          if (!wanted.has(point.tick)) continue;
          const strike = point.events.findLast(event => event.kind === 'stroke');
          if (!strike || strike.tick !== point.tick) throw new Error('Expected exact kernel strike');
          for (const [width, height] of [[320,568], [393,852], [430,932]]) {
            const stage = setSize(width, height);
            const frame = buildFrame(point, fixture.attempt, pack, locomotion, equipment);
            const measured = sampleGrip(frame, pack, stage, point.tick * STEP);
            if (requireKernelContact) {
              const marker = measured.kernelContact;
              const expected = [strike.tick, point.tick, strike.x, strike.y, strike.z];
              if (!marker || JSON.stringify([marker.tick, marker.renderTick, marker.x, marker.y, marker.z]) !== JSON.stringify(expected)
                || !measured.exactImpact || measured.measurementOrigin !== 'live-kernel-tick') {
                throw new Error('Rendered contact did not reference the exact kernel strike');
              }
              if (kit === 'starter' && strike.tick === fixture.contact.tick && measured.frameIndex !== 2) {
                throw new Error('Authored smash impact frame was not presented');
              }
            }
            const sample = { spritePath: pack.prebaked ? 'prebaked' : 'runtime', kit, attempt: fixture.attempt, seed: fixture.trace.seed, width, height, tick: strike.tick,
              timeMs: strike.tick * STEP * 1000, engineBall: [strike.x, strike.y, strike.z], measured,
              ...(kit === 'starter' && width === 393 ? { image: canvas.toDataURL('image/png') } : {}) };
            results.push(sample);
          }
        }
        if (JSON.stringify(point.events) !== JSON.stringify(fixture.trace.events) || JSON.stringify(point.result) !== JSON.stringify(fixture.result)) {
          throw new Error('Trace or outcome changed');
        }
      }
    }
    return results;
  }, { fixtures, requireKernelContact: process.env.REQUIRE_KERNEL_CONTACT === '1' });
  assert.equal(cases.length, 39);
  assert.equal(cases.filter(c => c.measured.action === 'smash').length, 24);
  const expectedPath = process.env.RUNTIME_SPRITES === '1' ? 'runtime' : 'prebaked';
  assert(cases.every(c => c.spritePath === expectedPath), `Expected ${expectedPath} sprite path for every frame`);
  for (const record of cases) {
    if (!record.image) continue;
    const file = `attempt-${record.attempt}-tick-${record.tick}-${record.measured.action}.png`;
    await writeFile(resolve(output, file), Buffer.from(record.image.split(',')[1], 'base64'));
    record.image = file;
  }
  await writeFile(resolve(output, 'contacts.json'), JSON.stringify({ sha: process.env.CANDIDATE_SHA, cases }, null, 2));
  console.log(`${cases.length} matched frames, ${cases.filter(c => c.measured.action === 'smash').length} smash frames`);
  if (process.env.VIDEO === '1') {
    const clipPage = await browser.newPage({ viewport: { width: 393, height: 852 }, recordVideo: { dir: output, size: { width: 393, height: 852 } } });
    try {
      await clipPage.goto(url.href);
      await clipPage.evaluate(async fixture => {
        const [{ PracticePoint, STEP }, { resolveAll, LocomotionTracker }, { practiceFrame }, { courtFirstStage },
          { computeCourtStageRect }, { PadelMatchRenderer }, { loadPadelSpritePack }] = await Promise.all([
          import('/src/experimental/livePractice/simulation.ts'), import('/src/experimental/livePractice/locomotion.ts'),
          import('/src/experimental/livePractice/practiceFrame.ts'), import('/src/experimental/livePractice/LivePractice.tsx'),
          import('/src/experimental/integratedMatch/courtProjection.ts'), import('/src/experimental/integratedMatch/PadelMatchRenderer.ts'),
          import('/src/experimental/integratedMatch/spriteAtlas.ts'),
        ]);
        const pack = await loadPadelSpritePack();
        const { trace, contact } = fixture;
        const p = new PracticePoint(trace.scenario, trace.seed, trace.styles, trace.builds, trace.receiver, trace.serve);
        const tracker = new LocomotionTracker();
        while (p.tick < contact.tick - 150) { p.step(null); resolveAll(tracker, p); }
        const canvas = document.createElement('canvas');
        canvas.width = 393;
        canvas.height = 852;
        canvas.style.cssText = 'position:fixed;inset:0;z-index:9999';
        document.body.append(canvas);
        const stage = courtFirstStage(393,852,computeCourtStageRect(393,852,'Cplus'));
        const renderer = new PadelMatchRenderer();
        let start;
        await new Promise(resolve => requestAnimationFrame(function tick(now) {
          start ??= now;
          const delta = Math.floor((now - start) / (STEP * 1000));
          const desired = contact.tick - 150 + delta;
          while (p.tick < desired && !p.result) { p.step(null); resolveAll(tracker, p); }
          renderer.render(canvas.getContext('2d'), practiceFrame(p, fixture.attempt, pack, [], 'en', resolveAll(tracker, p), tracker.ballTrail(p)), pack, 393, 852, stage,
            { reducedMotion: false, showContactOverlay: false, elapsedSec: delta * STEP });
          if (delta >= 300) resolve();
          else requestAnimationFrame(tick);
        }));
      }, fixtures[1]);
    } finally {
      const video = clipPage.video();
      await clipPage.close();
      await video.saveAs(resolve(output,'normal-speed-smash.webm'));
      await video.delete();
    }
  }
} finally { await browser.close(); }
