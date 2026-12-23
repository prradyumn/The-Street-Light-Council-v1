// The council's tools, used by several scenes: camera shots, the four tests, the ledger, the night clock.
import * as THREE from '../../lib/three/build/three.module.js';
import gsap from '../../lib/gsap/index.js';
import { h, enter, leave, wait, ARROW, beckon } from '../core/ui.js';
import { LAMP } from '../core/world.js';
import * as C from '../sim/council.js';

export const S = {
  kit: { pos: [0.205, 0.925, -7.115], look: [0.293, 0.778, -7.395], fov: 38 },
  kitlow: { pos: [0.13, 0.875, -7.10], look: [0.335, 0.825, -7.55], fov: 44 },
  ldr: { pos: [0.235, 0.862, -7.285], look: [0.268, 0.782, -7.386], fov: 38 },
  leds: { pos: [0.315, 0.835, -7.24], look: [0.362, 0.788, -7.386], fov: 38 },
  batt: { pos: [0.165, 0.88, -7.24], look: [0.225, 0.772, -7.38], fov: 38 },
  path: { pos: [-0.22, 1.36, -9.55], look: [-0.10, 0.60, -11.6], fov: 25 },
  room: { pos: [-5.25, 4.22, -9.72], look: [0.4, 4.62, -10.02], fov: 40 },
  pole: { pos: [0.35, 1.65, -7.2], look: [2.05, 1.52, -10], fov: 36 },
  lane: { pos: [-1.35, 1.5, -1.6], look: [0.85, 2.7, -10], fov: 48 },
  decide: { pos: [-1.35, 1.75, -2.6], look: [2.35, 2.75, -10], fov: 50 },
  sushila: { pos: [0.9, 1.5, -1.3], look: [-2.35, 1.35, -3.0], fov: 46 },
  verma: { pos: [1.35, 2.0, -6.4], look: [-2.35, 3.9, -10.0], fov: 48 },
  farida: { pos: [0.9, 1.45, -12.2], look: [-2.35, 1.6, -16.6], fov: 46 },
  kamal: { pos: [-0.6, 1.5, 0.3], look: [2.6, 1.55, -3.1], fov: 46 },
};
export const HOUR = [15.5, 16.75, 17.5, 18, 18.5, 19];

// Every option glows alike, so the glow never answers for the student.
export function choice(G, labels, alt = 1, nudge = '', more = '') {
  const { ui } = G; return new Promise((res) => { const row = h('div', { class: 'row' }, ...labels.map((l, i) => h('button', { class: 'go hot' + (i >= alt ? ' alt' : ''), html: l + (i < alt ? ' ' + ARROW : ''), onclick: () => { if (row.dataset.d) return; row.dataset.d = 1; ui.audio.click(); ui.unidle(); leave(row, 0.25); res(i); } }))); ui.o.append(row); enter(row, 0, 10); beckon([...row.children], true, 1.2); if (nudge) ui.idle(row, nudge, 8000, more); });
}
export function benchOn(G, on) { G.world.amb = G.world.dazzle = 1; G.props.bench.visible = on; G.props.pcard.visible = false; }

