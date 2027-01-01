import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { csvRows, expectedGearOrder, inspectDelivery, validateManifest, webpHeader } from './art-intake';

const header = 'index,priority,sheet,cell_row_major,item_id,output,rarity,slot,role,silhouette,materials,disposition';
const order = expectedGearOrder();
const manifest = () => [header, ...order.map((e, i) => {
  const [, slot, rarity, role] = e.id.split(':');
  return [i, e.priority, e.sheet, e.cell, e.id, e.path, rarity, slot, role, '"original, role-specific"', 'material', 'NEW'].join(',');
})].join('\r\n') + '\r\n';

function chunk(name: string, data: Buffer) {
  const head = Buffer.alloc(8); head.write(name, 0); head.writeUInt32LE(data.length, 4);
  return Buffer.concat([head, data, Buffer.alloc(data.length % 2)]);
}
function riff(...chunks: Buffer[]) {
  const payload = Buffer.concat(chunks), head = Buffer.alloc(12);
  head.write('RIFF'); head.writeUInt32LE(payload.length + 4, 4); head.write('WEBP', 8);
  return Buffer.concat([head, payload]);
}
/** Deliberately only header bytes; never represents decodable or accepted art. */
function lossless(width = 256, height = 256, alpha = true, marker = 1) {
  const b = Buffer.alloc(6); b[0] = 0x2f;
  b.writeUInt32LE(((width - 1) | ((height - 1) << 14) | (alpha ? 1 << 28 : 0)) >>> 0, 1); b[5] = marker;
  return riff(chunk('VP8L', b));
}
function lossy(width: number, height: number, alpha: boolean) {
  const b = Buffer.alloc(11); b[3] = 0x9d; b[4] = 1; b[5] = 0x2a;
  b.writeUInt16LE(width, 6); b.writeUInt16LE(height, 8);
  if (!alpha) return riff(chunk('VP8 ', b));
  const ext = Buffer.alloc(10); ext[0] = 0x10;
  ext.writeUIntLE(width - 1, 4, 3); ext.writeUIntLE(height - 1, 7, 3);
  return riff(chunk('VP8X', ext), chunk('ALPH', Buffer.from([0, 1])), chunk('VP8 ', b));
}
const roots: string[] = [];
function root() { const r = mkdtempSync(join(tmpdir(), 'padel-art-intake-')); roots.push(r); return r; }
function put(r: string, p: string, b: Buffer) { const file = join(r, p); mkdirSync(dirname(file), {recursive: true}); writeFileSync(file, b); }
afterEach(() => { for (const r of roots.splice(0)) rmSync(r, {recursive: true, force: true}); });

