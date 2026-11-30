# RAGDOLL RUMBLE

Browser-first 2D physics arena fighter built with Canvas and vanilla JavaScript.

## Prototype 0.6 — Career progression
- Articulated ragdoll physics with punches, kicks, blocks, grabs, throws and club pickup
- Three arena variants: Spike Pit, Furnace Floor and Ice Bridge
- Arena hazards with damage, stun or slippery knockback behaviour
- Three opponent styles: Brawler, Guardian and Jumper
- Best-of-three match series with round score
- Automatic ragdoll recovery after remaining down for a short time
- Persistent local career save: coins, XP, level, completed matches and wins
- Match rewards: 60 coins / 45 XP for a win, 25 coins / 25 XP for a loss
- Three permanent upgrades: +2 damage, +10 max health, stronger jumps per level
- Career data saved in browser localStorage
- Keyboard and touch controls, health bars, impact particles and rematch loop

## Controls
- A / D or arrows: move
- W / Up / Space: jump
- J: punch; K: kick
- Hold G: block
- E: grab / throw / pick up club

## Run locally
Open index.html in a modern browser, or run `python -m http.server 8000` and visit http://localhost:8000.

## Known limitations
Physics remain a custom approximation. Recovery and arena behaviour need real browser playtesting and tuning. Additional weapons, audio, mobile QA and CrazyGames SDK integration remain future work. Career data is local to the current browser and is not cloud-synced.
