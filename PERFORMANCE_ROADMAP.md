# Joshua — Performance and Production Roadmap

Updated for rendering optimization commit 4898bca, mobile-test commit 8aa57f, chapter cleanup commit 55bb465, and the current LOD/chunking/binary-payload pass.

## Current optimization pass

Implemented in this pass:
- Mobile and desktop pixel-ratio caps are now tuned separately.
- Adaptive resolution targets 50 FPS on touch devices and 55 FPS on desktop, with a slower recovery ramp to avoid quality oscillation.
- Static scenery from the procedural batching system and imported landmarks only casts dynamic shadows on High; Low and Medium retain receiving shadows and character shadows.
- Texture anisotropy follows the quality preset instead of always requesting high filtering.
- Planar river reflections are opt-in and use a smaller render target.
- The in-game diagnostics report target FPS and CPU frame submission time.
- Browser smoke tests verify the new diagnostics and reflection default.
- Chapter transitions release uniquely owned chapter geometry and evict imported landmark GLBs only after all active roots release them.
- Stale asynchronous chapter loads are invalidated when a chapter is cleared; chapter-scoped scenery animation callbacks are removed instead of accumulating.
- Regression coverage reloads the same chapter twice and checks that callback count, cached model count, and geometry count remain bounded.
- Procedural environment batches are grouped into spatial chunks with their own bounding spheres, allowing renderer frustum culling to reject unseen scenery regions.
- Ambient NPC and enemy skeletal pose updates use distance tiers; close actors remain full-rate while remote actors update at lower visual frequencies. Movement, AI, collisions, hit detection and mission logic remain full-rate.
- Imported skinned soldiers receive conservative animated-character bounds and can be frustum-culled rather than forcing every outfit mesh to render.
- Character vertex data is delivered as a raw binary file beside compact JSON metadata, avoiding Base64 expansion and JavaScript Base64 decoding on startup.

Not yet claimed complete: measured player-device FPS improvement, visual review of every scene, full LOD asset variants, compressed texture delivery, and campaign-wide memory profiling.

## Phase A — Performance and visual optimization

1. Establish repeatable desktop, midrange mobile, and budget mobile benchmarks.
2. Audit draw calls, triangle counts, texture memory, shader compilation, and CPU frame time.
3. Finish distance-based LOD for characters, props, and landmarks where alternate meshes are available.
4. Extend spatial chunking and distance/visibility culling to all remaining non-interactive scenery and off-screen ambient actors.
5. Improve chapter streaming and dispose assets only after confirming they are not shared by caches.
6. Add compressed texture delivery (KTX2/Basis where supported) with fallbacks.
7. Tune post-processing, shadow distance, reflection cadence, and particle budgets by quality tier.
8. Run all 14 chapter scenes through browser smoke and manual visual/performance checks.

## Remaining production stages

1. **Asset integration:** finish selected model, material, texture, rig, collision, and licensing checks.
2. **Characters and animation:** upgrade Joshua and principal cast, improve movement transitions, facial presentation, equipment, and enemy variety.
3. **Combat:** refine hit reactions, combo readability, impact feedback, camera response, and input latency.
4. **AI and bosses:** improve tactical roles, navigation, attack selection, boss phases, and difficulty balance.
5. **Campaign:** validate all 14 chapters, objectives, checkpoints, scene continuity, and progression.
6. **Cinematics:** improve camera blocking, dialogue staging, character close-ups, transitions, and story pacing.
7. **Environment and lighting:** improve architectural materials, terrain variation, atmosphere, weather, water, and chapter identity.
8. **Audio:** complete ambience, combat feedback, cinematic music, mixing, and the existing no-footsteps decision remains in effect.
9. **HUD and controls:** polish combat feedback, scaling, accessibility, keyboard, controller, and touch input.
10. **Main menu:** complete the deferred redesign, chapter selection, settings, save/continue, and loading presentation.
11. **Training and arena:** add tutorial flow, practice opponents, combo tests, ability practice, and boss replay.
12. **Campaign QA:** complete all chapters, regression tests, save tests, browser compatibility, and bug triage.
13. **Release optimization:** reduce initial payload, lazy-load chapters, tune caching, memory, and mobile browser compatibility.
14. **Release polish:** final balance, accessibility, visual/audio consistency, deployment checks, tagged backup, and release audit.

## Acceptance rules

- Do not call an optimization successful until it is measured on representative hardware.
- Do not remove a gameplay feature merely to improve a synthetic benchmark.
- Keep the current campaign and control scheme intact unless a change is explicitly approved.
- Keep the main-menu redesign deferred until Stage 10.
- Keep footsteps disabled unless explicitly restored.
- Preserve recoverable commits and run browser tests after each coordinated batch.
- Separate code-test success from visual acceptance and real-device performance claims.

## Target performance (goals, not guarantees)

- Budget mobile: stable 30 FPS on Low.
- Midrange mobile: 45–60 FPS on Medium.
- High-end mobile: 60 FPS on High where hardware allows.
- Desktop/laptop: 60 FPS on High, subject to hardware and browser limits.
