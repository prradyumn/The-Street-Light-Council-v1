// 5. Objection first. Speak for a neighbour in the order a hostile listener needs: objection, evidence, request.
import { S, h, enter, leave, wait, C, choice, row, benchOn, beckon } from './kit.js';
import { IC } from './s3.js';
const FACE = { sushila: IC.path, verma: IC.win, farida: IC.sun, kamal: IC.led };
function strips(id, R) {
  const last = R[R.length - 1], hood = [...R].reverse().find((r) => r.s.hood), few = [...R].sort((a, b) => a.s.leds - b.s.leds || a.line - b.line)[0], best = [...R].sort((a, b) => a.line - b.line)[0], d = (r) => `${r.s.leds} LED${r.s.leds > 1 ? 's' : ''} and ${C.HOODNAME[r.s.hood]}`;
  return { sushila: ['Kamal will say bright light eats the battery fund.', `On the bench, ${d(best)} let me read line ${best.line}. At five, that is my drain and my loose brick.`, 'So keep the path readable at line 3, right up to 6:30.', 'I have lived here the longest, so my word should count most!'],
    verma: ['Sushila-ji will say a softer light is dangerous at five.', hood ? `With the ${C.HOODNAME[hood.s.hood]}, the cot saw no LED, and the path still read line ${hood.line}.` : 'With no hood, every test showed bare LEDs shining into the cot.', 'So fit a hood. I can live with the rest.', 'You would all agree if you had not slept for a month!'],
    farida: ['Kamal will say an early light wastes the fund.', `The clear sensor comes on after 3 sheets. That is 6:00 pm, fifteen minutes before my children reach this lane.`, 'So do not set it any later than six.', 'What kind of person argues against children?'],
    kamal: ['Sushila-ji will say I only care about money.', `We tested ${d(few)}, and the path still read line ${few.line}. Each LED we save is battery we do not buy again.`, 'So fit only as many LEDs as the path truly needs.', 'I collect the money, so I decide. That is how it works!'] }[id];
}
export async function s5(G) {
  const { ui, stage, world, audio } = G; G.rows = G.rows && G.rows.length > 1 ? G.rows : [row({ leds: 3, layers: 3, hood: 0 }, 3, 2, false), row({ leds: 2, layers: 3, hood: 0 }, 3, 3, false), row({ leds: 2, layers: 3, hood: 2 }, 3, 3, true)]; G.spoke = []; benchOn(G, false); world.setup(G.rows[G.rows.length - 1].s); world.setTime(19.5); world.lamp(true, true); audio.night(1); stage.cut(S.lane); await ui.speak('e1');
  const ids = Object.keys(C.PEOPLE);
  for (;;) {
    let a = ui.ask('The council sits', 'Who will you speak for?'); const id = ids[await ui.cards(ids.map((i) => ({ t: C.PEOPLE[i].name, d: G.spoke.includes(i) ? 'Heard already' : '', icon: FACE[i] })), 'Speak for them', 'You will argue their side, even if you disagree', 'Whose case can your tests support?')]; await leave(a);
    const foe = C.OBJECTOR[id], T = strips(id, G.rows), order = [3, 1, 2, 0].sort(() => Math.random() - 0.5); if (order[0] === 0) order.push(order.shift()); stage.shot(S[id], 1.8);
    for (let ok = false; !ok;) {
      a = ui.ask(`Speaking for ${C.PEOPLE[id].name}`, 'What do you say first, second and third?', `${C.PEOPLE[foe].name} is listening, ready to say no. One line does not belong.`); const box = h('div', { class: 'strips' }); let seq = [], bad = null;
      await new Promise((res) => { order.forEach((k, i) => { const n = h('b'), b = h('button', { class: 'strip paper hot' }, n, T[k]); b.onclick = async () => { if (box.dataset.l || seq.includes(k)) return; seq.push(k); n.textContent = seq.length; b.classList.add('on'); beckon(b, false); audio.stampS(); const nx = ['', 'What can you prove with a test?', 'Now, what are you asking for?'][seq.length]; if (k === 3) bad = id === 'verma' ? 'e8' : 'e4'; else if (k !== seq.length - 1) bad = k === 2 && seq.length === 1 ? (foe === 'kamal' ? 'e2' : 'e6') : 'e3'; ui.unidle(); if (!bad && nx) ui.idle(box, nx, 8000); if (bad || seq.length === 3) { box.dataset.l = 1; await wait(650); res(); } }; box.append(b); enter(b, 0.25 + i * 0.12, 14); }); ui.o.append(box); beckon([...box.children], true, 1.8); ui.idle(box, 'What will they object to? Start there', 11000, 'One line answers the “no” before it is said. One line is only loud'); });
      leave(box); await leave(a); if (bad) { audio.soft(); await ui.speak(bad); if (bad === 'e2' || bad === 'e6') await ui.speak('e3'); } else ok = true;
    }
    audio.good(); await ui.speak(foe === 'kamal' ? 'e5' : 'e7'); G.spoke.push(id); const v = await ui.verdict('Heard', 'You answered the “no” before you asked for a “yes”.', 'Objection, then bench evidence, then the request.'); await ui.tap(1400); await leave(v); if (G.spoke.length === 4) break; const el = ui.ask(`${G.spoke.length} of 4 heard`, 'Does another neighbour need a voice?'); const c = await choice(G, ['On with the meeting', 'Speak for another'], 1, 'You can hear all four, or carry on'); await leave(el); if (c === 0) break; stage.shot(S.lane, 1.4);
  }
}
