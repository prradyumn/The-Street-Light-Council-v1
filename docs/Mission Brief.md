# The Street Light Council

Grade 9 · Unit 13 · Seq 32 · Group physical kit · Electronics · Creator: Pradyumn · Dec 22, 2026

## 0\. Slot card

| Field | Value |
| :---- | :---- |
| Grade | 9 |
| Unit | U13 |
| Seq | 32 |
| Format | Group physical kit (part 2 of Seq 31, The Lane Goes Dark at 2 am) |
| Domain | Electronics |
| Concept in focus | Power, efficiency & energy management. Here: when the load switches on, how much it draws, and what the night’s charge allows |
| Skill in focus | Collaboration: “Coordinates across difference under pressure — reaches a closed outcome even when members still disagree.” |
| Other skills | Communication; Computational thinking |
| Kit | Street light kit: breadboard, IC, transistor, LDR, LEDs (no microcontroller) |
| Team size | 4 (one council) |
| Duration | 12:00 including 1:00 slack |
| Owner | Pradyumn |
| LOs | PROPOSED |
| Prerequisite | The kit circuit is built and working before this mission (separate build session) \[CHECK\] |

## 1\. Mission statement

Player-facing (about 60 words): The lane is lit again, and now everyone has an opinion. One neighbour wants it brighter, one dimmer, one on earlier and one on for fewer hours. Each of you speaks for one resident. Test what the light can really do on your kit, stay inside the Pradhan’s nightly energy limit, and sign one setting, even if someone still disagrees.

Designer-facing (gives away the limit; don’t show students): The lane is lit again, and now everyone has an opinion about it. Sushila-ji walks at five and wants it brighter. The Vermas’ baby sleeps facing the pole and they want it dimmer. Farida’s children come back from tuition at quarter past six and need it on before then. Kamal, who collects the maintenance money, wants it on for as few hours as possible. Your team is the street light council, and each of you carries one resident’s sealed card: what they need, and what they could give up. On the bench, your kit light is the lane: you shade the light sensor with layers of tracing paper to find when it switches on, you count LEDs, you test whether a path card can be read and whether a “bedroom window” sees the glare. Then the Pradhan arrives with the number from Seq 31: 56 watt-hours a night, no more. Three LEDs can’t last until dawn whichever evening time you choose. With the bell coming, the council has to agree on one setting, test it, and sign it, and whoever still disagrees writes it down, so the next council can see what changed.

## 2\. Mission summary

**Scenario:** a council of four residents sets the lane’s new light using the kit. Each holds a private card with a need and a red line. Bench tests produce the evidence; the energy limit arrives mid-mission; the council must close a decision before the bell.

**Student role:** a council member speaking for one resident, and a bench role (Builder, Tester, Recorder, Chair).

**Central discovery:** the night’s charge, not the residents’ wishes, sets the outer limit: at most two LEDs can last until 6:30 am. Inside that limit the council trades switch-on time against brightness and glare, and a hood can give the path more light without more LEDs.

**Learning journey:** baseline the kit light → state each resident’s case, objection first → test settings → the energy card rules out three LEDs → find a compromise on the bench → decide under pressure, with a minority note → final test and a letter line to the resident who gave up most.

## 3\. Kit capabilities and safety

### 3.1 What the kit can and can’t do

| Part | What it does here | Limits |
| :---- | :---- | :---- |
| LDR in a divider feeding the switching stage (IC and transistor) \[CHECK which IC\] | Turns the LEDs on when the LDR is dark enough; covering it with tracing paper simulates dusk | No timer, so no dimming schedule; the switch point is changed only by the LDR’s shading or a preset if the kit has one \[CHECK\] |
| LEDs with series resistors \[CHECK wiring: parallel, each with a resistor?\] | Brightness by how many are fitted | Removing one must not break the others’ circuit \[CHECK\] |
| Breadboard and battery pack \[CHECK voltage\] | Builds and powers the circuit | Battery capacity on the bench is not the lane’s battery |

**Simulated, not measured:** the lane’s energy. A scale card says 1 kit LED stands for 2 W of the real lamp, and a layer card maps paper layers to evening switch-on times. Both are labelled SIMULATED.

