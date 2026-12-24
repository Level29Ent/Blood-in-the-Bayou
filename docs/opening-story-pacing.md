# Opening pacing: target first 20 minutes

The opening is now organized around five editorial beats, not a forced countdown:

1. **Meet the neighborhood:** casino introduction, moving festival, phone recovery.
2. **Follow the evidence:** call Sam from the street, library/book delivery, university.
3. **Prepare the experiment:** escort Ahmad and collect his four supplies.
4. **Something is wrong:** garage experiment and mall investigation, with the owner's videos.
5. **Survive the outbreak:** find Ronniebaby, watch the final video and unlock the campaign.

Twenty minutes is a design target to validate in timed playtests, not a measured or guaranteed duration. Travel speed, getting lost, video lengths/skips, interaction reading and phone performance affect it. This patch does not impose delays to fill twenty minutes or shorten the owner's videos.

## Playable changes

- Clear five-beat objective labels and completion feedback at transitions.
- Next-action previews inside existing dialogue, not another modal/tutorial layer.
- Coat/goggles/Science Kit/honey checklist derived from existing stage/inventory state.
- Specific recovery hints after 75 seconds of active play without coming at least 16 world units closer to the target. Pause, dialogue, video and death do not count; meaningful approach or a new stage clears the hint. Straight-line proximity is a heuristic, not proof of a connected route.
- Sam's library briefing is now an explicit on-foot radio interaction from anywhere, eliminating the repeated festival-to-casino trip solely to receive instructions. There is no fake waypoint during the call stage. Physical phone and book deliveries, pickups, escort clearance, lab walk and all story events remain required.
- Existing 19 stage indices and version-one snapshots remain compatible. No new currency faucet, paid item, stat reset, teleport/travel shortcut or save migration. Skip video remains explicit and checkpoint-safe.
- Main-campaign handoff explicitly celebrates opening completion and names the next destination.

## Acceptance and remaining work

Automated tests traverse the full story, preserve all three original YouTube IDs, check legacy saves, remote radio versus local pickups/deliveries, supplies and chapter state, stalled-help behavior and no duplicate currency. This validates logic, **not a polished measured twenty-minute playthrough**. The earlier visuals/motion/audio pass remains unchanged.

Required before accepting the full twenty-minute target: a timed new-player run on a representative phone and PC, inspect HUD readability at both sizes, listen to audio around dialogue/videos, verify actual embedded video completion and confirm the campaign handoff. Then tune travel distances, errand order or tutorial timing from observed friction. No claim of finished high-detail replacement models, full neighborhood reconstruction or physical-device frame rate. Native archives are not regenerated.
