# Balance Simulation Report

**Date:** 2026-11-29  
**Branch:** `main`  
**Validated commit:** `ae0a11aa18ecd7db06aa7c06f60777413e81a8c5`

## Change made

The obstacle generator previously selected each obstacle's lane and angle independently. That could create overlapping collision windows on opposite orbits, leaving no safe lane for the player.

The generator now:
- Calculates each obstacle's collision window using the same helper as the runtime collision check.
- Tries up to 12 candidate angles and evaluates both orbit lanes.
- Selects a position with no opposite-orbit overlap, using an additional `0.08 rad` safety margin.
- Skips that obstacle spawn when no conflict-free position is found.

Same-orbit obstacle sequences remain possible; the fairness guard specifically prevents simultaneous hazards from blocking both available lanes.

## Deterministic sector results

Each sector was simulated with 12 deterministic random seeds. The scripted controller changes orbit to avoid the nearest obstacle inside a `0.58 rad` angular window and prioritizes nearby pickups when no obstacle is imminent.

| Sector | Clears | Average shards | Average orbit switches |
|---:|---:|---:|---:|
| 1 | 12/12 | 7.92 | 13.3 |
| 2 | 11/12 | 10.33 | 15.8 |
| 3 | 12/12 | 11.42 | 17.0 |
| 4 | 12/12 | 13.17 | 22.5 |
| 5 | 12/12 | 13.33 | 23.8 |
| 6 | 12/12 | 15.50 | 25.1 |
| 7 | 11/12 | 15.25 | 24.5 |
| 8 | 11/12 | 17.08 | 27.8 |
| 9 | 10/12 | 18.42 | 35.8 |
| 10 | 11/12 | 19.00 | 34.8 |
| 11 | 11/12 | 21.58 | 43.8 |
| 12 | 11/12 | 24.08 | 47.3 |

All sectors met the test threshold of at least 75% clears in the scripted runs. The lowest observed rate was 10/12 (83.3%) in sector 9.

## Reward economy

A separate batch of 30 deterministic final-sector runs produced:
- **20/30** successful clears.
- **21.07 credits** average per attempt, counting both wins and failures.
- About **17.1 comparable final-sector attempts** to earn 360 credits, the combined price of all three paid cosmetic ships.

This is a scripted-controller estimate, not a prediction of average human performance or playtime.

## Validation

- JavaScript syntax check: passed.
- Test suite: **22 passed, 0 failed**.
- GitHub Actions run: [46259762136](https://github.com/rpauts2/Orbit-Breaker-Cosmic-Survival/actions/runs/46259762136).

## Limits

The simulation uses a mocked DOM/canvas, fixed 1280×720 viewport, deterministic random seeds and a 30 Hz update step. The controller reads the game's obstacle and pickup state directly, so it is a controlled feasibility benchmark rather than a human-play test. It does not replace browser testing, mobile touch testing, CrazyGames SDK validation or playtesting with real players.
