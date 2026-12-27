# Joshua: free 3D asset sourcing

Target: browser game, mobile first. Prefer GLB (glTF 2.0), local assets and documented licenses. These are candidates, not imported or verified game-ready assets.

## Sources
- Quaternius Medieval Village MegaKit: https://quaternius.com/packs/medievalvillagemegakit.html — CC0; modular architecture, stylized rather than historically accurate. A portion is free; check the download tier.
- Poly Haven: https://polyhaven.com/models — CC0; environment objects. https://polyhaven.com/textures — CC0 surface materials.
- ambientCG: https://ambientcg.com/ — CC0 materials.
- Kenney: https://kenney.nl/assets — check individual pack licenses; lightweight props.
- Sketchfab: https://sketchfab.com/3d-models?features=downloadable — filter downloadable and CC0 or CC BY; record attribution and check individual license.
- Mixamo: https://www.mixamo.com/ — animation and rigging; check Adobe terms for game use and do not redistribute raw assets as a standalone library.

## Selection and integration
1. Check each asset's actual license and provenance; record creator, source URL, license, attribution and modifications in an asset manifest.
2. Prefer historically appropriate Bronze/Iron Age Levantine references; medieval architecture is not a historical substitute.
3. Inspect meshes, textures, skeletons, animation clips and scale before import. A static model is not a playable animated character.
4. Optimize geometry, materials and texture sizes for mobile; test on real devices. Reuse instanced scenery.
5. Store approved optimized assets locally in the repository or an appropriate asset host. Verify CORS and licensing if using remote assets.
6. Test loading, fallback rendering, gameplay and performance before replacing existing models.

## Verified shortlist (source pages)

- [Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html): CC0, 11 stylized modular characters, 24 animations; FBX/OBJ/glTF/Blend listed. Candidate NPCs, not realistic biblical clothing.
- [Ultimate Modular Ruins](https://quaternius.com/packs/ultimatemodularruins.html): CC0, 90 models, modular ruins, props and animated character. FBX/OBJ/Blend.
- [Modular Medieval Buildings](https://quaternius.com/packs/modularmedievalbuildings.html): CC0, 30 building pieces, FBX/OBJ/Blend. Adapt architecture; medieval is not biblical.
- [Medieval Village MegaKit](https://quaternius.com/packs/medievalvillagemegakit.html): CC0, 300+ pieces in full kit; only a portion is free. Check tier before downloading.
- [Rock Face 02](https://polyhaven.com/a/rock_face_02): CC0, photogrammetry-style cliff model candidate for wilderness.
- [Stone Block Wall](https://polyhaven.com/a/stone_block_wall): CC0 PBR texture, not a 3D building.
- [Old Stone Wall](https://polyhaven.com/a/old_stone_wall): CC0 PBR texture for weathered masonry.
- [Goegap](https://polyhaven.com/a/goegap): CC0 desert HDRI for lighting/background; not traversable terrain.

These are source-page checks, not downloaded or tested imports. Use 1K textures initially for mobile, and keep source license and attribution records. Do not ship unoptimized high-resolution source packs. No paid purchases authorized.
