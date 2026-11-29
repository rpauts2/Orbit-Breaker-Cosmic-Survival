# CrazyGames submission readiness audit

**Audit date:** 2026-11-29  
**Audited commit:** `2ce7b522868c5cfb54a5a8f2e12452661ed28dd2`

## Confirmed automatically

- GitHub Actions completed successfully for the audited commit: JavaScript syntax check, Node test suite, and Playwright browser suite in Chromium.
- Automated browser coverage includes start/restart, pause/resume, keyboard and pointer input, menus, hangar purchases, mobile-sized viewports, landscape layout, resize during play, and HiDPI canvas limits.
- Runtime tests cover obstacle collision windows, particle and entity bounds, storage validation, ship rendering, hidden-tab suspension, and SDK audio-mute precedence.
- CrazyGames SDK v3 initialization is awaited before SDK calls.
- Gameplay start/stop calls are wired to actual play, pause, resume, and run-end transitions.
- The game reads the SDK `muteAudio` setting and listens for setting changes.
- A hidden browser tab freezes simulation and resumes it on return without sending a gameplay-stop event for focus loss.
- Midgame-ad handling has start, finish, and error callbacks; the game overlay is released on finish or failure.

## Source footprint snapshot

The Git tree contains **19 tracked files totaling 139,961 bytes** (about 137 KiB), including tests, documentation, cover masters, and the cover exporter.

The core runtime files currently total **38,526 bytes**:
- `index.html`: 5,161 bytes
- `styles.css`: 10,029 bytes
- `game.js`: 22,715 bytes
- `assets/orbit-breaker-icon.svg`: 621 bytes

This is a repository-source snapshot, **not** a measured upload ZIP or a complete network-transfer measurement. The page also loads the CrazyGames SDK and Google Fonts from their CDNs, so their transfer sizes are not included above.

CrazyGames currently documents a maximum total game size of 250 MB, an initial download limit of 50 MB, and a 20 MB initial-download threshold for mobile-homepage eligibility. The platform also limits the game to 1,500 files. The source footprint is comfortably small, but the final uploaded package and actual first-download measurement still need to be checked in the Developer Portal.

## Manual release gates — still open

- Upload a candidate build to the CrazyGames Developer Portal and verify it in the actual Preview environment.
- Confirm SDK initialization, gameplay lifecycle, mute settings, midgame ads, unfilled ads, and ad-blocker behaviour on the CrazyGames domain.
- Run the CrazyGames QATool and resolve blocking feedback.
- Test on physical iOS Safari and Android Chrome devices.
- Test desktop Edge and Firefox in addition to the automated Chromium run.
- Verify the final ZIP structure, root `index.html`, upload size, and first-download size.
- Export final cover PNGs and capture real landscape and portrait gameplay videos from the tested build.

## External references

- Technical requirements: https://docs.crazygames.com/requirements/technical/
- SDK introduction and Preview environment: https://docs.crazygames.com/sdk/intro/
- Gameplay lifecycle and game settings: https://docs.crazygames.com/sdk/game/
- Video-ad callbacks and failure handling: https://docs.crazygames.com/sdk/video-ads/

## Release status

**Automated repository checks: passed.**  
**CrazyGames Preview and physical-device QA: not yet performed.**  
Do not treat this repository as submitted or approved until the open manual release gates have been completed.
