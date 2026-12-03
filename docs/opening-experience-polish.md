# Opening experience polish — phones + PC

This pass refines the existing playable prologue rather than adding another map, quest system, crowd population or cutscene replacement. Original YouTube videos, story order, game saves, collisions and mission progression are unchanged.

## Implemented

- Small grass islands and soil/leaf-litter-colored patches on existing clear grass near the prologue's locations. Deterministic, capped at 160 placements across up to 18 anchors, shared geometry/materials, at most two instanced draw calls. Checks center/corners, terrain slope, blocked-circle clearance, existing building footprints and rectangular feature reservations; it never paints roads/water/interiors or changes navigation. This is sparse low-height procedural dressing, not new high-resolution terrain textures or a full neighborhood rebuild. Group is hidden after the prologue; resources are released on city rebuild.
- Named story actors turn through the shortest angular arc, advance walking phase with actual displacement and stand/breathe when stopped. This removes walking-in-place while waiting for the escort/player or blocked by traffic. Uses existing rigs; no animation clips, combat or player-controller replacement.
- Existing instanced residents get restrained breathing/head/talking gestures according to their existing waiting activity, rather than automatically celebrating every rest/shopping/talking stop. Festival spectators and marching reactions remain. No new AI actors or pathfinding scans.
- Firework/flare action buttons appear only when owned and usable: hidden during prologue/multiplayer/matches, pause, death, minimal HUD and modals; each empty inventory item hides its button. Existing health, ammo and objective UI is preserved.
- Quiet synthesized daytime bird / evening insect / nearby-water cues through the existing SFX bus. A maximum of two owned oscillator/gain pairs, one cue every 3–6 active-play seconds. No new AudioContext, downloads, autoplay unlock or timers. Stops on mute, pause, death, UI modals, streamed/open-world interiors, the casino boat, hidden tab, pagehide and city rebuild; YouTube's shop-state modal therefore stays quiet. Existing music/festival beat remain.

## Boundaries / remaining work

This is a bounded first opening-polish pass, not completion of the earlier whole-game art wish list. It does not replace building silhouettes, vegetation packs, player models, clothing meshes or skeletal animation libraries; the existing authored architecture and earlier surface-realism work remain. Believable high-detail replacement assets need a separate asset-production/integration pass and agreed performance budgets. The existing opening missions and rewards are retained, not rewritten into a new five-minute mission. No claim of photorealism, Unreal equivalence, measured frame rate or crash-free physical-phone performance.

Regression tests exercise real geometry allocation/release, deterministic safe placement, actual story-pose displacement/turning, activity gestures, usable-equipment selection, audio node caps and live pause/mute/tab/modal handling. Production build and deployment evidence are recorded in the PR. Full-city appearance, actual audio mix and Safari/phone endurance require deployed browser and physical-device verification. Native downloadable archives are not regenerated.
