# Production progress

## 31 December 2026
- Audited main (previous head 671cdf8) and existing campaign/performance documentation.
- Fixed chapter 6 resume: the legacy Jericho opening no longer gets its campaign checkpoint overwritten by the newer director's save routine. Commit 9472f6e.
- Added a browser regression for resuming chapter 6 (1a6955b). It checks the stored checkpoint after opening the chapter.
- Clarified checkpoint behavior in the pause menu (01203c2).
- Browser smoke and deployment workflows were queued/running at last check; these changes are NOT yet verified by CI. No physical-device test performed.

## Remaining work
- Check current CI and deployment results; investigate failures before release.
- Full playthrough and save/reload verification for all 14 chapters, including legacy Jericho transitions.
- Review visual quality, character/animation integration, cinematic staging, combat feedback, audio mixing and accessibility on actual devices.
- Profile on target Android hardware at Low quality; 30 FPS is a target, not a verified result.
- Follow PERFORMANCE_ROADMAP.md for remaining production work. Keep footsteps disabled and preserve story, existing controls and mobile fallbacks.
- No paid services or destructive asset changes required for this pass.