**Additional materials (not in the kit):** tracing paper squares (5 per team); a shoebox “night box” with a viewing slot and a side hole marked “bedroom window”; a path card (lines of text in 5 sizes) for the box floor; card and kitchen foil for a hood; tape; 4 sealed resident cards; the council ledger and decision card; Swiftee on a phone or tablet.

### 3.2 Safety

* Battery power only; no mains.  
* Foil must never touch the breadboard or any lead: foil goes on the inside of a card hood, and the hood is taped above the LEDs, not around them. A foil short can heat a battery.  
* Disconnect the battery before moving or removing an LED.  
* Never fit an LED without its resistor.  
* The Chair calls “battery off” before any change.

## 4\. Learning design

### 4.1 LO table

| LO (PROPOSED) | Observable check | Got it / Getting there / Not yet | Stage | Evidence |
| :---- | :---- | :---- | :---- | :---- |
| LO1 Show with bench tests how the LDR’s shading and the number of LEDs change when the light switches on, how well the path can be read, and whether the window sees glare | Ledger has the baseline and at least two single-change tests, each with all three results | Two or more clean tests / one / none | Baseline, testing | Ledger, P1 photo |
| LO2 Use the energy rule (LEDs × 2 W × hours to 6:30 am ≤ 56 Wh) to rule settings in or out, counting hours across midnight | Energy line on the ledger for every setting tested; three LEDs ruled out with the number | Correct for all / some / none | After the energy card | Ledger, decision card |
| LO3 Present a resident’s case to the council, answering the expected objection before the request, using bench evidence | Case card filled in order: objection, evidence, request; spoken in about 30 seconds | All three in order with evidence / request first / no evidence | Council round | Case cards, Chair’s tick sheet |
| LO4 Reach and record a closed decision under pressure, with a minority note and a review trigger | Decision card: one setting, four signatures, a minority note if anyone disagrees, a review trigger | All parts / missing a note or trigger / no single setting | Decide | P3 photo |

### 4.2 Skills table

| Skill | Grade 9 descriptor (word for word) | Observable action | Stage |
| :---- | :---- | :---- | :---- |
| Collaboration (skill in focus) | Coordinates across difference under pressure — reaches a closed outcome even when members still disagree. | Four members with conflicting private red lines agree on one setting before the bell; any who still disagree sign and write a minority note; the council names what would reopen it | Decide, final test |
| Communication | Argues for an adversarial audience — sequences evidence to address objections before the positive case. | Opens each case with the objection the others will raise, answers it with a bench result, then asks; ends with a letter line to the resident who gave up most, answering their objection first | Council round, close |
| Computational thinking | Applies formal logic to real decisions — uses logical structures and identifies when arguments violate them. | Applies the energy rule as a test every setting must pass; spots “three LEDs if we switch on later” failing the rule at every switch-on time | After the energy card |

### 4.3 Carried from Seq 31

* 56 Wh comes in on a winter day; a light that switches on early spends energy it needs at dawn.  
* Shading the light sensor makes it switch on earlier.  
* Watt-hours \= watts × hours, counting across midnight.

The bench adds what the app couldn’t: real switching, real brightness and real glare, and four people who want different things.

### 4.4 Misconceptions

| Misconception | Where it breaks |
| :---- | :---- |
| A later switch-on lets you afford three LEDs | Energy card: three LEDs need at least 69 Wh even from 7 pm |
| Brighter means more LEDs | A foil hood puts more light on the path card without adding an LED \[result varies; CHECK in dry run\] |
| A council decision needs everyone to agree | The decision card asks for signatures and a minority note, not unanimity |
| The loudest case wins | The Chair’s tick sheet scores the order and evidence of each case, not volume |

## 5\. Roles and resident cards

### 5.1 Bench roles

| Role | Does |
| :---- | :---- |
| Chair | Calls “battery off” before any change; keeps the order of speakers; runs the decision |
| Builder | Fits or removes LEDs; fits the hood; changes the LDR’s shading |
| Tester | Adds paper layers one at a time until the light switches on; reads the path card through the slot; checks the window hole |
| Recorder | Fills the ledger and the energy line for every test |

### 5.2 Resident cards (sealed; each member reads only their own)

