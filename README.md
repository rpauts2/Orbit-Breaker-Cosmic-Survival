# ORBIT BREAKER: Cosmic Survival

A fast, responsive orbital-survival arcade game built for desktop and mobile browsers.

## Play

Open `index.html` through a local HTTP server or host the repository with GitHub Pages.

- **Click / tap / Space / Arrow Up** — switch between the inner and outer orbit.
- **Escape / P** — pause or resume.
- Collect cyan energy shards, avoid hazards, and beat your best score.

## Current build

- Lightweight Canvas 2D rendering; no external game engine or runtime dependencies.
- Responsive desktop landscape and mobile portrait/landscape layouts, including a compact six-action phone hangar layout and browser zoom support.
- Endless survival loop with a tuned first-minute speed ramp, readable obstacle cadence and escalating late-run pressure.
- 12 handcrafted sector trials with progressive objectives and persistent unlocks.
- Boss Rush endgame mode: three original boss-wave silhouettes, nine telegraphed strikes and nine safe-side reactor cores to collect in an 84-second gauntlet.
- Earnable hangar cosmetics: twelve original ship signatures purchased with collected credits.
- Five unlockable Rift Protocol modules (pilot levels 1–9) that change pickup reach, phase protection, pulse charging, combo windows and Ion Surge rewards.
- Expanded cosmetic marketplace: 12 ships, 8 engine trails and 8 reactor cores, all earnable with in-game credits and saved across sessions.
- Four distinct hazard types (blocks, mines, laser gates and patrol drones), collectible shards, particles, screen shake and reactor effects.
- Shard-chain scoring with a visible multiplier up to x5.
- Defensive pulse charged by four energy shards; absorbs one collision and then enters a short grace window.
- Original vector ship model and hangar preview, drawn in-project with Canvas/SVG geometry rather than downloaded art.
- Twelve distinct ship silhouettes with original Canvas flight geometry and matching SVG hangar previews.
- Ion Surge event in Endless mode: a six-second shard rush with bonus scoring and a dedicated reactor-ring visual.
- Reactor Zero final-sector boss: a unique reactor crown and three alternating-lane strikes, each telegraphed before becoming dangerous.
- Local best score, run count and earned shard credits, migrated into CrazyGames Data Module when the platform SDK is available.
- CrazyGames cloud saves for credits, ship ownership/selection, pilot XP, achievements, sector unlocks, best scores, daily contracts and visit streaks; legacy browser saves are migrated only when the corresponding cloud key is empty.
- Non-blocking first-run orbit-switching and shard-collection hints.
- Pause/resume, visibility pause and restart flow.
- CrazyGames HTML5 SDK v3 initialization, gameplay lifecycle calls, Data Module cloud saves and guarded midgame-ad integration. CrazyGames leaderboard score submission is wired behind an invitation/key gate; local builds never send scores without a valid portal key.
- Local browser fallback when CrazyGames SDK is unavailable.

## CrazyGames leaderboard activation
CrazyGames leaderboards are available only to invited games and support one leaderboard per game. The game is wired to submit each completed Endless-mode run's whole-number score through `CrazyGames.SDK.user.submitScore` using the official AES-GCM encryption flow. Campaign trials and Boss Rush are excluded so unlike modes are not mixed in one ranking. No leaderboard key is included in this repository. If CrazyGames invites the game and enables its leaderboard, paste the 32-byte base64 Encryption Key from the Developer Portal into `leaderboard-config.js`. Until then, submissions remain disabled and local best scores continue to work. The platform SDK submission confirms score reporting; the leaderboard itself is managed and displayed by CrazyGames. The current public SDK interface documented for HTML5 exposes score submission, not an in-game global-rank query.

## Run locally

Use any static HTTP server. For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

To create the minimal CrazyGames upload archive after the checks pass, run:

```bash
npm run check
npm test
npm run build:release
```

The release builder requires Python 3 and writes `dist/orbit-breaker-crazygames.zip` plus `dist/release-manifest.json`. GitHub Actions runs the same builder after Chromium, Firefox and WebKit browser tests pass and stores the ZIP, checksum manifest and three validated cover PNGs as a downloadable 14-day Actions artifact. The archive contains only the five referenced runtime files; it excludes tests, documentation, cover masters and developer tools.

To export store covers, open `tools/export-covers.html` from the downloaded project in a browser and download the three PNG files. The exporter rasterizes the original SVG artwork at the exact required dimensions.

The CrazyGames SDK recognizes localhost as its local development environment. Ads are simulated/disabled there; final ad behaviour must be checked in the CrazyGames preview tool.

## Project structure

