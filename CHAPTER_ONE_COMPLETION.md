# Chapter One — The Servant of Moses

Chapter One combines a playable eight-stage campaign with a captioned story film. Select **Watch Chapter One film** from the main menu to open the video. Select **New game** to play from the beginning, or use Chapter Select and Continue for unlocked stages and saved progress.

## Story and play

1. Follow the camp route into Rephidim.
2. Gather with the people and hear their complaint.
3. Approach the rock with the elders. Moses strikes the rock, the spring opens, and the witnesses approach the water.
4. Hear Moses' charge to Joshua.
5. Complete the three battle waves. Moses' raised hands provide a gradual stamina and power benefit.
6. Complete the fictional commander encounter, then return to the hill and remain near Aaron and Hur to coordinate support.
7. Return to Moses.
8. Visit the altar and complete the chapter. Chapter Two unlocks and becomes the next saved checkpoint.

The story paraphrases Exodus 17:1–16. The commander, waves, rewards and hill interaction are gameplay adaptations.

## Animation and film

The playable scenes use three moving camera shots per stage, timed staff motion and spring effects, approaching witnesses, and two-joint arm targeting for Aaron and Hur. Walking characters use foot planting where enabled. The movie is rendered from the same game scenes and includes captions and existing ambient and splash effects. Its animation is sampled on twos at 12 frames per second and presented at 24 frames per second. It has no recorded dialogue.

The film is stored at `assets/cinematics/chapter-one/chapter-one.mp4`. The menu player supports native video controls and Escape to return to the menu.

## Checkpoints

The game saves at the start of each stage. Continue restores the chapter, stage, statistics and power after a page reload. An interrupted encounter or cutscene restarts from its stage checkpoint. Completing the chapter saves Chapter Two at its first stage.

## Verification

Run the timing and camera tests with

```sh
node --test tests/rephidim-director.test.mjs tests/rephidim-performance.test.mjs
```

For the browser progression test, install `playwright` and `three@0.160.0` with npm, then install Chromium with `npx playwright install chromium`. Run `node tests/chapter-one-browser.mjs`. An existing Chromium-compatible browser can be selected with `--browser <path>`.

The browser test exercises the campaign director, scene completion and skip, checkpoint reload, all waves, hill coordination, chapter completion and the Chapter Two handoff. It accelerates simulation, moves the player to waypoints and applies test damage. Combat balance, touch feel and device performance still require a human playthrough on the target device.

## Render the film

Install Playwright, Three.js 0.160.0, Chromium and FFmpeg with H.264 and AAC support. The renderer needs the game's existing audio assets. Use an empty output directory.

```sh
npm install --no-save --no-package-lock playwright three@0.160.0
npx playwright install chromium
node tools/render-chapter-one-film.mjs --fps 12 --playback-fps 24 --out artifacts/chapter-one-film
```

The renderer writes numbered JPEG frames, a scene timing report and the MP4. Use `--browser <path>` and `--ffmpeg <path>` to select installed executables. Use `--stage 2` for a water-scene preview in a separate output directory. The default sample rate is 24 fps when `--fps` is omitted. Rendering uses a headless browser and can take a substantial time on software graphics.
