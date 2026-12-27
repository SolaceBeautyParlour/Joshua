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