describe('approved model/path intake', () => {
  it('has exactly 87 additions, 54 upper items, and the approved model/sheet paths', () => {
    expect(order).toHaveLength(87);
    expect(order.filter(e => e.priority === 'P1')).toHaveLength(54);
    expect(order.find(e => e.id === 'r:racket:ultra:drive')).toEqual({
      id:'r:racket:ultra:drive', path:'public/assets/career-art/rarity-gear/ultra/racket-drive.webp', priority:'P1', sheet:'gear-ultra-a', cell:1,
    });
    expect(order.find(e => e.id === 'r:shoes:epic:stability')?.sheet).toBe('gear-epic-variants');
    expect(order.find(e => e.id === 'r:racket:common:drive')).toBeUndefined();
    expect(validateManifest(manifest())).toHaveLength(87);
  });
  it('accepts the actual eleven-column CSV without relaxing canonical checks', () => {
    const raw = manifest().replace(/^index,/, '').replace(/^\d+,/gm, '');
    expect(validateManifest(raw)).toEqual(validateManifest(manifest()));
    expect(() => validateManifest(raw.replace(order[1].id, order[0].id))).toThrow(/Duplicate model/);
    expect(() => validateManifest(raw.replace(order[0].path, '../art.webp'))).toThrow(/Noncanonical/);
    expect(() => validateManifest(raw.replace('P1,gear-ultra-a,1,', 'P1,gear-ultra-a,2,'))).toThrow(/Wrong sheet/);
    expect(() => validateManifest(raw.replace('P1,gear-ultra-a,1,', '0,P1,gear-ultra-a,1,'))).toThrow(/column count/);
    expect(() => validateManifest(raw.replace(/^priority,/, 'wrong,'))).toThrow(/header/);
  });
  it('handles the quoted CSV fields and refuses malformed CSV', () => {
    expect(csvRows('a,"b,c","d""e"\r\nx,y,z')).toEqual([['a','b,c','d"e'],['x','y','z']]);
    expect(() => csvRows('a,"b')).toThrow(/Unclosed/);
    expect(() => csvRows('a,"b"x')).toThrow(/Malformed/);
  });
  it('rejects altered, omitted, unknown, duplicate and traversing manifest entries', () => {
    const m = manifest(), first = order[0], second = order[1];
    expect(() => validateManifest(m.replace(first.path, '../art.webp'))).toThrow(/Noncanonical/);
    expect(() => validateManifest(m.replace(first.id, 'r:racket:ultra:unknown'))).toThrow(/Unknown/);
    expect(() => validateManifest(m.replace(second.id, first.id))).toThrow(/Duplicate model/);
    expect(() => validateManifest(m.replace('gear-ultra-a,1,', 'gear-ultra-a,2,'))).toThrow(/Wrong sheet/);
    expect(() => validateManifest(m.split('\r\n').slice(0, -2).join('\r\n'))).toThrow(/87/);
  });
  it('accepts header shapes without claiming pixel decoding and rejects malformed containers', () => {
    expect(webpHeader(lossless())).toEqual({width:256,height:256,alphaMetadata:true,codec:'VP8L'});
    expect(webpHeader(lossy(1280,320,true))).toEqual({width:1280,height:320,alphaMetadata:true,codec:'VP8'});
    expect(webpHeader(lossy(256,256,false)).alphaMetadata).toBe(false);
    expect(() => webpHeader(lossless().subarray(0, -1))).toThrow(/RIFF/);
    expect(() => webpHeader(riff(chunk('VP8X', Buffer.alloc(10))))).toThrow(/Missing image/);
    expect(() => webpHeader(riff(chunk('ANIM', Buffer.alloc(6))))).toThrow(/Animated/);
  });
  it('separates absent, present and invalid files without touching data', () => {
    const r = root(), m = Buffer.from(manifest());
    expect(inspectDelivery(r,m).counts).toEqual({present:0,absent:91,invalid:0});
    put(r, order[0].path, lossless());
    put(r, order[1].path, lossless(128,256,true,2));
    put(r, order[2].path, lossless(256,256,false,3));
    put(r, 'public/assets/career-art/home/throws.webp', lossless(1280,320,true,4));
    put(r, 'public/assets/career-art/home/throws-parts.webp', lossless(1280,320,false,5));
    const out = inspectDelivery(r,m);
    expect(out.counts).toEqual({present:3,absent:86,invalid:2});
    expect(out.files.find(f => f.path === order[0].path)?.sha256).toHaveLength(64);
    expect(out.files.find(f => f.path === order[1].path)?.error).toBe('Wrong dimensions');
    expect(out.files.find(f => f.path === order[2].path)?.error).toBe('Missing alpha metadata');
    expect(inspectDelivery(r,m)).toEqual(out);
  });
  it('refuses duplicate exact bytes, unknown files and symlinked files or parents', () => {
    const r = root(), m = Buffer.from(manifest()), outside = root(), a = order[0], b = order[1], c = order[2];
    put(r, a.path, lossless()); put(r,b.path,lossless());
    put(outside, 'other.webp', lossless(256,256,true,2));
    symlinkSync(join(outside,'other.webp'), join(r,c.path));
    put(r,'public/assets/career-art/rarity-gear/ultra/unknown.png',Buffer.from('x'));
    const report = inspectDelivery(r,m);
    expect(report.files.find(f => f.path === a.path)?.error).toMatch(/Duplicate bytes/);
    expect(report.files.find(f => f.path === b.path)?.status).toBe('invalid');
    expect(report.files.find(f => f.path === c.path)?.error).toMatch(/Symbolic link/);
    expect(report.unexpected).toContain('public/assets/career-art/rarity-gear/ultra/unknown.png');
    const parent = root(); mkdirSync(join(parent,'public/assets/career-art'),{recursive:true});
    symlinkSync(outside,join(parent,'public/assets/career-art/rarity-gear'),'dir');
    const blocked = inspectDelivery(parent,m);
    expect(blocked.counts.invalid).toBe(87);
    expect(blocked.namespaceError).toMatch(/Symbolic link/);
  });
});
