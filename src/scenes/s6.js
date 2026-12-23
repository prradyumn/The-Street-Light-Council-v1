// 6. Fifty-six. The whole night in one shot, and the hour three LEDs give out.
import { S, gsap, h, enter, leave, wait, C, choice, night, hud, ledger, row, benchOn, beckon, setting } from './kit.js';
export async function s6(G) {
  const { ui, stage, world, props, audio } = G; G.rows = G.rows && G.rows.length > 1 ? G.rows : [row({ leds: 3, layers: 3, hood: 0 }, 3, 2, false), row({ leds: 2, layers: 3, hood: 0 }, 3, 3, false), row({ leds: 2, layers: 3, hood: 2 }, 3, 3, true)]; benchOn(G, false); const T = { leds: 3, layers: 3, hood: 0 }; let a; world.setup(T); if (G.part !== 2) {   // a QA jump can start at the counting
  world.setTime(16.4); world.lamp(false, true); audio.night(0); stage.cut({ pos: [-0.3, 6.3, -6.9], look: [2.0, 5.2, -10], fov: 34 }); stage.shot({ pos: [0.75, 6.0, -7.4], look: [2.05, 5.2, -10], fov: 32 }, 7, 'sine.inOut'); await ui.speak('f1'); stage.shot({ pos: [1.2, 2.95, -8.1], look: [2.05, 2.85, -10], fov: 30 }, 1.8); await ui.speak('f2'); await cells(G);
  a = ui.ask('Three LEDs, on at 6:00 pm, 56 Wh in the battery', 'When will the lane go dark?'); G.guessNight = await ui.cards([{ t: 'Around midnight' }, { t: 'Around 3:20 am' }, { t: 'It lasts to 6:30 am' }], 'Run the night', 'Pick the one you believe', '6 Wh leaves every hour. How many hours in 56?'); await leave(a);
  ui.dissolve(1.0); world.setTime(17.4); world.lamp(false, true); stage.cut({ pos: [-1.3, 1.1, -2.4], look: [0.8, 3.2, -10], fov: 50 }); ui.bars(true, 0.6); const H = hud(G); H.set(17.4, 56);
  stage.shot({ pos: [-0.2, 8.6, 1.6], look: [0.2, 3.4, -13], fov: 54 }, 17, 'sine.inOut'); await night(G, T, 17.4, 23, 7, H); await night(G, T, 23, 27.2, 6, H); await night(G, T, 27.2, 27.34, 2.2, H); audio.bed(false); audio.night(0); await wait(1500);
  const g = await ui.verdict(['Not midnight', 'You called it', 'It did not last'][G.guessNight], '3:20 am. The battery is empty.', '56 Wh shared by 6 watts is 9 hours 20 minutes.'); await ui.tap(1800); leave(g); H.close();
  // five o'clock, no light
  ui.dissolve(1.6); world.setTime(29); audio.night(0.6); const c = stage.camera, t = stage.target; c.fov = 38; c.updateProjectionMatrix(); const w = props.walkSu(-6.2, -8.6, 9, { onStep: (st) => audio.step(st) }); const f = () => { const p = props.su.g.position; c.position.set(p.x + 0.5, 1.0, p.z + 2.6); t.set(p.x + 0.1, 1.15, p.z - 3); stage.invalidate(); }; gsap.ticker.add(f); f(); const st = ui.stamp('5:00 am'); await wait(4600); gsap.to(w, { timeScale: 0, duration: 1.2 }); await wait(1300); await ui.speak('f3'); leave(st); ui.dissolve(1.0); gsap.ticker.remove(f); w.kill(); props.hide(); audio.bed(true);
  }
  // counting across midnight
  ui.bars(false); ui.step(7, 'Work out the energy'); world.setTime(19.2); world.lamp(true, true); stage.cut(S.lane); await wait(600); await ui.speak('f4');
  // one stretch at a time: up to midnight, then on from it
  const cells2 = []; for (let x = 19; x < 31; x++) cells2.push(h('div', { class: 's' + (x === 30 ? ' half' : '') }, C.clock(x).replace(':00', '').replace('12 am', '12'))); const mid = h('div', { class: 'mid', style: `left:${(5 / 11.5) * 100}%` }, h('span', {}, 'Midnight')), sx = h('div', { class: 'hoursx' }, h('div', { class: 'strip2' }, ...cells2), mid); ui.o.append(sx); enter(sx, 0.3, 12); beckon(mid.firstChild, true, 1);
  const count = async (k, q, opts, right, from, to, nudge) => { const el = ui.ask(k, q), pk = h('div', { class: 'pick' }, ...opts.map((o) => h('button', { class: 'seg hot' }, `${o} hours`))); ui.o.append(pk); enter(pk, 0.5, 10); beckon([...pk.children], true, 1.6); ui.idle(pk, nudge, 8000);
    await new Promise((res) => [...pk.children].forEach((b, i) => { b.onclick = () => { if (pk.dataset.l) return; if (opts[i] === right) { pk.dataset.l = 1; ui.unidle(); audio.good(); res(); } else { b.classList.add('wrong'); b.disabled = true; beckon(b, false); audio.soft(); const Q = el.querySelector('.q'); Q.textContent = 'Not quite. Count the boxes.'; enter(Q, 0, 4); } }; })); leave(pk); for (let i = from; i < to; i++) { cells2[i].classList.add('lit'); audio.tick(); await wait(150); } await wait(500); await leave(el); };
  await count('Step 1', 'From 7 pm to midnight?', [4, 5, 6], 5, 0, 5, 'Count to midnight first'); await count('Step 2', 'From midnight to 6:30 am?', [5.5, 6, 6.5], 6.5, 5, 12, 'Now count on from midnight. The last box is half an hour');
  const eq = h('div', { class: 'eq' }); eq.innerHTML = '5 + 6.5 = <em>11.5 hours</em>'; ui.o.append(eq); enter(eq, 0, 6); audio.good(); await wait(2000); await Promise.all([leave(eq), leave(sx)]);
  a = ui.ask('Three LEDs, on at 7:00 pm', 'How much energy will the night use?', 'Energy = LEDs × watts each × hours'); await ui.number({ eq: '3 × 2 W × 11.5 h', unit: 'Wh', answer: 69, hints: ['First, 3 LEDs × 2 W = 6 W', 'Now 6 W × 11.5 h: ten hours is 60, and 1.5 hours is 9', '60 + 9 = 69'] }); await leave(a);
  const v = await ui.verdict('Seven is the latest it can start', 'Three LEDs never last the night.', 'Even the shortest night needs 69 Wh. The sun gave us 56.'); await ui.tap(1800); await leave(v);
  // the student fills in their own last test; the rest of the column follows the same rule
  const r = [...G.rows].reverse().find((x) => x.s.leds < 3) || G.rows[G.rows.length - 1], H1 = C.hours(r.s.layers), w1 = r.s.leds * C.W;
  a = ui.ask(`One of your tests: ${setting(r.s)}, on at ${C.LAYER[r.s.layers].t}`, 'How much energy does this one use?', `${C.LAYER[r.s.layers].t} to 6:30 am is ${C.fmt(H1)} hours`); await ui.number({ eq: `${r.s.leds} × 2 W × ${C.fmt(H1)} h`, unit: 'Wh', answer: r.e, hints: [`First, ${r.s.leds} × 2 W = ${w1} W`, `Now ${w1} W × ${C.fmt(H1)} h`, `${w1} × ${C.fmt(H1)} = ${C.fmt(r.e)}`] }); await leave(a);
  const L = ledger(G, { energy: true, title: 'The last column', all: true }); await wait(500); await L.fill(); await ui.tap(3000, L); await leave(L);
}

// Watts against watt-hours in one picture: the battery is 56 cells, one watt-hour each, and three LEDs drink six an hour.
async function cells(G) {
  const { ui, audio } = G, I = Array.from({ length: 56 }, () => h('i')), cap = h('div', { class: 'cap' }), el = h('div', { class: 'cells' }, h('div', { class: 'bt' }, ...I), cap), say = (t) => { cap.innerHTML = t; enter(cap, 0, 6); };
  const a = ui.ask('One full battery, simulated', 'Each cell is one watt-hour'); ui.o.append(el); enter(el, 0.2, 16); say('It holds <em>56 watt-hours</em>'); await ui.tap(0, el, 3200, true); await leave(a);
  let left = 56; say('Three LEDs drink at <em>6 watts</em>'); await ui.tap(0, el, 2400, true);
  for (let n = 1; n <= 3; n++) { const use = I.slice(left - 6, left); use.forEach((c) => c.classList.add('use')); audio.tick(); await wait(650); use.forEach((c) => { c.classList.remove('use'); c.classList.add('gone'); }); left -= 6; say(`${n} hour${n > 1 ? 's' : ''}: ${6 * n} gone, <em>${left} left</em>`); await wait(1150); }
  await leave(el); await ui.speak('f5');
}
