#!/usr/bin/env python3
"""Pack sprites dumped by dump-sprites.mjs into texture atlases + one manifest, and compare encodings.
Usage: pack_atlas.py <dump_dir> <out_dir> [--max 2048] [--court path.jpg]
Pillow + numpy only (same deps as PR80 tools/art-pipeline). Default-kit sprites go in 'core' atlas (first match),
all other kit variants in 'kits' atlas (lazy). Writes PNG + lossless WebP for each, and a quality report."""
import json, sys, pathlib, io, hashlib
import numpy as np
from PIL import Image

def shelf_pack(items, maxw):
    items = sorted(items, key=lambda t: -t[2])  # (id, w, h)
    x = y = shelf_h = 0; pos = {}; W = 0
    for sid, w, h in items:
        if x + w > maxw:
            y += shelf_h; x = 0; shelf_h = 0
        pos[sid] = (x, y); x += w + 1; shelf_h = max(shelf_h, h + 1); W = max(W, x)
    return pos, W, y + shelf_h

def enc(img, fmt, **kw):
    b = io.BytesIO(); img.save(b, fmt, **kw); return b.getvalue()

def psnr(a, b):
    a = np.asarray(a.convert('RGBA')).astype(float); b = np.asarray(b.convert('RGBA')).astype(float)
    pa = a[..., :3] * a[..., 3:4] / 255; pb = b[..., :3] * b[..., 3:4] / 255  # compare as composited on black
    mse = ((pa - pb) ** 2).mean() + ((a[..., 3] - b[..., 3]) ** 2).mean() / 3
    return 99.0 if mse == 0 else round(10 * np.log10(255 ** 2 / mse), 2)

def main(dump, out, maxw=2048, court=None, scale=1.0, split_kits=False):
    dump = pathlib.Path(dump); out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    d = json.load(open(dump / 'dump.json')); default = set(d['defaultIds'])
    imgs = {s['id']: Image.open(dump / 'sprites' / (s['id'] + '.png')).convert('RGBA') for s in d['sprites']}
    if scale != 1.0:  # premultiplied resample so transparent edges do not bleed dark fringes
        imgs = {k: v.convert('RGBa').resize((max(1, round(v.size[0] * scale)), max(1, round(v.size[1] * scale))), Image.LANCZOS).convert('RGBA') for k, v in imgs.items()}
    meta = {s['id']: s['meta'] for s in d['sprites']}
    report = {'sprites': len(imgs), 'core_sprites': len(default), 'atlases': {}}
    frames = {}
    groups = [('core', [i for i in imgs if i in default])]
    if split_kits:  # one small atlas per Alex jersey x wristband variant, loaded only when that kit is worn
        def ids_in(o, acc):
            if isinstance(o, str) and o in imgs: acc.append(o)
            elif isinstance(o, dict): [ids_in(v, acc) for v in o.values()]
            elif isinstance(o, list): [ids_in(v, acc) for v in o]
            return acc
        for j, byw in d['layout']['alexByJersey'].items():
            for w, bank in byw.items():
                ids = [i for i in dict.fromkeys(ids_in(bank, [])) if i not in default]
                if ids: groups.append((f'kit-{j}-{w}', ids))
    else:
        groups.append(('kits', [i for i in imgs if i not in default]))
    for name, ids in groups:
        if not ids: continue
        pos, W, H = shelf_pack([(i, *imgs[i].size) for i in ids], maxw)
        atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for i in ids:
            atlas.paste(imgs[i], pos[i]); frames[i] = {'atlas': name, 'x': pos[i][0], 'y': pos[i][1], 'tw': imgs[i].size[0], 'th': imgs[i].size[1], **meta[i]}
        png = enc(atlas, 'PNG', optimize=True)
        wl = enc(atlas, 'WEBP', lossless=True, method=6, exact=False)
        wq = enc(atlas, 'WEBP', quality=90, method=6, alpha_quality=100)
        (out / f'{name}.png').write_bytes(png); (out / f'{name}.webp').write_bytes(wl); (out / f'{name}.q90.webp').write_bytes(wq)
        ok_lossless = np.array_equal(np.asarray(Image.open(io.BytesIO(wl)).convert('RGBA'))[..., 3], np.asarray(atlas)[..., 3])
        report['atlases'][name] = {'w': W, 'h': H, 'decodedMB': round(W * H * 4 / 2**20, 2), 'sprites': len(ids),
            'spritePixelsMP': round(sum(imgs[i].size[0] * imgs[i].size[1] for i in ids) / 1e6, 3),
            'pngKB': round(len(png) / 1024, 1), 'webpLosslessKB': round(len(wl) / 1024, 1), 'webpQ90KB': round(len(wq) / 1024, 1),
            'webpLosslessAlphaExact': bool(ok_lossless), 'psnrQ90': psnr(atlas, Image.open(io.BytesIO(wq)))}
    if court:
        c = Image.open(court).convert('RGB'); src = pathlib.Path(court).read_bytes(); report['court'] = {'srcKB': round(len(src) / 1024, 1), 'size': c.size}
        for q in (90, 85, 80):
            j = enc(c, 'JPEG', quality=q, optimize=True, progressive=True); w = enc(c, 'WEBP', quality=q, method=6)
            (out / f'court.q{q}.jpg').write_bytes(j); (out / f'court.q{q}.webp').write_bytes(w)
            report['court'][f'q{q}'] = {'jpgKB': round(len(j) / 1024, 1), 'jpgPSNR': psnr(c, Image.open(io.BytesIO(j))),
                                       'webpKB': round(len(w) / 1024, 1), 'webpPSNR': psnr(c, Image.open(io.BytesIO(w)))}
    manifest = {'schema': 'padel-prebaked-sprites/1', 'source': 'spriteAtlas.ts runtime extractor via dump-sprites.mjs',
                'frames': frames, 'layout': d['layout'], 'court': d['court']}
    mj = json.dumps(manifest, separators=(',', ':'))
    (out / 'manifest.json').write_text(mj)
    report['manifestKB'] = round(len(mj.encode()) / 1024, 1)
    report['sha256'] = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(out.iterdir()) if p.is_file()}
    (out / 'report.json').write_text(json.dumps(report, indent=1))
    print(json.dumps({k: v for k, v in report.items() if k != 'sha256'}, indent=1))

if __name__ == '__main__':
    a = sys.argv[1:]; kw = {}
    if '--max' in a: i = a.index('--max'); kw['maxw'] = int(a[i + 1]); del a[i:i + 2]
    if "--split-kits" in a: kw["split_kits"] = True; a.remove("--split-kits")
    if "--scale" in a: i = a.index('--scale'); kw['scale'] = float(a[i + 1]); del a[i:i + 2]
    if '--court' in a: i = a.index('--court'); kw['court'] = a[i + 1]; del a[i:i + 2]
    main(*a, **kw)
