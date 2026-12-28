# Stage 4 — Campaign content completion

Date: 28 December 2026

## Chapter sequence

| Chapter | Authored stages | Main story arc |
|---|---:|---|
| 1. The Servant of Moses | 8 | Rephidim, water from the rock, Amalek, support for Moses and the altar memorial |
| 2. The Twelve Spies | 9 | Canaan survey, Eshcol fruit, patrol evasion, report and wilderness consequence |
| 3. The Chosen Leader | 9 | Moses' final days, commission, Nebo, mourning and Joshua's preparation |
| 4. The Spies of Jericho | 8 | Rahab, patrol evasion, scarlet cord, hiding in the hills and report |
| 5. Crossing the Jordan | 9 | Consecration, ark, river crossing, twelve stones, Gilgal and Passover |
| 6. The Fall of Jericho | Legacy | Seven-day march, seventh-day circuits, wall collapse and city battle |
| 7. The Defeat at Ai | 9 | First retreat, Achan, ambush, feigned retreat, capture and memorial |
| 8. Mount Ebal and Gerizim | 8 | Assembly, valley, uncut stones, altar, offerings and covenant reading |
| 9. The Gibeonite Covenant | 9 | Envoys, provisions, discovery, oath, Gibeon and assigned service |
| 10. The Battle of Gibeon | 8 | Plea, night march, battle, long-day account, pursuit and Makkedah |
| 11. The Southern Campaign | 8 | Southern advance, engagements, route security and campaign report |
| 12. The Northern Coalition | 8 | Jabin, Merom, battle, Hazor and campaign conclusion |
| 13. Division of the Land | 7 | Shiloh, eastern tribes, survey, allotments, refuge cities and Levites |
| 14. Joshua's Final Covenant | 7 | Shechem, covenant choice, witness stone, Joshua and closing burials |

## Repairs and improvements

- Chapters 10–12 gained expanded story beats and a dialogue scene for every mission stage.
- Chapter 13 now includes cities of refuge and the Levites' towns.
- Chapter 14 now closes with Joshua's burial and the final burial notices in Joshua 24.
- Chapters 8 and 9 had an inserted mission beat without a matching inserted dialogue beat. Their dialogue arrays now include those beats, so later scenes remain aligned.
- The Shiloh and Shechem route arrays now have seven entries each. Previously the final Shechem stage could attempt to read a missing route.
- Dialogue arrays defined in the classic script are exposed through a window-owned chapter dialogue registry. The Three.js module reads that registry rather than referring to lexical constants in another script; this avoids cross-script ReferenceError failures.
- A campaign audit reports stage counts, dialogue coverage and route coverage. The browser test starts the final stage in Chapters 10–14.

## Accuracy and scope

Dialogue is original paraphrase, not a verbatim Bible translation. Fictionalized commanders and encounters are labelled as gameplay adaptations. The long-day passage is presented as the account in Joshua describes it. The landscape scenes are artistic representations, not archaeological reconstructions.

Chapter 6 remains a separate legacy experience rather than being rewritten into the newer mission director. It contains the seven-day march and the Jericho battle sequence.

## Verification boundary

The CI test uses headless Chromium at a 390×844 viewport with software WebGL. It checks campaign structure, dialogue/route coverage, final-stage entry for Chapters 10–14, environment loading, imported soldier animation, audio, VFX and training combat. It does not yet complete every chapter uninterrupted or test save/reload through a full campaign. Physical Android FPS, touch response, thermals and battery use remain unverified.
