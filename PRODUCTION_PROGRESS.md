# Production progress

## 31 December 2026
- Audited main (previous head 671cdf8) and existing campaign/performance documentation.
- Fixed chapter 6 resume: the legacy Jericho opening no longer gets its campaign checkpoint overwritten by the newer director's save routine. Commit 9472f6e.
- Added a browser regression for resuming chapter 6 (1a6955b). It checks the stored checkpoint after opening the chapter.
- Clarified checkpoint behavior in the pause menu (01203c2).
- Browser smoke and deployment workflows were queued/running at last check; these changes are NOT yet verified by CI. No physical-device test performed.

## Follow-up pass — 31 December 2026
- Investigated the failed gameplay smoke run: the test clicked the first menu button, which is now the film rather than New game. Changed it to select New game explicitly (88f6da9).
- Added reduced-motion setting for camera shake and white flashes, defaulting to the system preference. Black scene fades remain. Added setting persistence checks (2492e2b, ddfaa3b).
- New touch-device users default to Low graphics; existing saved choices are preserved.
- Added a browser startup/checkpoint smoke check for all 14 chapters (f3f16a6). This does not replace a full playthrough.
- CI for the latest changes was queued or running at the last check. No new test pass is claimed.

## Remaining work
- Check current CI and deployment results; investigate failures before release.
- Full playthrough and save/reload verification for all 14 chapters, including legacy Jericho transitions.
- Review visual quality, character/animation integration, cinematic staging, combat feedback, audio mixing and accessibility on actual devices.
- Profile on target Android hardware at Low quality; 30 FPS is a target, not a verified result.
- Follow PERFORMANCE_ROADMAP.md for remaining production work. Keep footsteps disabled and preserve story, existing controls and mobile fallbacks.
- No paid services or destructive asset changes required for this pass.
