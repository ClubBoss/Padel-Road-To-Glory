// Parity check: prebaked pack vs runtime extraction, same build, every identity/kit/racket bank.
// Compares all ProcessedSprite metadata exactly, and checks every kit hint resolves its own kit (not the default).
// Usage: DEV_URL=http://127.0.0.1:4191 node parity.mjs   (vite dev server of the proof checkout)
import { createRequire } from 'node:module';
const require = createRequire(process.env.PADEL_BROWSER_ROOT ? process.env.PADEL_BROWSER_ROOT + '/package.json' : import.meta.url);
const { chromium } = require('playwright');
const DEV = process.env.DEV_URL || 'http://127.0.0.1:4191';
const collect = async (page, query) => {
  await page.goto(DEV + '/' + query, { waitUntil: 'domcontentloaded' });
  return page.evaluate(async () => {
    const m = await import('/src/experimental/integratedMatch/spriteAtlas.ts');
    const net0 = performance.getEntriesByType('resource').length;
    const pack = await m.loadPadelSpritePack();
    const kits = [];
    for (const j of ['starter', 'backyard', 'club_slate']) for (const w of ['navy', 'teal', 'amber']) {
      await m.loadPadelSpritePack({ jersey: j, wristband: w });
      kits.push([j, w, m.resolveIdentityActionBank(pack, 'alex', 'near', j, w).bank]);
    }
    const meta = (s) => { const { canvas, ...rest } = s; return { ...rest, tex: [canvas.width, canvas.height] }; };
    const bank = (b) => Object.fromEntries(Object.entries(b).map(([k, q]) => [k, { n: q.frames.length, status: q.status, cp: q.contactProgress, arc: q.wristArcRad, f: q.frames.map(meta) }]));
    const out = { hero: meta(pack.alexFrontHero), mateo: bank(pack.mateo), mia: bank(pack.mia), leo: bank(pack.leo), nora: bank(pack.nora), sam: bank(pack.sam),
      rackets: Object.fromEntries(Object.entries(pack.rackets).map(([r, o]) => [r, Object.fromEntries(Object.entries(o).map(([g, s]) => [g, [meta(s.upright), meta(s.angled)]]))])),
      kits: Object.fromEntries(kits.map(([j, w, b]) => [j + '/' + w, bank(b)])), coverage: pack.coverage, prebaked: Boolean(pack.prebaked), court: [pack.courtImage.naturalWidth, pack.courtImage.naturalHeight] };
    const distinctKits = new Set(kits.map(([, , b]) => b)).size;
    return { out, distinctKits, resources: performance.getEntriesByType('resource').slice(net0).map((e) => e.name.split('/').pop()) };
  });
};
const browser = await chromium.launch();
const runtime = await collect(await browser.newPage(), '?runtimeSprites=1');
const prebaked = await collect(await browser.newPage(), '');
const diffs = [];
const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === 'tex' ? undefined : v)));
const walk = (a, b, p) => {
  if (typeof a !== 'object' || a === null) { if (!Object.is(a, b)) diffs.push([p, a, b]); return; }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b ?? {})])) walk(a[k], b?.[k], p + '.' + k);
};
walk(strip({ ...runtime.out, prebaked: 0 }), strip({ ...prebaked.out, prebaked: 0 }), '');
console.log(JSON.stringify({ runtimePrebakedFlag: runtime.out.prebaked, prebakedFlag: prebaked.out.prebaked, distinctKitBanks: [runtime.distinctKits, prebaked.distinctKits],
  metadataDiffs: diffs.length, firstDiffs: diffs.slice(0, 5), prebakedResources: prebaked.resources.filter((n) => /webp|json|jpg/.test(n)), runtimeResources: runtime.resources.filter((n) => /webp|json|jpg/.test(n)).length }, null, 1));
await browser.close();
process.exit(diffs.length || runtime.out.prebaked || !prebaked.out.prebaked || runtime.distinctKits !== 9 || prebaked.distinctKits !== 9 ? 1 : 0);
