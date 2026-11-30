# RAGDOLL RUMBLE

Browser-first 2D physics arena fighter built with Canvas and vanilla JavaScript.

## Prototype 0.4
- Verlet ragdoll fighters, punches, kicks, blocking, grabs and throws
- Arena club pickup with increased punch reach and damage
- Central spike strip damages and stuns fighters who land on it
- Three opponent behaviours: Brawler, Guardian and Jumper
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
Physics are a custom approximation and have not yet received full cross-browser or mobile QA. Career progression, shop, additional arenas, audio, recovery animation and CrazyGames SDK integration remain future work.
