# Masterclass X — net initiative

Research candidate: P1, causal_v3. Route /delta/?sportfirst=6. Prior routes and storage keys are preserved. No production merge or economy, rival, threshold or progression changes.

## Decision
P0 is a simpler comparison, not a public route. P1 is preferred for causal research, not promotion over VII. Ordinary, Common-only and optimized accessibility are preserved in fresh and known cohorts; low-engagement remains a risk. Do not infer human enjoyment or commercial performance. No additional calibration after the fresh cohort.

## Evidence
- evaluation-plan.md and frozen-engine.sha256: prespecified fresh cohort and engine freeze.
- architecture-initial.json: initial IX/P0/P1 and seven targeted ablations, 76,032 sets. p1-calibration.patch records the P1 refinement and trace fixes; the initial matrix is historical evidence.
- final-matrix.json: 17,280 final P1 sets and 114,688 controlled inputs; both pairs, five builds, four stages, three rivals, three partners, three tactics. Stage projections are diagnostic, not changes to career rivals.
- fresh-{baseline,candidate,calibrated,p0,net}.json: 120 careers per engine (24 per policy), 144 settled sets per career. Total 600 careers and 86,400 settlements. Fresh seed base 1796600097193, six seeds per build.
- ix-diagnosis, p0-original, p0-known2, p1-original, net-known2, p1-final-original and p1-final-known2: known-cohort evaluation and detailed career telemetry.
- calibrated-adaptive, net-adaptive, baseline-bridge, calibrated-bridge, net-bridge: optional decision-policy diagnostics, not shipped automatic behaviors. Adaptive P1 uses the initial P1 variant.
- mastery-calibrated and mastery-net: extended optimized careers, 288 sets; first 144 overlap original cohort. Active objective attempts stop on achievement; not matched independent set rates. V3 unchanged. All-action and normalized objective comparisons are diagnostics only.
- comparator-parity.json: exact historical checkpoint/reward fields reproduced for VII/VIII/IX, and final X outcomes reproduced after trace corrections.
- browser.json and EN/RU PNGs: local Chromium actual net cue, draft resume, exactly-once settlement, cross-tab race and comparator isolation. Not human or physical-device validation.
- storage-performance.json: standalone local desktop timings, 64 fresh drafts per tested engine; no device-performance claim.

Large JSONs are losslessly compressed with gzip -n -9; use gzip -dc to inspect. All counts are deterministic simulated evidence, not human metrics.

## Reproduction
From repository root with frozen dependencies installed:
- npm run typecheck; npm run lint; npm test; npm run build
- npx tsx scripts/check-net-initiative.ts --net-only (final P1 matrix; without flag recomputes comparisons with current final P1, not the historical initial P1)
- npx tsx scripts/check-athlete-kit.ts --sporting-net --fresh (also --sporting-baseline, --sporting-candidate, --sporting-calibrated, --sporting-p0)
- Omit --fresh for original cohort; --heldout selects the second known cohort. --telemetry adds detailed per-match diagnostics. --adaptive or --bridge test optional low policies. --mastery --telemetry extends optimized careers.
- npx tsx scripts/check-net-storage.ts
- Serve built dist locally on port 4699; run node scripts/smoke-net-initiative.mjs with SMOKE_URL and PADEL_BROWSER_ROOT pointing to the installed Playwright package.

## Limitations
P1 consumes actual possession and ball state for legal action selection and terminal resolution. It is not individual-player movement physics. Legacy contexts still resolve outside P1. Closing contest is bounded and its terminal reply is not independently sampled. V3 counts a primary evaluated action per point, not every later successful defensive action. Historical full settled inputs remain only partially verifiable. Controlled and matrix samples reuse seed clusters; stage/partner aggregation is not population evidence. Low policy is a stress test, not actual casual behavior. Storage payload is larger than IX. No new talent economy, equipment system, or reward changes.
