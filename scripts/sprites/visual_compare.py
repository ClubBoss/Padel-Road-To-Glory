#!/usr/bin/env python3
"""Compare runtime-extracted sprites (dump) with prebaked atlas frames at actual on-screen scale.
Usage: visual_compare.py <dump_dir> <pack_dir> <atlas_ext e.g. .q90.webp> <out_dir> [--ratio 0.43]
ratio = largest measured device-px / source-px draw ratio (draw-scale.mjs). Both images are resampled to that size
(premultiplied, like a browser) and compared; writes a contact sheet of the worst frames for eyes-on review."""
import json, sys, pathlib
import numpy as np
from PIL import Image

def at_scale(img, w, h):
    return img.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')

def comp(img, bg=(40, 90, 140)):
    base = Image.new('RGBA', img.size, bg + (255,)); base.alpha_composite(img); return base.convert('RGB')

def psnr(a, b):
    mse = ((np.asarray(a).astype(float) - np.asarray(b).astype(float)) ** 2).mean()
    return 99.0 if mse == 0 else 10 * np.log10(255 ** 2 / mse)

def main(dump, pack, ext, out, ratio=0.43):
    dump, pack, out = pathlib.Path(dump), pathlib.Path(pack), pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    man = json.load(open(pack / 'manifest.json')); atl = {}
    rows = []
    for sid, f in man['frames'].items():
        if f['atlas'] not in atl: atl[f['atlas']] = Image.open(pack / (f['atlas'] + ext)).convert('RGBA')
        tex = atl[f['atlas']].crop((f['x'], f['y'], f['x'] + f['tw'], f['y'] + f['th']))
        src = Image.open(dump / 'sprites' / (sid + '.png')).convert('RGBA')
        w, h = max(1, round(src.size[0] * ratio)), max(1, round(src.size[1] * ratio))
        a, b = comp(at_scale(src, w, h)), comp(at_scale(tex, w, h))
        rows.append((psnr(a, b), sid, a, b))
    rows.sort(key=lambda r: r[0])
    ps = np.array([r[0] for r in rows])
    rep = {'ratio': ratio, 'frames': len(rows), 'psnr_min': round(float(ps.min()), 2), 'psnr_p05': round(float(np.percentile(ps, 5)), 2),
           'psnr_median': round(float(np.median(ps)), 2), 'worst': [(r[1], round(r[0], 2)) for r in rows[:6]]}
    worst = rows[:6]; W = sum(r[2].size[0] for r in worst) + 10 * len(worst); H = max(r[2].size[1] for r in worst) * 2 + 10
    sheet = Image.new('RGB', (W, H), (255, 255, 255)); x = 0
    for _, _, a, b in worst:
        sheet.paste(a, (x, 0)); sheet.paste(b, (x, a.size[1] + 10)); x += a.size[0] + 10
    sheet = sheet.resize((sheet.size[0] * 2, sheet.size[1] * 2), Image.NEAREST)  # 2x zoom for review
    sheet.save(out / f'worst-frames-top-runtime-bottom-prebaked{ext.replace(".", "-")}.png')
    (out / f'visual{ext.replace(".", "-")}.json').write_text(json.dumps(rep, indent=1)); print(json.dumps(rep))

if __name__ == '__main__':
    a = sys.argv[1:]; kw = {}
    if '--ratio' in a: i = a.index('--ratio'); kw['ratio'] = float(a[i + 1]); del a[i:i + 2]
    main(*a, **kw)
