# Chapter One — The Servant of Moses

Chapter One is playable from New Game or Chapter Select. Its eight stages lead from the arrival at Rephidim through the spring, the battle, the return to Moses and the altar memorial.

## Sequence

1. Follow the camp route into Rephidim.
2. Gather with the people and hear their complaint.
3. Approach the rock with the elders. The strike and spring scene plays on arrival. The scene can be skipped.
4. Hear Moses' charge to Joshua.
5. Complete the three battle waves. Moses' raised hands provide a gradual stamina and power benefit.
6. Complete the fictional commander encounter, then return to the hill and remain near Aaron and Hur to coordinate support.
7. Return to Moses.
8. Visit the altar and complete the chapter. Chapter Two unlocks and becomes the next saved checkpoint.

The spring, supporting characters and altar use procedural animation. The commander, waves, rewards and hill interaction are gameplay adaptations. The story is a paraphrase of Exodus 17:1–16.

## Checkpoints

The game saves at the start of each stage. Continue restores the chapter, stage, statistics and power after a page reload. An interrupted encounter or cutscene restarts from its stage checkpoint. Completing the chapter saves Chapter Two at its first stage.

## Verification

Run the timing tests with `node --test tests/rephidim-director.test.mjs`.

For the browser progression test, install `playwright` and `three@0.160.0` with npm, then install Chromium with `npx playwright install chromium`. Run `node tests/chapter-one-browser.mjs`. An existing Chromium-compatible browser can be selected with `--browser <path>`.

The browser test exercises the actual campaign director, scene completion and skip, checkpoint reload, all waves, hill coordination, chapter completion and the Chapter Two handoff. It accelerates simulation, moves the player to waypoints and applies test damage. It does not measure combat balance, touch feel or device performance. Those still require a human playthrough on the target device.
