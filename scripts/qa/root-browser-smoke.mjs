// FAST suite: the route a player actually opens, end to end, in one fresh browser profile (2.5 to 3.6 s per run on a MacBook, Chromium).
// Steps: entry route -> home -> Play -> match ready -> Result -> save written -> reload keeps the whole save
//        (only the named idle-income clock fields may change: CLOCK_FIELDS, default clockMs,incomeRemainder)
//        -> language switch keeps every other URL parameter and the save -> no page errors.
// Missing or skipped steps fail the smoke.
// Env: SMOKE_URL (server already running) or DIST (served here); ENTRY (default "/"); EXPECT (params the entry must land on,
//      default "sportfirst=bplus-sport-hybrid-art&premium=1"); SAVE_KEY; BROWSER (chromium|firefox|webkit); OUT (json report path);
//      PADEL_BROWSER_ROOT (isolated Playwright install).
import { createRequire } from 'node:module';
import http from 'node:http';
import { createReadStream, existsSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(process.env.PADEL_BROWSER_ROOT ? path.join(process.env.PADEL_BROWSER_ROOT, 'package.json') : import.meta.url);
const pw = require('playwright');
const ENTRY = process.env.ENTRY ?? '/';
const EXPECT = new URLSearchParams(process.env.EXPECT ?? 'sportfirst=bplus-sport-hybrid-art&premium=1');
const KEY = process.env.SAVE_KEY ?? 'padel_road_to_glory_experiment_bplus_hybrid_art_v1';
const t0 = Date.now();

let server, base = process.env.SMOKE_URL;
if (!base) {
  const dist = path.resolve(process.env.DIST ?? 'dist');
  if (!existsSync(path.join(dist, 'index.html'))) throw new Error(`Build the candidate first: ${dist}/index.html is missing`);
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  server = http.createServer((req, res) => {
    let f = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if ((f !== dist && !f.startsWith(dist + path.sep)) || !existsSync(f) || statSync(f).isDirectory()) f = path.join(dist, 'index.html');
    res.setHeader('content-type', types[path.extname(f)] ?? 'application/octet-stream');
    createReadStream(f).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
}

const steps = [];
const step = async (id, fn) => {
  const s = Date.now();
  try { const r = await fn(); steps.push({ id, status: r?.skip ? 'skip' : 'pass', ms: Date.now() - s, ...(r ?? {}) }); return r; }
  catch (e) { steps.push({ id, status: 'fail', ms: Date.now() - s, error: String(e?.message ?? e).split('\n')[0].slice(0, 300) }); return { failed: true }; }
};
const browser = await pw[process.env.BROWSER ?? 'chromium'].launch();
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, locale: 'en-US' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text().slice(0, 200)); });
const raw = () => page.evaluate(k => localStorage.getItem(k), KEY);
const params = () => new URL(page.url()).searchParams;
const sameExceptLang = (a, b) => { const strip = p => [...p].filter(([k]) => k !== 'lang').sort().join('&'); return strip(a) === strip(b); };
const ready = () => page.waitForSelector('[data-testid=integrated-match-stage][data-pack-ready=true],[data-testid=integrated-match-fallback]', { timeout: 30000 });

let blocked = false;   // after a failed step, later steps that depend on it are reported as skip (and so fail the run)
const dep = fn => async () => (blocked ? { skip: true, reason: 'an earlier step failed' } : fn());
const run = async (id, fn) => { const r = await step(id, dep(fn)); if (r?.failed) blocked = true; return r; };

