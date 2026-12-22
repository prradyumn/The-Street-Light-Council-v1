# The Street Light Council (SKAI Grade 9, electronics + collaboration)
Rules from Prady: nothing persistent on screen, one thing at a time, cinematic camera, realistic but light, no AI faces (people are seen from behind), natural grade and never pink.
## Scenes
s1 cold open and notes, s2 sealed cards (press and hold), s3 baseline tests, s4 one change at a time (in s3.js), s5 objection first, s6 the night with three LEDs + hours across midnight, s7 decision, stamps, minority notes, review trigger, s8 final test, full night, letter, decision card.
## Front page
`index.html` holds the cover as plain HTML with its own styles, so it paints before the game arrives; `frontFirst()` in `vite.config.js` moves the script to the end. The button counts loading steps, then says "Enter the lane". The picture is `src/cover/cover_lane.webp` (Gemini). Keep it out of `src/assets`, or it is embedded twice. The `src-only` script sends a source page opened without the dev server to `dist/index.html` (it used to wait at 0% forever); the build strips it.
## Screen helpers (`core/ui.js`)
- Lines and results move on by themselves; `ui.tap(min, host, ms)` draws the thin time bar and a tap skips it.
- `beckon()` is the soft glow; `ui.idle(at, words, delay)` says a hint after a pause. Hints say how to act or where to look, never the answer.
- `ui.number()` is the keypad for calculations. `ui.reason()` is writing: starters and leads do not count, only the student's own real words do.
- Show one thing at a time: verdicts, the setting and the final card all arrive in steps. Label simulated numbers "simulated".
- `core/envelope.js` is the 3D letter: held to open, folds shut on letting go, seal stays cracked.
## Light
`tools/lane_bake.py` traces six lights apart (sky, bare, hood, dusk, dawn, house); `world.js` mixes them, so `setTime(hour)` and `setup({leds, hood})` cost nothing. Maps are cube-root encoded. Vertex colour red = surface kind / 4 (1 plaster, 2 ground, 3 wood/cloth), stored linear.
Rebuild: `lane_build.py`, `lane_bake.py pack export`, `lane_bake.py albedo sky bare hood dusk dawn house` (about 25 min), `lane_tex.py`, then `npx gltfpack -i raw/lane_raw.glb -o src/assets/lane.glb -cc -kn -km -kv -vp 16 -vtf` (-vtf is required). Props: `props_build.py`, then gltfpack with `-cc -kn -km -kv -vp 14`. Needs `pip install bpy opencv-python`.
## Numbers
Only 2 LEDs + 6:00 pm + foil hood meets all four red lines. Path-line readings are simulated: check against the kit's dry run. Later than 6:00 pm assumes the kit has a preset screw.
## Voices
Put `vo_<id>.mp3` in `src/assets` (ids in `src/vo/lines.js`) and rebuild; they play by themselves.
## Tests
`tools/tests/play.py` plays with real clicks (env FROM, UNTIL, W, H, TOUCH, TIER, LEDS, LAY, HOOD, MISS, JUNK, SHOTS, CHROME). Run parts side by side (s1-s4, s4-s6, s6-s7, s7-end) to check play; run it alone with SHOTS=0 to judge smoothness. Its report lists slow frames (J), wordy screens (W) and anything built mid-game (TX, should be one entry). `tools/tests/look.py` renders fixed views.
## Smoothness rules (do not undo)
- One render pass, no post effects, no `backdrop-filter`, no CSS blur, no mask over the canvas: each caused flashes or stalls. Glow is sprites.
- Anything new on screen must be built during loading: `stage.warm()` and `rehearse()` in `main.js` compile and upload it.
- Never toggle a light's visibility: it rebuilds every material. Set intensity to 0 instead (the kit light lives in the scene for this reason).
- Change views with `ui.dissolve()`, not a fade to black. Black is only for the opening.
- `stage.js` renders last in each frame and lowers resolution only after about two seconds of slow frames. Add `-fps` to a scene hash (`#s6-fps`) for a live readout.
- Assets are unpacked by `core/bytes.js`; do not `fetch` a data: link, hosted pages can refuse it.
