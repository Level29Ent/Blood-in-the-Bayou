# Mobile + PC realism: first playable surface upgrade

The active Next.js iframe loads `/game/index.html`. Its shared city façade builder now uses original weathered color artwork plus **aligned** normal/roughness atlases: rough masonry, smoother painted frames, recessed-looking window edges and smoother glass. Previously a generic, twice-repeating plaster/brick normal texture also ran over the painted windows. Brick relief now follows the atlas's mortar layout. Painted façades and windows are nonmetallic. Window emission still belongs to the existing day/night owner.

Rain and storm use a shared packed linear asphalt texture (height / dry roughness / pooling mask). The existing weather callback changes spatial roughness and darkens damp surfaces; clear/fog returns to dry asphalt. Pooling is an artistic repeating mask, not terrain-based water collection, a fluid simulation or screen-space reflection. Existing scene lighting/environment produces whatever highlights are available at the selected quality.

## Phone and PC budget

- No new lights, cameras, render targets, postprocessing passes, NPCs or scenery geometry.
- Two shared 256-square RGBA maps per façade surface type (brick/stucco/glass), not per building/color. One shared 256-square packed asphalt map. At most approximately 2.34 MiB GPU storage including full mip chains, excluding existing color/emissive maps. Lazy creation and reuse across city rebuilds; no per-frame texture generation.
- Color/emission use sRGB; normal, bump and roughness use linear data. New maps are power-of-two, mipmapped, repeat-wrapped and use the shipped r149 shared `vUv` contract.
- Phone Low remains the default/direct path. No automatic opt-in to desktop composer/shadows/transmission. Existing quality controls, adaptive resolution and safety fallbacks are unchanged.
- Existing map, collision, navigation, missions, characters, vehicle behavior and saves are unchanged.

## Scope and acceptance

This upgrades shared procedural city surfaces and street asphalt. Authored venue materials, imported assets, special Natchez façades, characters, vegetation, model silhouettes and animations are not replaced. It is **not** a whole-game photorealistic conversion, Unreal/Lumen/Nanite, or an FPS guarantee. A realistic full-game target still requires high-quality models/material assets, rigged characters and measured physical-device budgets. No paid or downloaded asset packs are included.

The isolated `/game/surface-realism-review.html` uses the exact production façade/asphalt builders with dry/rain, phone/desktop-lighting and close-up controls. It is a GPU shader/material fixture, not full-city performance evidence or an emulated phone GPU. The main launcher must also be smoke-tested. Legacy `public/index.html` and native source archives are not regenerated.

Regression tests cover atlas alignment, UV orientation, dielectric response, color spaces, shared allocations, actual world-builder delegation and rain-to-dry restoration. Browser/device verification is recorded in the PR; physical phone performance requires real hardware.
