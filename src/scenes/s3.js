// 3. The bench: meet the kit, then the baseline. 4. One change at a time.
import { S, h, enter, leave, wait, C, choice, switchTest, pathTest, windowTest, ledger, row, benchOn } from './kit.js';
const SV = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const IC = { led: SV('<path d="M15 27V17a9 9 0 0 1 18 0v10z"/><path d="M12 27h24M20 27v14M28 27v11"/>'), hood: SV('<path d="M16 12h16l8 18H8z"/><path d="M16 36v5M24 36v7M32 36v5"/>'), eye: SV('<circle cx="24" cy="24" r="15"/><path d="M16 19h14v5H18v5h14"/>'), sun: SV('<circle cx="24" cy="24" r="8"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>'), path: SV('<path d="M20 6 10 42M28 6l10 36M24 10v5M24 22v6M24 35v6"/>'), win: SV('<path d="M9 7h30v34H9zM24 7v34M9 24h30"/>') };
export async function s3(G) {
  const { ui, stage, world, props, audio } = G; G.rows = []; G.cur = { leds: 3, layers: 3, hood: 0 }; benchOn(G, true); props.setKit(G.cur, true); props.clearSheets(); world.setup(G.cur); world.setTime(17.7); world.lamp(true, true);
  stage.cut({ pos: [-0.5, 1.5, -5.2], look: [0.6, 2.2, -10], fov: 46 }); stage.shot(S.kitlow, 3.2, 'power2.inOut'); await wait(1300); await ui.speak('c1');
  stage.shot(S.ldr, 1.4); await wait(700); ui.focus(props.at(-0.0585, 0.018, -0.004), { r: 120, f: 120 }); await ui.speak('c2'); stage.shot(S.batt, 1.4); ui.focus(props.at(-0.112, 0.01, 0.002), { r: 190, f: 130 }); await ui.speak('c3'); ui.unfocus();
  await ui.speak('c4'); ui.idle({ x: 640, y: 640 }, '', 60000); const k = await switchTest(G, G.cur, { cut: false }); ui.unidle();
  let v = await ui.verdict('Switch-on test', `${k} sheets of paper make it night`, 'On the lane, that much dark arrives at 6:00 pm.'); await ui.tap(1200); await leave(v); props.clearSheets(); await ui.black(true, 0.4); ui.black(false, 0.7);
  await ui.speak('c5', { auto: 500 }); const line = await pathTest(G, G.cur); await ui.black(true, 0.4); ui.black(false, 0.7); const wq = windowTest(G, G.cur); const win = await wq; G.rows.push(row(G.cur, k, line, win));
  const L = ledger(G); await wait(500); ui.idle({ x: 1092, y: 226 }, 'Energy: nobody knows yet', 3500); await ui.tap(1800); ui.unidle(); await leave(L);
}

const EFFECT = [{ id: 'on', t: 'When it switches on', icon: IC.sun }, { id: 'path', t: 'How well the path reads', icon: IC.path }, { id: 'win', t: 'What the bedroom sees', icon: IC.win }];
export async function s4(G) {
  const { ui, stage, world, props, audio } = G; G.rows = G.rows && G.rows.length ? G.rows : [row({ leds: 3, layers: 3, hood: 0 }, 3, 2, false)]; G.cur = { ...G.rows[G.rows.length - 1].s };
  benchOn(G, true); props.setKit(G.cur, true); world.setup(G.cur); world.setTime(17.7); world.lamp(true, true); stage.cut(S.kitlow); await ui.speak('d1'); let foilTold = false;
  for (let n = 0; n < 5; n++) {
    benchOn(G, true); props.clearSheets(); props.setKit(G.cur, true); world.setup(G.cur); world.setTime(17.7); world.lamp(true, true); stage.shot(S.kitlow, 1.0);
    if (n && !foilTold && !G.rows.some((r) => r.s.hood === 2)) { foilTold = true; await ui.speak('d2'); }
    let a = ui.ask(`Now fitted: ${C.label(G.cur)}`, 'What will you change?'); const w = await ui.cards([{ t: 'LEDs', d: 'Fit one, two or three.', icon: IC.led }, { t: 'Hood', d: 'None, plain card, or card lined with foil.', icon: IC.hood }, { t: 'Sensor', d: 'Shade it, or turn its small screw.', icon: IC.eye }], 'Change this', 'One change per test'); await leave(a);
    const key = ['leds', 'hood', 'layers'][w], opts = [['1', '2', '3'], ['None', 'Card', 'Foil'], C.SENSOR][w], v0 = [G.cur.leds - 1, G.cur.hood, G.cur.layers - 1][w]; stage.shot([S.leds, S.leds, S.ldr][w], 1.1); world.lamp(false); let nx = { ...G.cur };
    const D = ui.dock(['LEDs', 'Hood', 'Sensor'][w], opts, { value: v0, action: 'Fit it', onChange: (i) => { nx = { ...G.cur, [key]: w === 1 ? i : i + 1 }; props.setKit(nx); audio.paper(); D.act.disabled = nx[key] === G.cur[key]; } }); D.act.disabled = true; ui.idle({ x: 640, y: 600 }, 'Pick a different setting', 9000); await D.pressed(); ui.unidle(); await D.close();
    a = ui.ask('Your prediction', `${['Changing the LEDs', 'Changing the hood', 'Changing the sensor'][w]} will mostly change…`); const g = EFFECT[await ui.cards(EFFECT, 'Test it')].id; await leave(a);
    const before = G.rows[G.rows.length - 1], k = await switchTest(G, nx, { auto: true, cut: false }); let v = await ui.verdict('Switch-on test', `Comes on after ${k} sheet${k > 1 ? 's' : ''}: ${C.LAYER[k].t}`); await ui.tap(900); await leave(v, 0.25); props.clearSheets();
    await ui.black(true, 0.3); ui.black(false, 0.5); const line = await pathTest(G, nx); await ui.black(true, 0.3); ui.black(false, 0.5); const win = await windowTest(G, nx); const r = row(nx, k, line, win); G.rows.push(r); G.cur = nx;
    const L = ledger(G); await ui.tap(1600); await leave(L, 0.3);
    const ch = []; if (k !== before.k) ch.push('on'); if (line !== before.line) ch.push('path'); if (win !== before.win) ch.push('win');
    const say = w === 2 ? ['Only the switch-on time moved.', 'More shade on the sensor means it sees night sooner. Path and window did not care.'] : w === 0 ? [line === before.line ? 'The path line did not move.' : `The path went from line ${before.line} to line ${line}.`, 'Same sensor, so the same switch-on time. More LEDs do not hide the glare, and fewer do not fix it.'] : [win !== before.win ? (win ? 'The hood hid the LEDs from the cot.' : 'Without a hood, the glare is back.') : 'The bedroom view stayed the same.', nx.hood === 2 ? `Foil bounces side light down to the path, so it reads line ${line} with no extra LED. A lampshade does the same for a book.` : nx.hood === 1 ? `Plain card soaks up the side light, so the path now reads line ${line}.` : `The path now reads line ${line}.`];
    v = await ui.verdict(ch.includes(g) ? 'Your prediction held' : ch.length ? 'Not what you predicted' : 'Nothing you predicted changed', say[0], say[1]); await ui.tap(1600); await leave(v);
    if (n >= 1) { if (n === 4) break; const el = ui.ask(`${G.rows.length} tests on the ledger`, 'Enough evidence to face the council?'); const c = await choice(G, ['Call the council', 'Run one more test']); await leave(el); if (c === 0) break; }
  }
  props.clearSheets(); benchOn(G, false);
}
