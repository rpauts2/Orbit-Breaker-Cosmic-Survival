# Game Design Roadmap — ORBIT BREAKER

## Design direction
A premium-feeling, readable orbital arcade game: one-button movement, two orbit lanes, escalating pressure, collectible risk/reward, and short runs that create a clear reason to retry.

## Visual identity and asset policy
- All in-game ships, hazards, pickups, reactor parts, particles, UI motifs and promotional art are original project assets.
- Runtime models are drawn as custom Canvas vector geometry and procedural effects; no downloaded sprite packs, stock images or copied game art.
- Keep silhouettes readable at phone scale and preserve strong color semantics: cyan = player/energy, violet = outer orbit/reactor tech, warm red/orange = danger.
- Use restrained glow, layered hulls, cockpit highlights, engine exhaust and small mechanical details. Visual effects must never hide collision boundaries.
- New generated raster art may be used for store/marketing materials only when it can be integrated cleanly without bloating the initial download. Core gameplay models remain crisp vector geometry.

## Gameplay pillars
1. Instant comprehension: start playing immediately; tap/click/Space switches orbit.
2. Fair pressure: never create unavoidable simultaneous collision windows across both lanes.
3. Skill expression: collect shards while managing hazard timing; reward clean streaks without making survival secondary.
4. Fast retry: a run ends, shows score/reward/progress, and offers one-click restart.
5. Long-term goals: sector clears, cosmetics, daily challenges, boss encounters and leaderboards.

## Current implementation baseline (29 Nov 2026)
- Shard-chain combo is implemented: consecutive pickups within 4.25 seconds raise the score multiplier to x5.
- Defensive pulse is implemented: four collected shards charge a one-hit shield with a 4.5-second activation window and a short post-hit grace period.
- Player ship and hangar preview use original vector geometry; hazards and reactor visuals remain custom Canvas drawings.
- Node smoke/simulation tests and Chromium browser tests pass on the current main branch.

## Current implementation baseline (29 Nov 2026 — second gameplay package)
- The four hangar ships now have distinct original silhouettes in both the in-game Canvas renderer and SVG previews.
- Endless Survival periodically triggers a six-second Ion Surge, increasing shard opportunities and awarding bonus points for event pickups. Sector trial tuning remains unchanged.
- Sector 12, REACTOR ZERO, now has a three-phase reactor boss encounter. Each phase telegraphs an alternating-lane strike, then drops a reactor core on the opposite orbit; collecting all three cores damages and stabilizes the reactor.
- A successful boss clear requires both the sector shard objective and all three core hits, and awards a 75-credit clear bonus plus 1,000 score.
- CI covers boss telegraphs, opposite-orbit core drops, core collection, phase alternation and clear rewards.

## Delivery sequence
### Phase 1 — Core loop and game feel
- Audit spawn fairness, collision readability, speed/density curve and reward cadence.
- Add a shard-chain combo with a visible, capped multiplier.
- Add a defensive pulse/shield only after its charge, cooldown and mobile input can be tested as a complete feature.
- Polish ship, reactor, hazard and pickup models with original vector geometry.
- Validate all sectors with deterministic simulation and browser tests.

### Phase 2 — Progression
- Pilot XP/levels, achievement milestones, daily and weekly objectives.
- Expand cosmetic hangar with original ship silhouettes, engine trails and destruction effects.
- Keep cosmetics non-pay-to-win and tune unlock pacing against measured playtests.

### Phase 3 — Modes
- Endless Survival, sector campaign, Daily Challenge and Boss Rush.
- Build the Daily Challenge and one distinctive boss encounter before adding many variants.

### Phase 4 — Competition and persistence
- CrazyGames leaderboards, achievements and cloud saves where SDK support and platform approval allow.
- Personal bests per mode, daily score and shareable run summaries.

### Phase 5 — Release polish and iteration
- Sound mix, transitions, accessibility, mobile touch QA, load-size audit and real gameplay preview video.
- Iterate on CrazyGames Basic Launch metrics: CTR, gameplay conversion, average playtime and Day 1 retention.

## Balance guardrails
- Every death should be explainable by visible timing and lane choice.
- No power-up should create long invulnerability or remove the need to dodge.
- Keep early difficulty welcoming; add complexity through patterns before raw speed.
- Do not claim retention or engagement improvements until actual player analytics exist.


## New obstacle package (29 Nov 2026)
- Added PATROL DRONE to Endless Survival and mixed sectors from sector 7 onward; fixed mine-only and gate-only patterns retain their authored obstacle sets.
- Drone artwork is procedural Canvas geometry: a compact armored core and four animated rotor arms, with amber highlights to distinguish it from mines, gates and the REACTOR ZERO boss.
- Drone angular drift is limited to ±0.12 rad/s. Collision bounds include the rotor tips and remain subject to the existing 0.38 rad cap.
- Deterministic simulation coverage verifies late-sector spawning and collision-window constraints. Full-sector simulations remain the balance gate for this package.


## Sector atmosphere package (29 Nov 2026)
- Authored twelve distinct palettes, one per campaign sector, across orbit rings, reactor halo, star highlights and a restrained full-screen haze tint.
- Endless Survival cycles the same palettes every 18 seconds to keep long runs visually changing.
- No external image assets or additional runtime gradients were introduced; cached background and reactor gradients remain reused.
- Simulation tests check palette uniqueness, campaign selection and Endless cycling.


