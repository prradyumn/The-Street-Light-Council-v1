# The Street Light Council: v1

Grade 9 SKAI mission (U13, Seq 32: power and energy management; collaboration). Builds to one offline HTML file, about 3.7 MB.

Open this folder in VS Code, then Terminal > Run Task > **install**, then **dev** to play live or **build** to write `dist/index.html`. Node 20 or newer.

- `#s1` to `#s8` starts at a scene. `?tier=low` or `?tier=high` forces the graphics level. `#s1-fps` shows a live frame-rate readout.
- `src/sim/council.js`: every number and verdict. `src/vo/lines.js`: the script. `src/scenes/`: the story. `src/core/world.js`: the lane, sky and lamp.
