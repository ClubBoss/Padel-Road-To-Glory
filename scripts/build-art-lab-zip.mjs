#!/usr/bin/env node
/**
 * Builds the exportable Art Lab ZIP bundle at public/assets/art-lab/padel-art-lab-bundle.zip
 * containing all transparent PNG assets, a concise ART_LAB_SUMMARY.md report, and an offline index.html gallery.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ART_DIR = path.resolve('public/assets/art-lab');
const ZIP_PATH = path.join(ART_DIR, 'padel-art-lab-bundle.zip');
const SUMMARY_PATH = path.join(ART_DIR, 'ART_LAB_SUMMARY.md');
const OFFLINE_HTML_PATH = path.join(ART_DIR, 'offline-gallery.html');

const summaryMd = `# Padel: Road to Glory — Athlete Art Lab Summary

## Scope & Integrity
- Art Direction exploration only. Production engine, saves, economy, and Masterplan Atlas were not modified.
- All character artwork is original, static, pre-generated, and normalized to identical height and baseline (512x640, feet at y=616).
- Final style approval remains exclusively with the owner.

## Candidates Evaluated
1. **Control (Existing V8.C Sprite)**: 48x52 blocky sprite from \`w08/athletes.png\`. Strong resolution mismatch against detailed Home, Gym, and Court backdrops.
2. **Direction A — Refined 64-Bit Pixel Art (Finalist)**: Crisp high-craft pixel art with natural proportions, expressive face, and strong silhouettes. Bridges retro heritage with cozy modern room detail.
3. **Direction B — Stylized 2D Illustrated (Finalist · Primary Recommendation)**: Hand-drawn ink linework with warm golden-hour cel shading. Best native harmony with existing illustrated rooms, sharpest readability at 393x852 mobile doubles scale, and lowest ongoing asset/animation cost.
4. **Direction C — Stylized 2.5D Sculpted (Initial Screening Only)**: Warm painted 2.5D figure; stopped after initial screening due to style detachment against 2D rooms, softer 4-player court readability at 64px, and 3–4x production overhead.

## Modular Appearance Architecture (Linear N + M + K Asset Scaling)
- **Z-01**: Ground Contact Shadow (shared procedural ellipse)
- **Z-02**: Base Athlete Rig (1 neutral body + swappable Neutral/Victory/Defeat face plates)
- **Z-03**: Apparel / Kit Slot (independent jersey & shorts/skort overlay)
- **Z-04**: Footwear Slot (ankle-anchored shoe overlay)
- **Z-05**: Hand-Socketed Padel Racket (1 upright perforated padel racket attached to hand pivot)
- **Z-06**: Headband & Wristband Accessories (forehead & wrist overlays)

## Recommended Smallest Implementation Experiment
- Author 1 clean separated-layer Base Rig for Alex + 1 Partner (Sofia) in the owner-selected finalist style.
- Include 4 core poses (Idle/Ready, Swing, Victory, Defeat) + 2 rackets + 2 kit overlays.
- Mount behind a feature flag inside Home and Court to verify real-device FPS and match legibility before migrating the full cast.

## Explicit Limitations
- Direction C was intentionally not refined into Victory/Defeat, Partner, or Pro-Kit variants.
- Modular layer PNGs in this bundle were cleanly extracted from paired generated full-body sprites to demonstrate socket alignment; production assets should be authored on clean separated layers.
- Workshop comparisons pair the authorized W08 Gym Studio stand-in with the original W13 Pro-Shop backdrop.
- Far-side 4-player court rivals use mirrored/palette-tinted silhouettes to test scale and separation rather than bespoke rival portraits.
`;

const pngFiles = fs
  .readdirSync(ART_DIR)
  .filter((f) => f.endsWith('.png'))
  .sort();

const offlineHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Padel: Road to Glory — Art Lab Export Sheet</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0B1217; color: #FDF3E3; padding: 24px; }
    h1 { margin: 0 0 8px; font-size: 24px; }
    p { color: #B7C3C5; font-size: 14px; max-width: 720px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 16px; margin-top: 24px; }
    .card { background: #18252C; border: 1px solid rgba(244,208,150,0.18); border-radius: 14px; padding: 12px; text-align: center; }
    .stage { background: radial-gradient(circle at 50% 35%, #243841, #0E171C); border-radius: 10px; height: 210px; display: flex; align-items: center; justify-content: center; padding: 8px; }
    img { max-height: 100%; max-width: 100%; object-fit: contain; }
    .label { margin-top: 8px; font-size: 12px; color: #F4C87A; word-break: break-all; }
  </style>
</head>
<body>
  <h1>Padel: Road to Glory — Art Lab Export Bundle</h1>
  <p>Normalized transparent PNG sprites (512x640 full-body with matched baseline, 320x320 portraits, and modular equipment layers). See ART_LAB_SUMMARY.md for full evaluation and architecture notes.</p>
  <div class="grid">
    ${pngFiles
      .map(
        (f) => `<div class="card"><div class="stage"><img src="sprites/${f}" alt="${f}" /></div><div class="label">${f}</div></div>`,
      )
      .join('\n    ')}
  </div>
</body>
</html>`;

fs.writeFileSync(SUMMARY_PATH, summaryMd, 'utf8');
fs.writeFileSync(OFFLINE_HTML_PATH, offlineHtml, 'utf8');

const pyScript = `
import os, zipfile
art_dir = ${JSON.stringify(ART_DIR)}
zip_path = ${JSON.stringify(ZIP_PATH)}
with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
    zf.write(os.path.join(art_dir, 'ART_LAB_SUMMARY.md'), 'ART_LAB_SUMMARY.md')
    zf.write(os.path.join(art_dir, 'offline-gallery.html'), 'index.html')
    for fname in sorted(os.listdir(art_dir)):
        if fname.endswith('.png'):
            zf.write(os.path.join(art_dir, fname), os.path.join('sprites', fname))
print('ZIP_SIZE_BYTES', os.path.getsize(zip_path))
`;

const out = execFileSync('python3', ['-c', pyScript], { encoding: 'utf8' });
console.log(out.trim());
