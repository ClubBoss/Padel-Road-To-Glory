// Do signed careers open in every browser engine? Runs the built release in Chromium, Firefox and WebKit:
//   open     all 27 fixtures (careers signed by Node's V8) open in each engine; nothing stored changes;
//   write    each engine plays one Quick set through the game's own buttons, and all three open what it wrote;
//   refuse   edited saves stay closed and untouched; "Save a copy" hands out their exact bytes, and two
//            later restores still leave the unreadable career in storage.
//
//   bun run build:release
//   node scripts/qa/signed-career-cross-engine.mjs --playwright-root <dir that has playwright installed>
// Options: --dist dist-release  --engines chromium,firefox,webkit  --phases open,write,refuse
//   --driver auto|playwright|webdriver  --sessions 3  --out <dir for report.json and screenshots>
// Without Playwright's Firefox/WebKit builds the system browsers are driven over WebDriver (see browser-drivers.mjs).
// Temporary browser storage and a local server only: no player save is read or written.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { ENGINES, launch } from './browser-drivers.mjs';
import { headersForAll } from '../release-headers.mjs';

const started = Date.now();
const here = dirname(fileURLToPath(import.meta.url));
const { values: options } = parseArgs({ options: {
  dist: { type: 'string', default: 'dist-release' },
  engines: { type: 'string', default: ENGINES.join(',') },
  phases: { type: 'string', default: 'open,write,refuse' },
  driver: { type: 'string', default: 'auto' },
  sessions: { type: 'string', default: '3' },
  out: { type: 'string' },
  'playwright-root': { type: 'string', default: process.env.PADEL_BROWSER_ROOT || '.' },
} });
const engines = options.engines.split(','), phases = new Set(options.phases.split(','));
assert(engines.length && engines.every(engine => ENGINES.includes(engine)), `--engines takes ${ENGINES.join(',')}`);
assert(phases.size && [...phases].every(phase => ['open', 'write', 'refuse'].includes(phase)), '--phases takes open,write,refuse');
assert(['auto', 'playwright', 'webdriver'].includes(options.driver), '--driver takes auto, playwright or webdriver');
const out = options.out && resolve(options.out);
if (out) mkdirSync(out, { recursive: true });

// ---- fixtures: the audit's 27 careers, byte for byte -------------------------------------------------------
const fixtureDir = join(here, 'fixtures/v7-signed-careers');
const manifest = JSON.parse(readFileSync(join(fixtureDir, 'manifest.json'), 'utf8'));
const DB = manifest.database;
const careers = new Map(manifest.fixtures.map(entry => {
  const bytes = gunzipSync(readFileSync(join(fixtureDir, `${entry.file}.gz`)));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, `${entry.file}: fixture bytes changed`);
  const row = JSON.parse(bytes);
  return [entry.file, { name: entry.file, row, ...read(row) }];
}));
assert.equal(careers.size, 27, 'The audit set is 27 careers');
const career = name => { const found = careers.get(name); assert(found, `no fixture ${name}`); return found; };
function read(row) {
  const save = JSON.parse(JSON.parse(row.payload).payload), delta = JSON.parse(JSON.parse(save.delta).payload);
  return { sets: delta.matchSeq, clockMs: delta.clockMs, matchId: save.result?.record?.matchId };
}

