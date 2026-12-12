// Dump every ProcessedSprite that the runtime chroma-key extractor (spriteAtlas.ts) produces,
// using the production code itself in a real browser, so a build-time pack is pixel-identical.
// Usage: DEV_URL=http://127.0.0.1:4190 OUT=dir node dump-sprites.mjs   (needs `vite` dev server of the checkout)
import { createRequire } from 'node:module';
const require = createRequire(process.env.PADEL_BROWSER_ROOT ? process.env.PADEL_BROWSER_ROOT + '/package.json' : import.meta.url);
const { chromium } = require('playwright');
import fs from 'node:fs';
import path from 'node:path';

const DEV = process.env.DEV_URL || 'http://127.0.0.1:4190';
const OUT = process.env.OUT || 'prebake-dump';
fs.mkdirSync(path.join(OUT, 'sprites'), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(DEV + '/?runtimeSprites=1', { waitUntil: 'domcontentloaded' });
const res = await page.evaluate(async () => {
  const m = await import('/src/experimental/integratedMatch/spriteAtlas.ts');
  const t0 = performance.now();
  const pack = await m.loadPadelSpritePack();
  const tLoad = performance.now() - t0;
  const jerseys = ['starter', 'backyard', 'club_slate'];
  const bands = ['navy', 'teal', 'amber'];
  const t1 = performance.now();
  for (const j of jerseys) for (const w of bands) m.resolveIdentityActionBank(pack, 'alex', 'near', j, w);
  const tVariants = performance.now() - t1;
  const ids = new Map();
  const sprites = [];
  const ref = (s) => {
    if (ids.has(s)) return ids.get(s);
    const id = 's' + sprites.length;
    ids.set(s, id);
    const { canvas, ...meta } = s;
    sprites.push({ id, png: canvas.toDataURL('image/png'), meta });
    return id;
  };
  const bank = (b) => Object.fromEntries(Object.entries(b).map(([k, seq]) => [k, {
    frames: seq.frames.map(ref), status: seq.status, contactProgress: seq.contactProgress, wristArcRad: seq.wristArcRad,
  }]));
  const layout = {
    alexFrontHero: ref(pack.alexFrontHero),
    alexByJersey: Object.fromEntries(jerseys.map((j) => [j, Object.fromEntries(bands.map((w) => [w, bank(pack.alexByJersey[j][w])]))])),
    mateo: bank(pack.mateo), mia: bank(pack.mia), leo: bank(pack.leo), nora: bank(pack.nora), sam: bank(pack.sam),
    rackets: Object.fromEntries(Object.entries(pack.rackets).map(([r, byOg]) => [r, Object.fromEntries(Object.entries(byOg).map(([og, set]) => [og, { upright: ref(set.upright), angled: ref(set.angled) }]))])),
    coverage: pack.coverage,
  };
  const defaultIds = new Set();
  const walk = (o) => { if (typeof o === 'string' && /^s\d+$/.test(o)) defaultIds.add(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk({ h: layout.alexFrontHero, a: layout.alexByJersey.starter.navy, m: layout.mateo, mi: layout.mia, l: layout.leo, n: layout.nora, s: layout.sam, r: layout.rackets });
  return { tLoad, tVariants, layout, sprites, defaultIds: [...defaultIds], court: { w: pack.courtImage.naturalWidth, h: pack.courtImage.naturalHeight } };
});
for (const s of res.sprites) {
  fs.writeFileSync(path.join(OUT, 'sprites', s.id + '.png'), Buffer.from(s.png.split(',')[1], 'base64'));
  delete s.png;
}
fs.writeFileSync(path.join(OUT, 'dump.json'), JSON.stringify(res));
console.log(JSON.stringify({ sprites: res.sprites.length, defaultSprites: res.defaultIds.length, tLoadMs: Math.round(res.tLoad), tVariantsMs: Math.round(res.tVariants) }));
await browser.close();
