# CrazyGames submission readiness audit

**Audit date:** 2026-11-30  
**Source snapshot:** `94b7176`  
**Latest fully green browser run:** `94b7176` (18/18 tests each in Chromium, Firefox and WebKit; 54 browser test executions total)

## Confirmed automatically

- GitHub Actions completed successfully for the audited commit: JavaScript syntax check, Node test suite, and 18-test Playwright browser suites in Chromium, Firefox and WebKit. The Chromium job also exported and validated the three final cover PNGs.
- Automated browser coverage includes start/restart, pause/resume, keyboard and pointer input, menus, hangar purchases, CrazyGames cloud-save migration and purchase persistence, boss-rush entry, mobile-sized viewports, small-screen menu visibility, landscape layout, resize during play, HiDPI canvas limits, and cover artwork rendering/export.
- The first-minute speed and obstacle cadence are covered by deterministic tests; all 12 sector simulations met the 75% scripted-clear threshold after the latest tuning.
- Runtime tests cover obstacle collision windows, particle and entity bounds, storage validation, ship rendering, hidden-tab suspension, and SDK audio-mute precedence.
- GitHub Actions packages a five-file CrazyGames ZIP after all browser tests pass, verifies the ZIP CRC and file allowlist, and uploads a checksum manifest with the artifact.
- CrazyGames SDK v3 initialization is awaited before SDK calls.
- Gameplay start/stop calls are wired to actual play, pause, resume, and run-end transitions.
- The game reads the SDK `muteAudio` setting and listens for setting changes.
- A hidden browser tab freezes simulation and resumes it on return without sending a gameplay-stop event for focus loss.
- Midgame-ad handling has start, finish, and error callbacks; the game overlay is released on finish or failure.

## Source footprint snapshot

The Git tree snapshot contains **23 tracked files totaling 256,989 bytes** (about 251 KiB), including source, tests, documentation, three cover masters and the cover exporter.

The minimal runtime set referenced by the page totals **84,986 bytes** before compression:
- `index.html`: 8,001 bytes
- `styles.css`: 18,497 bytes
- `game.js`: 57,637 bytes
- `leaderboard-config.js`: 230 bytes
- `assets/orbit-breaker-icon.svg`: 621 bytes

The three SVG cover masters add another **26,199 bytes**, but are not referenced by the gameplay page. Tests, reports, documentation and the cover-export tool should be excluded from a production upload unless the portal workflow explicitly requires them.

These are Git-tree source byte counts, **not** a measured ZIP, gzip/Brotli transfer, or a full network-transfer measurement. The page also loads the CrazyGames SDK and Google Fonts from their CDNs. Google Fonts now use document-head stylesheet links, `display=swap` and preconnect hints; CDN transfer sizes and availability remain outside the local byte count.

The repository payload is therefore very small relative to CrazyGames' documented size ceilings, but the final ZIP structure and Developer Portal first-download measurement remain release gates.

## Release ZIP verification

The latest release workflow completed successfully in GitHub Actions run [46373451608](https://github.com/rpauts2/Orbit-Breaker-Cosmic-Survival/actions/runs/46373451608) on commit `94b7176`. All three browser jobs passed 18 tests each, then the dependent packaging job completed.

- Gameplay ZIP: `orbit-breaker-crazygames.zip`
- Compressed gameplay ZIP size: **24,739 bytes**
- Uncompressed runtime files: **84,986 bytes**
- Gameplay ZIP SHA-256: `3d423fb9299196d3fb19ca1c3423c7e29b1984e3339f937af91af50f86a932f6`
- Release bundle artifact ID: `15355028932` (expires **14 Dec 2026**)
- Release bundle artifact size: **3,395,049 bytes**
- GitHub artifact SHA-256: `29a4738352a9a90e75e18ea322a10c59961fa55b961e96f76f3ebeba9f5d831c`
- Separate store artwork in the same release bundle:
  - Landscape: **1920×1080**, 1,760,704 bytes
  - Portrait: **800×1200**, 947,016 bytes
  - Square: **800×800**, 671,639 bytes
- The gameplay ZIP contains exactly the five-file runtime allowlist; the PNGs and manifest are separate bundle entries, not game runtime dependencies.

The outer bundle and inner gameplay ZIP were both reopened and passed CRC checks. The three PNGs were inspected and their exact pixel dimensions verified. This verifies package structure and artwork export, but not CrazyGames portal acceptance or first-download CDN measurements.

## Manual release gates — still open

- Upload a candidate build to the CrazyGames Developer Portal and verify it in the actual Preview environment.
- Confirm SDK initialization, gameplay lifecycle, mute settings, midgame ads, unfilled ads, and ad-blocker behaviour on the CrazyGames domain.
- Run the CrazyGames QATool and resolve blocking feedback.
- Test on physical iOS Safari and Android Chrome devices.
- Test desktop Edge manually; Chromium, Firefox and WebKit are now covered by automated browser tests. WebKit automation does not replace physical iOS Safari testing.
- Verify the final ZIP structure, root `index.html`, upload size, and first-download size.
- Capture real landscape and portrait gameplay videos from the tested build.

## External references

- Technical requirements: https://docs.crazygames.com/requirements/technical/
- SDK introduction and Preview environment: https://docs.crazygames.com/sdk/intro/
- Gameplay lifecycle and game settings: https://docs.crazygames.com/sdk/game/
- Video-ad callbacks and failure handling: https://docs.crazygames.com/sdk/video-ads/

## Release status

**Automated repository checks: passed on commit `94b7176` (54 browser test executions across three engines).**  
**Mobile viewport, zoom-accessibility, font loading and cover export checks: passed in Chromium, Firefox and WebKit.**  
**CrazyGames Preview and physical-device QA: not yet performed.**  
Do not treat this repository as submitted or approved until the open manual release gates have been completed.
