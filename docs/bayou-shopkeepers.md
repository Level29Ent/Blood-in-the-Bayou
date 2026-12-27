# Bayou shopkeepers: Vince Moretti and Clara Beaumont

In the game, every NPC uses a fictional in-game character name. Real actor names appear only on the **Cast & Credits** screen (and on actor showcase poster cards), never in gameplay HUD labels, dialogue, subtitles, map markers, or in-game shop or building signage.

| Real actor (credits only) | In-game character | Role | In-game shop / landmark |
| --- | --- | --- | --- |
| Philip Federico | **Vince Moretti** | Bayou Arsenal Gun Store Cashier | Bayou Arsenal |
| Stacy Stachovic | **Clara Beaumont** | Flower Shop Owner | **Bayou Blooms** (Downtown flower shop near Bayou Community Hospital) |
| Tylan Johnson | **Marcel Broussard** | Opening Block Scout | Natchez Streetfront |
| Sylus Zawicki | **Leon Guidry** | Bayou Plaza Quartermaster | Market Promenade |
| Jhanet Wilson | **Odette Baptiste** | Quarantine Medic | Riverfront Square |
| Bonnie De Vette | **Colette Fontenot** | Slab Motors Owner | Slab Motors |

Vince Moretti stands outside Bayou Arsenal. Clara Beaumont runs Bayou Blooms, the Downtown flower shop near Bayou Community Hospital. Both are marked on the map (**VM** and **CB**). Approach on foot and press Y or tap the talk button. Vince can also be reached from the existing Bayou Arsenal shop with the **TALK TO VINCE MORETTI** button.

The flower shop sign reads **BAYOU BLOOMS** with **Clara Beaumont** underneath. The gun store sign reads **BAYOU ARSENAL** with **Vince Moretti** underneath.

The in-game character name for the Bayou Arsenal cashier is easy to swap later: change `name` (and the spoken first name in the `greet` line) in `public/game/bayou-shopkeepers.js`, the matching `name` in `bayou-cast-npcs.js`, `bayou-glb-animator.js`, and `CAST_DOSSIERS` in `bayou-phase3-core.js`, then run `npm run build:bundle`. Internal ids (`philip-federico`, `stacy-stachovic`, and so on) and model filenames stay as asset keys and are never shown to players.

## Credits

The **CAST & CREDITS** button on the title screen lists each fictional character with its role and landmark, followed by `Voiced / Likeness by [Real Actor Name]`:

- Marcel Broussard — Voiced / Likeness by Tylan Johnson
- Leon Guidry — Voiced / Likeness by Sylus Zawicki
- Odette Baptiste — Voiced / Likeness by Jhanet Wilson
- Vince Moretti — Voiced / Likeness by Philip Federico
- Clara Beaumont — Voiced / Likeness by Stacy Stachovic
- Colette Fontenot — Voiced / Likeness by Bonnie De Vette

## Voice recordings

Use only recordings made by the actors themselves. Stacy Stachovic has not authorized AI or synthetic voice training. No synthetic speech is generated for these characters.

Place each human recording in `public/game/business-vo/`. The documented filenames keep the existing actor slug (`philip_federico_…`, `stacy_stachovic_…`). A recording delivered under the fictional character slug (`vince_moretti_…`, `clara_beaumont_…`) also works as a fallback. For each line the game tries, in order: actor-slug `.mp3`, actor-slug `.wav`, character-slug `.mp3`, character-slug `.wav`. MP3 is preferred if both formats exist. Run `npm run build:bundle` to register the files and update the bundled game. Until a recording is installed, or if playback fails or sound is muted, the game displays the subtitle, prefixed with the fictional character name.

If a line was already recorded with the actor saying their own real name, re-record it with the fictional name below so the audio matches the subtitle.

### Vince Moretti — Bayou Arsenal Gun Store Cashier (Voiced / Likeness by Philip Federico)

