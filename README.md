# RAGDOLL RUMBLE

A browser-first 2D physics arena fighter prototype built with Canvas and vanilla JavaScript.

## Play locally
Open `index.html` in a modern browser. No build step or external runtime dependencies are required. A local static server is recommended for testing:
```bash
python -m http.server 8000
```
Then open http://localhost:8000.

## Prototype 0.1
- Procedurally simulated articulated fighters using Verlet integration and distance constraints
- Keyboard and touch controls
- Punches and kicks with hit detection, knockback, stun and impact particles
- Simple opponent AI
- Health bars, match result and rematch loop
- Responsive arena layout

## Controls
- A / D or arrow keys: move
- W / Up / Space: jump
- J: punch
- K: kick

## Current limitations
This is the first playable combat slice, not the finished game. The physics are a lightweight custom ragdoll approximation; joint limits, proper limb collision, weapon handling, advanced recovery, content progression, audio and CrazyGames SDK integration are not implemented yet.

## Next milestones
1. Tune movement, hit feel and recovery; add proper collision and joint limits.
2. Add block, grab, throw and weapon pickup.
3. Build enemy archetypes and arena hazards.
4. Add career progression, equipment and shop.
5. Add original visual/audio polish, save system, mobile QA and CrazyGames SDK.
