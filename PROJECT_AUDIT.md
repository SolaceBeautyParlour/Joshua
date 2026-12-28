# Joshua – The Promised Land: Technical Audit

Audit date: 28 December 2026  
Repository: `SolaceBeautyParlour/Joshua`  
Branch: `main`

## Executive verdict

The project is a working Three.js browser-game prototype with a real character/animation system, chapter-specific procedural scenery, a playable legacy Jericho sequence, a developing 14-chapter campaign, audio, visual effects, touch controls and browser-based smoke tests.

It is **not yet a finished 14-chapter game**. The biggest risks are uneven chapter depth, disconnected asset-library content, and a test suite that does not yet play every chapter or verify a complete campaign run.

## Verified systems

- **Character system:** `humans.js` builds and animates skinned characters from `chars.json`. The data contains five body variants (hero, elder, soldier, brute and woman) and a 19-bone skeleton. This is an active procedural character system, not proof that every downloaded character GLB is integrated.
- **Animation:** the active procedural system includes locomotion, combat, guard, dodge, hurt, airborne and downed poses. Imported animation files in the repository are not automatically part of this runtime system.
- **World/scenery:** `graphics.js` supplies procedural sky, ground, terrain materials, vegetation, camp props and chapter dressing. The chapter code also builds several bespoke landmarks and environments.
- **Campaign:** the chapter select contains 14 entries. Chapter 6 uses the separate legacy Jericho sequence; the other chapters use the newer campaign director. Mission definitions currently exist for chapters 1–5 and 7–14.
- **Audio:** `audio.js` maps gameplay, movement, ambience and UI clips and decodes them on demand.
- **VFX:** three Kenney particle textures (fire, magic and dirt) are actively loaded by the main game.
- **Mobile controls/settings:** touch movement, camera drag, combat buttons, quality settings, battery saver and dynamic resolution are present.
- **Saving:** local storage is used for settings, unlock progression and mission/checkpoint data. Full restore behaviour still needs end-to-end verification.

## Campaign coverage found in code

| Chapter | Current structure | Audit note |
|---|---|---|
| 1 Rephidim | 8 mission stages | Most developed new-campaign sequence |
| 2 Twelve Spies | 8 stages | Story and exploration sequence |
| 3 Chosen Leader | 3 stages | Short; needs fuller narrative/gameplay |
| 4 Spies of Jericho | 4 stages | Has a bespoke Rahab/scout sequence |
| 5 Crossing the Jordan | 4 stages | Bespoke river and ark environment |
| 6 Fall of Jericho | Separate legacy sequence | Not in the newer `missions` table |
| 7 Defeat at Ai | 5 stages | Has AI/encounter logic |
| 8 Mount Ebal and Gerizim | 7 stages | Bespoke altar and assembly sequence |
| 9 Gibeonite Covenant | 8 stages | Council and travel sequence |
| 10 Battle of Gibeon | 5 stages | Combat campaign sequence |
| 11 Southern Campaign | 6 stages | Combat campaign sequence |
| 12 Northern Coalition | 6 stages | Combat campaign sequence |
| 13 Division of the Land | 4 stages | Short, mostly narrative/exploration |
| 14 Final Covenant | 4 stages | Short, mostly narrative/exploration |

Chapter count and stage count alone do not establish that every objective is complete, balanced or fun. Each chapter must be played through and checked.

## Asset library versus runtime integration

The repository contains substantial downloaded collections: character GLBs and prototypes, animation GLBs, architecture, nature, Poly Haven environment assets, HDR environments, VFX, audio and researched batch collections.

**A file being present in GitHub does not mean the game loads it.** The active runtime demonstrably uses the procedural character and scenery systems, the three VFX textures, and mapped audio clips. The existing smoke test also checks two imported biblical models during the opening chapter. Remaining imported models, animation libraries, HDR maps and audio files need an explicit integration audit before being counted as gameplay content.

## Automated test baseline

The latest GitHub Actions gameplay/audio smoke test passed on 28 December 2026. Its Playwright test uses a 390×844 headless Chromium viewport with software WebGL. It checks page/renderer/player startup, selected asset URLs, one audio decode, the two opening imported models, mapped audio loading/playback, three VFX textures, training-battle startup, jump physics and browser errors.

It does **not** currently verify:
- all 14 chapters start and finish;
- every mission stage advances correctly;
- chapter transitions and unlocks;
- save/restore after reload;
- every character/animation pairing;
- real Android WebGL performance, touch feel, battery use or speaker output.

A successful desktop headless test is not a physical Samsung Galaxy A17 test.

## Risks and work order

1. Add campaign-wide automated coverage and verify save/unlock/transition behaviour.
2. Complete the short/underdeveloped story chapters and make all chapter endings/progression coherent.
3. Integrate and validate selected character models and animation clips against the active character rig; do not import incompatible assets just because they are available.
4. Integrate the best environment/architecture/HDR assets into the correct chapters, with mobile-safe fallbacks.
5. Expand combat/AI and mission variety after the full chapter content is in place.
6. Finish visual effects, audio coverage, HUD and cinematic polish.
7. Profile and optimise on the target Android device, aiming for stable 30 FPS.
8. Play every chapter from start to finish, fix defects, and verify the published GitHub Pages build.

## Audit boundary

This is a source/repository and CI audit, not a claim of full campaign playtesting. No physical-device test or complete 14-chapter playthrough was performed as part of this audit.


## Stage 3 implementation update — 28 December 2026

The environment integration now has fourteen chapter-specific landscape profiles, biome-specific ridge palettes and edge vegetation, and no generic pyramid backdrop. High quality loads the researched mudbrick/courtyard models in the Jericho and Gibeon settlement chapters. Six chapter-mapped HDR skies are lazy-loaded for High quality; Medium/Low and battery-saver use the procedural environment. The chapter teardown now resets the cached imported-model promise so later chapters do not silently skip their model loads. See `ENVIRONMENT_WORLD_BUILDING.md` for the chapter map, model choices and mobile policy. Full chapter-by-chapter browser verification is now included in the gameplay smoke test; physical-device testing remains outstanding.


## Stage 4 — Campaign content expansion — 28 December 2026

The shorter campaign arcs have been expanded and all chapter mission sequences now have authored dialogue coverage. Chapters 10–12 each have eight stages, Chapter 13 has seven land-allotment stages, and Chapter 14 has seven covenant/conclusion stages. The extra inserted beats in Chapters 8 and 9 now have matching dialogue, correcting their previous off-by-one scene mapping. The Shiloh and Shechem routes now have a waypoint definition for every stage; previously the final Shechem mission could request a missing route.

Chapter 6 remains the separate legacy Jericho experience (seven-day march, wall collapse and city battle) and is not counted as a mission array in the newer campaign director.

A campaign audit hook and browser checks now verify:
- all fourteen chapter entries exist;
- every newer-campaign mission has dialogue coverage;
- Chapters 10–14 have complete dialogue arrays;
- Chapters 13–14 have route data for every mission stage;
- the final mission stage of Chapters 10–14 can be started without an immediate runtime error;
- the previous environment, imported character, audio, VFX and training checks still run.

This is content/structure and stage-entry verification, not a full manual playthrough of every waypoint, combat encounter, save/reload, or ending. The final GitHub Actions result and published Pages build must pass before calling the stage deployed. Physical Android performance and touch testing remain outstanding.
