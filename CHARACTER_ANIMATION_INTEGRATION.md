# Character and animation integration

## Runtime character pipeline

The gameplay combat soldier now uses the Quaternius modular character rig instead of relying exclusively on the procedural soldier mesh.

- Base character: `assets/characters/quaternius/characters/man.glb`
- Peasant clothing set: `assets/characters/quaternius/wear/man/peasant.glb`
- Both assets use the same 65-joint Quaternius skeleton.
- The outfit's skinned mesh primitives are rebound to the base character skeleton, so one animation mixer drives the full dressed character rather than two competing rigs.
- A sword and shield are attached to the right- and left-hand bones.
- Meshopt decoding is configured before loading the compressed GLB assets.

## Imported animation set

Nine selected CC0 clips are loaded from `assets/final-animations/GLB/`:

| Runtime action | Imported clip |
|---|---|
| Idle | `Idle_relaxed` |
| Walk | `Walk_forwards` |
| Run | `Run_jog_forwards` |
| Attack | `Sword_slash` |
| Block | `Block_with_the_sword` |
| Dodge | `Dodge_roll` |
| Death | `Death_fall_backwards` |
| Recovery/get up | `Move_get_up_from_the_ground` |
| Hurt | `Hit_knockback` |
| Talk/command | `Idle_talking` |

The animation GLBs include a larger KinemIQ skeleton. The runtime filters clips to the matching major Quaternius bone names. Finger tracks and root-motion position tracks are excluded; enemy movement remains controlled by the existing combat AI. The get-up clip retains its pelvis translation track so a knocked-down soldier can rise back to standing.

## Runtime use and mobile fallback

- Regular combat soldiers use the imported character when the asset library has finished loading.
- The player hero, named biblical cast and bosses retain the existing procedural character system. This preserves their existing custom equipment and avoids a risky campaign-wide rig replacement.
- Imported soldiers are capped at two simultaneously on High quality, one on Medium, and zero on Low. Additional soldiers use the procedural fallback.
- If a model or animation fails to load, the game continues with the procedural soldier rather than blocking startup.
- Each imported character has its own cloned skeleton and animation mixer; geometry and materials are shared where safe.

## Verification

The browser smoke test checks:
- base model and peasant outfit are served and loaded;
- outfit mesh parts are attached to the shared skeleton;
- all ten selected clips load;
- a training enemy is created using the imported rig;
- the imported skeleton is present and its sword attack action can be played;
- the existing jump, audio, VFX and opening-chapter checks still pass.

This is an automated desktop Chromium test at a phone-sized viewport. It does not replace visual inspection or physical-device performance testing on the Samsung Galaxy A17.

## Asset sources and licences

- Quaternius modular character assets: see `assets/characters/quaternius/SOURCE.txt` (CC0 1.0).
- KinemIQ / Quaternius animation assets: see `assets/final-animations/SOURCE.txt` (CC0 1.0).