| Resident | Need (what they’d like) | Red line (what they won’t accept) | Could give up |
| :---- | :---- | :---- | :---- |
| Sushila-ji, 68, walks at 5 am | Three LEDs; bright enough to read path line 2 | The light must last to 6:30 am, and the path must be readable at line 3 | When it switches on in the evening |
| The Vermas (baby sleeps facing the pole) | One LED; switch on as late as possible | No LED visible through the bedroom-window hole | Brightness on the path, if it’s shielded |
| Farida (children back from tuition at 6:15 pm) | On by 5:30 pm | On by 6:00 pm (switches with 3 paper layers or fewer) | Brightness |
| Kamal (collects the maintenance fund) | On at 6:30 pm; as few LEDs as possible | No more than 50 Wh a night (battery wear) | The hood: he’ll pay for card and foil |

In a team of three, the facilitator drops Kamal and tells the council the 50 Wh line as a Pradhan’s note instead.

## 6\. Tests and victory

### 6.1 The four tests (the Recorder writes each pass condition before the test)

1. **Switch-on test:** the Tester adds tracing-paper layers over the LDR, one every 3 seconds, until the LEDs come on. The layer count goes on the ledger. Do this once per test; repeat it 3 times only in the final test. The layer card converts it to an evening time (section 10).  
2. **Path test:** the night box goes over the LEDs; the Tester reads the smallest line of the path card through the slot (lines 1–5, 1 smallest).  
3. **Window test:** the Tester looks through the side hole. Pass if no LED is directly visible.  
4. **Energy test:** LEDs × 2 W × hours from switch-on to 6:30 am must be 56 Wh or less (SIMULATED).

### 6.2 Victory condition

The lane is lit when the council’s signed setting:

* passes the energy test;  
* gives the same switch-on layer count in 3 tries out of 3;  
* is recorded on a closed decision card: one setting, four signatures, a minority note from anyone who disagrees, and a review trigger.

The path and window results are recorded against each resident’s red line. A setting that breaks someone’s red line can still be signed, but only with that resident’s minority note. This is the point: a closed outcome, not a perfect one.

## 7\. Mission flow

| Time | Stage | What the council does | LO | Skill |
| :---- | :---- | :---- | :---- | :---- |
| 0:00–1:00 | Brief | Lane photo; roles; sealed resident cards; safety | — | — |
| 1:00–3:00 | Baseline | Three LEDs, no hood, no shading: all four tests; P1 photo | LO1 | — |
| 3:00–5:00 | Council round | Each member fills a case card and speaks for 30 s, objection first | LO3 | Communication |
| 5:00–7:30 | Testing | One change per test: LEDs, LDR shading, hood | LO1 | Collaboration |
| 7:30–9:30 | The energy card and the decision | Energy card arrives; rule settings out; agree one; sign; minority note; review trigger; P2 photo | LO2, LO4 | Collaboration (skill moment), Computational thinking |
| 9:30–11:00 | Final test and letter line | Build the signed setting; run all four tests; P3 video; one letter line | LO1, LO3, LO4 | Communication, Collaboration |
| 11:00–12:00 | Slack | — | — | — |

**Totals:** 1:00 \+ 2:00 \+ 2:00 \+ 2:30 \+ 2:00 \+ 1:30 \+ 1:00 slack \= 12:00.

## 8\. Stage-by-stage notes

### 8.1 Brief (0:00–1:00)

* **Council sees:** a photo of the lane, lit at dawn; Abbu waving; then four complaints pinned to the pole.  
* **Facilitator says:** “The light works now. The question is how it should work, and you are the people who decide. Read your card. Don’t show it to anyone.”  
* **Safety:** the foil rule and “battery off”, read aloud by the Chair.

### 8.2 Baseline (1:00–3:00)

* Kit as built: three LEDs, no hood, LDR unshaded.  
* All four tests, but the energy line is left blank (the energy card hasn’t arrived); the Recorder writes “?”.  
* **Expected:** switch-on at about 3 layers \[varies with the kit and the room\]; the path readable at about line 2; LEDs visible through the window hole.  
* **Swiftee P1:** photo of the ledger.

### 8.3 Council round (3:00–5:00)

