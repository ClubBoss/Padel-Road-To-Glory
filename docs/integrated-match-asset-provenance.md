# Integrated Match Raster Asset Provenance Manifest

Scope: T06.03 working-main integration candidate (`src/assets/integrated-match/*.jpg`).  
Status: **Owner-attested original project inputs; approved for working public development repository under Atlas §47.171. Commercial clearance remains OPEN (T10.07).**

> **Restriction notice:** These 12 raster JPEG assets are **not** covered by `dist/third-party-licenses.md` (which covers npm code dependencies only). The owner has authorized working public repository development with these assets based on the attestation below. This is not a commercial release authorization or a legal opinion; no independent copyright registration or exclusivity claim is made.

---

## 1. Provenance Summary

| Field | Verified Fact / Honest Disclosure |
|---|---|
| **Original source package** | Owner-supplied export archive `padel-clash-3d-animation-dec-11-2026-2-40-21-am.zip` (SHA-256 `62981039d621c4030b17a7f6d841dcb59f2df475ffee9926af192e169d2268cb`), exported from Google AI Studio app `"PADEL CLASH — Premier Arena"` (`ai.studio/apps/6cd43eec-6ff7-4119-8120-5789c3c1140d`, `metadata.json` lists `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`). |
| **Generation method** | AI-generated raster JPEG sprite sheets and indoor court backdrop created in the Owner's Google AI Studio session (filenames carry session timestamps `1796925986122`–`1796937159593`). Exact model IDs, generation seeds, and per-asset prompts were **not bundled** in the export archive and are not independently verifiable from local files. |
| **Reference inputs & provenance** | The R7 archive contains a reference preview and working image artifacts; the separate project reference pack contains original masters and project visual references. Per-asset prompt/input linkage was not bundled. Depicted subjects correspond to the project's existing fictional characters (`Alex`, `Mateo`, `Mia`, `Leo`, `Nora`, `Sam`), indoor club court, and fictional rackets (`Northglass`, `Backyard Rally`, `Graphite Pro`), The owner confirms on 12 December 2026 that all uploaded artistic references were the project’s own AI-generated materials and project screenshots, with no third-party reference materials. This is an owner attestation, not independently reconstructed per-image generation history. |
| **Applicable usage terms** | Google AI Studio / Gemini API Additional Terms of Service, effective 23 March 2026, reviewed 12 December 2026: https://aistudio.google.com/docs/terms (Use of Generated Content). Google does not claim ownership of original generated content; similar output may be generated for others, and users remain responsible for lawful use. Exact account tier and per-asset generation logs remain unverified. Not covered by repository MIT/Apache npm dependency notices. |
| **Known restrictions & unresolved rights** | 1. No verified commercial distribution license or copyright/registrability clearance on file.<br>2. Generation account tier (free vs. paid/enterprise) and exact Terms of Service version are unverified.<br>3. Upstream prompt/reference-image history is absent from the archive.<br>4. Working public repository development is owner-authorized; commercial distribution and legal review remain OPEN before release. |

---

## 2. Asset Inventory (12 JPEG Files)

All 12 files reside in `src/assets/integrated-match/` and are imported strictly by `src/experimental/integratedMatch/spriteAtlas.ts`.

| # | Filename | Dimensions | Role in Renderer | SHA-256 |
|---|---|---:|---|---|
| 1 | `indoor_padel_court_1796925986122.jpg` | `896×1200` | Indoor brick club 20×10 m court backdrop | `80bb7dee08e271b1fe02c587e015cea51dcded4d8aece90580e854e261fc0a93` |
| 2 | `alex_rear_actions_1796925987486.jpg` | `1376×768` | Alex base rear-facing idle / run / stroke sheet | `0a84977a3a84d5d00f4592230ed385c9f6c1518d67fb471b2a85a204c0e2deac` |
| 3 | `alex_front_hero_1796925989466.jpg` | `1376×768` | Alex front-facing celebration pose | `c6f1ad0d99809d2831c763a061dd449714ddb5490da2acb801f116b2aa959e52` |
| 4 | `alex_forehand_strokes_sheet_1796937149137.jpg` | `1200×896` | Alex forehand, serve, volley & overhead motion sheet | `b71991c8999c4137ddb70d747cb7ea199c568614b7dbbc49dd9141c1598def20` |
| 5 | `alex_backhand_glass_sheet_1796937153206.jpg` | `1200×896` | Alex backhand & rear-glass recovery motion sheet | `c64f13cbb2f52c31e00999560d3961b9857c8fcef68fab235e310362207415b1` |
| 6 | `mateo_rear_actions_1796925989578.jpg` | `1376×768` | Mateo base rear-facing idle / run / stroke sheet | `873f5bdfb20b59181246ef8d3570e752207f46a787f965e01866357d79dd6635` |
| 7 | `mateo_full_motion_sheet_1796937148702.jpg` | `1200×896` | Mateo extended motion, volley & glass scoop sheet | `0cc0936ee8ae37d9390ba2dcb665c82cdae8becd82aa41c65f107efe057c3c39` |
| 8 | `rivals_mia_leo_actions_1796925991294.jpg` | `1376×768` | Mia & Leo base front-facing actions sheet | `9157b6c27e46103568eceb4f257524acab1b5088671cffd84afcc73e7006eb91` |
| 9 | `mia_leo_full_motion_sheet_1796937151444.jpg` | `1200×896` | Mia & Leo extended motion & glass turn sheet | `8c8cebd19ed473ae1fe60f85a8814576fb7b0f5bbe45aa1bc5b3551be6bec866` |
| 10 | `nora_sam_rivals_sheet_1796937159593.jpg` | `1200×896` | Nora & Sam rival pair front-facing actions sheet | `2892dc283e650cfb523a2ecdf6aa3ef6f74028d31e609dfd559de3c211b06f07` |
| 11 | `padel_rackets_sprites_1796925990196.jpg` | `1200×896` | Authored upright racket sprites (Northglass, Backyard, Graphite Pro) | `8ce5e5a27e012e7cf6760c0578dbb175da144df78b8c03844deecd640285e904` |
| 12 | `rackets_pro_angles_sheet_1796937151856.jpg` | `1200×896` | Angled racket sprites sheet | `a26bb572f984f4ea391972a9dada7a381842fa7ba1d097b425dce6f15802a4b1` |

---

## 3. Clearance Actions Required Before Public / Commercial Use

1. Preserve owner attestation and original source archive hashes; no third-party references declared.
2. Review account-specific terms, generation history, and any remaining commercial rights risks before release under T10.07.
3. No production deployment or store publication is authorized by this development acceptance.
