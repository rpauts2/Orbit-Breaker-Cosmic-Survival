# RAGDOLL RUMBLE

Browser-first 2D physics arena fighter built with Canvas and vanilla JavaScript.

## Prototype 0.7 — Bosses, weapons and defensive builds
- Articulated ragdoll physics with punches, kicks, blocks, grabs, throws and knockouts
- Three arena variants: Spike Pit, Furnace Floor and Ice Bridge
- Three standard opponent archetypes: Brawler, Guardian and Jumper
- Iron Maul boss encounter after every third career win; increased health, mass and aggression
- Three pickup weapon types: Club, Hammer and Spear, with different damage/reach profiles
- Best-of-three match series with rewards paid once when a match ends
- Persistent local career: coins, XP, level, wins, matches and boss victories
- Four permanent upgrades: Heavy Hitter, Iron Body, Spring Legs and Reinforced Armor
- Reinforced Armor reduces incoming damage; upgrades change actual combat stats
- Legacy v0.6 career saves are migrated on load
- Keyboard and touch controls, including mobile block
- Responsive upgrade shop and localStorage save

## Controls
- A / D or arrows: move
- W / Up / Space: jump
- J: punch; K: kick
- Hold G: block
- E: grab / throw / pick up a weapon

## Run locally
Open `index.html` in a modern browser, or run `python -m http.server 8000` and visit http://localhost:8000.

## Current limitations / release gates
- Custom Verlet-style physics are an approximation and require hands-on browser/device tuning
- No online multiplayer or network matchmaking
- No audio mix, settings menu, gamepad mapping or cloud save yet
- Weapon pickup is a single arena pickup per match; no inventory/loadout selection yet
- CrazyGames SDK integration, ad/save hooks, privacy checks and portal QA are not yet integrated
- Mobile touch layout and performance need testing on actual devices
- Not yet submitted to CrazyGames
