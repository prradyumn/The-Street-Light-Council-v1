// 2. Four sealed letters. One button opens a letter; its writer reads it out; the same button closes it, and the next one comes.
import { S, h, enter, leave, wait, C, beckon } from './kit.js';
export async function s2(G) {
  const { ui, stage, world, audio, env } = G; world.setup({ leds: 3, hood: 0 }); world.setTime(17.9); world.lamp(true, true); audio.night(0.5); stage.cut(S.lane); await ui.speak('b1'); await ui.speak('b2');
  const ids = ['sushila', 'verma', 'farida', 'kamal'];
  for (let i = 0; i < 4; i++) {
    const p = C.PEOPLE[ids[i]], we = ids[i] === 'verma' ? 'We' : 'I', rows = [[`${we} want`, p.card[0]], [`${we} will not accept`, p.card[1], true], [`${we} could give up`, p.card[2]]];
    stage.shot(S[ids[i]], 1.7); await wait(500); env.show({ name: p.name, who: p.who, rows }); audio.paper(); await wait(800);
    const seal = h('div', { class: 'sealed hot' }), say = h('div', { class: 'sr', 'aria-live': 'polite' }), b = h('button', { class: 'go hot letter' }, 'Open the letter'); ui.o.append(seal, say, b); enter(b, 0.1, 8); beckon(b, true, 0.6); ui.idle(b, `Press “Open the letter” to hear ${i ? 'the next neighbour' : 'what this neighbour needs'}`, 7000);
    await new Promise((r) => { b.addEventListener('click', r, { once: true }); seal.addEventListener('click', r, { once: true }); });   // a tap on the wax opens it too
    b.disabled = true; beckon(b, false); ui.unidle(); seal.remove(); audio.click(); leave(b, 0.2);
    await new Promise((r) => env.open((k) => { if (k === 'crack') { audio.crack(); setTimeout(() => audio.paper(), 260); setTimeout(() => audio.paper(), 1050); } else r(); }));
    say.textContent = `${p.name}. ${p.who} ${rows.map(([a, t]) => `${a}: ${t}.`).join(' ')}`;
    const c = h('button', { class: 'go hot letter' }, 'Close the letter'), v = await audio.voice(G.A['vo_l' + (i + 1)]); ui.o.append(c); enter(c, 0, 8);
    const ready = setTimeout(() => { beckon(c, true, 0); ui.idle(c, 'Remember what they will not accept. Then press “Close the letter”', 6000); }, v ? v.dur * 1000 : 9000);
    await new Promise((r) => c.addEventListener('click', r, { once: true })); clearTimeout(ready); c.disabled = true; ui.unidle(); audio.click(); if (v) v.stop(); leave(c, 0.2); say.remove(); audio.paper(); env.shut(); await wait(900); await env.away(i === 3);
  }
}
