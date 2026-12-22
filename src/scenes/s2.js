// 2. Four sealed letters. Press and hold: the wax cracks and the letter unfolds. Let go and it folds itself away, so four
// students can share one screen.
import { S, h, enter, leave, wait, C, beckon } from './kit.js';
const HAND = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="20" cy="12" r="8" opacity=".5"/><path d="M17 28V12a3 3 0 0 1 6 0v11l10 2.4c3 .8 4.400 2.600 4 5.600l-1.400 8.500c-.4 2.400-2 3.500-4.300 3.500H22c-2 0-3.300-.8-4.400-2.300L10.500 31c-1.600-2.300 1-5 3.300-3.400z"/></svg>';
export async function s2(G) {
  const { ui, stage, world, audio, env } = G; world.setup({ leds: 3, hood: 0 }); world.setTime(17.9); world.lamp(true, true); audio.night(0.5); stage.cut(S.lane); await ui.speak('b1'); await ui.speak('b2');
  const ids = ['sushila', 'verma', 'farida', 'kamal'];
  for (let i = 0; i < 4; i++) {
    const p = C.PEOPLE[ids[i]]; stage.shot(S[ids[i]], 1.7); await wait(500); env.show({ name: p.name, who: p.who, rows: [['Wants', p.card[0]], ['Will not accept', p.card[1], true], ['Could give up', p.card[2]]] }); audio.paper(); await wait(800);
    const el = h('button', { class: 'sealed hot', 'aria-label': `Sealed letter: ${p.name}. Press and hold to read.` }, p.name), say = h('div', { 'aria-live': 'polite' }), hint = h('div', { class: 'press', html: HAND + 'Press and hold to open' }); el.append(say); ui.o.append(el, hint); enter(hint, 0.2, 8);
    let held = 0, t0 = 0, open = false, ready = false, go; ui.idle({ x: 640, y: 372 }, 'Keep your finger down on the seal', 7000);
    let done; const fin = new Promise((r) => { done = r; });
    const down = (e) => { if (e.type === 'keydown' && !['Space', 'Enter'].includes(e.code)) return; e.preventDefault(); if (open) return; open = true; leave(hint, 0.2); if (go) { leave(go, 0.15); go = null; } t0 = 0; env.open((k) => { if (k === 'crack') { audio.crack(); setTimeout(() => open && audio.paper(), 260); setTimeout(() => open && audio.paper(), 1050); return; } if (!open) return; t0 = performance.now(); say.textContent = `Wants: ${p.card[0]}. Will not accept: ${p.card[1]}. Could give up: ${p.card[2]}.`; }); };
    const up = () => { if (!open) return; open = false; if (t0) held += performance.now() - t0; say.textContent = ''; env.shut(); audio.paper(); ready = ready || held > 1500; if (ready) { go = h('button', { class: 'go hot', html: i < 3 ? 'Next neighbour' : 'All four read', onclick: () => { audio.click(); done(); } }); ui.o.append(go); enter(go, 0.45, 8); beckon(go, true, 0.8); ui.unidle(); } };
    el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch (x) {} down(e); }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => el.addEventListener(n, up)); el.addEventListener('keydown', down); el.addEventListener('keyup', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
    await fin; go.disabled = true; leave(go, 0.2); ui.unidle(); el.remove(); await env.away(i === 3);
  }
}