// Dusk, made with paper. The student drops the sheets; the sky over the lane darkens with each one.
export async function switchTest(G, s, { auto = false, cut = true } = {}) {
  const { ui, stage, world, props, audio } = G; benchOn(G, true); props.setKit(s); world.setup(s); world.lamp(false, true); world.setTime(HOUR[0]); audio.night(0); if (cut) stage.cut(S.kitlow); await stage.shot(S.kit, cut ? 1.6 : 1.0);
  let k = 0; const add = async () => { k = props.addSheet(); audio.paper(); await wait(auto ? 300 : 420); world.time(HOUR[Math.min(5, k)], auto ? 0.3 : 0.7, 'sine.inOut'); if (k === s.layers) { await wait(auto ? 120 : 380); audio.relay(true); world.lamp(true); return true; } return false; };
  if (auto) { while (!(await add())) await wait(160); await wait(700); }
  else {
    const b = h('button', { class: 'go hot', html: 'Add a sheet of paper' }), pin = ui.pin(() => props.at(-0.0585, 0.062, -0.004)); pin.set('0', 'sheets'); ui.o.append(b); enter(b, 0.2, 10); beckon(b, true, 0.8); ui.idle(b, 'Add a sheet, and watch the LEDs', 7000, 'Each sheet makes the sky darker. Keep adding until the LEDs come on'); let busy = false;
    await new Promise((res) => { b.onclick = async () => { if (busy) return; busy = true; const on = await add(); pin.set(String(k), k === 1 ? 'sheet' : 'sheets'); if (on) { b.disabled = true; ui.unidle(); leave(b, 0.3); await wait(1500); res(); } busy = false; }; });
    await pin.close();
  }
  return k;
}
// Stand where Sushila-ji walks at five and read the path card.
export async function pathTest(G, s, { first = false } = {}) {
  const { ui, stage, world, props, audio } = G; const L = C.pathLine(s); benchOn(G, false); props.drawCard(L); props.pcard.visible = true; world.setup(s); world.setTime(29); world.lamp(true, true); audio.night(1);
  stage.cut({ ...S.path, pos: [-0.3, 1.42, -8.2] }); await stage.shot(S.path, 1.8, 'power2.out');
  const el = ui.ask('5:00 am, on the path. Simulated light.', 'Tap the smallest line you can read'); await wait(300); let tries = 0;
  const P = props.LINES.map((t, i) => stage.toScreen(props.cardPt(i))), gap = (i) => Math.min(i ? Math.abs(P[i].y - P[i - 1].y) : 99, i < 4 ? Math.abs(P[i + 1].y - P[i].y) : 99); const hits = props.LINES.map((t, i) => { const p = P[i]; const b = h('button', { class: 'linehit hot', 'aria-label': `Line ${i + 1}`, style: `left:${p.x}px;top:${p.y}px;width:560px;height:${Math.round(gap(i)) - 2}px` }, h('b', {}, String(i + 1))); ui.o.append(b); enter(b, 0.1 * i, 0); gsap.set(b, { xPercent: -50, yPercent: -50 }); b.style.transform = ''; return b; }); hits.forEach((b, i) => beckon(b, true, 1.4 + i * 0.35)); ui.idle(hits, 'Start at the top line and read down', 8000, 'Stop at the last line that is still clear, and tap it');
  await new Promise((res) => hits.forEach((b, i) => { b.onclick = async () => { const n = i + 1; audio.click(); if (n === L || ++tries > 2) { ui.unidle(); hits.forEach((x) => leave(x, 0.2)); res(); return; } const q = el.querySelector('.q'); q.textContent = n < L ? 'That one is only a blur. Which line is really clear?' : 'You can read a smaller line than that.'; enter(q, 0, 4); }; }));
  leave(el, 0.3); audio.good(); return L;
}
// The Vermas' bedroom, looking out over the cot.
export async function windowTest(G, s) {
  const { ui, stage, world, props, audio } = G; benchOn(G, false); world.amb = 1.3; world.dazzle = 2.1; world.setup(s); world.setTime(21); world.lamp(true, true); audio.night(0.5);
  stage.cut({ ...S.room, pos: [-5.4, 4.0, -9.4] }); await stage.shot(S.room, 1.8, 'power2.out'); const el = ui.ask('The Vermas’ bedroom', 'Can you see a bare LED from the cot?'); const truth = !C.windowOk(s); stage.shot({ ...S.room, pos: [-4.9, 4.26, -9.75], fov: 34 }, 9, 'sine.inOut');
  for (;;) { const a = await choice(G, ['Yes, it glares', 'No, it is hidden'], 2, 'Look at the lamp head', 'Do you see a bright bare dot, or only lit walls?'); if ((a === 0) === truth) break; const q = el.querySelector('.q'); q.textContent = truth ? 'Look up at the lamp head. Is anything covering the LEDs?' : 'Look again. You see lit walls, but can you see an LED?'; enter(q, 0, 4); }
  leave(el, 0.3); audio.good();  return !truth;
}
export const row = (s, k, line, win) => ({ s: { ...s }, k, line, win, e: C.energy(s) });
export const same = (a, b) => a.leds === b.leds && a.layers === b.layers && a.hood === b.hood;

