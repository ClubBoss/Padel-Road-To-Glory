/** Read-only intake gate for the approved Jan 1 asset order. Header checks are
 * NOT a pixel decode, art approval, provenance verification or runtime wiring. */
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rarityPoolModel, rarityPoolModels } from '../../src/experimental/bplus/rarityPool';

const ROOT = 'public/assets/career-art/';
const GEAR = ROOT + 'rarity-gear/';
const HEADER = 'index,priority,sheet,cell_row_major,item_id,output,rarity,slot,role,silhouette,materials,disposition';
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
function requireThat(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

export function csvRows(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false, afterQuote = false;
  const finishField = () => { row.push(field); field = ''; afterQuote = false; };
  const finishRow = () => { finishField(); rows.push(row); row = []; };
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c === '"') {
        if (source[i + 1] === '"') { field += '"'; i++; }
        else { quoted = false; afterQuote = true; }
      } else field += c;
    } else if (c === ',') finishField();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && source[i + 1] === '\n') i++;
      finishRow();
    } else if (c === '"') {
      requireThat(!field && !afterQuote, 'Malformed CSV quote'); quoted = true;
    } else {
      requireThat(!afterQuote, 'Malformed CSV quote ending'); field += c;
    }
  }
  requireThat(!quoted, 'Unclosed CSV quote');
  if (row.length || field || afterQuote) finishRow();
  return rows;
}

type OrderEntry = { id: string; path: string; priority: 'P1' | 'P2'; sheet: string; cell: number };
type ExpectedFile = { id: string; path: string; width: number; height: number; alphaRequired: boolean };
type Model = (typeof rarityPoolModels)[number];

/** Derive the approved 87-file delta from the actual 108 models; the 21
 * primary lower-rarity forms remain eligible for legacy artwork. */
export function expectedGearOrder(): OrderEntry[] {
  requireThat(rarityPoolModels.length === 108, 'Canonical catalogue changed; review the owner-approved order');
  const seen = new Set<string>();
  const result: OrderEntry[] = [];
  for (const rarity of ['ultra', 'legendary', 'mythic', 'epic', 'rare', 'common'] as const) {
    const group = rarityPoolModels.filter(m => m.rarity === rarity);
    const upper = rarity === 'ultra' || rarity === 'legendary' || rarity === 'mythic';
    const standard = group.filter(m => m.catalogueVersion === 1);
    const third = group.filter(m => m.catalogueVersion === 2);
    requireThat(standard.length === 12 && third.length === 6, 'Unexpected catalogue role count');
    const append = (sheet: string, models: Model[]) => models.forEach((m, i) => {
      requireThat(!seen.has(m.id), 'Duplicate canonical model');
      seen.add(m.id);
      result.push({id: m.id, path: GEAR + m.rarity + '/' + m.slot + '-' + m.role + '.webp',
        priority: upper ? 'P1' : 'P2', sheet: 'gear-' + rarity + '-' + sheet, cell: i + 1});
    });
    if (upper) { append('a', standard.slice(0, 6)); append('b', standard.slice(6)); }
    else append('variants', standard.filter((m, i) => m.slot !== 'racket' && i > 0 && standard[i - 1].slot === m.slot));
    append('third', third);
  }
  requireThat(result.length === 87 && result.filter(r => r.priority === 'P1').length === 54, 'Unexpected approved delta');
  return result;
}

