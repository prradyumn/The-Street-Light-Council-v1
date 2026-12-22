You are continuing "The Street Light Council", my Grade 9 SKAI mission game (power and energy management + collaboration). Draft 2 is good: all eight scenes play start to end. Your job is to take it to a final version without breaking what works.

## Read first
1. `CLAUDE.md` (rules, light pipeline, smoothness rules), then `README.md`.
2. `docs/Mission Brief.md`. It is the source of truth for the story, numbers and learning outcomes.
3. My previous game, `../Steel Town Night Shift final v2` (read only, never edit it): `CLAUDE.md`, `docs/at-home-cards.md`, `src/core/ui.js`, `src/core/inset.js`, `src/core/qa.js`, `src/scenes/s1.js`. It has the UI behaviour I want here too.

Then commit the folder as it stands, run `npm run build` and `npm run dev`, play it once, and tell me in a few lines what you found.

## Ask me these once, together, before step 1
- Voices: which ElevenLabs account should record the 29 lines?
- Kit: does the real kit have a preset screw that makes the light switch on later? The game assumes yes for 6:30 and 7:00 pm.
- Questions: do the four check-for-understanding questions stay on the shared CFU page or go inside the game?
- Look: keep the current paper-and-lantern look, or move to the SKAI "Electronic & Engineering" design system like Steel Town?
- Delivery: keep the one-file offline HTML, or go static for Vercel like Steel Town?

If I don't answer one, keep things as they are and carry on with whatever doesn't depend on it.

## Work in this order, one commit per step
1. **Instant start.** Opening the hosted page showed plain grey for about 10 seconds before the loading bar. Find out why. Put a static front page in `index.html` that shows before any script runs, with one button that reads "Lighting the lane · n%" and then "Enter the lane". Load in parallel and compile shaders without freezing the page.
2. **Hands-free story.** Dialogue moves on when its voice ends, or after reading time until voices exist. A tap only moves it on sooner. Only real choices and actions are buttons. The next thing to do glows gently, one thing at a time, and never favours one answer.
3. **Full screen.** Fill the window from 4:3 to 2.4:1 with no side bars and nothing cut off, including phones held sideways. Shots stay framed.
4. **QA button.** `?qa` jumps to any scene and switches quality. Students never see it.
5. **"At home too" cards.** Four short live 3D cards, each after the finding it matches. Start from these ideas and improve them:
   - Light sensor: a phone screen dimming itself in a dark room.
   - Hood: a torch with and without its shiny reflector.
   - Energy: a home inverter in a power cut, where fewer lights last longer.
   - Council: a family sharing one charging point before a journey. Hands only, no faces.
   Build the models in Blender like Steel Town's, load them after the game starts, and show me stills before adding them.
6. **Voices.** The script is in `src/vo/lines.js` (29 lines, about 1,730 characters; Abbu, Sushila-ji, Mrs Verma, Kamal, the Pradhan). Show me voice choices and the credit cost before generating. Save as `src/assets/vo_<id>.mp3`; they play by themselves. If you use an API key, read it from a git-ignored `.env` and never print it.
7. **Picture polish.** Improve the weakest shots only. Show before and after. I can make art in Gemini: give me exact prompts and a different file name for each image.
8. **Final check and save.** See below.

## Rules that never change
- Nothing stays on screen: no goal bar, step counter, hint button or log. One thing at a time, very clean.
- Cinematic camera, strong hero moments, realistic light. Natural grade, never pink. No AI faces; people are seen from behind.
- Follow the smoothness rules in `CLAUDE.md`. No post effects, no CSS blur or `backdrop-filter`, no fades to black between tests, no light visibility toggles, no `fetch` of embedded files. These caused the black glitches. If Steel Town's code uses blur or bloom, copy the behaviour, not the effect.
- Every number and verdict stays in `src/sim/council.js`. Only one setting meets all four red lines: 2 LEDs, 6:00 pm, foil hood, 50 Wh. Any signed setting that lasts the night is a valid ending, with a minority note if a red line breaks.
- Don't suggest a setting to the learner. Simulated numbers stay labelled as simulated.
- Keep the offline HTML under 6 MB with voices. Ask before spending credits or deleting files.

## Test before you show me anything
- Play from start to end with `tools/tests/play.py` at 1280x720, 1366x768 and 844x390 touch, once with the ideal setting and once with a disagreement. It needs Python with `playwright` and `pillow`. It uses slow software graphics by default, so on this Mac switch it to the real graphics chip.
- Open `#s1-fps` to `#s8-fps` and give me the frame rate and slowest frame for each scene. Target: 60 fps on this Mac. Test `?tier=low` too, and tell me plainly that it is not the same as a real low-end phone.
- Look at the screenshots yourself. Fix any stuck screen, overlap, cut-off text or dark flash.

After each step, show me screenshots and what changed in a few lines, then continue unless I stop you. Keep `CLAUDE.md` and `README.md` up to date. When everything passes, set the version to final v1 and save `The Street Light Council final v1.html` in this folder.
