# Stage 3 — Environment and World-Building Integration

Date: 28 December 2026

## What is now active in the game

- Fourteen named world profiles give each campaign location its own distant-ridge palette, vegetation density, palm placement and landmark dressing.
- Pyramid silhouettes have been disabled. They were an inaccurate generic backdrop for the Joshua-era Canaan locations.
- High quality uses the researched-village GLBs in the Jericho and Gibeon settlement outskirts:
  - Jericho: courtyard house and mudbrick house.
  - Gibeon: courtyard house and mudbrick granary.
- The other chapters continue to use their small biblical landmark GLBs and chapter-specific procedural structures.
- Six Poly Haven HDR skies are wired to the chapter environment. They are loaded on demand, converted to PMREM for PBR reflections, and only one converted HDR environment is retained at a time.
- Medium/Low quality and battery-saver mode use the existing procedural environment map instead of loading HDR files.
- If an HDR fails to load, the game keeps the procedural lighting and logs a warning; it does not block the chapter.
- Imported village models are cached and loaded only for the active chapter. The existing procedural scenery remains the fallback.

## Chapter landscape profiles

1. Rephidim — Sinai desert ravine.
2. Valley of Eshcol — vineyard hills.
3. Plains of Moab — dry plateau.
4. Jericho — oasis and hill town.
5. Jordan — river valley.
6. Jericho — fortified city.
7. Ai — central highlands.
8. Mount Ebal — limestone country.
9. Gibeon — foothill settlement.
10. Gibeon — hill country.
11. Southern campaign — southern hill country.
12. Northern coalition — northern lake and hill country.
13. Shiloh — central highlands.
14. Shechem — oak country.

These are art-direction profiles, not claims that the game reproduces exact archaeological site plans.

## Important implementation repair

The chapter root previously retained its first `biblicalModelsPromise` after the chapter objects were cleared. Starting a later chapter could therefore skip its model load and leave that chapter without imported scenery. Chapter teardown now clears the promise and group references before the next chapter is built.

## Asset size and mobile policy

The three researched village models are approximately 246 KB, 1.1 MB and 897 KB. They are used only in the two relevant settlement chapters and only at High quality. Low/Medium quality keeps the smaller biblical GLB set. HDR files are also lazy-loaded and replaced rather than accumulated.

The larger Poly Haven nature/terrain models were not bulk-loaded: their multi-megabyte payloads would add unnecessary memory and download cost on mobile. Existing procedural rocks, shrubs, grass, ridges and palms remain the mobile-friendly terrain system.

## Verification

The gameplay browser smoke test now checks:
- all six HDR files are served;
- all three researched-village GLBs are served;
- HDR loading succeeds for every chapter environment;
- all fourteen chapter environments start and load their expected imported models;
- the Jericho and Gibeon high-quality model selections are correct;
- the existing character, audio, VFX and training-combat checks still pass.

The automated test uses headless Chromium at a 390×844 viewport with software WebGL. It is not a physical Samsung Galaxy A17 test. Real-device FPS, touch feel, thermal behaviour and battery use still require testing on the phone.
