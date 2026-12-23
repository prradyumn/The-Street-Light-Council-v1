# The Street Light Council (SKAI Grade 9, electronics + collaboration)
Rules from Prady: only the SKAI shell stays on screen (hidden between the film bars), one thing at a time, cinematic camera, realistic but light, no AI faces (people are seen from behind), natural grade and never pink.
## Scenes
s1 cold open and notes, s2 sealed letters (one button opens and closes, each read aloud by its writer), s3 baseline tests, s4 one change at a time (in s3.js), s5 objection first, s6 the night with three LEDs + hours across midnight, s7 decision, stamps, minority notes, review trigger, s8 final test, full night, letter, decision card.
## How it runs (no Vite, no bundler, nothing to install)
- `index.html` runs as it is on any web server: files name each other by path, and `lib/` holds Three.js and GSAP with two small changes for older browsers (`lib/README.md`). Keep code to ES2019 (no `?.`, `??` or import map) and CSS without `inset` or `clamp()`, or older tablets stop at 0%. `python3 tools/serve.py` serves it at http://localhost:5190/.
- `python3 tools/pack.py` writes the offline `dist/index.html`: it puts every file inside the page, joins the modules in order and squeezes the code; `tools/unpack.js` opens it. It stops with a reason if something is missing, unlisted, circular or over 6 MB. Run it after every change, because double-clicking `index.html` opens `dist/index.html`.
- `vercel.json` holds the hosting settings and overrides the dashboard: Vercel installs nothing and copies `index.html`, `src` and `lib` into `dist`. Never publish the main folder, because `docs/` gives away the answers.
- A new picture, sound or SVG must be added to `src/core/files.js`. Voices come from `lines.js`. Paths are relative to `index.html`; use `file()`, never a leading slash.
- Keep imports and exports at the start of a line, one name per `export const`, and no two modules importing each other (that is why `h()` has its own file).
## Front page
`index.html` holds the cover as plain HTML with its own styles, so it paints before the game arrives; the game's styles and script come last. The button counts loading steps, then says "Enter the lane". The picture is `src/cover/cover_lane.webp` (Gemini). Keep it out of `src/assets`, where every file must be listed.
## SKAI skin (`src/skai/`, `core/shell.js`)
- From Figma "SKAI final", page "Electronic and engineering" (1920 x 1080; the stage is that x 0.6667). Follow Figma exactly. The SVGs are its own files: do not redraw, recolour or resize them; stretch plates and panels with `border-image`.
- `skai.css` loads after `style.css` and holds every colour and font as a variable. Scope new rules with `#app`, or the old small-screen rules win. The old look is still in `style.css`.
- `ui.shell`: `setProgress(done, total)`, `setTime(seconds)`, `modal({title, sub, body, actions})`, `confirmExit()`, `info()`, `setHint(words)`. Steps and their names are `STEP` and `TASK` in `main.js` (plus 7 in s6 and 9 in s7); `ui.step()` shows the name once as the rail moves on.
- Hints from `ui.idle()` open the bulb's card. Timed moves wait while a pop-up is open (`whenClear`).
- The keys own the top right, the rail the right edge, the bulb the bottom left. `play.py` prints OVERLAP when anything sits under them; HINT=1 also opens the hint on every screen.
- Letters, notes and signs inside the 3D lane keep their own handwriting and print.

## Screen helpers (`core/ui.js`)
- The story never waits for a tap. Lines and results move on by themselves; `ui.tap(min, host, ms)` draws the thin time bar. Taps do nothing there; Space or Enter skips (for testing).
- `beckon()` is the soft glow; `ui.idle(at, words, delay, more)` opens the hint card after a pause and `ui.point()` sends a tapping hand to the control (over a set of answers it visits all of them); `more` is a second hint. After a choice, the hint moves to the button that confirms it. Hints say how to act or where to look, never the answer.
- `ui.number()` is the keypad for calculations. `ui.reason()` is writing: starters and leads do not count, only the student's own real words do.
- Show one thing at a time: verdicts, the setting and the final card all arrive in steps. Label simulated numbers "simulated".
- `core/envelope.js` is the 3D letter: `open()`, `shut()`, `away()`; the seal stays cracked.
## Light
`tools/lane_bake.py` traces six lights apart (sky, bare, hood, dusk, dawn, house); `world.js` mixes them, so `setTime(hour)` and `setup({leds, hood})` cost nothing. Maps are cube-root encoded. Vertex colour red = surface kind / 4 (1 plaster, 2 ground, 3 wood/cloth), stored linear.
Rebuild: `lane_build.py`, `lane_bake.py pack export`, `lane_bake.py albedo sky bare hood dusk dawn house` (about 25 min), `lane_tex.py`, then `npx gltfpack@1.3.0 -i raw/lane_raw.glb -o src/assets/lane.glb -cc -kn -km -kv -vp 16 -vtf` (-vtf is required). Props: `props_build.py`, then gltfpack with `-cc -kn -km -kv -vp 14`. Needs `pip install bpy opencv-python`.
## Numbers
Only 2 LEDs + 6:00 pm + foil hood meets all four red lines. Path-line readings are simulated: check against the kit's dry run. Later than 6:00 pm assumes the kit has a preset screw.
## Voices
All 42 lines are recorded, with the pole notes (n1 to n4) and the letters (l1 to l4), whose words must match `who` and `card` in `council.js`: `src/assets/vo_<id>.mp3`, ids and exact text in `src/vo/lines.js`. `tools/voices.py` holds the cast, acting tags and loudness step: `python3 tools/voices.py a1` records a line again (spends credits), `master` remakes the small files from `raw/vo` for free, `check` listens back with speech-to-text. The key lives in the git-ignored `.env`; never print or commit it. If you change a line's text, record it again. Words on screen follow the voice length. Total file must stay under 6 MB (5.90 now), so about 0.10 MB is left.
## Tests
`tools/tests/play.py` plays with real clicks (env FROM, UNTIL, W, H, TOUCH, TIER, LEDS, LAY, HOOD, MISS, JUNK, SHOTS, CHROME). Run parts side by side (s1-s4, s4-s6, s6-s7, s7-end) to check play; run it alone with SHOTS=0 to judge smoothness. Its report lists slow frames (J), wordy screens (W) and anything built mid-game (TX, should be one entry). `tools/tests/look.py` renders fixed views. Both test `dist/index.html`; set URL=http://localhost:5190/ to test the live page.
## QA
Q opens a list of the ten steps (`JUMP` in `main.js`); a click or 1 to 9 and 0 jumps by reloading at `#s4-qa`. `#s6b` and `#s7b` start halfway through those scenes, with sample results. Q is ignored while typing. It is in the build that students get.
## Smoothness rules (do not undo)
- One render pass, no post effects, no `backdrop-filter`, no CSS blur, no mask over the canvas: each caused flashes or stalls. Glow is sprites.
- Anything new on screen must be built during loading: `stage.warm()` and `rehearse()` in `main.js` compile and upload it.
- Never toggle a light's visibility: it rebuilds every material. Set intensity to 0 instead (the kit light lives in the scene for this reason).
- Change views with `ui.dissolve()`, not a fade to black. Black is only for the opening.
- `stage.js` renders last in each frame and lowers resolution only after about two seconds of slow frames. Add `-fps` to a scene hash (`#s6-fps`) for a live readout.
- Assets are unpacked by `core/bytes.js`; do not `fetch` a data: link, hosted pages can refuse it.
- On a web server, `files.js` loads all SKAI pictures before the button opens and the voices quietly after, so nothing arrives late.