* **Case card:** three boxes in this order: “The objection the others will raise” / “My evidence from the bench that answers it” / “What I’m asking for”.  
* **Each member speaks for about 30 seconds,** Chair first or last. The Chair ticks each speaker on order and evidence (section 12), not on persuasion.  
* **Example (Farida):** “Kamal will say switching on early wastes the fund. But the baseline switches on at 3 layers, which is 6:00, so on by 6:00 costs nothing extra. I’m asking us not to shade the sensor any more than that.”  
* **If someone opens with the request:** the Chair says “Objection first.” They restart once.

### 8.4 Testing (5:00–7:30)

* **Two tests, one change in each, with all results each time (energy still “?”). Allow about 1:10 a test: 20 s to change, 20 s switch-on, 15 s path, 15 s window.**  
* **What councils usually try:** removing one LED (path drops a line; window may still see it); a card hood (window passes; path may improve); a foil-lined hood (path often recovers a line \[CHECK\]); shading the LDR (switches on earlier, fewer layers).  
* **Facilitator prompt if a council argues without testing:** “Which test would settle that?”

### 8.5 The energy card and the decision (7:30–9:30) — skill moment

* **The Pradhan (facilitator) hands over the energy card and says:** “From Seq 31: the battery gets 56 Wh on a winter day. Here’s the scale: one kit LED is 2 W of the real lamp. I need your signed decision when the bell rings.”  
* **The Recorder fills the energy line for every setting tested.** Three LEDs fail at every switch-on time (section 10).  
* **The Chair runs the decision:**  
  1. Read out which settings pass the energy test.  
  2. Each member says which of those they can live with (without revealing the whole card if they don’t want to).  
  3. Propose one; check red lines against the ledger.  
  4. Sign. Anyone who disagrees signs and writes the minority note: “I disagree because \_\_\_; I’ll accept it until \_\_\_.”  
  5. Write the review trigger: “The council meets again if \_\_\_.”  
* **Pressure moment:** at about 8:45 the Pradhan returns: “Five minutes before I need it.” Councils that are still testing must stop and decide with the evidence they have.  
* **Swiftee P2:** photo of the signed card.  
* **Facilitator does not:** suggest a setting, vote, or break a tie. If a council is stuck, ask “Which setting breaks the fewest red lines, and whose?”

### 8.6 Final test and letter line (9:30–11:00)

* Build the signed setting; run all four tests with pass conditions written first.  
* **Swiftee P3:** 10-second video of the switch-on test.  
* **Letter line (each member writes one; the council picks one to send):** one sentence to the resident who gave up most, answering their objection first. Example to Sushila-ji: “You’ll say two LEDs are too dim for 5 am, and with the foil hood the path still read at line 3, and three LEDs would have gone dark at 3:20.”

## 9\. Win-without-understanding audit

| Shortcut | Does it win? | Why not |
| :---- | :---- | :---- |
| Vote and move on | No | The card needs one setting that passes the energy test, plus a minority note and a review trigger |
| Keep three LEDs and switch on later | No | Fails the energy test at every switch-on time |
| Let the Chair decide | No | Four signatures are needed; the Chair’s tick sheet records who spoke with evidence |
| Skip the bench and argue | No | Red lines are checked against ledger results, not claims |

## 10\. Numbers (SIMULATED)

**Scale card:** 1 kit LED \= 2 W of the real lamp. The night ends at 6:30 am. The battery gets 56 Wh on a winter day (Seq 31).

**Layer card:** layers at switch-on → evening time.

| Layers | Switches on at | Hours to 6:30 am |
| :---- | :---- | :---- |
| 1 | 4:45 pm | 13.75 |
| 2 | 5:30 pm | 13 |
| 3 | 6:00 pm | 12.5 |
| 4 | 6:30 pm | 12 |
| 5 or more | 7:00 pm | 11.5 |

**Energy needed (Wh) \= LEDs × 2 W × hours:**

| Switch-on | 1 LED | 2 LEDs | 3 LEDs |
| :---- | :---- | :---- | :---- |
| 4:45 pm | 27.5 | 55 (passes, 1 Wh to spare) | 82.5 |
| 5:30 pm | 26 | 52 | 78 |
| 6:00 pm | 25 | 50 | 75 |
| 6:30 pm | 24 | 48 | 72 |
| 7:00 pm | 23 | 46 | 69 |

