# Original YouTube story videos

The playable prologue again uses the owner's three original videos: garage `dyg3Wbx4iSc`, mall `vAZoEoBmff0`, Ronniebaby `jy8lyAr8620`. The previous director instead invoked generated in-game scenes despite retaining these IDs in story configuration. This change replaces that invocation, not the story order or saved checkpoints. The optional studio trailer is unchanged.

YouTube loads only after PLAY SCENE. The allowlisted privacy-enhanced iframe has inline playback, player controls, autoplay/fullscreen permissions and a strict-origin-when-cross-origin referrer policy. The official IFrame API subscribes to ready, completion, autoplay-blocked and error events. Ready requests playback, but browsers can require another tap on the embedded player's Play button for sound. Script startup times out after 15 seconds and can be retried. A provider/player error reports guidance without advancing the checkpoint.

Completion advances once; Skip explicitly advances. Return, Escape and pagehide destroy/remove playback, ignore late callbacks and restore the game/audio without advancing. Open on YouTube is available for blocked embeds; watching outside the game cannot automatically confirm completion, so return and use Skip to continue.

Embedding must be enabled by the video owner, and videos must be accessible to the viewer. Private/deleted videos, age/region/account restrictions, content blockers, missing network access and native WebView identity restrictions cannot be repaired by game code. Error 153 can indicate missing Referer/client identification; this patch preserves the web origin but does not rebuild native WebViews or archives. No video files are downloaded/rehosted.

Reference: https://developers.google.com/youtube/iframe_api_reference and https://developers.google.com/youtube/terms/required-minimum-functionality . Live playback on the deployed site's Safari/phone/PC environments must be verified separately from simulated API lifecycle tests.
