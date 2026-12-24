# Cast phone/scanner and live UI repair

## Landing, controls and recovery

The launcher loads a shared failure-modal owner before startup diagnostics. Startup errors, first-frame failure and repeated-runtime failure delegate to one opaque alert dialog, with the latest error detail, Reload and hardware-acceleration advice. Existing guards still control startup/halting; saved progress is not erased. The original guard-specific fallback paths remain for standalone tests/pages that do not load the owner.

The pause panel reads Use/Talk and vehicle labels from the same bindings API as Play (defaults E and G). Performance stats mount inline in menu Settings, then return to the HUD during play. Graphics buttons mark the effective active tier with aria-pressed and visible styling; the existing quality readout still identifies the saved preference and automatic reduction. Room-code spacing, export/import button styling, scrollbar colors and the advanced-lighting checkbox layout are shared CSS fixes.

Audio / Radio initially shows the Bayou 104.9 card. It provides explicit local voice-promo playback and a separate Spotify selection; a loaded Spotify API alone does not count as user selection. Bayou voice promos use optional browser speech synthesis, not a licensed live FM/music stream or a synthesized replacement song. Availability/voice quality depends on the browser. Sound mute remains respected.

The main merchandise tab shows one Coming Soon banner unless `window.level29MerchProducts` contains entries with title and HTTPS checkout URL. No placeholder prices, fake purchases or payment provider are added.

The local wardrobe fallback now uses a human procedural avatar, not the jester. The existing animated Ronniebaby model remains preferred when it loads. Multiplayer's existing remote fallback art is not replaced by this local change.

## Cast arcs

Open PHONE / SCANNER or F6 (texts) / F7 (leads). F10 now opens the pre-existing property locker, avoiding its F6 conflict. Existing bounty/night-heist jobs are accepted explicitly from the scanner instead of starting instantly on F6/F7.

Eleven cast-side contacts are supported: Sam, Ahmad, Ronniebaby, Jojo, Alex, Dayshawn, Felicia, Sheldon, Damion, Bonnie and Anthony. These are street-side contact representations; existing scripted actors and their mission logic are not repurposed or deleted. Each has a distinct named lead with the same three-phase interaction structure:

1. Visit the contact and accept its text/arc.
2. Reach the marked neighborhood lead on foot and confirm it in the phone.
3. Return to the contact and confirm completion to unlock its ally reward.

Only one cast arc is active. No payout or repeated unlock is possible. Progress is stored in the existing campaign snapshot's `cast` field, validated on Continue; old saves get empty cast progress. New Game resets it. Live actor/entity references are never serialized.

Arcs/call-ins require solo, alive, on-foot, active gameplay between main jobs. During the opening they are limited to screenplay chapter boundary checkpoints 0/2/5/10/17 (legacy v1 saves use 0/4/8/13/17). An active main job suspends cast GPS ownership. The system does not advance screenplay checkpoints. Existing Anthony errands and paid activities block it. This is a first compact mini-mission framework, not eleven bespoke cinematic storylines.

## NPC and ally behavior

Up to four nearby contact actors are visible/updated, plus the currently called ally. Pre-outbreak they follow short navigation-graph neighborhood routes and yield/flee from nearby sprinting or noise. Radio's Enable Voice Promos toggle enables optional casual browser-speech lines; no automatic speech begins on load.

After outbreak, role data assigns survivors, traders and a hostile Sam counterpart. Traders offer a real $75 field dressing only nearby, alive and missing health. Successful crew arcs list that member in the phone; after outbreak, idle crew contacts head toward the safehouse. Call-ins last 60 seconds with a 120-second cooldown: crew gives bounded nearby health support, dispatch allies can offer an existing delivery lead. They do not teleport the player, refund money or skip story jobs. Hostile contact damage is cooldown-limited and does not run during active main jobs.

## Noise and local security

Noise uses successful shot emissions, player-driven nitro/reckless acceleration/skids, and alarms triggered by player vehicle damage. Suppressor ownership lowers shot reach. Before outbreak, noise raises local scanner security heat and affects contact reactions; it does not turn the previously non-hostile police into combatants. Peaceful-story weapon restrictions still apply, so blocked shots generate no noise.

After outbreak, shots/nitro/alarms redirect existing nearby infected toward the noise source for eight seconds, with source cooldowns and range caps (up to 650 world units). This attracts a nearby horde without spawning unlimited zombies. Script-owned/oversized story enemies are excluded. Noise and heat freeze when the game is paused/hidden, and security decays during play.

## Validation and limits

Run `pnpm test:playability`, `pnpm build`, and the broader repository tests. New tests cover recovery singleton, UI content/styles, all cast arcs/rewards, save validation, real phone acceptance/return, F6/F7, role motion/pause, call-in support/cooldowns, main-GPS preservation and actual noise wrappers.

Preview/device testing must still check every tab, a WebGL failure, third-person fallback, a full cast arc before/after outbreak, left-handed/mobile phone controls, real browser voice permission and noise attraction. Source/runtime fixtures do not establish visual polish, actual recorded voice acting, cinematic depth or device FPS. The existing downloadable iOS archive is a separate distribution artifact.