Three LEDs fail everywhere; from 6:00 pm they go dark at about 3:20 am (56 ÷ 6 W \= 9 h 20 min).

**Red lines against settings:**

| Setting | Sushila-ji (to 6:30, path line 3\) | Vermas (no glare) | Farida (on by 6:00) | Kamal (≤ 50 Wh) |
| :---- | :---- | :---- | :---- | :---- |
| 3 LEDs, any time | Fails (dark at about 3:20) | Needs a hood | Depends | Fails |
| 2 LEDs, 2 layers (5:30), hood | Passes if the path reads line 3 | Passes | Passes | Fails (52 Wh) |
| 2 LEDs, 3 layers (6:00), foil hood | Passes if the path reads line 3 \[CHECK\] | Passes | Passes | Passes (50 Wh) |
| 2 LEDs, 4 layers (6:30), hood | Passes if the path reads line 3 | Passes | Fails | Passes |
| 1 LED, any time, hood | Likely fails the path test | Passes | Depends | Passes |

Only one setting can meet every red line, and only if the foil hood keeps the path at line 3\. If it doesn’t, someone’s red line breaks and their minority note says so. Either outcome is a valid end.

## 11\. Council ledger

| Test | LEDs | Hood | LDR shading | Pass condition (first) | Layers (×3 in the final test only) | Path line | Window | Energy (Wh) |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Baseline | 3 | None | None |  |  |  |  | ? |
| 2 |  |  |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |  |  |
| 4 |  |  |  |  |  |  |  |  |
| Final |  |  |  |  |  |  |  |  |

## 12\. Chair’s tick sheet and decision card

**Tick sheet (one row per speaker):** objection first? (yes / no) · bench evidence named? (yes / no) · request clear? (yes / no).

**Decision card:**

* Our setting: \_\_\_ LEDs; switches on at \_\_\_ layers (\_\_\_ pm); hood: none / card / foil.  
* Test results: layers \_\_\_ / \_\_\_ / \_\_\_; path line \_\_\_; window: pass / fail; energy \_\_\_ Wh.  
* Each member: agree / can live with it / disagree (sign).  
* Minority note: “I disagree because \_\_\_. I’ll accept it until \_\_\_.”  
* Review trigger: “The council meets again if \_\_\_.”  
* Letter line to the resident who gave up most: \_\_\_

## 13\. Facilitator notes

| If you see… | Say or do… |
| :---- | :---- |
| A member showing their sealed card to win | “You can say what you need. The card stays yours.” |
| Two members talking over each other | Chair’s job: “One at a time, objection first.” |
| A council testing three things at once | “Which change did that?” |
| Foil near the breadboard | Stop the test; battery off; refit the hood above the LEDs |
| A council that agrees too quickly | “Read your red lines against the ledger. Does everyone’s hold?” |
| A council that can’t close at 9:15 | “Which setting breaks the fewest red lines, and whose? Write their note.” |
| The LED won’t switch on at any layer count | Check the LDR orientation and the battery; use the kit manual’s test step \[CHECK\] |

## 14\. Swiftee camera prompts

| Prompt | When | Evidence of |
| :---- | :---- | :---- |
| P1 Photo of the ledger after the baseline | 3:00 | LO1 |
| P2 Photo of the signed decision card | 9:30 | LO2, LO4, Collaboration |
| P3 10-second video of the final switch-on test | 9:30–11:00 | LO1 |
| P4 Photo of the chosen letter line | 11:00 | LO3, Communication |

## 15\. Check for understanding (after the mission, about 3 minutes)

| \# | Question | Answer |
| :---- | :---- | :---- |
| Q1 (Concept) | Why does shading the light sensor make the light switch on earlier? | The sensor reaches “dark enough” sooner, while the lane is still light |
| Q2 (Computational thinking) | Two LEDs at 2 W each switch on at 5:30 pm and stay on until 6:30 am. How many watt-hours? Does it fit in 56? | 13 h × 4 W \= 52 Wh; yes |
| Q3 (Communication) | Rewrite “We need three LEDs because it’s dark” so it answers Kamal first. | E.g. “Kamal, I know the fund is tight, and three LEDs would go dark at 3:20 anyway, so I’m asking for two with a foil hood, which kept the path readable.” |
| Q4 (Collaboration) | With one minute left, two members still disagree. Name two things the decision card must still have. | One setting with four signatures; a minority note (and a review trigger) |

