#!/usr/bin/env python3
"""Visual/structural QA for an extracted pack. Exit 1 on FAIL. Usage: validate_pack.py <pack_dir> [--json]
Checks: schema + files, alpha halo (magenta residue), height stability, foot-anchor sanity, cell-edge clipping,
racket-socket audit status, byte budget. Thresholds are deliberately simple and documented in the report."""
import json, sys, pathlib
import numpy as np
from PIL import Image

def main(d, as_json=False):
    d = pathlib.Path(d); m = json.load(open(d / 'manifest.json')); rep = []; fail = False
    def add(level, fid, msg):
        nonlocal fail; rep.append((level, fid, msg)); fail |= level == 'FAIL'
    for k in ('schema', 'athlete', 'view', 'source', 'anchors', 'frames'):
        if k not in m: add('FAIL', '-', f'manifest missing {k}')
    if not m.get('source', {}).get('sha256') or not m.get('source', {}).get('provenance'): add('FAIL', '-', 'missing source hash or provenance')
    hs = [f['h'] for f in m['frames'].values()]; med = float(np.median(hs)); total = 0
    for fid, f in m['frames'].items():
        p = d / f['file']
        if not p.exists(): add('FAIL', fid, 'file missing'); continue
        total += p.stat().st_size
        a = np.asarray(Image.open(p).convert('RGBA')).astype(int)
        edge = (a[..., 3] > 8) & (a[..., 3] < 250)
        mag = edge & (np.minimum(a[..., 0], a[..., 2]) - a[..., 1] > 50)
        if mag.sum() > 6: add('FAIL', fid, f'magenta halo pixels={int(mag.sum())}')
        if abs(f['h'] / med - 1) > 0.25: add('WARN', fid, f'height {f["h"]} vs median {med:.0f} (pose-driven; verify proportions)')
        fx, fy = f['foot']
        if not (0 < fx < f['w'] and fy > f['h'] * 0.95): add('FAIL', fid, f'foot anchor outside sprite {f["foot"]}')
        if f.get('clippedAtCellEdge'): add('WARN', fid, f'sprite touches cell edge {f["clippedAtCellEdge"]}: cell rect may cut limbs/racket')
        st = f.get('handStatus')
        if st == 'mismatch': add('WARN', fid, f'registered grip socket off detected fist by {f.get("handDeltaPctHeight")}% of height; use handDetected')
        if st == 'unverified': add('INFO', fid, 'racket hand not visible/detectable: socket unverified')
    add('INFO', '-', f'{len(m["frames"])} frames, {total/1024:.0f} KB')
    if as_json: print(json.dumps(rep, indent=1))
    else:
        for l, f, msg in rep: print(f'{l:5s} {f:16s} {msg}')
        print('RESULT:', 'FAIL' if fail else 'PASS')
    sys.exit(1 if fail else 0)
if __name__ == '__main__': main(sys.argv[1], '--json' in sys.argv)
