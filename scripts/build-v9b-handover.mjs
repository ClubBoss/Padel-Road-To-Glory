import { execFileSync, execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const WORKSPACE = '/app/applet';
const V8D_REF = '/tmp/v8d-ref';
const V9B_REPO = '/tmp/v9b-git-repo';
const CHECK_REPO = '/tmp/v9b-apply-check';
const EXPECTED_BASE = 'e45b0e3415218133379627ab6640258c7e7d5915';
const BRANCH_NAME = 'experiment/masterclass-v9b-unified-character';
const STAGE_DIR = '/tmp/v9b-handover-stage';
const OUT_ZIP = path.join(WORKSPACE, 'public/assets/art-lab/padel-v9b-unified-character-handover.zip');

function run(cmd, cwd = WORKSPACE) {
  return execSync(cmd, { cwd, stdio: 'pipe', encoding: 'utf8' }).trim();
}

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// 1. Verify authoritative V8.D baseline
const headSha = run('git rev-parse HEAD', V8D_REF);
if (headSha !== EXPECTED_BASE) {
  throw new Error(`Expected V8.D baseline ${EXPECTED_BASE}, got ${headSha}`);
}

// 2. Fresh clone into /tmp/v9b-git-repo on experiment/masterclass-v9b-unified-character
fs.rmSync(V9B_REPO, { recursive: true, force: true });
fs.rmSync(CHECK_REPO, { recursive: true, force: true });
fs.rmSync(STAGE_DIR, { recursive: true, force: true });

run(`git clone ${V8D_REF} ${V9B_REPO}`);
run(`git checkout -b ${BRANCH_NAME} ${EXPECTED_BASE}`, V9B_REPO);

// 3. Copy ONLY clean V9.B visual experiment files (zero Art Lab gallery / sandbox clutter)
copyDir(path.join(WORKSPACE, 'public/assets/v9b'), path.join(V9B_REPO, 'public/assets/v9b'));
copyDir(path.join(WORKSPACE, 'src/experimental/v9b'), path.join(V9B_REPO, 'src/experimental/v9b'));

const MODIFIED_V8D_FILES = [
  'src/experimental/w19/DeltaLocation.tsx',
  'src/experimental/w19/DeltaStory.tsx',
  'src/experimental/w19/DeltaView.tsx',
  'src/experimental/w19/visual/MasterclassResultScene.tsx',
  'src/ui/components/PracticeMatchView.tsx',
  'src/ui/components/RallyCourt.tsx',
];

for (const rel of MODIFIED_V8D_FILES) {
  copyFile(path.join(WORKSPACE, rel), path.join(V9B_REPO, rel));
}

// 4. Patch upstream src/App.tsx cleanly ONLY on /delta route (CanonicalApp untouched!)
const appPath = path.join(V9B_REPO, 'src/App.tsx');
let appSrc = fs.readFileSync(appPath, 'utf8');
const deltaBlockTarget = `  if (window.location.pathname.replace(/\\/$/, '') === '/delta') {
    return (
      <Suspense fallback={<p className="p-4 text-center" role="status">Opening your padel career…</p>}>
        <DeltaView onBack={() => window.location.assign('/')} playerEntry />
      </Suspense>
    );
  }`;

const deltaBlockReplacement = `  if (window.location.pathname.replace(/\\/$/, '') === '/delta') {
    return (
      <V9bVisualProvider defaultMode="unified_a">
        <V9bExperimentBar />
        <Suspense fallback={<p className="p-4 text-center" role="status">Opening your padel career…</p>}>
          <DeltaView onBack={() => window.location.assign('/')} playerEntry />
        </Suspense>
      </V9bVisualProvider>
    );
  }`;

if (!appSrc.includes(deltaBlockTarget)) {
  throw new Error('Could not match /delta block in upstream src/App.tsx');
}
appSrc =
  `import { V9bExperimentBar } from './experimental/v9b/V9bExperimentBar';\n` +
  `import { V9bVisualProvider } from './experimental/v9b/v9bVisualContext';\n` +
  appSrc.replace(deltaBlockTarget, deltaBlockReplacement);
fs.writeFileSync(appPath, appSrc, 'utf8');

// 5. Run static lint + vitest directly inside /tmp/v9b-git-repo (using symlinked node_modules)
fs.symlinkSync(path.join(WORKSPACE, 'node_modules'), path.join(V9B_REPO, 'node_modules'));
const lintOut = run('node scripts/lint-static.mjs', V9B_REPO);
const testOut = run(
  'npx vitest run src/experimental/v9b/v9bUnified.test.tsx src/experimental/w19/visual/masterclassVisual.test.tsx',
  V9B_REPO,
);
fs.unlinkSync(path.join(V9B_REPO, 'node_modules'));

// 6. Stage all changes and generate clean patches against exact e45b0e3415218133379627ab6640258c7e7d5915
run('git add -A', V9B_REPO);
const diffStat = run(`git diff --cached --stat ${EXPECTED_BASE}`, V9B_REPO);
const codeOnlyPatch = run(
  `git diff --cached ${EXPECTED_BASE} -- src/ public/assets/v9b/manifest.json`,
  V9B_REPO,
);
const fullBinaryPatch = execFileSync(
  'git',
  ['diff', '--cached', '--binary', EXPECTED_BASE],
  { cwd: V9B_REPO, maxBuffer: 64 * 1024 * 1024 },
);

// 7. Verify git apply --check on a fresh clean checkout of exact V8.D baseline
run(`git clone ${V8D_REF} ${CHECK_REPO}`);
run(`git checkout -b verify-apply ${EXPECTED_BASE}`, CHECK_REPO);
fs.mkdirSync(STAGE_DIR, { recursive: true });
const fullPatchPath = path.join(STAGE_DIR, 'v9b-unified-character-full.patch');
const codePatchPath = path.join(STAGE_DIR, 'v9b-code-only.patch');
fs.writeFileSync(fullPatchPath, fullBinaryPatch);
fs.writeFileSync(codePatchPath, codeOnlyPatch + '\n', 'utf8');

run(`git apply --check ${fullPatchPath}`, CHECK_REPO);
run(`git apply ${fullPatchPath}`, CHECK_REPO);
const checkStatus = run('git status --short', CHECK_REPO);

// 8. Copy assets, source files, evidence screenshots, and INTEGRATION_README.md into handover stage
copyDir(path.join(WORKSPACE, 'public/assets/v9b'), path.join(STAGE_DIR, 'public/assets/v9b'));
copyDir(path.join(WORKSPACE, 'src/experimental/v9b'), path.join(STAGE_DIR, 'src/experimental/v9b'));
copyDir(path.join(WORKSPACE, 'docs/evidence/v9b'), path.join(STAGE_DIR, 'evidence'));

const readme = `# Padel: Road to Glory — Masterclass V9.B Unified Character Handover

- **Authoritative Baseline Commit**: \`${EXPECTED_BASE}\` (V8.D PR #35)
- **Target Independent Branch**: \`${BRANCH_NAME}\`
- **Owner Final Approval**: **OPEN** (Visual integration experiment — reversible feature flag)
- **Scope**: Art & rendering ONLY. Zero gameplay, save schema, economy, loot, attribute, price, story, or navigation changes. Zero V9.A dependencies.

## Quick Apply onto V8.D (\`${EXPECTED_BASE}\`)

\`\`\`bash
git checkout -b ${BRANCH_NAME} ${EXPECTED_BASE}
git apply --binary v9b-unified-character-full.patch
npm run lint
npm test
\`\`\`

Alternatively, inspect \`v9b-code-only.patch\` for the pure TypeScript/TSX diff and copy \`public/assets/v9b/\` directly.

## Visual Flag Modes (Default: Mode A)

- \`?v9b=a\` (**Mode A — Default**): Original detailed Direction B unified athlete scaled down cleanly across Home, Athlete, Workshop, Court, Animated 4-Player Match, and Victory/Defeat results.
- \`?v9b=b\` (**Mode B**): Same exact Direction B proportions/face with minimal court readability polish (subtle dark+warm micro-rim, gentle contrast lift, and active-hitter racket lift).
- \`?v9b=c\` (**Mode C**): Art Lab II Match-LOD retained strictly as technical comparison control (NOT default).
- \`?v9b=control\` (**Control**): Exact unmodified V8.D \`MasterclassAthlete\` renderer preserved 100% intact.
- \`?v9bScale=1\` vs \`?v9bScale=1.12\`: Reversible court scale check.

## File-Level Integration Summary

\`\`\`
${diffStat}
\`\`\`

## Honest Technical & Legal Notes

1. **Animation Limitations**: Uses the existing React + SVG stack (no Spine/Rive). Idle (custom gear) & Ready use the live 8-layer modular paper-doll rig (\`512x640\`, pivot \`256,616\`) so outfits, rackets, footwear, and accessories swap live. Dynamic \`Swing\`, \`Victory\`, and \`Defeat\` states use static Direction B key-pose PNGs (Club Teal default kit); non-default equipment does not deform dynamically onto those static key-pose silhouettes without skeletal rigging or per-variant key poses.
2. **Partner Cast Reuse**: Art Lab II produced 1 detailed Hero rig (Alex), 1 detailed Partner sheet (Sofia), and 2 Rival sheets (Valeria left / Dario right). Non-Sofia partners reuse \`dir_b_sofia.png\` in this experiment until per-partner Direction B sheets are commissioned.
3. **Asset Provenance**: All 21 PNGs are reused directly from the Manager-verified Art Lab II archive (SHA256 \`088d9c945ade44bf736ad0306f02cbb115dc92553071ac57e968676fcb93ba5e\`), originally produced with AI image generation during Art Lab I & II. Commercial production usage rights and final human artist cleanup/licensing remain unresolved and must be signed off before production release.
4. **Asset Footprint**: 21 PNGs = 3,117.5 KB (~3.04 MB) total; 2,787.4 KB (~2.72 MB) core unified excluding Control C Match-LOD PNGs; 0 new npm dependencies.

## Verified Clean-Branch Checks

- Static lint: \`${lintOut}\`
- Patch \`git apply --check\` on \`${EXPECTED_BASE}\`: PASSED (${checkStatus.split('\n').length} files applied cleanly)
`;

fs.writeFileSync(path.join(STAGE_DIR, 'INTEGRATION_README.md'), readme, 'utf8');

// 9. Package verified ZIP archive using python3 zipfile + verify CRC & SHA256
const pyZip = `
import os, zipfile, hashlib
stage = ${JSON.stringify(STAGE_DIR)}
out_zip = ${JSON.stringify(OUT_ZIP)}
os.makedirs(os.path.dirname(out_zip), exist_ok=True)
if os.path.exists(out_zip):
    os.remove(out_zip)
entries = []
for root, _, files in os.walk(stage):
    for f in sorted(files):
        full = os.path.join(root, f)
        rel = os.path.relpath(full, stage)
        entries.append((full, rel))
entries.sort(key=lambda x: x[1])
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for full, rel in entries:
        zf.write(full, arcname=rel)
with zipfile.ZipFile(out_zip, 'r') as zf:
    bad = zf.testzip()
    assert bad is None, f"Corrupt ZIP entry: {bad}"
    count = len(zf.namelist())
data = open(out_zip, 'rb').read()
print(f"ZIP_OK entries={count} bytes={len(data)} sha256={hashlib.sha256(data).hexdigest()}")
`;

const zipSummary = execFileSync('python3', ['-c', pyZip], { encoding: 'utf8' }).trim();

// Clean up temporary check and stage directories (keep V9B_REPO only until cleanup step)
fs.rmSync(CHECK_REPO, { recursive: true, force: true });
fs.rmSync(STAGE_DIR, { recursive: true, force: true });

console.log(JSON.stringify({
  baseline: EXPECTED_BASE,
  branch: BRANCH_NAME,
  lintOut,
  testPassed: testOut.includes('passed'),
  diffStat,
  zipSummary,
}, null, 2));