## 16\. Rubric and flag rule

| Criterion | Got it | Getting there | Not yet |
| :---- | :---- | :---- | :---- |
| LO1 Bench tests | Baseline and two or more single-change tests, all results | One clean test | None |
| LO2 Energy rule | Every setting checked; three LEDs ruled out with the number | Some checked | None |
| LO3 Case (Communication) | Objection, evidence, request, in that order | Request first, or no evidence | No case |
| LO4 Decision (Collaboration, skill in focus) | Closed before the bell: one setting, four signatures, minority note where needed, review trigger | Missing the note or the trigger | No single setting |
| Letter line | Answers the resident’s objection first, with a number | Answers it without a number | Doesn’t answer it |

**Flag a council** if the decision card has no single setting, if a red line is broken with no minority note, or if any tick-sheet row has no evidence.

## 17\. Supporting materials

* The kit circuit, built and tested before the session \[CHECK\].  
* Per council: 5 tracing-paper squares; the night box with a viewing slot, a side “bedroom window” hole, and a path card on the floor; card, foil and tape for a hood.  
* 4 sealed resident cards (section 5.2); a case card for each member, with a filled one as a model (objection, evidence, request).  
* An hours strip from 4 pm to 7 am with midnight marked, to count hours; and a decision-steps card for the Chair.  
* The ledger, the Chair’s tick sheet and the decision card (sections 11–12).  
* The energy card, the scale card and the layer card (section 10), handed over at 7:30.  
* One slide: the lane at dawn and the four complaints on the pole.  
* Facilitator sheet: sections 10, 13 and the rubric.

## 18\. LO coverage

| Stage | LO1 | LO2 | LO3 | LO4 | Skill |
| :---- | :---- | :---- | :---- | :---- | :---- |
| Baseline | Met | — | — | — | — |
| Council round | Used | — | Met | — | Communication |
| Testing | Practised | — | — | — | Collaboration |
| Energy card and decision | Used | Met | — | Met | Collaboration (skill moment), Computational thinking |
| Final test and letter line | Shown | Shown | Shown | Shown | Communication, Collaboration |
| CFU | Q1 | Q2 | Q3 | Q4 | All |

## 19\. How it links to Seq 31

| Seq 31 (self-paced) | Seq 32 (bench) |
| :---- | :---- |
| A shaded sensor switched the light on at 4:45 | Shading the LDR with paper layers sets the switch-on time |
| 56 Wh comes in; a night at 6 W needs 75 | Three kit LEDs (6 W) can’t last; two can |
| Dimming by a timer | Not possible on this kit (no timer); a hood redirects light instead |
| One investigator, one Pradhan | Four residents who want different things |

## 20\. Self-check

| Question | Answer |
| :---- | :---- |
| Would a team want to play this? | Yes: secret red lines, a real light to test, and a deadline. |
| Can they win without the concept? | No (section 9). |
| Worksheet in disguise? | No: the decision is theirs, built from their own bench results. |
| Accurate and achievable? | Only the kit’s LDR switching and LEDs are used; energy is SIMULATED and labelled. |
| Skill in focus visible? | Yes: a closed, signed decision with a minority note and a review trigger. |
| Repeats other missions? | No message sort; the council and sealed cards are new to Grade 9 kit missions. |

## 21\. Open flags and closing line

**Open flags:**

* \[CHECK\] The kit’s IC, LED wiring, battery and whether a preset sets the switch point; whether an LED can be removed without breaking the others.  
* Changed on 22 Dec 2026 after review: a short player version of the mission statement; testing is now two tests that fit 2:30; three scaffolds added; the concept name matches the Slot Framework. This is one of the three agreed Grade 9 kits.  
* \[CHECK\] Dry-run the foil hood: does it really keep the path a line brighter? The mission works either way, but the facilitator should know.  
* \[CHECK\] The circuit must be built before this mission (the kit’s first use in U13).  
* The layer and scale cards are SIMULATED.  
* Owner: Pradyumn. LOs PROPOSED.

**Closing line:** “A lane is lit by a battery, a sensor and two LEDs, and kept lit by people who signed the same card while still disagreeing.”