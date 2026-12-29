# Joshua hero — approved art direction

## Character
- Cinematic realism, inspired by the visual fidelity of Assassin's Creed Origins; original character design, not a copy.
- Apparent age 30–40 (target 35); height approximately 185 cm.
- Athletic commander: broad shoulders, strong chest and defined arms, lean waist; realistic proportions, not bulky.
- Warm olive complexion, dark brown eyes, sharp features and an intense, commanding expression.
- Loose shoulder-length dark hair and a long, full dark beard. Bareheaded.

## Costume
- White/ivory linen tunic, deep blue knee-length cloak with restrained gold edge embroidery.
- Engraved bronze chestplate with weathering and subtle gold accents; avoid sculpted muscle armour.
- Leather belt and bracers; strapped leather sandals with bronze shin guards.
- Prioritize realistic material response and readable silhouette over excessive ornament.

## Implementation requirements
- Preserve existing gameplay, animation timing, controls and camera.
- Fit to existing skeleton or retarget animations; validate locomotion, attack, block, dodge, hit and recovery.
- Keep hair and cloak clipping under control; use a mobile-friendly approximation where needed.
- Provide LODs and compressed textures; target stable mobile play, with a low-cost fallback.
- Stage on this branch only. Do not replace the production hero until a playable preview is verified.
- A concept portrait is a visual reference, not a rigged or game-ready 3D asset. The final mesh, materials, rig, animation and in-game performance still require validation.
