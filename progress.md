Original prompt: can you make bloodintthebayougame.com graphic look like unreal?

## Cinematic waterfront pass

- Kept the existing Three.js game and graphics preference format. Updated the sky, directional light and haze on all tiers, and the water and post-process look on higher tiers.
- Added an isolated renderer review using the in-game Natchez and shared rendering modules, with preset and time/weather controls.
- Kept the actual game’s startup quality and mobile rendering budgets unchanged. The review is not a benchmark for open-world performance.

## Full-city startup repair

- Confirm the first complete world and HUD draw before removing the loading screen; do not count renderer wrappers that skip a draw.
- Use a lighter startup profile, restore the saved preset after the first frame, and show a retry option for renderer errors or missing frames.
- Index elevated road segments without changing height sampling; keep cinematic refraction limited to authored glass.
