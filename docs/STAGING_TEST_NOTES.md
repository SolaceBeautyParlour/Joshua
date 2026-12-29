# Staging test notes

## Playable changes
The existing animated hero now uses the approved white linen, deep blue cloak, bronze armour and gold accents, warm complexion, long hair and beard, bare head and shorter cloak. Engraved chevron details are attached to the chest rig. This is a procedural approximation, not a new photorealistic mesh.

Existing chapter, combat, animation, environment, architecture, audio and VFX systems remain in the branch. Chapter landmark and secondary dressing sets are in graphics.js. The main branch has not been changed.

## Not yet integrated
- The external Egyptian warrior GLB remains a standalone preparation loader. Its scale, orientation, animation mapping and attachment points need validation before replacing the playable hero.
- High-detail researched environments are not all runtime-ready; licenses, dependencies, placement and mobile performance require validation.
- The static biblical prototypes are not a substitute for the existing animated characters.
- No physical-device performance or full browser playthrough has been verified for these latest changes.

## Testing
Use the staging Cloudflare Pages preview after its new build completes. Check the hero in the menu, movement, combat and cutscenes, and inspect chapter scenery. The previous preview URL may point to an older deployment; use the latest successful deployment for this branch.
