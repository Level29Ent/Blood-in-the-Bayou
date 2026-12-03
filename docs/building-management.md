# Construction feature retired

Player-built construction (including Trapper Shack placement) has been removed from the playable game. There is no construction preview, Y menu, X placement, T grid toggle, construction HUD row, map painting, passive construction income or cloud sync. T opens the existing cheat console again. The screenshot's default shack was a placement ghost, not a permanent hub building; removing the runtime removes it from the hub and all other locations.

Existing `level29.buildings.v2` records and database rows are left untouched but no longer loaded or rendered. No save clearing, unrelated buildings, map locations or property/deed mechanics are changed. Historical pure helper exports and their tests remain for old-save tooling; the script is inert in browsers, including if an older launcher requests it.

The active `/game/index.html` launcher and its control instructions no longer reference construction. Native downloadable archives are not regenerated.