| Slot | Filename (documented) | Character-slug fallback | Subtitle |
| --- | --- | --- | --- |
| greet | philip_federico_greet.mp3 (or .wav) | vince_moretti_greet.mp3 (or .wav) | Welcome to Bayou Arsenal. I am Vince. Tell me what you are up against, and I will get you properly equipped. |
| pitch_shotgun | philip_federico_pitch_shotgun.mp3 (or .wav) | vince_moretti_pitch_shotgun.mp3 (or .wav) | For a crowd up close, take this shotgun. Nine pellets in every shot will clear you some room Downtown. |
| pitch_heavy | philip_federico_pitch_heavy.mp3 (or .wav) | vince_moretti_pitch_heavy.mp3 (or .wav) | Need heavier gear? I have Armor-Piercing Rounds, Molotovs, and an RPG for the big ones. Add Body Armor before you head out. |
| idle | philip_federico_idle.mp3 (or .wav) | vince_moretti_idle.mp3 (or .wav) | Take your time and look over the counter. Good gear is worth choosing carefully. |
| purchase | philip_federico_purchase.mp3 (or .wav) | vince_moretti_purchase.mp3 (or .wav) | Good choice. That is yours now. Use it well out there. |
| no_cash | philip_federico_no_cash.mp3 (or .wav) | vince_moretti_no_cash.mp3 (or .wav) | You are a little short for that one. Finish a job around Downtown and come see me again. |
| survival_tip | philip_federico_survival_tip.mp3 (or .wav) | vince_moretti_survival_tip.mp3 (or .wav) | Keep some shells in reserve, and check your armor before leaving for the Marina or Steamboat Dock. If you are hurt, Bayou Community Hospital can help. |
| parting | philip_federico_parting.mp3 (or .wav) | vince_moretti_parting.mp3 (or .wav) | Stay sharp out there. Bayou Arsenal will be here when you need to restock. |

### Clara Beaumont — Bayou Blooms Flower Shop Owner (Voiced / Likeness by Stacy Stachovic)

| Slot | Filename (documented) | Character-slug fallback | Subtitle |
| --- | --- | --- | --- |
| first_greet | stacy_stachovic_first_greet.mp3 (or .wav) | clara_beaumont_first_greet.mp3 (or .wav) | Hello, welcome in! I am Clara. Come on in and enjoy a little color among the flowers. |
| repeat_greet | stacy_stachovic_repeat_greet.mp3 (or .wav) | clara_beaumont_repeat_greet.mp3 (or .wav) | Good to see you again! What can I get for you today? |
| shop_pitch | stacy_stachovic_shop_pitch.mp3 (or .wav) | clara_beaumont_shop_pitch.mp3 (or .wav) | I make herbal salves from the plants I grow here. I also have health pickups and first-aid kits if you need to patch yourself up. |
| local_intel | stacy_stachovic_local_intel.mp3 (or .wav) | clara_beaumont_local_intel.mp3 (or .wav) | Bayou Community Hospital is a good place to recover. Folks at the Marina and Steamboat Dock share news from Golden Hills, and Vince at Bayou Arsenal can supply you before you head toward BoomCity Casino. |
| purchase | stacy_stachovic_purchase.mp3 (or .wav) | clara_beaumont_purchase.mp3 (or .wav) | There you go. Keep that close, and take good care of yourself. |
| no_cash | stacy_stachovic_no_cash.mp3 (or .wav) | clara_beaumont_no_cash.mp3 (or .wav) | I am sorry, that is not quite enough. Rest up at the Primary Safehouse and come back when you can. |
| idle | stacy_stachovic_idle.mp3 (or .wav) | clara_beaumont_idle.mp3 (or .wav) | Even on a hard day, a few fresh flowers can make Downtown feel like home. |
| parting | stacy_stachovic_parting.mp3 (or .wav) | clara_beaumont_parting.mp3 (or .wav) | Take care of yourself. Come back anytime you need a little healing. |
