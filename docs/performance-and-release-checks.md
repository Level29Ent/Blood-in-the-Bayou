# Performance and release checks

## What changed

The existing saved `low` graphics tier is labelled **Performance** in title and
pause settings. It keeps the existing 30 FPS desktop cap, 120-particle budget,
and no cinematic postprocessing or shadows. Mobile keeps its existing 60 FPS
attempt / sustained-load 30 FPS fallback. `medium` is **Balanced**. No save
migration or campaign reset is needed.

Settings show active versus saved quality, automatic reductions versus device or
startup limits, target FPS and drawing-buffer resolution percentage. Lower
resolution is a deliberate performance tradeoff, not a claim of native sharpness.
Selecting a saved preset again retries that preset.

## Measure on devices (still required before a performance claim)

1. Open a preview of the PR's exact head commit. Use a real phone and a weaker
   integrated-GPU laptop; also check 1280×800 desktop, portrait touch, and 4K.
2. Choose Performance in Settings and SHOW / HIDE PERFORMANCE STATS. The same
   overlay can be enabled on a direct game URL with `?performance=1`.
3. Play for at least one minute per case: walking, driving, crowds, night, and
   entering/exiting interiors. Wait ten active seconds for each reading.
4. Record device/browser, preset, target, FPS, p95 frame time, worst frame time,
   slow frames, resolution and render CPU. `slowFrames` means intervals over
   1.5× the current target interval; p95 is rounded up to the nearest millisecond.
   These are frame pacing / CPU measurements, not GPU timer measurements.
5. Intervals restart after pauses/hidden tabs and walking/driving/interior/daylight
   context changes so unrelated scenes are not averaged together. Crowd density
   is not automatically classified; annotate crowded test cases manually.
6. Download session diagnostics from the title screen. Recent performance records
   contain activity categories, not player coordinates. Compare identical routes
   before/after; synthetic controller tests do not establish a device FPS gain.

## Player journey

- Fresh browser: Enter → Sam → opening errands → videos → original campaign.
- Save, reload, Continue at escort, before each video and after the final handoff.
- Return from a video, retry after an error, skip explicitly, then reopen it.
- Pause/blur during movement; resume intentionally, ensuring controls are released.
- Check current objective and use/vehicle controls on keyboard and touch.
- Save during a mission; Continue must preserve cash, equipment and partial
  objectives without paying rewards twice. Test local storage denial explicitly.
- Walk each newly reported collision route before changing geometry: record the
  venue and blocked approach. No speculative global collision changes are made.

The automated journey suite executes real prologue stage transitions and the
campaign snapshot/save/Continue handlers in isolated browser-like contexts.
It does not replace rendered playthroughs, touch input checks, online video
availability or real-device testing. If deployment access is blocked, mark all
rendered checks pending rather than testing an older commit as the new build.
