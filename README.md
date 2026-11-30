# RAGDOLL RUMBLE

Browser-first 2D physics arena fighter built with Canvas and vanilla JavaScript.

## Prototype 0.5
- Articulated ragdoll physics with punches, kicks, blocks, grabs, throws and club pickup
- Three arena variants: Spike Pit, Furnace Floor and Ice Bridge
- Arena hazards with damage, stun or slippery knockback behaviour
- Three opponent styles: Brawler, Guardian and Jumper
- Best-of-three match series with round score
- Automatic ragdoll recovery after remaining down for a short time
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
Physics remain a custom approximation. Recovery and arena behaviour need real browser playtesting and tuning. Career progression, shop, additional weapons, audio, mobile QA and CrazyGames SDK integration remain future work.
