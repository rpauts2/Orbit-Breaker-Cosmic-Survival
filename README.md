# RAGDOLL RUMBLE

A browser-first 2D physics arena fighter prototype built with Canvas and vanilla JavaScript.

## Play locally
Open `index.html` in a modern browser. No build step or external runtime dependencies are required. A local static server is recommended for testing:
```bash
python -m http.server 8000
```
Then open http://localhost:8000.

## Prototype 0.3
- Procedurally simulated articulated fighters using Verlet integration and distance constraints
- Keyboard and touch controls
- Timed punch and kick attacks with hand/foot contact checks, knockback, stun and impact particles
- Hold G to block; a successful block reduces incoming damage
- E: grab a nearby opponent and press again to throw; pick up the arena club when close
- The club increases punch damage and reach
- Simple opponent AI
- Health bars, match result and rematch loop
- Responsive arena layout

## Controls
- A / D or arrow keys: move
- W / Up / Space: jump
- J: punch
- K: kick
- Hold G: block
- E: grab / throw / pick up club

## Current limitations
This is the first playable combat slice, not the finished game. The physics are a lightweight custom ragdoll approximation; advanced joint-angle limits, advanced weapon variety, full get-up/recovery animation, content progression, audio and CrazyGames SDK integration are not implemented yet.

## Next milestones
1. Tune movement, stability, hit feel and recovery; improve joint limits and collision.
2. Add block, grab, throw and weapon pickup.
3. Build enemy archetypes and arena hazards.
4. Add career progression, equipment and shop.
5. Add original visual/audio polish, save system, mobile QA and CrazyGames SDK.
