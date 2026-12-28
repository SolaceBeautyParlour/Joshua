# Stage 5 — Gameplay, Combat and AI

Date: 28 December 2026

## What changed

- Added three deterministic campaign enemy roles:
  - **Vanguard:** balanced health, movement, reach and attack timing.
  - **Flanker:** lower health, faster movement, shorter reach and quicker attacks; uses a wider orbit when seeking an opening.
  - **Spearman:** moderate health and movement, longer attack reach, heavier damage and a slower, more readable wind-up.
- Campaign enemy health and damage now scale gradually by chapter, capped at 32% above the opening chapter. Training targets and commander health are not scaled by this rule.
- The existing attack telegraph, dodge/parry windows, attack-slot reservation, spacing, knockback and boss techniques remain in place.
- Existing commander phases and six authored commander techniques remain intact.
- Added a read-only combat status hook for automated verification.
- Extended the gameplay smoke test to start a later campaign encounter and verify role variety, role stat differences, difficulty scaling and commander pattern registration.

## Mobile and compatibility policy

The role system uses lightweight state and movement adjustments. It does not add navigation meshes, per-frame path searches, extra physics bodies or new imported models. Existing imported-soldier quality caps and procedural fallback remain unchanged. Chapter 6's legacy sequence and the training dummy behaviour are preserved.

## Verification boundary

The automated test checks that the campaign encounter spawns all three roles with valid stats and that the later-chapter difficulty multiplier stays within its cap. The existing smoke suite continues to cover startup, chapter environments, campaign structure, imported animations, audio, VFX and training physics.

This stage is not a claim of full manual combat balancing, all boss fights played end-to-end, or physical Android performance testing. Those remain part of the final QA and mobile optimisation stages.
