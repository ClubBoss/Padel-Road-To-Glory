# T06.03 Representative Art & Emotional Game Feel slice

Base: PR60 82141fba83aa3f13eb84a79bb6602353e3225085. Independent route /delta?sportfirst=bplus-sport-art-slice; Clean Sport comparison via &art=sport. Both share a separate art-slice save namespace; no old career migration. Cinematic is the provisional default, not an owner art lock. No core engine/economy/settlement/collection/save rule changes.

## Reused design evidence
- PR60: ../bplus-final-ux/ (preserved representative before/after and design evidence).
- Atlas 47.90–47.94, 47.134, 47.136, 47.141: previous art direction, UX and lean delivery.
- Existing W07, W13, masterclass visual components and public/assets/MANIFEST.json.
- ART-BIBLE.md: compact production system and asset provenance/effort.

## Screen/state map supplement (no new functionality)
| Surface | State | Art contract |
|---|---|---|
| Home | Fresh, existing housing progression, offline return | Starter room without earned trophies or invented gear; current housing and real equipped layers; CTA unchanged |
| Court | Scout, live, changeover, results | Existing score, trace, formation and choices; court visibility at changeover; true title receipt |
| Athlete | Equipped, large inventory, empty/locked slots, collection, talents, partner | Current model IDs; six item silhouettes; inherited ownership, comparison and access rules |
| Shop | Affordable purchase, reward, duplicate/collection and unavailable actions | Actual receipt and rarity; direct equip; inherited costs and permissions |
| Cross-surface | Resume, invalid save, reduced motion, EN/RU | Existing safeguards, separate namespace, preserved decisions and receipt |

## Reproduction
Run existing build and start Vite preview. Use scripts/smoke-bplus-art-slice.mjs, scripts/smoke-bplus-art-motion.mjs and BPLUS_ART_SLICE=1 scripts/smoke-bplus-refinement.mjs with the existing browser harness (PADEL_BROWSER_ROOT and SMOKE_URL). For independent PR60 control supply CONTROL_URL pointing to the exact PR60 build. Local evidence used separate PR60 and candidate builds; hosted workflow compares the unchanged PR60 route in the exact candidate bundle unless CONTROL_URL is supplied.

Local matched fixtures: seed 1796800400000; 143-set/20-owned large fixture; purchase checkpoint 8; title checkpoint 26; native housing upgrade twice. Comparison result.json: 104 records, 16 exact parity checks, zero errors, no root horizontal overflow at EN393 and RU320/150%. Includes four direct-gear checks; ordinary screenshot rows plus separate sampled frames. Eight regression cases (including concurrent settlement/purchase, prior namespace, native reward and reopen) passed. Normal-motion evidence: six browser sessions, paired across three plans, real rAF sampling and recorded shot/actor assertions; selected actual lob/smash/glass_return screenshots. This is a desktop Chromium performance observation, not device certification.

Selected PNGs are committed; complete generated evidence is available in the hosted workflow artifact after success. Motion JSON preserves frame samples; sampled frames are not a real-time video. No assertion of human preference, final production quality, or commercial readiness. Alternative B differs chiefly by palette/materials and room treatment; art quality ceiling remains to be validated by owner. Some narrow RU layouts require vertical scrolling.
