// 2. Four sealed cards. Press and hold to read; let go and it shuts, so four students can share one screen.
import { S, gsap, h, enter, leave, wait, C, choice } from './kit.js';
export async function s2(G) {
  const { ui, stage, world, audio } = G; world.setup({ leds: 3, hood: 0 }); world.setTime(17.9); world.lamp(true, true); audio.night(0.5); stage.cut(S.lane); await ui.speak('b1'); await ui.speak('b2');
  const ids = ['sushila', 'verma', 'farida', 'kamal'], pips = h('div', { class: 'pips' }, ...ids.map(() => h('i'))); ui.o.append(pips);
  for (let i = 0; i < 4; i++) {
    const p = C.PEOPLE[ids[i]]; stage.shot(S[ids[i]], 1.7); ui.focus({ x: 640, y: 332 }, { r: 260, f: 260, dim: 0.75 }); await wait(700); pips.children[i].classList.add('on');
    const el = h('button', { class: 'sealed hot', 'aria-label': `Sealed card: ${p.name}. Hold to read.` }, h('div', { class: 'in' }, h('div', { class: 'f front paper' }, h('div', { class: 'seal' }, p.name.replace('The ', '')[0]), h('div', { class: 'nm' }, p.name), h('div', { class: 'hd' }, 'Hold to read')), h('div', { class: 'f back paper' }, h('h3', {}, p.name), h('div', { class: 'w' }, p.who), h('dl', {}, h('dt', {}, 'Wants'), h('dd', {}, p.need), h('div', { class: 'red' }, h('dt', {}, 'Will not accept'), h('dd', {}, p.red)), h('dt', {}, 'Could give up'), h('dd', {}, p.give)))));
    ui.o.append(el); enter(el, 0, 30); audio.paper(); ui.idle({ x: 640, y: 330 }, 'Press and hold the card', 7000);
    let held = 0, t0 = 0, go; const open = (e) => { if (e.type === 'keydown' && !['Space', 'Enter'].includes(e.code)) return; e.preventDefault(); if (el.classList.contains('open')) return; ui.unidle(); el.classList.add('open'); audio.paper(); t0 = performance.now(); clearTimeout(el._t); el._t = setTimeout(ready, Math.max(0, 1800 - held)); };
    const shut = () => { if (!el.classList.contains('open')) return; held += performance.now() - t0; el.classList.remove('open'); audio.paper(); if (held < 1800) clearTimeout(el._t); };
    let done; const fin = new Promise((r) => { done = r; }); const ready = () => { if (go) return; go = h('button', { class: 'go hot', html: i < 3 ? 'Next neighbour' : 'All four read', onclick: () => { audio.click(); done(); } }); ui.o.append(go); enter(go, 0, 8); };
    el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch (x) {} open(e); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => el.addEventListener(n, shut)); el.addEventListener('keydown', open); el.addEventListener('keyup', shut); el.addEventListener('blur', shut); el.addEventListener('contextmenu', (e) => e.preventDefault());
    await fin; go.disabled = true; leave(go, 0.2); await leave(el, 0.3);
  }
  leave(pips); ui.unfocus();
}
