#!/usr/bin/env python3
"""Extract registered transparent frames from a magenta-keyed sheet.
Usage: extract_sheet.py <cells.json> <outdir>
cells.json = {"sheet": path, "source_sha256": ..., "cells": {id: {rx,ry,rw,rh,handX,handY,racketAngle,...}}}
Cell rects are normalised to the sheet (same convention as spriteAtlas.ts) so existing registrations are reused."""
import json, sys, pathlib
from PIL import Image
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from artlib import key_magenta, tight, foot_anchor, sha256

def main(spec_path, outdir, runtime_h=None):
    spec = json.load(open(spec_path)); out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(spec['sheet']); W, H = sheet.size
    keyed = key_magenta(sheet)
    frames = {}
    for fid, c in spec['cells'].items():
        box = (int(c['rx'] * W), int(c['ry'] * H), int((c['rx'] + c['rw']) * W), int((c['ry'] + c['rh']) * H))
        cell = keyed.crop(box)
        bb = tight(cell)
        if not bb: raise SystemExit(f'{fid}: empty')
        spr = cell.crop(bb)
        w, h = spr.size
        fx, fy = foot_anchor(spr)
        if runtime_h:  # runtime variant: uniform scale from SHEET height so frames keep relative proportions
            k = runtime_h / spec.get('referenceHeightPx', 390.0)
            spr = spr.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
            c = dict(c, handX=c['handX'], handY=c['handY']); fx, fy = fx * k, fy * k; w, h = spr.size
        al = np.asarray(spr)[..., 3] > 24
        clipped = [e for e, v in (('left', al[:, 0].any()), ('right', al[:, -1].any()), ('top', al[0, :].any())) if v and bb_touches(bb, cell.size, e)]
        p = out / f'{fid}.png'; spr.save(p, optimize=True)
        frames[fid] = {'file': p.name, 'w': w, 'h': h, 'foot': [round(fx, 1), round(fy, 1)],
                       'hand': [round(c['handX'] * w, 1), round(c['handY'] * h, 1)],
                       'racketAngleRad': c['racketAngle'], 'racketBehind': bool(c.get('racketBehind', False)),
                       'clippedAtCellEdge': clipped}
    man = {'schema': 'padel-art-pack/1', 'athlete': spec['athlete'], 'view': spec['view'],
           'source': {'file': spec['sheet'].split('/')[-1], 'sha256': sha256(spec['sheet']), 'provenance': spec['provenance']},
           'anchors': {'foot': 'px from sprite top-left, bottom-centre sneaker contact', 'hand': 'right-hand racket grip socket, px from sprite top-left', 'racketAngleRad': '0 = upright (tip up), + = clockwise on screen'},
           'frames': frames}
    json.dump(man, open(out / 'manifest.json', 'w'), indent=1)
    print(f'{spec["athlete"]}: {len(frames)} frames -> {out}')

def bb_touches(bb, size, edge):  # a sprite touching the crop edge of the CELL means the cell rect may have cut it
    x0, y0, x1, y1 = bb; W, H = size
    return {'left': x0 <= 1, 'right': x1 >= W - 1, 'top': y0 <= 1}[edge]

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else None)
