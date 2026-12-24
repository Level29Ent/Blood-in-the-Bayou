# Ronniebaby's home and living neighborhoods

## Player-facing entry points

- **Pause → HOME / NEIGHBORHOOD** opens the shared home board. It has **GPS · RETURN HOME** and shows the final placement audit and current optional street event.
- The **H** marker and searchable **Ronniebaby's Safe House** point at Ronniebaby's existing mansion/safehouse. The marina apartment uses **P**, remains purchasable and is not the default home.
- Default solo free-roam starts, Continue outside the screenplay opening and post-death return resolve a collision-checked position by this home. Opening screenplay checkpoint positioning remains owned by the story director. Old rest/save data is retained, not deleted.
- Inside home, the left foyer station opens the home board; the right foyer **OWNED OUTFITS** station equips only previously purchased clothing. These stations do not intercept main-mission Use/Talk. The pause board can always explain where to go.
- The home board offers rest/save, the existing personal garage, rare-item storage and relief supplies when physically at home. **F10** still opens the physical rare-item locker inside an eligible property. The default home locker is free; other private NPC residences remain ineligible. Existing optional property deeds/lockers are retained.
- Garage capacity and vehicle/customization records are unchanged. Storage at home does not require the marina apartment purchase; optional owned-apartment garage access remains available. Retrieval checks the home driveway before placing a vehicle.

## Progression

- Relief supplies are a bounded 0–20 stash. Deposit costs $75 game cash; one supply restores 25 health only when health is missing. Rest at home retains the safehouse heal/save affordance.
- Help events award reputation and supplies once per event/location, with a 128-entry completion bound. At 10 reputation, home relief supplies cost $68 (rounded-up 10% discount). This is not a blanket rewrite of every existing shop's prices.
- Supplies, completed campaign missions, unlocked cast allies and rescued neighbors add small crates/mementos and crew representations to the actual home floor. Counts are bounded; occupied furniture spots are skipped. Existing cast story actors are not deleted or moved into the house.
- `living` is optional inside the existing v2 campaign save and travels through the existing save-code bundle. Old saves normalize to empty state; New Game clears the new progress. In-progress ambient help events are not saved, so quitting does not preserve a half-completed pickup. Completed reward IDs are saved.

## Activity

- A **new** routine pool is capped at two nearby figures on Performance and four on other presets, in addition to the game's existing resident/customer pools. It reuses distant figures and the existing humanoid rig/limb batching.
- For reachable ground-floor, unrotated businesses, customers commute along the navigation graph where a residential anchor exists, enter through the existing door, approach a service point, wait, and leave. Failed physical movement waits rather than walking through walls or cars. Unsupported complex interiors use their existing behavior.
- Kim has a restrained service gesture when one of these customers visits. This is not a complete haircut cinematic.
- Nearby ambient trucks/vans/pickups can pause briefly during service cycles. The system does not reroute or spawn a full delivery fleet.
- Ambient traffic brakes for the new visible walkers and existing business customers in its forward corridor. Player-car input is never replaced; this is not a full intersection traffic-signal rewrite.
- Before outbreak, optional help events include a delivery, a driver needing assistance (only with a suitable nearby existing car), and a dispute. After outbreak, they become survivor escort and relief recovery. These are compact contact/return-home jobs, not authored cinematics. Rescue completion waits for the escort to reach home.
- One event at a time, 90 active-play seconds between attempts, no spawning during the active screenplay, main missions or listed competing jobs. Main GPS retains ownership during those jobs. Use at the contact, then return home; the board can set an explicit GPS route or abandon the event.
- Storefront notices and home-radio text change from neighborhood/open messages to relief notices after the outbreak. No buildings are barricaded shut and no new vehicle obstacles are permanently added to mission routes.

## Placement safety

The final generator audits **every building** for footprint overlap and road/water tile flags, and **every public venue entrance** for obstruction and connectivity to the street/sidewalk grid. Spatial buckets and one street flood-fill avoid per-frame audits.

Repairs remove overlapping unowned normal scenic fillers only, protecting known story/residence anchors; they do not relocate authored venues. Short validated entrance approaches are painted as sidewalks, and ordinary trees/rocks/parked scenery clear those approaches. Roads, bridges, water, other buildings and reserved activity/cemetery/farm parcels are preserved.

Directory categories distinguish residential, motor services, entertainment, bayou/industrial and neighborhood shops. **This pass does not physically replan every district.** Remaining authored overlap/road/water/entrance issues are surfaced in the home board and `level29LivingCity.placement`, not concealed or automatically moved. A complete city walkthrough and review of intentional multi-building complexes are still required.

## Audio and lifecycle

Ambient sound is **off by default**, enabled on the home board. It uses short, quiet filtered-noise envelopes for environmental wash plus optional browser-synthesized salon chatter. There are no downloaded recordings, new constant oscillators, ringing tones or licensed voice performances. Home-radio updates are text, not a new live radio stream.

New simulation freezes on pause, ads, hidden tabs and death; new ambient activity is disabled in multiplayer. Audio sources disconnect on pause/mute/hide/page exit/context replacement. Figure batching retains animated limb pivots, and new owned resources release on city rebuild. Device FPS and audio quality still need deployment/device verification.