// The recorder's page. By default only the newest test, with the one before it for comparison; whatever moved is marked.
// all: every test. blank: the index of the row whose energy the student still has to work out.
export const setting = (s) => `${s.leds} LED${s.leds > 1 ? 's' : ''}, ${C.HOODNAME[s.hood]}`;
export function ledger(G, { energy = false, title = 'Council ledger', all = false } = {}) {
  const R = G.rows, A = all ? R.slice(-5) : R.slice(-2), el = h('div', { class: 'ledger paper' }, h('h3', {}, title)), cols = ['Setting', 'Comes on', 'Path', 'Bedroom', ...(energy ? ['Energy'] : [])];
  const t = h('table', {}, h('tr', {}, ...cols.map((x) => h('th', {}, x)))), en = [];
  A.forEach((r, j) => { const p = j && !all ? A[j - 1] : null, td = (txt, moved, bad) => h('td', { class: bad ? 'x' : '' }, h('span', { class: moved ? 'chg' : '' }, txt)), e = energy ? h('td', { class: r.e > C.LIMIT ? 'x' : '' }) : null; if (e) en.push([e, r]);
    t.append(h('tr', { class: !all && A.length > 1 && !j ? 'old' : '' }, td(setting(r.s), p && (p.s.leds !== r.s.leds || p.s.hood !== r.s.hood)), td(C.LAYER[r.k].t, p && p.k !== r.k), td(`line ${r.line}`, p && p.line !== r.line, r.line > 3), td(r.win ? 'hidden' : 'glare', p && p.win !== r.win, !r.win), e)); });
  el.append(t, h('div', { class: 'sim' }, 'Simulated readings. Check them on your real kit.')); G.ui.o.append(el); enter(el, 0, 40); G.audio.paper();
  return Object.assign(el, { fill: async () => { for (const [e, r] of en) { await wait(420); e.textContent = `${C.fmt(r.e)} Wh`; enter(e, 0, 0); G.audio.tick(); } } });
}

// Clock and battery, only while a night is running.
export function hud(G, wh = C.LIMIT) {
  const t = h('div', { class: 't' }), i = h('i'), w = h('div', { class: 'w' }); const el = h('div', { class: 'clock' }, t, h('div', { class: 'b' }, i), w); G.ui.o.append(el); enter(el, 0, 0);
  return { el, set: (hr, left) => { const q = Math.round(hr * 12), k = q + '|' + Math.round(left * 2); if (k === el._k) return; el._k = k; t.textContent = C.clock(q / 12); i.style.width = `${Math.max(0, left / wh) * 100}%`; i.style.background = left > 14 ? 'var(--good)' : 'var(--bad)'; w.textContent = `${Math.max(0, left).toFixed(0)} of ${wh} Wh left, simulated`; }, close: () => leave(el) };
}
// Let the night run from hour a to b with setting s: the lamp obeys the sensor, the battery and the dawn.
export function night(G, s, a, b, dur, H, { ease = 'none', onHour = () => {} } = {}) {
  const { world, audio } = G, on = C.LAYER[s.layers].on, off = Math.min(C.END, C.diesAt(s)); let lit = world.bright > 0.5;
  return world.time(b, dur, ease, (hr) => { const want = hr >= on && hr < off; if (want !== lit) { lit = want; audio.relay(want); world.lamp(want); } const used = Math.max(0, Math.min(hr, off) - on) * s.leds * C.W; H && H.set(hr, C.LIMIT - used); audio.night(hr > 18.3 && hr < 30 ? 1 : 0); onHour(hr); });
}
export { THREE, gsap, beckon, h, enter, leave, wait, ARROW, LAMP, C };