// ---- the release, served as it is built, with a QA hook in front of the page -----------------------------------
// The hook freezes the clock at the save's own time, collects page errors and keeps the bytes of any file the
// game hands to the browser. It does not touch the game's code or storage. The release's security headers are
// served with it, so anything they block in an engine is a page error and fails the check.
const HOOK = `<script>(()=>{addEventListener('securitypolicyviolation',e=>(window.__qaErrors??=[]).push('blocked by CSP: '+e.violatedDirective+' '+e.blockedURI));
const at=document.cookie.match(/qaNow=(\\d+)/);if(at)Date.now=()=>+at[1];
window.__qaErrors??=[];addEventListener('error',e=>__qaErrors.push(String(e.message)));addEventListener('unhandledrejection',e=>__qaErrors.push(String(e.reason)));
window.__qaFiles=[];const make=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{if(b.type==='application/json')__qaFiles.push({name:b.name,text:b.text()});return make(b)};
const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(!this.download)click.call(this)};
if(navigator.serviceWorker)navigator.serviceWorker.register=()=>new Promise(()=>{});})()</script>`;
const dist = resolve(options.dist);
assert(existsSync(join(dist, 'index.html')), `No release build in ${dist}: run "bun run build:release"`);
// The policy allows two things more here than on a host, both for this script only: the hook, and the eval the driver runs steps with.
const hookSource = `'sha256-${createHash('sha256').update(HOOK.slice('<script>'.length, -'</script>'.length)).digest('base64')}'`;
const SECURITY = headersForAll(readFileSync(join(dist, '_headers'), 'utf8')).map(([name, value]) =>
  [name, name === 'Content-Security-Policy' ? value.replace("script-src 'self'", `script-src 'self' ${hookSource} 'unsafe-eval'`) : value]);
assert(SECURITY.some(([name]) => name === 'Content-Security-Policy'), 'the build has no security headers');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://x').pathname;
  for (const [name, value] of SECURITY) response.setHeader(name, value);
  if (path === '/__blank') { response.setHeader('content-type', 'text/html'); return response.end('<!doctype html><title>blank</title>'); }
  let file = resolve(dist, `.${decodeURIComponent(path)}`);
  if (!file.startsWith(`${dist}/`) || !existsSync(file) || !statSync(file).isFile()) file = join(dist, 'index.html');
  response.setHeader('content-type', MIME[extname(file)] ?? 'application/octet-stream');
  response.setHeader('cache-control', extname(file) === '.html' ? 'no-store' : 'max-age=600');
  response.end(extname(file) === '.html' ? readFileSync(file, 'utf8').replace('<head>', `<head>${HOOK}`) : readFileSync(file));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

// ---- page steps (each function runs inside the browser) --------------------------------------------------------
const seed = async ({ db, row, clockMs }) => {
  const done = request => new Promise((ok, fail) => { request.onsuccess = () => ok(request.result); request.onerror = () => fail(request.error); request.onblocked = () => fail(new Error('storage still open')); });
  for (const { name } of await indexedDB.databases()) await done(indexedDB.deleteDatabase(name));
  localStorage.clear(); sessionStorage.clear();
  document.cookie = `qaNow=${clockMs};path=/`;
  const open = indexedDB.open(db, 1);
  open.onupgradeneeded = () => { open.result.createObjectStore('career', { keyPath: 'careerId' }); open.result.createObjectStore('claims', { keyPath: 'slot' }); };
  const handle = await done(open), tx = handle.transaction('career', 'readwrite');
  tx.objectStore('career').add(row);
  await new Promise((ok, fail) => { tx.oncomplete = ok; tx.onerror = () => fail(tx.error); });
  handle.close();
};
const stored = async db => {
  const done = request => new Promise((ok, fail) => { request.onsuccess = () => ok(request.result); request.onerror = () => fail(request.error); });
  const handle = await done(indexedDB.open(db)), tx = handle.transaction(['career', 'claims']);
  const [rows, claims] = await Promise.all([done(tx.objectStore('career').getAll()), done(tx.objectStore('claims').count())]);
  handle.close();
  return { rows, claims };
};
const screen = () => ({
  open: Boolean(document.querySelector('[data-testid="wx-tab-home"]')),
  refused: document.body.innerText.includes('Career not opened'),
  text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300),
  errors: window.__qaErrors ?? [],
});
/** Clicks the first shown, enabled element of these test ids. */
const tap = ids => {
  for (const id of ids) {
    const element = document.querySelector(`[data-testid="${id}"]`);
    if (element && !element.disabled && element.getClientRects().length) { element.click(); return id; }
  }
  return null;
};
const copies = async () => Promise.all((window.__qaFiles ?? []).map(async file => ({ name: file.name, text: await file.text })));
const choose = ({ text }) => {
  const input = document.querySelector('[data-testid="cw-file-input"]'), transfer = new DataTransfer();
  transfer.items.add(new File([text], 'padel-career.json', { type: 'application/json' }));
  input.files = transfer.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
};