export function validateManifest(source: string): OrderEntry[] {
  const rows = csvRows(source.replace(/^\uFEFF/, ''));
  const header = rows.shift()?.join(',');
  const indexed = header === HEADER;
  // The original approved CSV has 11 columns. Library's rendered table
  // supplies an additional index column; both retain strict canonical fields.
  requireThat(indexed || header === HEADER.slice('index,'.length), 'Unexpected manifest header');
  const manifestRows = indexed ? rows : rows.map((row, i) => [String(i), ...row]);
  const canonical = expectedGearOrder();
  const expected = new Map(canonical.map(r => [r.id, r]));
  const indexes = new Set<number>(), cells = new Set<string>(), seen = new Set<string>();
  const result = manifestRows.map((row, i) => {
    requireThat(row.length === 12, 'Unexpected CSV column count at row ' + (i + 2));
    const [index, priority, sheet, cell, id, output, rarity, slot, role] = row;
    const m = rarityPoolModel(id), entry = expected.get(id);
    requireThat(m && entry, 'Unknown or unordered model ID: ' + id);
    requireThat(!seen.has(id), 'Duplicate model ID: ' + id); seen.add(id);
    requireThat(/^(0|[1-9]\d*)$/.test(index) && Number(index) < 87 && !indexes.has(Number(index)), 'Duplicate or invalid row index');
    indexes.add(Number(index));
    requireThat(output === entry.path && rarity === m.rarity && slot === m.slot && role === m.role, 'Noncanonical path or model columns: ' + id);
    requireThat(priority === entry.priority && sheet === entry.sheet && cell === String(entry.cell), 'Wrong sheet, cell or priority: ' + id);
    const key = sheet + '/' + cell;
    requireThat(!cells.has(key), 'Duplicate sheet cell: ' + key); cells.add(key);
    return entry;
  });
  requireThat(result.length === canonical.length, 'Manifest must contain all 87 approved additions');
  return result;
}

type WebpHeader = { width: number; height: number; alphaMetadata: boolean; codec: 'VP8' | 'VP8L' };
/** RIFF/container and still-image header only. Does not decode pixels. */
export function webpHeader(b: Buffer): WebpHeader {
  requireThat(b.length >= 20 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP', 'Not a RIFF WebP');
  requireThat(b.readUInt32LE(4) + 8 === b.length, 'Invalid RIFF size');
  let ext: {width: number; height: number; alpha: boolean} | undefined;
  let image: WebpHeader | undefined, alphaChunk = false;
  for (let at = 12; at < b.length;) {
    requireThat(at + 8 <= b.length, 'Truncated chunk header');
    const name = b.toString('ascii', at, at + 4), size = b.readUInt32LE(at + 4), begin = at + 8, end = begin + size;
    requireThat(end + (size % 2) <= b.length, 'Truncated WebP chunk');
    if (name === 'VP8X') {
      requireThat(at === 12 && size === 10, 'Invalid extended header');
      const flags = b[begin];
      requireThat(!(flags & 0xc3) && !b[begin + 1] && !b[begin + 2] && !b[begin + 3], 'Not a supported still WebP');
      ext = {width: b.readUIntLE(begin + 4, 3) + 1, height: b.readUIntLE(begin + 7, 3) + 1, alpha: Boolean(flags & 0x10)};
    } else if (name === 'ANIM' || name === 'ANMF') throw new Error('Animated WebP is not a sheet');
    else if (name === 'ALPH') {
      requireThat(ext && !image && !alphaChunk && size > 0, 'Invalid alpha chunk'); alphaChunk = true;
    } else if (name === 'VP8L') {
      requireThat(!image && size > 5 && b[begin] === 0x2f && !alphaChunk, 'Invalid lossless image header');
      const bits = b.readUInt32LE(begin + 1);
      requireThat((bits >>> 29) === 0, 'Unsupported lossless version');
      image = {width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1, alphaMetadata: Boolean(bits & 0x10000000), codec: 'VP8L'};
    } else if (name === 'VP8 ') {
      requireThat(!image && size > 10 && !(b[begin] & 1) && b[begin + 3] === 0x9d && b[begin + 4] === 1 && b[begin + 5] === 0x2a, 'Invalid lossy image header');
      image = {width: b.readUInt16LE(begin + 6) & 0x3fff, height: b.readUInt16LE(begin + 8) & 0x3fff, alphaMetadata: alphaChunk, codec: 'VP8'};
    }
    at = end + (size % 2);
  }
  requireThat(image && image.width > 0 && image.height > 0, 'Missing image payload');
  if (ext) requireThat(ext.width === image.width && ext.height === image.height && ext.alpha === image.alphaMetadata, 'Extended image header disagrees with payload');
  return image;
}

/** Reject every symlink inside the supplied checkout and never follow an
 * untrusted path. Missing files are normal during a staged art wave. */
function checkedPath(root: string, relative: string) {
  requireThat(!relative.includes('\\') && !relative.split('/').some(s => !s || s === '.' || s === '..'), 'Unsafe relative path');
  let at = root;
  const parts = relative.split('/');
  for (let i = 0; i < parts.length; i++) {
    at = join(at, parts[i]);
    let st;
    try { st = lstatSync(at); } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw e;
    }
    requireThat(!st.isSymbolicLink(), 'Symbolic link refused: ' + parts.slice(0, i + 1).join('/'));
    if (i < parts.length - 1) requireThat(st.isDirectory(), 'Non-directory parent');
  }
  return at;
}

