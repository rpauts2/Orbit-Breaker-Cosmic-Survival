# Release checklist — Ragdoll Rumble

## Project
- Static HTML5 game; no bundler, package install or runtime dependency.
- Entry point: `index.html`.
- Game code: `src/game.js`.
- Styles: `styles.css`.
- Original visuals are drawn at runtime on Canvas; no third-party art assets are required.

## Implemented
- Articulated physics fighter, movement, jumping, punches, kicks, blocking, grabs, throws and knockouts.
- Three arenas and three standard opponent styles.
- Best-of-three match loop, career coins/XP/levels and browser save.
- Four stat upgrades and three unlockable fighter paints.
- Three weapon pickups: club, hammer and spear.
- Three boss archetypes: Iron Maul, Quickfang and Warden.
- Recovery, hit particles, camera shake and synthesized sound effects.
- Keyboard, touch and gamepad controls.
- CrazyGames SDK v3 initialization, gameplay lifecycle, mute setting and Data Module save integration.
- Offline/non-CrazyGames fallback to browser localStorage.
- Automated Node smoke tests and GitHub Actions workflow.

## Local verification
1. Run `python -m http.server 8000` from the repository root.
2. Open `http://localhost:8000`.
3. Test a complete best-of-three match, upgrade purchases, reload persistence, all weapon types, all arenas and all three boss types.
4. Test keyboard, touchscreen and a connected gamepad.
5. Check browser console for runtime errors and test at desktop and mobile viewport sizes.

## CrazyGames submission
1. Upload the static project files with `index.html` at the archive root.
2. Use the CrazyGames preview environment for SDK verification.
3. Enable the **Progress Save / Data Module** option in the submission flow; cloud/guest persistence depends on this setting.
4. Submit first as Basic Launch. Do not enable video ads during Basic Launch.
5. Verify SDK gameplay start/stop, mute handling and save sync in the portal preview.
6. Only after approval and gameplay QA, plan optional ad placements for Full Launch.

## Not claimed as complete
- A real browser/device playtest has not been run from this development session.
- CrazyGames portal upload, preview QA and submission have not been performed.
- Online multiplayer, matchmaking and cloud-synced PvP are intentionally out of scope for this first single-player release.