- `index.html` — game shell and CrazyGames SDK loader.
- `styles.css` — responsive UI and visual theme.
- `game.js` — rendering, game loop, input, progression, persistence and SDK adapter.
- `leaderboard-config.js` — empty-by-default CrazyGames leaderboard key configuration.
- `tools/build-release.py` — validated minimal upload ZIP builder.
- `CRAZYGAMES_SUBMISSION.md` — submission metadata and QA checklist.
- `SUBMISSION_READINESS.md` — measured source footprint, automated QA status and remaining release gates.
- `assets/` — original vector artwork and store artwork sources.
- `tools/export-covers.html` — browser-based exporter for the three required PNG cover sizes.

## SDK

The game loads the official CrazyGames HTML5 SDK v3 from the CrazyGames CDN. SDK calls are guarded and skipped when the SDK is unavailable or reports a disabled environment. Midgame ads are requested only at a natural end-of-run break after at least three minutes of cumulative active play in the current session. Ad failures do not block the game.

Official docs: https://docs.crazygames.com/sdk/intro/

## Status

Automated syntax, runtime, balance, deterministic simulation and 17 Chromium browser checks passed on commit `0e4aced`. Release packaging is now automated in GitHub Actions; the packaging artifact is built only after all browser tests pass. CrazyGames Preview, Data Module save/restore verification in the CrazyGames QA Tool, physical-device testing and final upload verification remain required before submission.

### CrazyGames cloud saves

The game uses the official CrazyGames SDK v3 Data Module (`getItem` / `setItem`) after SDK initialization. It synchronizes progression across devices for signed-in players and uses the platform's guest storage for players who are not signed in. Existing browser saves are migrated key-by-key only when the matching cloud key is empty; existing cloud values take precedence to avoid overwriting newer account progress. If the SDK is unavailable, the game continues with browser-local storage. Once the Data Module is active, it is the sole save source; failed reads/writes are logged rather than silently mixing stale local values back into cloud progress. If the Data Module is disabled or initialization fails before activation, the game retains browser-local storage. The save payload is small and split across the existing progression keys.

For submission, enable the CrazyGames Progress Save option and select the Data Module integration. The platform's Data Module debounces writes and enforces a 1 MB total data limit.

### Patrol drones

Later mixed sectors (from sector 7) and Endless Survival introduce an original patrol-drone hazard. Its four animated rotor arms are rendered in Canvas, its angular drift is capped, and its collision window accounts for the rotor silhouette. Mine-only and gate-only sector patterns remain unchanged.

### Sector atmosphere

Each campaign sector has a distinct color palette for its orbital lanes, reactor halo, stars and background haze. Endless Survival cycles through the same twelve palettes every 18 seconds. The atmosphere is drawn procedurally in Canvas and reuses the cached background gradients.

### Expanded ship hangar

The hangar now contains twelve original ship signatures with unique Canvas silhouettes and matching SVG previews. The eight new cosmetic ships cost 40–110 credits, keeping collection progress accessible through normal runs. Existing ownership and equipped-ship saves remain compatible.

### Pilot progression and achievements

Runs award pilot XP based on survival time, shard collection and sector clears. XP advances through increasingly demanding levels. Six permanent achievements reward first flight, shard milestones, maximum combo, pulse use, six unique sector clears and stabilizing Reactor Zero. XP, milestones and achievement unlocks are saved locally; no account or external service is required.

### Boss Rush
Boss Rush is a separate endgame mode accessed from Sector Missions. It runs three escalating waves of reactor attacks (nine total); each attack is telegraphed and drops a core on the opposite orbit. Collect all nine cores within 84 seconds to clear the gauntlet. A first clear awards 150 credits, 2,500 bonus score and the RIFT CONQUEROR pilot achievement. A personal best is saved locally. Boss Rush results do not unlock or alter campaign sectors.

### Daily contracts and login streak

Three rotating daily contracts track shards, survival time and score across multiple runs. Each objective grants credits once per local calendar day. Opening the game grants a daily visit bonus; consecutive calendar-day visits increase the reward up to a capped amount. A missed day resets the streak. Daily progress and visit history are stored locally in the browser.


### Collections and seasonal market

The hangar marketplace includes seven four-piece collections across ships, engine trails and reactor cores. Completing a set grants a one-time credit reward, tracked independently from item ownership. Items also display a rarity tier based on their credit price; rarity is cosmetic and does not change gameplay stats.

A rotating 28-day seasonal drop features one ship, one engine trail and one reactor core at a 20% discount. Owning all three during that cycle grants 120 credits. Seasonal rotation and one-time reward claims are deterministic and saved through the CrazyGames Data Module key list, while already purchased items remain permanently owned after a rotation ends.