type FileResult = ExpectedFile & { status: 'absent' | 'present' | 'invalid'; sha256?: string; bytes?: number; header?: WebpHeader; error?: string };
export function inspectDelivery(root: string, manifest: Buffer) {
  root = resolve(root);
  requireThat(lstatSync(root).isDirectory(), 'Checkout root must be a real directory');
  const gear = validateManifest(manifest.toString('utf8'));
  const files: ExpectedFile[] = [
    ...gear.map(e => ({id: e.id, path: e.path, width: 256, height: 256, alphaRequired: true})),
    ...['throws', 'overheads'].flatMap(drill => [
      {id: 'home:' + drill, path: ROOT + 'home/' + drill + '.webp', width: 1280, height: 320, alphaRequired: true},
      {id: 'home:' + drill + ':parts', path: ROOT + 'home/' + drill + '-parts.webp', width: 1280, height: 320, alphaRequired: false},
    ]),
  ];
  const results: FileResult[] = files.map(f => {
    const result: FileResult = {...f, status: 'absent'};
    try {
      const at = checkedPath(root, f.path);
      if (!at) return result;
      requireThat(lstatSync(at).isFile(), 'Expected a regular file');
      const data = readFileSync(at);
      result.sha256 = sha(data); result.bytes = data.length;
      result.header = webpHeader(data);
      requireThat(result.header.width === f.width && result.header.height === f.height, 'Wrong dimensions');
      requireThat(!f.alphaRequired || result.header.alphaMetadata, 'Missing alpha metadata');
      result.status = 'present';
    } catch (e) { result.status = 'invalid'; result.error = String(e instanceof Error ? e.message : e); }
    return result;
  });
  const byHash = new Map<string, FileResult[]>();
  for (const r of results) if (r.sha256) {
    const same = byHash.get(r.sha256) ?? []; same.push(r); byHash.set(r.sha256, same);
  }
  for (const same of byHash.values()) if (same.length > 1) for (const r of same) {
    r.status = 'invalid'; r.error = [r.error, 'Duplicate bytes: ' + same.filter(other => other !== r).map(other => other.path).join(', ')].filter(Boolean).join('; ');
  }
  // Detect unknown files (including alternative extensions) in the new namespace, without reading them.
  const unexpected: string[] = [];
  const expected = new Set(gear.map(e => e.path));
  const allowedDirs = new Set(gear.map(e => e.path.slice(0, e.path.lastIndexOf('/'))));
  function directory(relative: string, isRoot = false) {
    const at = checkedPath(root, relative);
    if (!at) return;
    requireThat(lstatSync(at).isDirectory(), 'Expected asset directory');
    for (const entry of readdirSync(at, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = relative + '/' + entry.name;
      if (isRoot && entry.isDirectory() && allowedDirs.has(p)) directory(p);
      else if (!expected.has(p) || !entry.isFile()) unexpected.push(p);
    }
  }
  let namespaceError: string | undefined;
  try { directory(GEAR.slice(0, -1), true); }
  catch (e) { namespaceError = String(e instanceof Error ? e.message : e); }
  const counts = {present: 0, absent: 0, invalid: 0};
  for (const r of results) counts[r.status]++;
  return {manifestSHA256: sha(manifest), catalogue: rarityPoolModels.length, plannedGear: gear.length,
    expectedFiles: files.length, counts, unexpected, namespaceError, files: results,
    limits: 'Present means matching file/header and unique bytes, not decoded pixels, provenance, art approval, registered mask alignment or in-game readiness.'};
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [, , root, file] = process.argv;
    requireThat(root && file && process.argv.length === 4, 'Usage: npx tsx scripts/qa/art-intake.ts <checkout> <approved-manifest.csv>');
    const report = inspectDelivery(root, readFileSync(file));
    console.log(JSON.stringify(report, null, 2));
    // Absence is normal for a partial delivery; malformed/unexpected files fail.
    if (report.counts.invalid || report.unexpected.length || report.namespaceError) process.exitCode = 1;
  } catch (e) { console.error(String(e instanceof Error ? e.message : e)); process.exitCode = 1; }
}
