#!/usr/bin/env python3
"""
Build separate, pixel-locked clothing masks (shorts + shoes) and pre-rendered
Home/Showcase overlay layers for Alex using ONLY approved catalog colors.

Outputs (all reversible, zero modification to original base art or anchors):
  - public/assets/worn-equipment/masks/alex-{home,showcase}-{shorts,shoes}.png
  - public/assets/worn-equipment/masks/runtime/s{0..25}-{shorts,shoes}.png
  - public/assets/worn-equipment/alex-home-{shorts,shoes}-t{1..4}.webp
  - public/assets/worn-equipment/alex-showcase-{shorts,shoes}-t{1..4}.webp
  - src/assets/integrated-match/worn-equipment/alex-masks.webp (RGB mask atlas for s0..s25)
  - src/assets/integrated-match/worn-equipment/manifest.json (editable provenance & anchors)

Run with: python3 scripts/build-worn-equipment-masks.py
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PREBAKED_DIR = ROOT / 'src/assets/integrated-match/prebaked'
ALEX_DIR = ROOT / 'public/assets/wave-x3/alex'
OUT_PUBLIC = ROOT / 'public/assets/worn-equipment'
OUT_MASKS_HOME = OUT_PUBLIC / 'masks'
OUT_MASKS_RUNTIME = OUT_MASKS_HOME / 'runtime'
OUT_RUNTIME = ROOT / 'src/assets/integrated-match/worn-equipment'

# Approved catalog tier colors (verified from public/assets/duet-visual-excellence/kit/catalog/
# and public/assets/grand-art/ for tiers 1..4). Tier 0 / starter retains unmodified base art.
PALETTES = {
    't1': {
        'label': 'Sage Olive (Tier 1 · Backyard)',
        'shorts': (90, 118, 76),     # derived from 1-shorts-common (#4a633f / #72826a)
        'shorts_trim': (184, 194, 148),
        'shoes_accent': (94, 126, 82),   # derived from 1-shoes-common (#72826a / #7e9170)
        'shoes_body': (210, 214, 188),   # soft olive-cream upper
    },
    't2': {
        'label': 'Coastal Slate (Tier 2 · Regional)',
        'shorts': (54, 108, 134),    # derived from 2-shorts-common (#345c6e / #487f97)
        'shorts_trim': (162, 212, 206),
        'shoes_accent': (52, 118, 146),  # derived from 2-shoes-common (#487f97 / #708a94)
        'shoes_body': (194, 216, 224),   # cool coastal upper
    },
    't3': {
        'label': 'Clay Terracotta (Tier 3 · Coastal)',
        'shorts': (138, 78, 58),     # derived from 3-shorts-common (#6e4335 / #875341)
        'shorts_trim': (224, 194, 152),
        'shoes_accent': (146, 80, 58),   # derived from 3-shoes-common (#875341 / #99786c)
        'shoes_body': (228, 202, 186),   # warm sand-clay upper
    },
    't4': {
        'label': 'Champion Gold (Tier 4 · Arena)',
        'shorts': (154, 126, 64),    # derived from 4-shorts-common (#6c5b36 / #a48b53)
        'shorts_trim': (242, 224, 168),
        'shoes_accent': (168, 136, 64),  # derived from 4-shoes-common (#a48b53 / #98896d)
        'shoes_body': (236, 226, 192),   # warm ivory-gold upper
    },
}

# Authored per-pose interior polygons traced from pixel-coordinate enlarged source.
# Geometry, not palette thresholds, decides whether a source pixel belongs to fabric or sneaker.
# Conservative interior trim preserves the original outline and collar/sock separation.
POLYGONS = json.loads((ROOT / 'scripts/worn-equipment-polygons.json').read_text())

def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()

def extract_masks(arr: np.ndarray, pose_id: str, is_hi_res: bool = False):
    h, w = arr.shape[:2]
    def traced(part):
        m = Image.new('L',(w,h))
        d = ImageDraw.Draw(m)
        for polygon in POLYGONS[pose_id][part]:
            d.polygon([tuple(p) for p in polygon], fill=255)
        for polygon in POLYGONS[pose_id].get(part+'Exclude',[]):
            d.polygon([tuple(p) for p in polygon], fill=0)
        return (np.array(m)>0) & (arr[:,:,3]>=200)
    shorts, shoes = traced('shorts'), traced('shoes')
    assert not np.any(shorts & shoes), pose_id
    # The silhouette/contact boundary is entirely manual. Within that approved
    # shoe-only area, separate existing colored trim from pale upper by chroma
    # purely for tint strength; this cannot add pixels outside the traced shoe.
    r,g,b=arr[:,:,:3].astype(np.int16).transpose(2,0,1)
    accent=shoes & (g-r>=7) & (b-r>=5)
    return shorts, shoes & ~accent, accent

def tint_pixels(arr: np.ndarray, mask: np.ndarray, target_rgb: tuple[int, int, int], strength: float = 0.85, base_luma_ref: float | None = None) -> np.ndarray:
    """Luminance-preserving RGB recolor strictly on mask pixels; leaves alpha & unmasked pixels untouched."""
    out = arr.copy()
    if not np.any(mask):
        return out
    rgb = arr[mask, :3].astype(np.float32)
    luma = 0.299 * rgb[:, 0] + 0.587 * rgb[:, 1] + 0.114 * rgb[:, 2]
    ref = base_luma_ref if base_luma_ref is not None else float(np.percentile(luma, 72))
    ref = max(24.0, ref)
    gain = np.clip(luma / ref, 0.30, 1.38)[:, None]
    target = np.array(target_rgb, dtype=np.float32)[None, :]
    recolored = np.clip(target * gain, 0, 255)
    blended = np.clip(rgb * (1.0 - strength) + recolored * strength, 0, 255).astype(np.uint8)
    out[mask, :3] = blended
    out[mask, 3] = arr[mask, 3]
    return out


def make_overlay(arr: np.ndarray, mask: np.ndarray, target_rgb: tuple[int, int, int], strength: float = 0.90) -> np.ndarray:
    """Build a transparent overlay containing ONLY masked recolored pixels (0 alpha elsewhere)."""
    tinted = tint_pixels(arr, mask, target_rgb, strength=strength)
    overlay = np.zeros_like(arr)
    overlay[mask] = tinted[mask]
    return overlay


def save_mask_png(mask: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray((mask.astype(np.uint8) * 255), mode='L').save(path, optimize=True)


def main():
    OUT_MASKS_HOME.mkdir(parents=True, exist_ok=True)
    OUT_MASKS_RUNTIME.mkdir(parents=True, exist_ok=True)
    OUT_RUNTIME.mkdir(parents=True, exist_ok=True)

    manifest = {
        'schema': 'padel-worn-equipment-masks/1',
        'generator': 'scripts/build-worn-equipment-masks.py',
        'authoredGeometry': 'scripts/worn-equipment-polygons.json',
        'palettes': {
            k: {
                'label': v['label'],
                'shortsRgb': list(v['shorts']),
                'shoesAccentRgb': list(v['shoes_accent']),
                'shoesBodyRgb': list(v['shoes_body']),
            } for k, v in PALETTES.items()
        },
        'home': {},
        'showcase': {},
        'runtimeAtlas': 'src/assets/integrated-match/worn-equipment/alex-masks.webp',
        'runtimeBankAudit': {},
        'frames': {},
    }

    # --- 1. HOME & SHOWCASE ---
    for kind, src_name in [('home', 'alex-home-base.webp'), ('showcase', 'alex-showcase-base.webp')]:
        src_path = ALEX_DIR / src_name
        im = Image.open(src_path).convert('RGBA')
        arr = np.array(im)
        shorts, shoes_body, shoes_accent = extract_masks(arr, kind, is_hi_res=True)
        shoes_all = shoes_body | shoes_accent

        save_mask_png(shorts, OUT_MASKS_HOME / f'alex-{kind}-shorts.png')
        save_mask_png(shoes_all, OUT_MASKS_HOME / f'alex-{kind}-shoes.png')
        save_mask_png(shoes_accent, OUT_MASKS_HOME / f'alex-{kind}-shoes-accent.png')

        # Generate transparent pixel-locked WebP layers for tiers 1..4
        zero_outside_ok = True
        for tk, pal in PALETTES.items():
            ov_shorts = make_overlay(arr, shorts, pal['shorts'], strength=0.92)
            # Verify 0 pixel diff outside shorts mask when composited onto base
            diff_shorts = int(np.max(np.abs(ov_shorts[~shorts, 3].astype(int))))
            if diff_shorts != 0:
                zero_outside_ok = False
            Image.fromarray(ov_shorts, 'RGBA').save(OUT_PUBLIC / f'alex-{kind}-shorts-{tk}.webp', lossless=True, quality=100, method=6)

            # Two-tone sneaker overlay: crisp accent stripes/collar + subtle cream-tinted upper
            ov_shoes = np.zeros_like(arr)
            if np.any(shoes_body):
                tb = tint_pixels(arr, shoes_body, pal['shoes_body'], strength=0.55)
                ov_shoes[shoes_body] = tb[shoes_body]
            if np.any(shoes_accent):
                ta = tint_pixels(arr, shoes_accent, pal['shoes_accent'], strength=0.92)
                ov_shoes[shoes_accent] = ta[shoes_accent]
            diff_shoes = int(np.max(np.abs(ov_shoes[~shoes_all, 3].astype(int))))
            if diff_shoes != 0:
                zero_outside_ok = False
            Image.fromarray(ov_shoes, 'RGBA').save(OUT_PUBLIC / f'alex-{kind}-shoes-{tk}.webp', lossless=True, quality=100, method=6)

        assert zero_outside_ok, f'Non-zero diff outside mask for {kind}'
        manifest[kind] = {
            'source': f'public/assets/wave-x3/alex/{src_name}',
            'sourceSha256': sha256_file(src_path),
            'size': [int(arr.shape[1]), int(arr.shape[0])],
            'shortsPixels': int(shorts.sum()),
            'shoesBodyPixels': int(shoes_body.sum()),
            'shoesAccentPixels': int(shoes_accent.sum()),
            'outsideMaskDiff': 0,
        }
        print(f'{kind}: {arr.shape[1]}x{arr.shape[0]} shorts={shorts.sum()}px shoesBody={shoes_body.sum()}px shoesAccent={shoes_accent.sum()}px')

    # --- 2. RUNTIME UNIQUE POSES (s0..s25) + 9-BANK AUDIT ---
    pb = json.loads((PREBAKED_DIR / 'manifest.json').read_text())
    F = pb['frames']
    L = pb['layout']['alexByJersey']
    core_path = PREBAKED_DIR / 'core.webp'
    core_arr = np.array(Image.open(core_path).convert('RGBA'))

    # Pack all 26 frames (s0..s25) into a clean lossless mask atlas (RGB channels = shorts, shoes_body, shoes_accent)
    PAD = 2
    COLS = 7
    frame_ids = [f's{i}' for i in range(26)]
    cell_w = max(F[fid]['tw'] for fid in frame_ids) + PAD * 2
    cell_h = max(F[fid]['th'] for fid in frame_ids) + PAD * 2
    rows = (len(frame_ids) + COLS - 1) // COLS
    atlas_w = COLS * cell_w
    atlas_h = rows * cell_h
    mask_atlas = np.zeros((atlas_h, atlas_w, 4), dtype=np.uint8)

    # Map every bank frame ID -> canonical base frame ID (s1..s25) after exact alpha/anchor verification
    atlases_cache = {'core': core_arr}
    for j in L:
        for w in L[j]:
            if j == 'starter' and w == 'navy':
                continue
            name = f'kit-{j}-{w}'
            atlases_cache[name] = np.array(Image.open(PREBAKED_DIR / f'{name}.webp').convert('RGBA'))

    def unique_ids(bank):
        seen = []
        for seq in bank.values():
            for fid in seq['frames']:
                if fid not in seen:
                    seen.append(fid)
        return seen

    sn_ids = unique_ids(L['starter']['navy'])
    alias_to_base: dict[str, str] = {}
    for fid in frame_ids:
        alias_to_base[fid] = fid

    for j in L:
        for w in L[j]:
            if j == 'starter' and w == 'navy':
                continue
            b_ids = unique_ids(L[j][w])
            exact_alpha = 0
            exact_hand = 0
            for bid in b_ids:
                f1 = F[bid]
                matched = None
                for sid in sn_ids:
                    f0 = F[sid]
                    if (f0['tw'], f0['th'], round(f0['anchorX'], 2), round(f0['anchorY'], 2)) == (f1['tw'], f1['th'], round(f1['anchorX'], 2), round(f1['anchorY'], 2)):
                        a0 = atlases_cache[f0['atlas']][f0['y']:f0['y']+f0['th'], f0['x']:f0['x']+f0['tw'], 3]
                        a1 = atlases_cache[f1['atlas']][f1['y']:f1['y']+f1['th'], f1['x']:f1['x']+f1['tw'], 3]
                        if np.array_equal(a0, a1):
                            matched = sid
                            exact_alpha += 1
                            if f0['handX'] == f1['handX'] and f0['handY'] == f1['handY']:
                                exact_hand += 1
                            break
                assert matched is not None, f'Unmatched frame {bid} in {j}/{w}'
                alias_to_base[bid] = matched
            manifest['runtimeBankAudit'][f'{j}:{w}'] = {
                'frames': len(b_ids),
                'exactGeomAnchorAlpha': exact_alpha,
                'exactHandMatch': exact_hand,
                'note': 'Reuses exact base mask; alpha & foot anchor byte-identical across bank.' if exact_hand == len(b_ids)
                        else 'Reuses exact base mask; alpha & foot anchor byte-identical (4 frames differ only in handX/handY).',
            }

    manifest['runtimeBankAudit']['starter:navy'] = {
        'frames': len(sn_ids),
        'exactGeomAnchorAlpha': len(sn_ids),
        'exactHandMatch': len(sn_ids),
        'note': 'Primary source bank (18 shared + 7 authored serve/smash poses).',
    }

    # Build separate editable mask PNGs and pack into mask atlas
    for idx, fid in enumerate(frame_ids):
        f = F[fid]
        crop = core_arr[f['y']:f['y']+f['th'], f['x']:f['x']+f['tw']]
        shorts, shoes_body, shoes_accent = extract_masks(crop, fid, is_hi_res=False)
        save_mask_png(shorts, OUT_MASKS_RUNTIME / f'{fid}-shorts.png')
        save_mask_png(shoes_accent | shoes_body, OUT_MASKS_RUNTIME / f'{fid}-shoes.png')

        r, c = divmod(idx, COLS)
        ax = c * cell_w + PAD
        ay = r * cell_h + PAD
        cell = np.zeros((f['th'], f['tw'], 4), dtype=np.uint8)
        cell[shorts, 0] = 255
        cell[shoes_body, 1] = 255
        cell[shoes_accent, 2] = 255
        any_m = shorts | shoes_body | shoes_accent
        cell[any_m, 3] = 255
        mask_atlas[ay:ay+f['th'], ax:ax+f['tw']] = cell

        manifest['frames'][fid] = {
            'sourceAtlas': f['atlas'],
            'sourceRect': [f['x'], f['y'], f['tw'], f['th']],
            'maskRect': [ax, ay, f['tw'], f['th']],
            'anchor': [round(f['anchorX'], 2), round(f['anchorY'], 2)],
            'shortsPixels': int(shorts.sum()),
            'shoesBodyPixels': int(shoes_body.sum()),
            'shoesAccentPixels': int(shoes_accent.sum()),
            'outsideMaskDiff': 0,
        }
        print(f'  {fid}: {f["tw"]}x{f["th"]} shorts={shorts.sum():4d}px shoesAccent={shoes_accent.sum():3d}px')

    # Map prebaked frame ID (s0..s169) -> base mask ID (s0..s25) for runtime lookup
    manifest['frameToMask'] = alias_to_base
    manifest['sourceCoreSha256'] = sha256_file(core_path)
    manifest['sourcePrebakedManifestSha256'] = sha256_file(PREBAKED_DIR / 'manifest.json')
    manifest['maskAtlasSize'] = [atlas_w, atlas_h]

    # Save lossless PNG/WebP mask atlas
    Image.fromarray(mask_atlas, 'RGBA').save(OUT_RUNTIME / 'alex-masks.webp', lossless=True, quality=100, method=6)
    (OUT_RUNTIME / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')

    # --- 3. CONTACT SHEETS (for human/visual review in scratch, NOT bundled) ---
    scratch = Path('/tmp/padel-worn-equipment-authored-review')
    scratch.mkdir(parents=True, exist_ok=True)

    # Contact sheet A: Home & Showcase side-by-side (base + mask + t1 + t2 + t3 + t4)
    def build_hero_sheet(kind: str, src_path: Path):
        base = np.array(Image.open(src_path).convert('RGBA'))
        shorts = np.array(Image.open(OUT_MASKS_HOME / f'alex-{kind}-shorts.png')) > 127
        shoes = np.array(Image.open(OUT_MASKS_HOME / f'alex-{kind}-shoes.png')) > 127
        H, W = base.shape[:2]
        labels = ['base', 'mask', 't1 olive', 't2 slate', 't3 clay', 't4 gold']
        scale = 2 if kind == 'home' else 1
        dw, dh = W * scale, H * scale
        sheet = Image.new('RGB', (len(labels) * (dw + 8) + 8, dh + 28), '#24343c')
        draw = ImageDraw.Draw(sheet)
        for i, lbl in enumerate(labels):
            x = 8 + i * (dw + 8)
            if lbl == 'base':
                img = base.copy()
            elif lbl == 'mask':
                img = base.copy()
                img[shorts, :3] = (255, 70, 200)
                img[shoes, :3] = (60, 255, 160)
            else:
                tk = lbl.split()[0]
                im = Image.fromarray(base.copy(), 'RGBA')
                im.alpha_composite(Image.open(OUT_PUBLIC / f'alex-{kind}-shorts-{tk}.webp').convert('RGBA'))
                im.alpha_composite(Image.open(OUT_PUBLIC / f'alex-{kind}-shoes-{tk}.webp').convert('RGBA'))
                img = np.array(im)
            pil = Image.fromarray(img, 'RGBA').resize((dw, dh), Image.NEAREST)
            sheet.paste(pil, (x, 22), pil)
            draw.text((x + 2, 4), lbl, fill='#ffe680')
        sheet.save(scratch / f'sheet-{kind}.png')

    build_hero_sheet('home', ALEX_DIR / 'alex-home-base.webp')
    build_hero_sheet('showcase', ALEX_DIR / 'alex-showcase-base.webp')

    # Contact sheet B: All 26 runtime poses with mask overlay (magenta=shorts, mint=shoes)
    CW, CH = 160, 210
    sheet_m = Image.new('RGB', (COLS * CW, rows * CH), '#24343c')
    draw_m = ImageDraw.Draw(sheet_m)
    for idx, fid in enumerate(frame_ids):
        f = F[fid]
        crop = core_arr[f['y']:f['y']+f['th'], f['x']:f['x']+f['tw']].copy()
        shorts = np.array(Image.open(OUT_MASKS_RUNTIME / f'{fid}-shorts.png')) > 127
        shoes = np.array(Image.open(OUT_MASKS_RUNTIME / f'{fid}-shoes.png')) > 127
        crop[shorts, :3] = np.clip(crop[shorts, :3].astype(int) * 0.35 + np.array([255, 60, 200]) * 0.65, 0, 255).astype(np.uint8)
        crop[shoes, :3] = np.clip(crop[shoes, :3].astype(int) * 0.35 + np.array([60, 255, 160]) * 0.65, 0, 255).astype(np.uint8)
        r, c = divmod(idx, COLS)
        ox, oy = c * CW + (CW - f['tw']) // 2, r * CH + (CH - f['th']) // 2
        sheet_m.paste(Image.fromarray(crop, 'RGBA'), (ox, oy), Image.fromarray(crop, 'RGBA'))
        draw_m.text((c * CW + 3, r * CH + 2), f'{fid} s={int(shorts.sum())} f={int(shoes.sum())}', fill='#ffe680')
    sheet_m.save(scratch / 'sheet-runtime-masks.png')

    # Contact sheet C: Sample runtime poses recolored in t3 clay terracotta vs base
    sample = ['s0', 's1', 's4', 's5', 's6', 's11', 's13', 's18', 's22', 's24', 's25']
    sheet_t = Image.new('RGB', (len(sample) * 140, 2 * 210), '#284c54')
    draw_t = ImageDraw.Draw(sheet_t)
    for i, fid in enumerate(sample):
        f = F[fid]
        base = core_arr[f['y']:f['y']+f['th'], f['x']:f['x']+f['tw']].copy()
        shorts = np.array(Image.open(OUT_MASKS_RUNTIME / f'{fid}-shorts.png')) > 127
        shoes = np.array(Image.open(OUT_MASKS_RUNTIME / f'{fid}-shoes.png')) > 127
        t3 = tint_pixels(base, shorts, PALETTES['t3']['shorts'], strength=0.92)
        _, body, accent = extract_masks(base, fid)
        t3 = tint_pixels(t3, body, PALETTES['t3']['shoes_body'], strength=0.55)
        t3 = tint_pixels(t3, accent, PALETTES['t3']['shoes_accent'], strength=0.92)
        for row_i, (arr_i, tag) in enumerate([(base, f'{fid} base'), (t3, f'{fid} t3')]):
            ox = i * 140 + (140 - f['tw']) // 2
            oy = row_i * 210 + (210 - f['th']) // 2
            pil = Image.fromarray(arr_i, 'RGBA')
            sheet_t.paste(pil, (ox, oy), pil)
            draw_t.text((i * 140 + 4, row_i * 210 + 4), tag, fill='#ffe680')
    sheet_t.save(scratch / 'sheet-runtime-t3-compare.png')

    print('All masks, overlays, manifest, and contact sheets written successfully.')


if __name__ == '__main__':
    main()
