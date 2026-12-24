# Story actions and video startup reliability

This pass fixes reproduced issues in the current opening without changing stage indices, saves, characters, video IDs, rewards or story order.

## Reproduced and fixed

- Calling the same Continue handler twice advanced two adjacent interaction stages. Each modal button now belongs to a modal generation; old/detached actions stop working after that modal closes, including after starting another game.
- A prior video's completion could finish a reopened scene, while a prior error could drop the current playback handle and resume city rendering behind the video. Player callbacks now belong to both a modal generation and an individual retry attempt. Only the current attempt can change status or advance; startup completion after immediate failure is disposed rather than retained.
- A provider's throwing `destroy()` prevented the prologue from closing, restoring sound and resuming gameplay. Player teardown is idempotent and failure-safe, with a second guard at the modal owner. Close invalidates callbacks before attempting disposal.
- The API script had a startup timeout but an existing API with a never-ready video iframe did not. A new 15-second readiness deadline starts after the API is available. If it expires, the player/frame is removed and RETRY SCENE becomes available without checkpoint advancement. Ready, playing or autoplay-blocked events clear the startup deadline; it is not a video-duration limit and does not interrupt a ready video paused by the user. Disposal cancels outstanding deadlines.

The existing API-script timeout remains separate, so a slow API request followed by a slow player may take up to approximately 30 seconds before the respective retry message. Browser timer throttling can delay callbacks. This does not override YouTube privacy, embedding, region, age restrictions or content blockers; Open on YouTube, Skip and Watch Later remain available.

## Verification

Regression tests first reproduced repeated-action checkpoint skipping, late completion on reopening, throwing teardown and absent readiness deadlines. Added coverage for retry isolation, synchronous startup failure, late callbacks, timer cancellation, autoplay guidance and preserved full story traversal. Real YouTube/Safari/phone streaming and deployed UI require separate preview verification; no simulated test proves actual provider availability. Native archives are not regenerated.
