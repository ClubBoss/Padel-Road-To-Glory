#!/usr/bin/env python3
"""Emulates how PR79's spriteAtlas.extractChromaKeyedSprite resolves a non-racket sprite's grip socket at runtime
(spriteAtlas.ts: registered handX/handY * crop size -> snapped to the nearest SKIN pixel within max(12, 0.34*cropW) px,
else nearest solid pixel). Source read-only from origin/claude/project-thread-6awhnt@69c1aed.
Usage: runtime_socket_emulation.py <pack_dir>  -> prints registered/runtime-effective/detected points per frame."""
import json, sys, pathlib, math
import numpy as np
from PIL import Image

def snap(a, hx, hy):
    h, w = a.shape[:2]; tx, ty = hx * w, hy * h; rad = max(12, round(w * 0.34))
    al = a[..., 3]; r, g, b = (a[..., i].astype(int) for i in range(3))
    best = (1e18, tx, ty); solid = (1e18, tx, ty)
    for y in range(max(0, int(ty - rad)), min(h - 1, int(ty + rad) + 1), 2):
        for x in range(max(0, int(tx - rad)), min(w - 1, int(tx + rad) + 1), 2):
            if al[y, x] < 200: continue
            n = int(x > 0 and al[y, x - 1] > 180) + int(x < w - 1 and al[y, x + 1] > 180) + int(y > 0 and al[y - 1, x] > 180) + int(y < h - 1 and al[y + 1, x] > 180)
            if n < 3: continue
            d2 = (x - tx) ** 2 + (y - ty) ** 2
            if d2 < solid[0]: solid = (d2, x, y)
            if r[y, x] > 110 and r[y, x] > g[y, x] + 8 and g[y, x] > b[y, x] + 4 and r[y, x] - b[y, x] > 18 and b[y, x] < 170 and d2 < best[0]: best = (d2, x, y)
    c = best if best[0] < 1e18 else solid
    return c[1], c[2]

def main(d):
    d = pathlib.Path(d); m = json.load(open(d / 'manifest.json')); out = {}
    for k, f in m['frames'].items():
        a = np.asarray(Image.open(d / f['file']).convert('RGBA')); h, w = a.shape[:2]
        reg = (f['hand'][0] / w, f['hand'][1] / h)
        rx, ry = snap(a, *reg)
        res = {'registered': [round(reg[0], 3), round(reg[1], 3)], 'runtimeFromRegistered': [round(rx / w, 3), round(ry / h, 3)]}
        if 'handDetected' in f:
            det = (f['handDetected'][0] / w, f['handDetected'][1] / h)
            cx, cy = snap(a, *det)
            res['detected'] = [round(det[0], 3), round(det[1], 3)]; res['runtimeFromDetected'] = [round(cx / w, 3), round(cy / h, 3)]
            res['shiftPctHeight'] = round(100 * math.hypot(cx - rx, cy - ry) / h, 1)
        out[k] = res; print(k, json.dumps(res))
    json.dump(out, open(d / 'runtime_emulation.json', 'w'), indent=1)
if __name__ == '__main__': main(sys.argv[1])
