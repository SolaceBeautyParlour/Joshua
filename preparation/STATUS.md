# Asset preparation — 29 December 2026

This is a staging branch only. No changes to the live game or main branch.

## Warrior
- Original rigged GLB: 23,579,268 bytes.
- Prepared mobile texture variant: 7,047,380 bytes (70.1% smaller).
- Five meshes, one skin, ten named animation clips retained.
- Normal maps kept at 1024px; base-color and packed maps reduced to 512px. PNG images converted to JPEG (lossy); visual comparison still required.
- Standalone loader/controller: warrior-loader.js. It validates clip names and presence of skinned meshes, clones the skeleton, and provides playback controls.
- Asset URL is external, not a permanent repository asset. CORS and HTTP 200 checked at preparation time. Copy to repository or durable approved hosting before production.
- Animation quality, alignment, weapon attachments, player/cinematic integration and physical-device performance are NOT verified.

## Other characters
- Biblical prototype Joshua, Caleb, Moses, Rahab, priest, villager and soldier GLBs are static (no skin or animation); not ready to replace animated actors.
- Human-base candidate has one skin and four clips (idle, run, walk, wave); compatibility and visual quality not established.
- Existing Quaternius enemy system remains unchanged.

## Environments and architecture
- Existing repository contains nature/mint trees, rocks, grass, dunes and architecture/mint buildings; see their source files for provenance.
- High-detail researched vegetation and terrain are in researched-batches-1-3. These are not all runtime-ready: external glTF dependencies and large geometry need optimization and testing.
- Existing Jericho/Gibeon architecture and chapter lighting are already wired; other scenery uses existing chapter systems.
- No new environment or architecture replacements have been validated in-game in this pass.

## Release gates
1. Confirm source licenses and redistribution rights for all new assets.
2. Visually compare optimized warrior to original; refine combat clips and verify feet, orientation, hand attachments and scale.
3. Select hero and NPC variants; test animation controller with actual gameplay and cinematics.
4. Optimize and visually inspect selected vegetation, architecture and terrain; place with collision-safe footprints and fallback.
5. Test all chapters, save/load, mobile memory and real-device frame rate.
6. Only then merge and deploy. No deployment performed.

## Staging preview
- Preview build trigger commit created on `asset-prep-20261229` only. Production `main` and the live GitHub Pages site are untouched.
