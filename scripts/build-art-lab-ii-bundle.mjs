#!/usr/bin/env node
/**
 * Builds the COMPLETE exportable Art Lab II ZIP bundle at:
 *   public/assets/art-lab/padel-art-lab-ii-complete.zip
 *
 * Includes:
 * - preview/        Complete runnable interactive React Art Lab II build (Vite base='./') + ALL scene environments & sprites
 * - layers/         Clean independently authored modular PNG layers for Direction B
 * - states/         All 5 animation states (Idle, Ready, Swing, Victory, Defeat)
 * - lod-match/      Match-Scale LOD 4-player roster (Alex, Sofia, Dario, Valeria, Padel Ball)
 * - environments/   Actual existing game backdrops (home.webp, court.webp, gym.webp, pro-shop.png)
 * - src/            Complete TypeScript source files for Art Lab II
 * - manifest.json   Canonical machine-readable rig pivots, sockets, dimensions, Z-order & animation states
 * - run-preview.sh  One-command local preview launcher
 * - README.md       Production feasibility summary & explicit remaining limitations
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const DIST_DIR = path.join(ROOT, 'dist-art-lab-export');
const STAGE_DIR = path.join(ROOT, '.art-lab-ii-stage');
const OUT_ZIP = path.join(ROOT, 'public/assets/art-lab/padel-art-lab-ii-complete.zip');

// 1. Build standalone interactive React Art Lab II bundle with relative './' paths
console.log('Building standalone runnable Art Lab II preview...');
execFileSync('npx', ['vite', 'build', '--config', 'vite.artlab.config.ts'], {
  cwd: ROOT,
  stdio: 'inherit',
});

// 2. Assemble clean staging directory
fs.rmSync(STAGE_DIR, { recursive: true, force: true });
fs.mkdirSync(STAGE_DIR, { recursive: true });

function copyFile(srcRel, destRel) {
  const src = path.join(ROOT, srcRel);
  const dest = path.join(STAGE_DIR, destRel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(srcAbs, destAbs, filterFn = () => true) {
  fs.mkdirSync(destAbs, { recursive: true });
  for (const entry of fs.readdirSync(srcAbs, { withFileTypes: true })) {
    const srcPath = path.join(srcAbs, entry.name);
    const destPath = path.join(destAbs, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath, filterFn);
    } else if (filterFn(entry.name, srcPath)) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 2a. Copy compiled interactive preview into preview/ and rename art-lab-standalone.html -> index.html
copyDir(DIST_DIR, path.join(STAGE_DIR, 'preview'));
fs.renameSync(
  path.join(STAGE_DIR, 'preview/art-lab-standalone.html'),
  path.join(STAGE_DIR, 'preview/index.html'),
);

// 2b. Copy ALL required scene environments & Art Lab sprites into preview/assets/ (so the preview is 100% self-contained!)
const envAssets = [
  ['public/assets/w07/home.webp', 'preview/assets/w07/home.webp', 'environments/home.webp'],
  ['public/assets/w07/court.webp', 'preview/assets/w07/court.webp', 'environments/court.webp'],
  ['public/assets/w08/gym.webp', 'preview/assets/w08/gym.webp', 'environments/gym.webp'],
  ['public/assets/w13/pro-shop.png', 'preview/assets/w13/pro-shop.png', 'environments/pro-shop.png'],
  ['public/assets/w08/hero-portrait.png', 'preview/assets/w08/hero-portrait.png', null],
  ['public/assets/w08/sofia-portrait.png', 'preview/assets/w08/sofia-portrait.png', null],
];
for (const [src, prevDest, flatDest] of envAssets) {
  copyFile(src, prevDest);
  if (flatDest) copyFile(src, flatDest);
}

// Copy Art Lab I & II sprites + manifest into preview/assets/art-lab/ (excluding .zip archives to avoid recursion!)
copyDir(
  path.join(ROOT, 'public/assets/art-lab'),
  path.join(STAGE_DIR, 'preview/assets/art-lab'),
  (name) => name.endsWith('.png') || name === 'manifest.json',
);

// 2c. Organize direct-access inspection folders for Manager & engineers
const layerFiles = [
  'b_base_body.png',
  'b_base_front_arm.png',
  'b_base_grip_fingers.png',
  'b_outfit_club.png',
  'b_outfit_pro.png',
  'b_racket_obsidian.png',
  'b_racket_crimson.png',
  'b_footwear_club_layer.png',
  'b_footwear_pro_layer.png',
  'b_shoes_club_catalog.png',
  'b_shoes_pro_catalog.png',
  'b_acc_wristband.png',
  'b_acc_headband.png',
  'b_padel_ball.png',
];
for (const f of layerFiles) {
  copyFile(`public/assets/art-lab/v2/${f}`, `layers/${f}`);
}

const stateMap = [
  ['public/assets/art-lab/v2/b_state_idle.png', 'states/01_idle.png'],
  ['public/assets/art-lab/dir_b_alex_base.png', 'states/02_ready.png'],
  ['public/assets/art-lab/v2/b_state_swing.png', 'states/03_swing.png'],
  ['public/assets/art-lab/dir_b_alex_victory.png', 'states/04_victory.png'],
  ['public/assets/art-lab/dir_b_alex_defeat.png', 'states/05_defeat.png'],
];
for (const [src, dest] of stateMap) copyFile(src, dest);

const matchLodFiles = [
  'b_match_alex.png',
  'b_match_sofia.png',
  'b_match_rival_dario.png',
  'b_match_rival_valeria.png',
  'b_padel_ball.png',
];
for (const f of matchLodFiles) {
  copyFile(`public/assets/art-lab/v2/${f}`, `lod-match/${f}`);
}

// 2d. Copy canonical manifest.json to root + all TypeScript source files into src/
copyFile('public/assets/art-lab/v2/manifest.json', 'manifest.json');
copyDir(path.join(ROOT, 'src/art-lab'), path.join(STAGE_DIR, 'src/art-lab'));
copyFile('src/index.css', 'src/index.css');
copyFile('art-lab-standalone.html', 'src/art-lab-standalone.html');
copyFile('vite.artlab.config.ts', 'src/vite.artlab.config.ts');

// 2e. Write runnable launcher script & README.md
const runScript = `#!/usr/bin/env bash
set -euo pipefail
PORT="\${1:-8080}"
DIR="$(cd "$(dirname "$0")" && pwd)/preview"
echo "Starting Padel Art Lab II Interactive Preview at http://localhost:\${PORT}"
python3 -m http.server "\${PORT}" --directory "\${DIR}"
`;
fs.writeFileSync(path.join(STAGE_DIR, 'run-preview.sh'), runScript, { mode: 0o755 });

const readme = `# Padel: Road to Glory — Art Lab II (Production Feasibility Bundle)

Status: **Direction B — Stylized 2D Illustrated** is the provisional frontrunner; **Direction A** remains the visual alternative; **Direction C** is deferred. **Final owner approval remains OPEN.**

## Running the Complete Interactive Art Lab Locally
This ZIP contains the complete built interactive Art Lab II web application together with all actual game scene environments, modular PNG layers, 5 animation states, Match-LOD sprites, manifest, and TypeScript source files.

### Quick Start (macOS / Linux)
\`\`\`bash
./run-preview.sh 8080
# Then open http://localhost:8080
\`\`\`

### Alternative (Any OS with Python or Node)
\`\`\`bash
python3 -m http.server 8080 --directory preview
# OR
npx serve preview
\`\`\`

## Package Contents
- \`preview/\` — Complete runnable interactive React Art Lab II application + all scene assets (\`home.webp\`, \`court.webp\`, \`gym.webp\`, \`pro-shop.png\`) and sprites.
- \`manifest.json\` — Machine-readable specification of canonical 512x640 canvas, ground pivot (256, 616), attachment sockets, 8-layer draw order, LOD heights (160px / 64px / 40px), and 5 animation states.
- \`layers/\` — Clean independently authored PNG appearance layers (neutral empty-hand base body, 2 hollow outfits, 2 padel rackets, 2 footwear tiers, wristband, headband, grip/arm masks).
- \`states/\` — All 5 baseline-aligned key states (\`01_idle.png\` through \`05_defeat.png\`).
- \`lod-match/\` — Match-scale bold-contour characters optimized for 64px and 40px 4-player court readability (Alex, Sofia, Rival Dario, Rival Valeria, Padel Ball).
- \`environments/\` — Actual existing game environment backdrops used in the interactive preview.
- \`src/\` — Complete TypeScript source code (\`src/art-lab/*\`).

## Explicit Remaining Production Limitations
1. **Static Key-Pose States vs Skeletal Rigging**: Modular paper-doll swapping operates live on the Ready pose, while the 5 animation states verify baseline alignment and pose clarity in Club kit. Production rollout requires a lightweight 2D skeletal/cutout rig (Spine, Rive, or Phaser bone containers) so swapped kits deform automatically during Swing, Victory, and Defeat.
2. **Rear-3/4 Court Option**: Near-court players currently face front-3/4 for facial identity. If rear-3/4 near-court viewpoints are required, one rear torso/head Match-LOD set per character is needed.
3. **Full Cast Expansion**: This prototype covers Alex, Sofia, and two rivals (Dario, Valeria); remaining partners and tour bosses follow the same manifest template post-approval.
4. **Footwear Runtime Bones**: Catalog shoes (\`b_shoes_*_catalog.png\`) are separate from the perspective-matched ankle overlays (\`b_footwear_*_layer.png\`); in a skeletal runtime, left/right shoes bind to dedicated foot bones.
`;
fs.writeFileSync(path.join(STAGE_DIR, 'README.md'), readme, 'utf8');

// 3. Zip staging folder cleanly via Python zipfile
const pyZip = `
import os, zipfile
stage_dir = ${JSON.stringify(STAGE_DIR)}
out_zip = ${JSON.stringify(OUT_ZIP)}
count = 0
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for root, dirs, files in os.walk(stage_dir):
        dirs.sort()
        for fname in sorted(files):
            full = os.path.join(root, fname)
            rel = os.path.relpath(full, stage_dir)
            zf.write(full, rel)
            count += 1
print(f"PACKAGED_FILES={count} ZIP_BYTES={os.path.getsize(out_zip)}")
`;
const zipOut = execFileSync('python3', ['-c', pyZip], { encoding: 'utf8' }).trim();
console.log('Art Lab II Complete Bundle built:', zipOut);

// Clean temporary build/stage directories
fs.rmSync(STAGE_DIR, { recursive: true, force: true });
fs.rmSync(DIST_DIR, { recursive: true, force: true });