async function until(session, what, fn, arg, timeout = 45_000) {
  const end = Date.now() + timeout;
  for (;;) {
    // A restore reloads the page; a step caught in between is simply asked again.
    const value = await session.eval(fn, arg).catch(error => {
      if (/context was destroyed|unload|no such frame|navigation/i.test(error.message) && Date.now() <= end) return null;
      throw error;
    });
    if (value) return value;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}: ${(await session.eval(screen)).text}`);
    await new Promise(ok => setTimeout(ok, 60));
  }
}
const settled = `() => { const s = (${screen})(); return (s.open || s.refused) ? s : null; }`;
async function load(session, row, clockMs) {
  await session.goto(`${base}/__blank`);
  await session.eval(seed, { db: DB, row, clockMs });
  await session.goto(`${base}/?lang=en`);
  return until(session, 'the career screen', settled);
}
/** The career opens, the page raises no error and storage is exactly what was put there. */
async function opens(session, row, clockMs) {
  const shown = await load(session, row, clockMs);
  assert(shown.open, `not opened: ${shown.text}`);
  const after = await session.eval(stored, DB);
  assert.deepEqual(after, { rows: [row], claims: 0 }, 'opening changed what is stored');
  assert.deepEqual((await session.eval(screen)).errors, [], 'page errors');
}

/** One Quick set through the game's own buttons; returns the row the engine wrote. */
async function writeSet(session, source) {
  await opens(session, source.row, source.clockMs);
  await until(session, 'the Match tab', tap, ['wx-tab-matchday']);
  await until(session, 'a way to play the set', tap, ['wx-play-now', 'wx-late-live', 'wx-quick-result', 'wx-play-event']);
  // On court, the pause menu's "Finish automatically" plays the rest of the set; a Quick button settles by itself.
  const wrote = await until(session, 'the settled set', `async db => { const { rows } = await (${stored})(db);
    const row = rows.find(r => r.careerId === ${JSON.stringify(source.row.careerId)});
    const delta = JSON.parse(JSON.parse(JSON.parse(JSON.parse(row.payload).payload).delta).payload);
    if (delta.matchSeq > ${source.sets}) return row;
    if (!(${tap})(['finish-auto'])) document.querySelector('button[aria-label*="Pause" i]')?.click();
    return null; }`, DB, 120_000);
  assert.deepEqual((await session.eval(screen)).errors, [], 'page errors');
  const written = read(wrote);
  assert.equal(written.sets, source.sets + 1, 'exactly one set settled');
  assert.notEqual(written.matchId, source.matchId, 'a new signed set record');
  return wrote;
}

// ---- edits that must be refused -------------------------------------------------------------------------------------
const checksum = text => { let hash = 5381; for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0; return hash.toString(16); };
const sealed = value => { const payload = JSON.stringify(value); return JSON.stringify({ payload, checksum: checksum(payload) }); };
/** Rewrites the save inside its envelope and re-computes the public checksum, as a person editing it would. */
function edited(row, change) {
  const envelope = JSON.parse(row.payload), save = JSON.parse(envelope.payload);
  change(save);
  return { ...row, payload: JSON.stringify({ ...envelope, payload: JSON.stringify(save), checksum: checksum(JSON.stringify(save)) }) };
}
const EDITS = {
  'cut file': row => ({ ...row, payload: row.payload.slice(0, -40) }),
  'gear points moved by 0.000000001': row => edited(row, save => { save.result.record.setup.kitLawV1.points.power += 1e-9; }),
  'one more cent in the wallet': row => edited(row, save => {
    const delta = JSON.parse(JSON.parse(save.delta).payload);
    delta.athlete.economy.cashCents += 1;
    save.delta = sealed(delta);
  }),
};

async function refused(session, row, clockMs) {
  const shown = await load(session, row, clockMs);
  assert(shown.refused && !shown.open, `an edited save opened: ${shown.text}`);
  assert.deepEqual(await session.eval(stored, DB), { rows: [row], claims: 0 }, 'refusing changed what is stored');
}
async function exportedCopy(session, row) {
  await until(session, '"Save a copy" on the unopened career', tap, ['cw-file-save']);
  const [copy] = await until(session, 'the copy', `async () => { const files = await (${copies})(); return files.length ? files : null; }`);
  assert.equal(JSON.parse(copy.text).career, row.payload, 'the copy is not the stored bytes');
  assert.deepEqual(await session.eval(stored, DB), { rows: [row], claims: 0 }, 'saving a copy changed what is stored');
  return copy.text;
}
/** An unreadable career, then two restores on top of it: its bytes must still be in storage. */
async function keptThroughRestores(session, bad, copyText, first, second) {
  const copyOf = source => JSON.stringify({ ...JSON.parse(copyText), career: source.row.payload, notes: {} });
  for (const [from, source] of [['recovery', first], ['settings', second]]) {
    if (from === 'settings') {
      await until(session, 'Settings', tap, ['cw-settings-open']);
    }
    await until(session, 'the file picker', () => Boolean(document.querySelector('[data-testid="cw-file-input"]')));
    await session.eval(choose, { text: copyOf(source) });
    await until(session, 'the restore question', tap, ['cw-file-confirm']);
    await until(session, `set ${source.sets} restored`, `async db => { const { rows } = await (${stored})(db);
      return rows.some(r => r.payload === ${JSON.stringify(source.row.payload)} && r.careerId === ${JSON.stringify(bad.careerId)}); }`, DB);
    await until(session, 'the restored career', `() => (${screen})().open`);
  }
  const { rows } = await session.eval(stored, DB);
  assert(rows.some(r => r.payload.includes(bad.payload) || holds(r.payload, bad.payload)), 'the unreadable career is gone from storage');
  function holds(text, wanted) { try { return JSON.parse(text).career === wanted; } catch { return false; } }
}

// ---- the run ------------------------------------------------------------------------------------------------------
const results = [];
let failed = false;
async function check(engine, phase, name, work) {
  const at = Date.now();
  try {
    await work();
    results.push({ engine, phase, name, result: 'PASS', ms: Date.now() - at });
  } catch (error) {
    failed = true;
    const detail = String(error?.message ?? error).slice(0, 500);
    results.push({ engine, phase, name, result: 'FAIL', ms: Date.now() - at, error: detail });
    console.log(`FAIL ${engine} ${phase} ${name}: ${detail}`);
  }
}
/** Runs the jobs over a few browser sessions of one engine; each job starts from emptied storage. */
async function pool(driver, jobs) {
  const queue = [...jobs];
  const workers = await Promise.allSettled(Array.from({ length: Math.min(Number(options.sessions), queue.length) }, async () => {
    const session = await driver.session();
    try { while (queue.length) await queue.shift()(session); } finally { await session.close(); }
  }));
  // A lost browser session fails the run; the other sessions finish the queue where they can.
  for (const worker of workers) if (worker.status === 'rejected') { failed = true; console.log(`FAIL browser session: ${worker.reason}`); }
}

// Three careers, each at a different point, with gear whose points are not whole numbers.
const WRITE_FROM = ['0-8.json', '1-90.json', '2-130.json'];
const written = [];
const drivers = new Map();
const timings = {};
const phase = async (name, work) => {
  if (!phases.has(name)) return;
  const at = Date.now();
  await Promise.all(engines.map(async engine => { const driver = drivers.get(engine); if (driver) await work(engine, driver); }));
  timings[name] = Math.round((Date.now() - at) / 1000);
};
try {
  for (const engine of engines) await check(engine, 'start', 'browser', async () => {
    const driver = await launch(engine, options.driver, options['playwright-root']);
    const session = await driver.session();
    await session.close();
    drivers.set(engine, driver);
  });
  await phase('open', (engine, driver) => pool(driver, [...careers.values()].map(source => session =>
    check(engine, 'open', source.name, () => opens(session, source.row, source.clockMs)))));
  await phase('write', (engine, driver) => pool(driver, WRITE_FROM.map(name => session =>
    check(engine, 'write', name, async () => { written.push({ writer: engine, name, row: await writeSet(session, career(name)) }); }))));
  if (phases.has('write')) {
    written.sort((a, b) => `${a.writer} ${a.name}`.localeCompare(`${b.writer} ${b.name}`));
    const at = Date.now();
    await phase('write', (engine, driver) => pool(driver, written.map(made => session =>
      check(engine, 'read', `${made.name} written by ${made.writer}`, () => opens(session, made.row, career(made.name).clockMs)))));
    timings.read = Math.round((Date.now() - at) / 1000);
    delete timings.write;
  }
  await phase('refuse', (engine, driver) => pool(driver, [
    ...Object.entries(EDITS).map(([name, edit]) => session => check(engine, 'refuse', name, async () => {
      const source = career('0-60.json'), bad = edit(source.row);
      await refused(session, bad, source.clockMs);
      const copy = await exportedCopy(session, bad);
      if (out && name === 'cut file') for (const [w, h] of [[320, 568], [390, 664]]) await session.screenshot(join(out, `recovery-${engine}-${w}x${h}.png`), w, h);
      if (name === 'cut file') await keptThroughRestores(session, bad, copy, career('0-12.json'), career('0-20.json'));
    })),
  ]));
} finally {
  for (const driver of drivers.values()) await driver.close();
  server.close();
}

const summary = engines.map(engine => {
  const mine = results.filter(r => r.engine === engine && r.phase !== 'start');
  const count = name => { const all = mine.filter(r => r.phase === name); return all.length ? `${name} ${all.filter(r => r.result === 'PASS').length}/${all.length}` : ''; };
  return `${drivers.get(engine)?.label ?? `${engine} (did not start)`}: ${['open', 'write', 'read', 'refuse'].map(count).filter(Boolean).join(', ')}`;
});
const expected = engines.reduce((total) => total + (phases.has('open') ? 27 : 0) + (phases.has('write') ? WRITE_FROM.length * (1 + engines.length) : 0) + (phases.has('refuse') ? Object.keys(EDITS).length : 0), 0);
const ran = results.filter(r => r.phase !== 'start').length;
if (ran !== expected) failed = true;
const seconds = Math.round((Date.now() - started) / 1000);
for (const line of summary) console.log(process.env.GITHUB_ACTIONS ? `::notice title=signed careers::${line}` : line);
const verdict = `${failed ? 'FAIL' : 'PASS'}: ${results.filter(r => r.result === 'PASS' && r.phase !== 'start').length}/${expected} checks in ${seconds} s`;
console.log(process.env.GITHUB_ACTIONS ? `::${failed ? 'error' : 'notice'} title=signed careers::${verdict}` : verdict);
if (out) writeFileSync(join(out, 'report.json'), JSON.stringify({
  verdict, seconds, dist, candidateSha: process.env.CANDIDATE_SHA, indexSha256: createHash('sha256').update(readFileSync(join(dist, 'index.html'))).digest('hex'),
  written: written.map(made => ({ writer: made.writer, from: made.name, sets: read(made.row).sets, matchId: read(made.row).matchId })),
  engines: summary, node: process.version, results,
}, null, 1));
process.exitCode = failed ? 1 : 0;
