# Ronniebaby screenplay route

## Source and adaptation boundary

This opening adapts the supplied `Blood_in_the_Bayou_1.pdf` (20 PDF pages). Its last scene is the hungry man's first visible transformation outside the garage. The supplied pages do not contain the Marine protagonist's later campaign, a final purge, a cure or a resolution. Those events must not be presented as screenplay facts.

The player stays Ronniebaby throughout. Because the screenplay's early private scenes follow Ahmad and Sam, Ronniebaby investigates accounts and evidence rather than taking over their identities. Scene cards label private/historical events as **RECONSTRUCTION** or **ARCHIVE** and display source page ranges. These are narrated interactive scene cards, not new filmed or fully animated cinematics. Existing university, library, apartment, neighborhood and garage locations are playable stand-ins; this change does not build a separate literal Houston map.

The moving Tremé parade, floats, music, spectators and civilian routines are retained. Ronniebaby meets Ahmad there as a clearly labeled **gameplay bridge**. It does not replace the expulsion, Bri's call or political story. The parade continues during the peaceful investigation; it ends when the outbreak/escape begins.

## Main route

| Checkpoint | Ronniebaby's activity | Source |
| --- | --- | --- |
| Bayou incident | Examine the landing report; learn Jay and Tanisha's fate | pp. 3–4 |
| Second line | Find Ahmad in the moving parade | Game bridge requested by the player |
| Expulsion | Meet Ahmad at State University; hear about Dean Wilkinson | pp. 4–6 |
| Bri's call | Hear about the call and engagement ring at the apartments | pp. 6–7 |
| Dorm crisis | Learn why Ahmad is vulnerable to Sam's offer | pp. 7–8 |
| Election | Review Dordeaux's victory and Sam's defeat at the library | pp. 8–9 |
| Butcher family | Uncover Arthur's confrontation with Sam and Lilly's intervention | pp. 9–11 |
| Surveillance | Follow Sam's search for Ahmad | p. 11 |
| Recruitment | Hear Sam's misleading research-job offer | pp. 11–15 |
| Appointment | Confirm the garage address; travel as Ronniebaby | pp. 14–15 / connective gameplay |
| Garage arrival | Investigate the secret meeting | p. 15 |
| Fear | Expose Sam's political motive | pp. 15–16 |
| Failsafe | Hear Ahmad's warning and Sam's dismissal | pp. 16–17 |
| Accident | Investigate the reaction and explosion | pp. 17–18 |
| Powder | Identify the X29 narrative evidence and follow events outside | p. 18 |
| Sandwich | Learn that Sam, not Ahmad or Ronniebaby, secretly contaminates the food and offers $100 | pp. 18–19 |
| First turn | Observe the victim's trembling aftermath and confirm the final supplied scene | p. 20 |
| Escape | Reach the marked street as Ronniebaby; civilians flee | Labeled game-original continuation |
| Survival | Confirm entry into the existing mission/city systems | Labeled game-original continuation |

The intimate cold-open moment is implied rather than explicitly depicted. The experiment is a narrative event, not a player crafting recipe; preparation methods and technical bioweapon procedures are not supplied. No mandatory phone recovery, scientific-book delivery, lab-equipment shopping or honey collection is added to this route.

## Gameplay and checkpoints

- All scene checkpoints require Ronniebaby to reach the actual marker on foot. Historical scenes do not grant remote progression.
- The scene card's Continue action commits exactly one checkpoint; repeated/stale activation cannot skip ahead.
- Scene completion saves progress. No old YouTube video is substituted for a screenplay event.
- Ronniebaby's player object, cash and upgrades remain intact. There is no second Ronniebaby NPC to approach during this opening's escape.
- Sam and Ahmad appear at the garage during the relevant investigation; the victim is visible in the aftermath and trembles before outbreak. The first infected is spawned at that location when the continuation starts.
- The opening remains peaceful until the post-transformation escape. The existing outbreak crowd/fleeing systems then activate, and completion hands off once to the existing survival campaign.

## Save compatibility

New solo games beginning at mission zero choose prologue **version 2**. Existing **version 1** checkpoints keep their legacy errands, films and stage semantics; they are not silently reinterpreted. Existing survival saves without a prologue and multiplayer bypass the new opening. Continue identifies active version-two saves as SCREENPLAY checkpoints. The campaign storage key and outer save format remain unchanged.

To experience the complete new route, start a new solo campaign using the game's existing guarded New Game flow; it can replace the active save, so retain an existing save backup first. No automatic reset or deletion is performed by this update.

## Verification

Automated coverage includes all 19 screenplay stages in exact order, confirmation/proximity/vehicle gates, parade and crowd presence, actual first-turn spawning, no duplicate Ronniebaby, no unrelated video dispatch, one-time survival handoff with unchanged player/cash/upgrades, version-two Continue, legacy-save behavior, death recovery and stale action protection.

Run `pnpm test:playability` and `pnpm build`. Browser checks must use the published commit's preview: inspect opening source labels, walk the parade, follow each marker, confirm transformation/escape, reload a version-two checkpoint and verify a legacy save separately. Passing tests do not establish cinematography, dialogue timing, physical-device performance or full-world path accessibility.
