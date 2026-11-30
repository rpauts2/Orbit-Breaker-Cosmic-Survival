# CrazyGames submission pack

## Minimal runtime upload contents

For the game ZIP, keep `index.html` at the archive root and include only these referenced runtime files:

- `index.html`
- `game.js`
- `styles.css`
- `leaderboard-config.js`
- `assets/orbit-breaker-icon.svg`

Do not include the `tests/`, `tools/`, documentation files, or `assets/covers/` in the gameplay ZIP. The three cover SVG masters are for separately exporting store artwork; they are not requested by the running page. This five-file set is currently about 85 KB uncompressed, excluding CrazyGames SDK and Google Fonts CDN transfers. Recheck the archive and first-download size in the Developer Portal after packaging.

## Listing metadata

- **Game title:** Orbit Breaker: Cosmic Survival
- **Category:** Arcade
- **Tags:** Arcade, Skill, Space, Survival, One Button
- **Description:** Orbit Breaker is a fast-paced orbital survival game. Switch between two gravity rings, dodge deadly laser gates, collect energy shards, and push your reactor run to the limit. Unlock ships, master challenge stages, and beat your best score.
- **Controls:** Mouse click / Tap / Space / Arrow Up: switch orbit. Escape / P: pause.
- **Mobile orientation:** Both. Responsive layout supports portrait and landscape.
- **Tools used:** ChatGPT, GitHub, original Canvas-generated visuals and vector artwork, CrazyGames HTML5 SDK v3.
- **External services:** CrazyGames SDK for platform features and Google Fonts for typography. No external login, multiplayer, third-party advertising or IAP.

## First-run onboarding
- [x] Non-blocking contextual hints teach the two-orbit control and core collection objective during the first run.
- [x] Hints auto-dismiss and persist their completion through the save system.

## Progress save / cloud save integration status
- [x] CrazyGames SDK v3 Data Module (`getItem` / `setItem`) integrated after SDK initialization.
- [x] Existing browser saves migrate key-by-key only when the corresponding cloud key is empty; cloud values are never overwritten by legacy local values.
- [x] Local browser storage remains the fallback when the SDK is unavailable or the Data Module fails before activation; once cloud mode is active, the Data Module is the sole save source.
- [ ] In the submission flow, enable the Progress Save toggle and select the CrazyGames SDK Data Module.
- [ ] Verify save, reload, guest-to-account transfer and cross-device restore in CrazyGames Preview / QA Tool.

## Leaderboard integration status
- [x] SDK v3 client-side encrypted score submission implemented for Endless mode only.
- [x] Score submission is disabled unless CrazyGames SDK is initialized and a portal-issued 32-byte base64 encryption key is configured.
- [x] Local scores and progression continue when leaderboard access is unavailable.
- [ ] CrazyGames invitation and leaderboard activation.
- [ ] Add the portal-issued Encryption Key to `leaderboard-config.js` (never commit a real production key to a public repository).
- [ ] Verify `submitScore` in CrazyGames Preview / Leaderboard QA Tool.

## Upload checklist

- [ ] Verify first download is below 50 MB.
- [ ] Verify total upload is below 250 MB.
- [ ] Confirm the ZIP contains one root `index.html` and all referenced files.
- [x] Automated desktop browser suite: Chromium, Firefox and WebKit (17 tests per engine).
- [ ] Additional manual desktop Edge check and CrazyGames Preview check.
- [ ] Test physical mobile Safari and Chrome, portrait and landscape (desktop WebKit automation is not a substitute for iOS device QA).
- [ ] Test mouse, touch, Space, Arrow Up, Escape and P.
- [ ] Verify pause/resume and tab-switch pause.
- [ ] Verify best score, credits, ship ownership, pilot XP, achievements and daily progress persist after reload and across a second device/account session.
- [ ] Verify SDK init and gameplayStart/gameplayStop in CrazyGames Preview.
- [ ] Verify ads do not interrupt play, audio is muted only while an ad is playing, and unfilled/adblock errors do not softlock the game.
- [ ] Verify no ad is requested before three minutes of cumulative active play.
- [ ] Run CrazyGames QATool and resolve all blocking feedback.
- [ ] Capture actual gameplay preview videos (MP4/MOV, max 20 seconds): landscape and portrait.
- [ ] Export and verify cover images: 1920×1080, 800×1200 and 800×800.
- [ ] Confirm all store art matches the submitted build.

## Required cover artwork

- 1920×1080 landscape.
- 800×1200 portrait.
- 800×800 square.
- Show the reactor, two orbit rings, player ship and recognizable hazards.
- Title treatment: ORBIT BREAKER.
- No platform logos, fake ratings, watermarks or extra promotional copy.

The repository contains editable SVG cover masters at all three target dimensions. Use `tools/export-covers.html` to export the final PNG files before uploading. The preview videos are intentionally not fabricated; capture them from the final tested game build.

## Preview videos

Create only from the actual playable build after QA. Recommended length: 15–20 seconds. Start with a clear view of the game, show orbit switching, a close hazard dodge, shard collection and a short run-ending moment. Produce separate landscape and portrait captures. Do not use a mockup or an unplayable animation as gameplay footage.
