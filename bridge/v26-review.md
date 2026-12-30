# Moses strikes the rock — V26 cinematic study

A five-second, 24 fps scene for Joshua. The sequence cuts from Moses raising and striking the rock to the emerging spring, then to six people approaching the water.

## Review

- Render: 640 × 360, 120 frames, Cycles, 3 samples with denoising.
- The strike lands at frame 36. Two-hand staff targets and a weighted spine pose support the gesture.
- A procedural water jet, shallow shoreline, moving foam, droplets and ripples establish the spring.
- Six staggered routes use the existing walking rig and foot-contact work. Linen wraps help distinguish the crowd.
- Three camera setups cover the strike, spring and gathering.

## Limitations

This is a cinematic study. Water uses animated geometry and particles, and the crowd shares a rig and walking source. Facial acting, detailed hand articulation, fluid simulation and final-resolution rendering remain future work. Review the grip and foot contacts in motion before production use.

## Reproduce

Run `bridge/agent_v26.py --blender <path-to-blender>` with ffmpeg on PATH and a GitHub token with repository access. Use `--no-publish` to keep the result local. The agent requires the V25 master in `Documents/JoshuaBlenderBridge/outputs/v25/rephidim_v25.blend` and verifies the pipeline blob before rendering. The editable Blender file is written to the local V26 output folder.
