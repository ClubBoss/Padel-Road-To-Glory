#!/usr/bin/env python3
"""Audit / re-register right-hand racket sockets. Detects the navy wristband blob on the racket arm,
projects ~0.6 wristband-length beyond it (the fist), and compares with the atlas-registered socket.
Usage: register_hand.py <pack_dir>   (writes `handDetected`, `handDeltaPx`, `handStatus` into manifest.json)"""
import json, sys, pathlib, math
import numpy as np
from PIL import Image
from collections import deque

def blobs(mask):
    H, W = mask.shape; seen = np.zeros_like(mask, bool); out = []
    for y0, x0 in zip(*np.where(mask)):
        if seen[y0, x0]: continue
        q = deque([(y0, x0)]); seen[y0, x0] = True; pts = []
        while q:
            y, x = q.popleft(); pts.append((x, y))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True; q.append((yy, xx))
        out.append(np.array(pts))
    return out

def detect(img):
    a = np.asarray(img).astype(int); al = a[..., 3] > 200
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    navy = al & (b > r + 12) & (r + g + b < 230) & (b < 120)
    h = img.height; cands = []
    for p in blobs(navy):
        n = len(p)
        if not (h * 0.05 < n < h * h * 0.02): continue          # wristband-sized (shorts/outline are larger or thinner)
        w = p[:, 0].max() - p[:, 0].min() + 1; hh = p[:, 1].max() - p[:, 1].min() + 1
        if max(w, hh) > h * 0.16 or max(w, hh) < h * 0.025: continue
        if p[:, 1].mean() > h * 0.72: continue                  # sneakers
        cands.append((p[:, 0].mean(), p[:, 1].mean(), n, w, hh))
    return cands, al

def main(d):
    d = pathlib.Path(d); m = json.load(open(d / 'manifest.json'))
    for fid, f in m['frames'].items():
        for k in ('handDetected','handDeltaPx','handDeltaPctHeight','handStatus'): f.pop(k, None)
        img = Image.open(d / f['file']).convert('RGBA'); cands, al = detect(img)
        ys, xs = np.where(al); torso = (xs.mean(), ys.mean() * 0.8 + ys.min() * 0.2)
        # racket arm = wristband farthest from torso centre on the right half (rear view, right-handed)
        right = [c for c in cands if c[0] >= torso[0] - 5 and math.hypot(c[0] - torso[0], c[1] - torso[1]) > img.height * 0.16]  # hidden hand (behind torso) stays unverified
        if not right:
            f.update(handStatus='unverified'); continue
        wx, wy = max(right, key=lambda c: math.hypot(c[0] - torso[0], c[1] - torso[1]))[:2]
        dx, dy = wx - torso[0], wy - torso[1]; L = math.hypot(dx, dy) or 1
        fist = (wx + dx / L * img.height * 0.045, wy + dy / L * img.height * 0.045)
        fx_, fy_ = int(round(fist[0])), int(round(fist[1]))
        patch = np.asarray(img)[max(0, fy_ - 3):fy_ + 4, max(0, fx_ - 3):fx_ + 4, 3]
        if patch.size == 0 or patch.max() < 200:   # projected fist lands in empty air: the detection is spurious (hand hidden)
            f['handStatus'] = 'unverified'; continue
        f['handDetected'] = [round(fist[0], 1), round(fist[1], 1)]
        delta = math.hypot(fist[0] - f['hand'][0], fist[1] - f['hand'][1])
        f['handDeltaPx'] = round(delta, 1); f['handDeltaPctHeight'] = round(100 * delta / img.height, 1)
        f['handStatus'] = 'ok' if delta < img.height * 0.05 else 'mismatch'
    json.dump(m, open(d / 'manifest.json', 'w'), indent=1)
    for k, f in m['frames'].items(): print(f"{k:16s} {f['handStatus']:10s} Δ={f.get('handDeltaPctHeight','-')}% of height")

if __name__ == '__main__': main(sys.argv[1])
