# The Street Light Council: v1

Grade 9 SKAI mission (U13, Seq 32: power and energy management; collaboration). Builds to one offline HTML file, about 5.9 MB with voices.

Open this folder in VS Code, then Terminal > Run Task > **install**, then **dev** to play live or **build** to write `dist/index.html`. Node 20 or newer. **To just play, open `dist/index.html`.** The `index.html` beside this file is the source page; opened directly, it sends you to the built game, so build first.

- `#s1` to `#s8` starts at a scene. `?tier=low` or `?tier=high` forces the graphics level. `#s1-fps` shows a live frame-rate readout.
- `src/sim/council.js`: every number and verdict. `src/vo/lines.js`: the script. `src/scenes/`: the story. `src/core/world.js`: the lane, sky and lamp. `src/core/envelope.js`: the sealed letters.
- `index.html` is the front page (cover picture, title, one button). The picture is `src/cover/cover_lane.webp`, made with Gemini.
- Voices: `tools/voices.py` records `src/vo/lines.js` with ElevenLabs, using the key in `.env` (not in git).
- `src/skai/`: the SKAI look from Figma (assets, fonts, `skai.css`). `src/core/shell.js`: exit, sound, timer, progress rail, hint bulb and pop-ups.
