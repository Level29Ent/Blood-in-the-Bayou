# Cinematic realism pass: readable waypoints, stronger shadows, cleaner edges

## Summary

Two commits land a rendering-quality pass on Blood in the Bayou's Cinematic High mode:

- [`64681e80`](https://github.com/Level29Ent/Blood-in-the-Bayou/commit/64681e80) — stop waypoint beacons from flooding the screen and retune the cinematic grade
- [`4fef6108`](https://github.com/Level29Ent/Blood-in-the-Bayou/commit/4fef6108) — sharpen sun shadows and supersample Cinematic High

Both sit on top of [`5aed3277`](https://github.com/Level29Ent/Blood-in-the-Bayou/commit/5aed3277) and are already on `main`. 83 of 83 targeted tests pass.

## Motivation

The game read as flat and "poly" rather than cinematic. Three separate problems were behind that, and only one of them was a visual-taste issue:

1. **A rendering bug.** Waypoint and checkpoint beacons are additive-blended open cylinders. When the camera got close, the inside wall of the cylinder filled most of the viewport with a flat gold wash, washing out contrast and hiding the scene's actual shading. Screenshots taken near the spawn point were mostly beacons.
2. **Overexposed grading.** The post-processing grade lifted blacks too far and pushed a warm highlight bloom that flattened the image further.
3. **Weak directional lighting and aliased edges.** Ambient fill outweighed the sun, so surfaces had little form, and a 1024 shadow map across a 440-unit extent gave soft, smeared shadow edges. The composer path had no working anti-aliasing at all.

## Changes

### Commit 64681e80 — beacon flooding and grade retune

**Beacon distance fade (`public/game/fp.js`, `public/game/city-life.js`)**

The waypoint marker was a `CylinderGeometry(24, 24, 70, 28, 1, true)` with `MeshBasicMaterial`, additive blending, opacity 0.32, and `fog: false`. Standing near it put the camera inside the cylinder, so the additive blend saturated the frame. It now fades with distance:

- Marker visibility requires a fade factor above 0.02, computed as `(distance - 70) / 160`, and a minimum distance of 70 units, raised to 260 during the opening mission phase.
- Marker opacity is `0.3 * fade`, so it thins out instead of slamming the viewport.
- The safe-house marker follows the same pattern: hidden inside 70 units, opacity `0.22 * fade` over a 120-unit ramp.
- The checkpoint beacon in `city-life.js` (a 20 x 110 cylinder at opacity 0.18) fades from 60 units over a 140-unit ramp, with opacity `0.18 * fade`.

This reuses a pattern the codebase already applied to explosions, for exactly the same reason.

**Grade retune (`public/game/cinematic.js`)**

- Bloom: strength 0.22 high / 0.12 medium, radius 0.45 / 0.35, threshold 1.0 / 0.95.
- Grade: contrast 1.16 high / 1.06 medium, saturation 1.03 / 0.95.
- Exposure: 1.3 night, 1.0 dusk, 1.06 Cinematic High in daylight, 1.0 otherwise.
- Shader: blacks lifted to `vec3(.004, .006, .009)` from `(.012, .016, .022)`, warm highlight tint `c * vec3(1.05, 1.01, .95)` at 0.45 weight (down from 1.08 / 1.02 / 0.9 at 0.7), horizon haze reduced to 0.05 with `vec3(.05, .045, .035)`, highlight glow `vec3(1., .86, .62) * pow(max(lum - .72, 0.), 1.6) * .05`, saturation boost `1. + .06 * g` (down from 0.12).

Net effect: more contrast and less haze, so geometry actually reads.

### Commit 4fef6108 — shadow definition and anti-aliasing

**Shadow sharpness (`public/game/graphics.js`)**

Cinematic High shadow config goes from `{ size: 1024, extent: 220 }` to `{ size: 2048, extent: 200 }`. Texel size drops from roughly 0.43 world units to roughly 0.20, so cast edges hold their shape. Normal bias drops from 0.6 to 0.28 at 2048 (medium stays at 0.6), which cuts the peter-panning that was detaching shadows from their surfaces.

**Lighting balance (`public/game/fp.js`)**

The sun now carries more of the scene against hemisphere fill:

| Mode | Ambient before | Ambient after | Sun before | Sun after |
|---|---|---|---|---|
| Day | 0.95 | 0.66 | 0.85 | 1.02 |
| Dusk | 0.70 | 0.48 | 0.70 | 0.86 |
| Night | 0.16 | 0.14 | 0.12 | 0.15 |

**Anti-aliasing (`public/game/cinematic.js`)**

Cinematic High supersamples the post chain at 1.25x and lets the grade pass downsample to the canvas. This is the only workable option on this stack:

- The bundled r149 post-processing build exports BokehPass, EffectComposer, RGBELoader, RenderPass, SSAOPass, ShaderPass and UnrealBloomPass. There is no SMAA or FXAA shader available.
- Renderer-level MSAA cannot help, because geometry is rendered into render targets rather than the default framebuffer.
- Multisampled render targets would break the depth-texture pipeline that SSAO and the depth-visibility module depend on.

Supersampling sidesteps all three constraints. The grade pass samples a larger buffer, and the `res` uniform is set to the actual target size, so its sharpening kernel stays in target pixels.

**Test updates (`tests/rendering.test.cjs`)**

Two assertions pinned behaviour that these changes intentionally alter: the high-quality render target width is now 800 for a 640px buffer (1.25x supersample), and the bokeh aspect assertion now compares against the render target's own width-to-height ratio rather than the drawing buffer's. The second is a stricter check than the one it replaced. Grade-value assertions were updated in the previous commit for the same reason.

## Test results

**Unit tests.** Targeted suite across 12 files: 83 tests, 83 pass, 0 fail.

```
tests/{rendering,cinematic-bayou,startup-gates,startup-memory-repair,
depth-startup-repair,indexed-route-height,stage1-foundation,
road-seams-zoo-farm,road-lighting-fixes,road-cinema-repair,
landing-polish,mobile-runtime-budget}.test.cjs
```

The suite initially failed 3 assertions on pinned grade values after the first commit, and 2 on render-target sizing after the second. All were updated to match intended new behaviour, not worked around.

**Full-city gameplay runs at Cinematic High.** Headless Chromium with SwiftShader, 900 x 560 viewport, local static server.

| Build | Quality | Composer | First frame | Console errors |
|---|---|---|---|---|
| `64681e80` | high | active | ~25.5 s | 0 |
| `64681e80` (repeat) | high | active | ~26.7 s | 0 |
| `4fef6108` | high | active | ~26.9 s | 0 |

Confirmed live at runtime on `4fef6108`:

- Render target 956 x 595 against a 765 x 476 canvas, which is the 1.25x supersample working as intended.
- Shadow map 2048 with normal bias 0.28.
- Sun 1.08 against ambient 0.76 in clear midday, a sun-to-ambient ratio of 1.42 versus roughly 0.89 before.
- No loading overlay left on screen, no context loss, pause menu functional.

**Visual comparison.** Clear weather, midday, Cinematic High, comparing `64681e80` to `4fef6108` over the foreground boardwalk region:

- Mean luminance 93.5 to 85.1, so shadow sides are genuinely deeper.
- Mean local gradient 6.88 to 7.16, so more surface modelling within the frame.
- The gold wash over the viewport is gone in both builds; the deck, posts and character now show directional shading.

## Known limitations

- **Software rendering skews the timing.** These runs used SwiftShader, which renders at roughly 5 to 8 seconds per frame. The first-frame times above say nothing about real-hardware performance. The 2048 shadow map and 1.25x supersample both cost real GPU time on actual hardware; both are confined to the opt-in Cinematic High tier, and medium and low are untouched.
- **The anti-aliasing result was verified by render-target math, not pixel comparison.** The adaptive resolution scaler dropped the canvas below native resolution in some headless runs, which confounds a fair before/after of edge quality. The supersampling is confirmed structurally (target larger than canvas by the expected factor) but not demonstrated by a matched-resolution screenshot pair.
- **This does not make the game photoreal.** The dominant remaining gap is asset fidelity: low-poly geometry and thin material detail. Shadow definition and edge quality improve how that geometry reads; they cannot add detail that was never modelled. Further gains need mesh and texture work, not renderer settings.
- **SSAO was deliberately left alone.** `depth-visibility.js` tunes it to a near-invisible contribution (`kernelRadius 2`, `maxDistance .008`, occlusion scaled by 0.18). Raising it risks artefacts on the modular road joints, so it was out of scope here.
- **No public deployment was verified.** The changes are on `main` in GitHub. No public preview or production check was possible in this environment, so whether the live site serves them is unconfirmed. The public site was not modified as part of this work.

## Diffstat

```
64681e80  public/game/cinematic.js | 14 +++++++-------
          public/game/city-life.js |  5 ++++-
          public/game/fp.js        | 10 ++++++++--
          tests/rendering.test.cjs |  6 +++---
          4 files changed, 22 insertions(+), 13 deletions(-)

4fef6108  public/game/cinematic.js |  6 +++++-
          public/game/fp.js        |  2 +-
          public/game/graphics.js  |  4 ++--
          tests/rendering.test.cjs |  4 ++--
          4 files changed, 10 insertions(+), 6 deletions(-)
```