await run('entry-route', async () => {
  const resp = await page.goto(base + ENTRY, { waitUntil: 'domcontentloaded' });
  if (!resp || !resp.ok()) throw new Error(`navigation to ${ENTRY} failed: ${resp ? resp.status() : 'no response'}`);
  await page.waitForLoadState('load');
  const got = params(); const missing = [...EXPECT].filter(([k, v]) => got.get(k) !== v);
  if (missing.length) throw new Error(`landed on ${page.url().replace(base, '')}, missing ${missing.map(x => x.join('=')).join(', ')}`);
  return { landed: page.url().replace(base, '') };
});
await run('home-visible', async () => { await page.getByTestId('v10e-home-play').waitFor({ timeout: 15000 }); });
await run('play-match-ready', async () => {
  const s = Date.now(); await page.getByTestId('v10e-home-play').click(); await ready();
  const fallback = await page.getByTestId('integrated-match-fallback').count();
  if (fallback) throw new Error('match opened in the fallback view, not the sprite stage');
  return { tapToReadyMs: Date.now() - s };
});
let afterResult;
await run('result-and-save', async () => {
  const before = await raw();
  await page.getByRole('button', { name: 'Result' }).first().click();
  // Wait for the settled result itself, not for any write: other saves (idle-income clock ticks) can land first.
  const seq = v => { try { return JSON.parse(JSON.parse(v).payload).matchSeq ?? 0; } catch { return 0; } };
  const seq0 = before ? seq(before) : 0;
  const ok = await page.waitForFunction(([k, n]) => { try { return (JSON.parse(JSON.parse(localStorage.getItem(k)).payload).matchSeq ?? 0) > n; } catch { return false; } },
    [KEY, seq0], { timeout: 10000 }).then(() => true, () => false);
  afterResult = await raw(); const s = afterResult ? JSON.parse(JSON.parse(afterResult).payload) : {};
  if (!ok) { afterResult = undefined; throw new Error(`no settled result saved within 10 s (matchSeq ${s.matchSeq ?? 'none'}, was ${seq0})`); }
  return { matchSeq: s.matchSeq };
});
// The save legitimately advances wall-clock fields on every load (idle income). Everything else must be identical.
// This is a whole-save comparison with a NAMED exclusion list, not a sample of a few fields.
const CLOCK_FIELDS = new Set((process.env.CLOCK_FIELDS ?? 'clockMs,incomeRemainder').split(','));
const saveDiff = (x, y) => { const a = JSON.parse(JSON.parse(x).payload), b = JSON.parse(JSON.parse(y).payload);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => !CLOCK_FIELDS.has(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k])); };
const needResult = fn => async () => (afterResult ? fn() : { skip: true, reason: 'no saved result to compare' });
await step('earned-result-and-development', needResult(async () => {
  const state = JSON.parse(JSON.parse(afterResult).payload);
  if (!(state.last?.match?.winner && state.xp > 0)) throw new Error('first rewarded match did not yield a saved outcome and XP');
  await page.getByTestId('slice-develop').click();
  await page.getByTestId('athlete-overview').waitFor({ timeout: 5000 });
  return { winner: state.last.match.winner, xp: state.xp };
}));
await step('reload-keeps-save', needResult(async () => {
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
  const changed = saveDiff(afterResult, await raw());
  if (changed.length) throw new Error('save changed on reload; fields: ' + changed.join(', '));
  return { comparison: 'whole save, excluding clock fields: ' + [...CLOCK_FIELDS].join(', ') };
}));
await step('language-switch-keeps-mode-and-save', needResult(async () => {
  const beforeParams = params(); const beforeSave = await raw();
  const link = page.getByRole('link', { name: 'Русский' }).or(page.getByRole('button', { name: 'Русский' })).first();
  await link.scrollIntoViewIfNeeded(); await link.click();
  await page.waitForURL(u => new URL(u).searchParams.get('lang') === 'ru', { timeout: 10000 });
  await page.waitForLoadState('load');
  const afterParams = params();
  if (!sameExceptLang(beforeParams, afterParams)) throw new Error(`language switch changed the mode: ?${beforeParams} -> ?${afterParams}`);
  await page.getByTestId('v10e-home-play').waitFor({ timeout: 15000 });
  const changed = saveDiff(beforeSave, await raw());
  if (changed.length) throw new Error('language switch changed the save; fields: ' + changed.join(', '));
  return { url: page.url().replace(base, '') };
}));
await step('no-page-errors', async () => { if (errors.length) throw new Error(errors.slice(0, 3).join(' | ')); });

await browser.close(); server?.close();
const failed = steps.filter(s => s.status !== 'pass');
const report = { sha: process.env.CANDIDATE_SHA ?? process.env.GITHUB_SHA, suite: 'fast', browser: process.env.BROWSER ?? 'chromium', entry: ENTRY, ok: failed.length === 0, ms: Date.now() - t0, steps };
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(report, null, 1));
for (const s of steps) console.log(`${s.status.toUpperCase().padEnd(4)} ${s.id}${s.error ? ' : ' + s.error : s.reason ? ' : ' + s.reason : ''}`);
console.log(report.ok ? `FAST PASS in ${report.ms} ms` : `FAST FAIL (${failed.map(s => s.id).join(', ')}) in ${report.ms} ms`);
process.exit(report.ok ? 0 : 1);
