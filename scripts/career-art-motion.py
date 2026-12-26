"""Court frames of Career World players, from the delivered strips (cells of 320 x 400) to the size the court draws them at.

    python3 scripts/career-art-motion.py FOLDER_WITH_STRIPS

Writes public/assets/career-art/motion/*.webp (cells of 160 x 200) without crumbs under the feet, and prints the box of every figure
and the middle of its feet for src/experimental/integratedMatch/motionArt.ts.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image



def figure(solid):
    """The largest connected patch: the player without crumbs of the neighbouring cells."""
    left, best = solid.copy(), []
    height, width = solid.shape
    for start in zip(*np.nonzero(solid)):
        if not left[start]:
            continue
        left[start] = False
        patch, at = [start], 0
        while at < len(patch):
            y, x = patch[at]
            at += 1
            for v in range(max(0, y - 1), min(height, y + 2)):
                for u in range(max(0, x - 1), min(width, x + 2)):
                    if left[v, u]:
                        left[v, u] = False
                        patch.append((v, u))
        if len(patch) > len(best):
            best = patch
    keep = np.zeros_like(solid)
    keep[tuple(np.array(best).T)] = True
    return keep


OUT = Path('public/assets/career-art/motion')
OUT.mkdir(parents=True, exist_ok=True)
for source in sorted(Path(sys.argv[1]).glob('*.webp')):
    strip = np.array(Image.open(source).convert('RGBA'))
    for left in range(0, strip.shape[1], 320):
        cell = strip[:, left:left + 320]
        cell[~figure(cell[..., 3] > 40)] = 0
    small = Image.fromarray(strip).resize((strip.shape[1] // 2, 200), Image.LANCZOS)
    small.save(OUT / source.name, quality=90, method=6)
    seen = np.array(small.getchannel('A')) > 40
    for x in range(0, small.width, 160):
        ys, xs = np.nonzero(seen[:, x:x + 160])
        feet = xs[ys >= ys.max() - 0.12 * (ys.max() - ys.min())]
        print(source.stem, x // 160, 'box', [int(v) for v in (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)], 'feet', round(float(feet.mean()), 1))
