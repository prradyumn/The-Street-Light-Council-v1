# The Street Light Council: v1

Grade 9 SKAI mission (U13, Seq 32: power and energy management; collaboration). Builds to one offline HTML file, about 5.9 MB with voices.

Plain HTML, CSS and Three.js. Nothing to install: the two small tools need only Python 3.9 or newer.

- **To just play:** open `dist/index.html` (one offline file). Opening the `index.html` beside this file takes you there too.
- **To work on it:** `python3 tools/serve.py`, then open http://localhost:5190/. Edit a file, refresh, and the change is there. (VS Code: Terminal > Run Task > **dev**.)
- **To make the offline file again:** `python3 tools/pack.py` (task **build**). It is not in git, so run this once after downloading the project.
- Three.js 0.187.0 and GSAP 3.15.1 sit in `lib/`. To update one, see `lib/README.md`.

- `#s1` to `#s8` starts at a scene. `?tier=low` or `?tier=high` forces the graphics level. `#s1-fps` shows a live frame-rate readout.
- `src/sim/council.js`: every number and verdict. `src/vo/lines.js`: the script. `src/scenes/`: the story. `src/core/world.js`: the lane, sky and lamp. `src/core/envelope.js`: the sealed letters.
- `index.html` is the front page (cover picture, title, one button). The picture is `src/cover/cover_lane.webp`, made with Gemini.
- Voices: `tools/voices.py` records `src/vo/lines.js` with ElevenLabs, using the key in `.env` (not in git).
- `src/skai/`: the SKAI look from Figma (assets, fonts, `skai.css`). `src/core/shell.js`: exit, sound, timer, progress rail, hint bulb and pop-ups.
