#!/usr/bin/env node
/**
 * Prepares the minimal, verified V9.B Unified Character asset directory
 * at public/assets/v9b/ by reusing accepted Art Lab II assets without regenerating artwork,
 * and emits canonical public/assets/v9b/manifest.json with resolved aliases and SHA256 hashes.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const OUT_DIR = path.join(ROOT, 'public/assets/v9b');
fs.mkdirSync(OUT_DIR, { recursive: true });

const ASSET_MAP = [
  // Independent modular paper-doll rig (Hero Alex)
  { id: 'alex_base_body', src: 'public/assets/art-lab/v2/b_base_body.png', file: 'b_base_body.png', group: 'modular_rig', artLabZipAlias: 'layers/b_base_body.png' },
  { id: 'alex_front_arm', src: 'public/assets/art-lab/v2/b_base_front_arm.png', file: 'b_base_front_arm.png', group: 'modular_rig', artLabZipAlias: 'layers/b_base_front_arm.png' },
  { id: 'alex_grip_fingers', src: 'public/assets/art-lab/v2/b_base_grip_fingers.png', file: 'b_base_grip_fingers.png', group: 'modular_rig', artLabZipAlias: 'layers/b_base_grip_fingers.png' },
  { id: 'outfit_club_teal', src: 'public/assets/art-lab/v2/b_outfit_club.png', file: 'b_outfit_club.png', group: 'modular_outfit', artLabZipAlias: 'layers/b_outfit_club.png' },
  { id: 'outfit_pro_terracotta', src: 'public/assets/art-lab/v2/b_outfit_pro.png', file: 'b_outfit_pro.png', group: 'modular_outfit', artLabZipAlias: 'layers/b_outfit_pro.png' },
  { id: 'racket_obsidian_teardrop', src: 'public/assets/art-lab/v2/b_racket_obsidian.png', file: 'b_racket_obsidian.png', group: 'modular_racket', artLabZipAlias: 'layers/b_racket_obsidian.png' },
  { id: 'racket_crimson_diamond', src: 'public/assets/art-lab/v2/b_racket_crimson.png', file: 'b_racket_crimson.png', group: 'modular_racket', artLabZipAlias: 'layers/b_racket_crimson.png' },
  { id: 'footwear_club_white_teal', src: 'public/assets/art-lab/v2/b_footwear_club_layer.png', file: 'b_footwear_club_layer.png', group: 'modular_footwear', artLabZipAlias: 'layers/b_footwear_club_layer.png' },
  { id: 'footwear_pro_obsidian_gold', src: 'public/assets/art-lab/v2/b_footwear_pro_layer.png', file: 'b_footwear_pro_layer.png', group: 'modular_footwear', artLabZipAlias: 'layers/b_footwear_pro_layer.png' },
  { id: 'acc_wristband_amber', src: 'public/assets/art-lab/v2/b_acc_wristband.png', file: 'b_acc_wristband.png', group: 'modular_accessory', artLabZipAlias: 'layers/b_acc_wristband.png' },
  { id: 'acc_headband_coral_gold', src: 'public/assets/art-lab/v2/b_acc_headband.png', file: 'b_acc_headband.png', group: 'modular_accessory', artLabZipAlias: 'layers/b_acc_headband.png' },
  // Five core animation pose keyframes (Hero Alex)
  { id: 'alex_pose_idle', src: 'public/assets/art-lab/v2/b_state_idle.png', file: 'b_state_idle.png', group: 'pose_state', artLabZipAlias: 'states/01_idle.png' },
  { id: 'alex_pose_ready', src: 'public/assets/art-lab/dir_b_alex_base.png', file: 'dir_b_alex_base.png', group: 'pose_state', artLabZipAlias: 'states/02_ready.png' },
  { id: 'alex_pose_swing', src: 'public/assets/art-lab/v2/b_state_swing.png', file: 'b_state_swing.png', group: 'pose_state', artLabZipAlias: 'states/03_swing.png' },
  { id: 'alex_pose_victory', src: 'public/assets/art-lab/dir_b_alex_victory.png', file: 'dir_b_alex_victory.png', group: 'pose_state', artLabZipAlias: 'states/04_victory.png' },
  { id: 'alex_pose_defeat', src: 'public/assets/art-lab/dir_b_alex_defeat.png', file: 'dir_b_alex_defeat.png', group: 'pose_state', artLabZipAlias: 'states/05_defeat.png' },
  // Direction B Partner & Opponents for 4-player court readability
  { id: 'sofia_detailed', src: 'public/assets/art-lab/dir_b_sofia.png', file: 'dir_b_sofia.png', group: 'cast_detailed', artLabZipAlias: 'preview/assets/art-lab/dir_b_sofia.png' },
  { id: 'rival_dario', src: 'public/assets/art-lab/v2/b_match_rival_dario.png', file: 'b_match_rival_dario.png', group: 'cast_rival', artLabZipAlias: 'lod-match/b_match_rival_dario.png' },
  { id: 'rival_valeria', src: 'public/assets/art-lab/v2/b_match_rival_valeria.png', file: 'b_match_rival_valeria.png', group: 'cast_rival', artLabZipAlias: 'lod-match/b_match_rival_valeria.png' },
  // Technical control C (Match-LOD alternative — retained strictly as comparison control, NOT default)
  { id: 'control_c_alex_match_lod', src: 'public/assets/art-lab/v2/b_match_alex.png', file: 'b_match_alex.png', group: 'technical_control_c', artLabZipAlias: 'lod-match/b_match_alex.png' },
  { id: 'control_c_sofia_match_lod', src: 'public/assets/art-lab/v2/b_match_sofia.png', file: 'b_match_sofia.png', group: 'technical_control_c', artLabZipAlias: 'lod-match/b_match_sofia.png' },
];

let totalBytes = 0;
let coreUnifiedBytes = 0;
const assets = {};

for (const item of ASSET_MAP) {
  const srcAbs = path.join(ROOT, item.src);
  if (!fs.existsSync(srcAbs)) {
    throw new Error(`Missing accepted Art Lab II source asset: ${item.src}`);
  }
  const destAbs = path.join(OUT_DIR, item.file);
  fs.copyFileSync(srcAbs, destAbs);
  const buf = fs.readFileSync(destAbs);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  totalBytes += buf.byteLength;
  if (item.group !== 'technical_control_c') {
    coreUnifiedBytes += buf.byteLength;
  }
  assets[item.id] = {
    path: `/assets/v9b/${item.file}`,
    file: item.file,
    group: item.group,
    bytes: buf.byteLength,
    sha256,
    artLabSourcePath: item.src,
    artLabZipAlias: item.artLabZipAlias,
  };
}

const manifest = {
  schemaVersion: '3.0.0-v9b',
  experiment: 'Masterclass V9.B — Unified Character In-Game Experiment',
  baseCommitSha: 'e45b0e3415218133379627ab6640258c7e7d5915',
  targetBranch: 'experiment/masterclass-v9b-unified-character',
  primaryCandidate: 'Direction B Unified Character (Mode A — Pure Detailed Scaled)',
  ownerApprovalStatus: 'OPEN',
  donorArchiveVerifiedSha256: '088d9c945ade44bf736ad0306f02cbb115dc92553071ac57e968676fcb93ba5e',
  coordinateSystem: {
    canvasWidth: 512,
    canvasHeight: 640,
    groundPivot: { x: 256, y: 616, normalizedX: 0.5, normalizedY: 0.9625 },
  },
  sockets: {
    torso_hip: { x: 248, y: 287, width: 183, height: 298, anchorX: 0.5, anchorY: 0.5, rotationDeg: 0, zIndex: 4 },
    right_hand_grip: { x: 268, y: 312, width: 162, height: 214, anchorX: 0.16, anchorY: 0.87, rotationDeg: 26, zIndex: 6 },
    right_wrist: { x: 229, y: 296, width: 34, height: 36, anchorX: 0.5, anchorY: 0.5, rotationDeg: 112, zIndex: 8 },
    forehead_band: { x: 268, y: 78, width: 62, height: 22, anchorX: 0.5, anchorY: 0.5, rotationDeg: 5, zIndex: 8 },
    feet_pair: { x: 261, y: 616, width: 512, height: 640, anchorX: 0.5, anchorY: 0.9625, rotationDeg: 0, zIndex: 3 },
  },
  modes: {
    unified_a: 'Primary candidate: Original detailed Direction B scaled cleanly into Home, Athlete, Workshop, Court, 4P Match, and Result scenes.',
    unified_b: 'Minimal court polish: Same Direction B proportions/face with subtle court contrast & outline separation.',
    match_lod_c: 'Technical control only: Existing Art Lab II Match-LOD on court (retained for side-by-side comparison, NOT default).',
    control: 'Exact unmodified V8.D SVG pixel renderer preserved as control.',
  },
  bundleImpact: {
    totalAssetFiles: ASSET_MAP.length,
    totalAssetBytes: totalBytes,
    coreUnifiedAssetBytesExcludingControlC: coreUnifiedBytes,
    jsRuntimeDependenciesAdded: 0,
  },
  assets,
};

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(
  `V9.B assets prepared: ${ASSET_MAP.length} PNGs (${(totalBytes / 1024).toFixed(1)} KB total; ${(coreUnifiedBytes / 1024).toFixed(1)} KB core unified excluding Match-LOD control C).`,
);
