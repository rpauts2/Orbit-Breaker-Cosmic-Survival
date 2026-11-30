# RAGDOLL RUMBLE

Browser-first 2D physics arena fighter built with Canvas and vanilla JavaScript.

## Rework 2.0 — rebuilt combat prototype
- Replaced unstable point-skeleton locomotion with a responsive hybrid fighter controller
- Distinct light punch, kick and heavy attack timings, stamina costs and recovery windows
- Directional block, dodge, jump, hit-stun, knockdown and timed recovery
- Hit-stop, impact particles, camera shake and readable attack arcs
- Opponent styles: aggressor, trickster and tank, plus boss health scaling
- Four arena themes with environmental zones
- Breakable wooden crates and metal barrels that crack, shatter and create debris
- Animated crusher hazard with an active impact phase; fighters can be knocked into arena hazards
- Keyboard, touch and gamepad combat inputs
- Existing career progression and CrazyGames SDK integration retained

## Legacy prototype systems

- CrazyGames SDK v3 initialization with graceful fallback outside CrazyGames
- Gameplay start/stop lifecycle events and boss victory celebration hook
- CrazyGames Data Module cloud/guest save with local browser fallback and v0.6 save migration
- Synthesized impact, punch, kick, jump, purchase, win and knockout sounds
- In-game sound toggle; CrazyGames muteAudio setting takes priority
- Keyboard, touch and gamepad controls
- Bosses, weapon variants and defensive upgrades retained
- Articulated ragdoll physics is now used for knockdowns; active movement remains controller-driven
- Three arena variants: Spike Pit, Furnace Floor and Ice Bridge
- Three boss archetypes on a repeating career ladder: Iron Maul (heavy), Quickfang (fast jumper), Warden (defensive)
- Three standard opponent archetypes: Brawler, Guardian and Jumper
- Iron Maul boss encounter after every third career win; increased health, mass and aggression
- Three pickup weapon types: Club, Hammer and Spear, with different damage/reach profiles
- Best-of-three match series with rewards paid once when a match ends
- Persistent local career: coins, XP, level, wins, matches and boss victories
- Four permanent stat upgrades: Heavy Hitter, Iron Body, Spring Legs and Reinforced Armor
- Three unlockable fighter paint cosmetics: Ember, Violet and Crimson
- Reinforced Armor reduces incoming damage; upgrades change actual combat stats
- Legacy v0.6 career saves are migrated on load
- Keyboard, touch and gamepad controls, including mobile block
- Responsive upgrade shop and localStorage save

## Controls
- A / D or arrows: move
- W / Up / Space: jump
- J: punch; K: kick
- Hold G: block
- E: grab / throw / pick up a weapon
- Gamepad: left stick move, A jump, X punch, Y kick, B grab, LB/RB block
- SOUND ON/OFF: toggle game effects

## Run locally
Open `index.html` in a modern browser, or run `python -m http.server 8000` and visit http://localhost:8000.

## Current limitations / release gates
- Custom Verlet-style physics are an approximation and require hands-on browser/device tuning
- No online multiplayer or network matchmaking
- Sound effects are synthesized; no recorded music or advanced volume mixer yet
- Weapon pickup is a single random arena pickup per match; no inventory/loadout selection yet
- SDK lifecycle and Data Module are integrated; portal upload, progress-save setting, ad policy review, privacy checks and CrazyGames QA are still release gates
- Mobile touch layout and performance need testing on actual devices
- Not yet submitted to CrazyGames

## Release
See [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) for local QA and CrazyGames submission steps.
