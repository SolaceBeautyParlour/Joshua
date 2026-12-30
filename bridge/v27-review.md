# V27 animation refinement

The review covers the original three-shot Rephidim performance. The V25 master remains unchanged.

## Changes

- Filtered local joint rotations within each shot, with stronger smoothing on hands and the upper body.
- Added small gaze, neck, spine and finger adjustments for walking, reaching and the raised-arm gesture.
- Corrected foot contacts using short, weighted IK anchors and a small shift toward the supporting foot.
- Reframed the water-shot entrance and widened the shot to keep the feet visible.
- Rendered 96 frames at 24 fps. The Blender render is 720 × 405. The review video crops one row for H.264 compatibility.

## Review and limitations

The contact metrics in `v27-result.json` measure mean ankle displacement between consecutive source-classified contact frames. They are an indicator of foot drift and can include legitimate foot roll. Five leg solves reached their length limit in the preview. The motion is procedural and still needs review in playback. Facial acting and cloth simulation remain unfinished. The Moses scene and other game animations have not received this pass.

## Reproduce

Run `bridge/agent_v27.py --blender <path-to-blender>` with FFmpeg on PATH and a GitHub token with repository access. Add `--no-publish` to keep the output local. The V25 master must be present in `Documents/JoshuaBlenderBridge/outputs/v25/rephidim_v25.blend`. The agent verifies the pipeline blob before rendering. The editable V27 Blender file is saved in the local V27 output folder.