## Twelve-ship hangar package (29 Nov 2026)
- Expanded the cosmetic collection from four to twelve named ship signatures.
- All eight new ships have unique authored SVG body/wing paths and unique Canvas flight silhouettes; no external artwork is used.
- New prices range from 40 to 110 credits. Combined full-collection cost is 960 credits, including the original four ships.
- Existing saved ship ownership and equipped selection continue to use the same localStorage keys; runtime tests verify purchase and reload persistence.


## Pilot progression package (29 Nov 2026)
- Added persistent pilot XP. Runs award XP for survival time, shards and completed sector objectives; XP thresholds rise by 50 each level after the first.
- Added six one-time achievements: First Flight, Shard Hunter, Chain Reaction, Pulse Pilot, Sector Ace and Reactor Breaker.
- Sector Ace requires six different cleared sectors; Reactor Breaker requires a recorded Reactor Zero clear.
- Added a pilot profile screen, level progress meters and a post-run XP/achievement reward summary.
- Progress is stored locally with validated saved achievement IDs. No sign-in or remote service is required.


## CrazyGames leaderboard integration (29 Nov 2026)
- Added the official HTML5 SDK v3 AES-GCM score-encryption flow and `SDK.user.submitScore` integration.
- Every completed Endless-mode run reports its final whole-number score when SDK access and the portal-issued key are both present; campaign and Boss Rush scores are excluded from the shared ranking.
- Added a dedicated result-screen status line and safe local fallback when the game is not invited, the SDK is unavailable, or no key is configured.
- Kept the encryption key outside game logic in `leaderboard-config.js`; repository ships with an empty placeholder only.
- Added runtime tests for disabled configuration and successful mocked encrypted submission, plus smoke and Chromium coverage.
- External activation remains pending: CrazyGames invitation, portal key, and Leaderboard QA Tool validation.

## Boss Rush package (29 Nov 2026)
- Added a standalone 84-second endgame gauntlet, accessed from the Sector Missions screen without changing the 12-sector campaign path.
- Three escalating boss waves have separate procedural Canvas silhouettes and accent palettes; nine strikes use explicit telegraph warnings.
- Boss attack lane sequences vary by wave. Every strike drops its core on the opposite orbit, and the win condition requires all nine core pickups.
- Successful clears award +150 credits and +2,500 score and record a local Boss Rush personal best. The RIFT CONQUEROR pilot achievement adds +180 XP.
- Boss Rush clears are excluded from campaign sector unlocks and cleared-sector tracking.
- Simulation, runtime and Chromium tests cover the mode entry, wave order, telegraphs, safe-side core drops, reward and campaign isolation.

## Daily operations package (29 Nov 2026)
- Added three rotating daily contracts for shards, survival time and score; objectives accumulate across runs and rotate by local calendar day.
- Each completed contract pays a one-time credit reward per day; completion state and progress persist locally.
- Added consecutive daily visit streaks with a 20-credit base reward, +5 credits per consecutive day and a capped 50-credit reward. Missing a calendar day resets the streak.
- Added a daily operations screen, progress meters and post-run completion summary.
- Date comparisons use the browser's local calendar and handle timezone-safe previous-day calculation.


## CrazyGames cloud save package (30 Nov 2026)
- Integrated the official CrazyGames SDK v3 Data Module for persistent player progression and cross-device synchronization for authenticated players; guests use the platform-managed guest save.
- Existing localStorage progress is migrated key-by-key only when the matching cloud key is empty. Existing cloud data takes precedence, preventing an older browser copy from overwriting account progress.
- The storage adapter routes game reads/writes exclusively through `SDK.data` after successful activation; it never silently falls back to stale local values while cloud storage is active. If SDK initialization or Data Module activation fails, browser-local storage remains available.
- Coverage added for legacy migration, cloud conflict handling, future shop writes and a Chromium browser simulation. The adapter now activates cloud storage only after a complete migration pass, and retains local mode if the Data Module is disabled or throws during migration.
- Release gate: enable the Data Module in CrazyGames submission settings and validate save/restore in the platform QA Tool; automated tests do not replace platform verification.


## First-flight onboarding package (30 Nov 2026)
- Added non-blocking, first-run gameplay hints directly in the HUD rather than a forced tutorial screen.
- First hint teaches orbit switching; the next explains dodging hazards and collecting cyan shards.
- Hints disappear after the first shard or a short timeout and are remembered through the save system, including CrazyGames Data Module.
- Boss Rush skips the introductory hints. A Chromium test verifies the first two guidance states while gameplay remains active.


## First-minute difficulty tuning (30 Nov 2026)
- Increased the opening hazard delay from 0.75 to 1.05 seconds and initial protection from 1.2 to 1.5 seconds, giving the first orbit-switch lesson room to register before the first serious collision window.
- Replaced the steep early spawn curve with a gentler interval: 1.32 seconds at the start, reducing by 0.0055 seconds per elapsed second, with random variation narrowed to 0.90–1.12 and a 0.72-second hard floor.
- At 60 seconds, Endless Survival now targets roughly one obstacle spawn per second instead of collapsing toward the previous 0.56-second floor.
- Reduced angular speed acceleration from 0.012 to 0.009 rad/s per second in Endless, and from 0.009 to 0.0075 in campaign sectors; the 2.85 rad/s cap remains.
- Added deterministic checks for opening and 60-second spawn intervals, late-sector minimum pressure, speed progression and the speed cap. These are balance guardrails, not substitutes for player analytics.
