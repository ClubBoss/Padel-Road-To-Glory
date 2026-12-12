import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(process.env.PADEL_BROWSER_ROOT ? process.env.PADEL_BROWSER_ROOT + '/package.json' : import.meta.url);
const { chromium } = require('playwright');
const base = process.env.DEV_URL ?? 'http://127.0.0.1:4190';
const browser = await chromium.launch();
const outcomes = [];
const fault = (pattern, reply) => ({ pattern, reply });

for (const [id, injected] of [
  ['missing-manifest', fault(/manifest\.json$/, { status: 404 })],
  ['malformed-manifest', fault(/manifest\.json$/, { contentType: 'application/json', body: '{"schema":"bad"}' })],
  ['missing-kit', fault(/kit-backyard-amber\.webp$/, { status: 404 })],
  ['corrupt-kit', fault(/kit-backyard-amber\.webp$/, { contentType: 'image/webp', body: 'broken' })],
]) {
  const page = await browser.newPage();
  const errors = [];
  const warnings = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
  let intercepted = 0;
  await page.route(injected.pattern, route => {
    intercepted += 1;
    return route.fulfill(injected.reply);
  });
  await page.goto(base);
  const kit = await page.evaluate(async () => {
    const m = await import('/src/experimental/integratedMatch/spriteAtlas.ts');
    const variants = { jersey: 'backyard', wristband: 'amber' };
    const both = await Promise.all([m.loadPadelSpritePack(variants), m.loadPadelSpritePack(variants)]);
    const pack = both[0];
    const bank = m.resolveIdentityActionBank(pack, 'alex', 'near', variants.jersey, variants.wristband).bank;
    return { prebaked: !!pack.prebaked, shared: pack === both[1], nonDefault: bank !== pack.alexByJersey.starter.navy };
  });
  assert.equal(intercepted, 1, id);
  assert.deepEqual(kit, { prebaked: false, shared: true, nonDefault: true }, id);
  assert(warnings.some(s => s.includes('runtime extraction for requested kit')), id);
  await page.unroute(injected.pattern);
  const recovered = await page.evaluate(async () => {
    const m = await import('/src/experimental/integratedMatch/spriteAtlas.ts');
    const kit = { jersey: 'backyard', wristband: 'amber' };
    const pack = await m.loadPadelSpritePack(kit);
    return !!pack.prebaked && m.resolveIdentityActionBank(pack, 'alex', 'near', kit.jersey, kit.wristband).bank !== pack.alexByJersey.starter.navy;
  });
  assert(recovered, id);
  assert.deepEqual(errors, [], id);
  outcomes.push({ id, intercepted, fallbackKeepsKit: kit.nonDefault, recovered, errors });
  await page.close();
}
await browser.close();
console.log(JSON.stringify(outcomes, null, 2));
