// 7. The bell. One setting, four signatures, and a minority note from anyone who disagrees.
// Nothing here gives the answer away: the energy shows only after the council commits and says whether it will last,
// and the student judges every red line against the ledger before the neighbour stamps.
import { S, h, enter, leave, wait, C, choice, switchTest, row, same, benchOn, beckon, gsap } from './kit.js';
const MARK = { agree: 'Agrees', live: 'Can live with it', no: 'Disagrees' };
const PARTS = [['leds', 'LEDs', 'How many LEDs?', ['1', '2', '3'], 1], ['layers', 'Comes on', 'When does it come on? (pm)', ['4:45', '5:30', '6:00', '6:30', '7:00'], 1], ['hood', 'Hood', 'Which hood?', ['None', 'Card', 'Foil'], 0]];

// One question at a time on one sheet of paper. Answered ones fold to a line; tap a line to change it.
function sheet(G, s, failed) {
  const { ui, audio, world } = G; return new Promise((res) => {
    const el = h('div', { class: 'decide paper' }), box = h('div'), sg = h('button', { class: 'sg hot' }, 'Propose this to the council'); let at = PARTS.findIndex(([k]) => s[k] == null); el.append(h('h3', {}, 'Our setting'), box, sg);
    const draw = () => { box.textContent = ''; ui.unidle(); PARTS.forEach(([k, name, q, L, off], i) => {
      if (i === at) { const o = h('div', { class: 'o' }, ...L.map((l, j) => h('button', { class: 'hot' + (s[k] === j + off ? ' on' : ''), onclick: () => { s[k] = j + off; audio.click(); if (s.leds != null) world.setup({ leds: s.leds, hood: s.hood || 0 }); at = PARTS.findIndex(([x]) => s[x] == null); draw(); } }, l))), r = h('div', { class: 'r rq' }, h('span', {}, q), o); box.append(r); enter(r, 0, 8); beckon([...o.children], true, 1.4); ui.idle(o, 'Think of your ledger, then pick one', 9000, 'You can change it later. Pick one and see what the council says'); }
      else if (s[k] != null) box.append(h('div', { class: 'r' }, h('button', { class: 'rv hot', 'aria-label': `${name}: ${L[s[k] - off]}. Change`, onclick: () => { audio.click(); at = i; draw(); } }, name, h('b', {}, L[s[k] - off] + (k === 'layers' ? ' pm' : ''))))); });
      sg.style.display = at < 0 ? '' : 'none'; if (at < 0) { enter(sg, 0.1, 8); beckon(sg, !failed, 0.8); if (failed) beckon([...box.querySelectorAll('.rv')], true, 0.8); ui.idle(box, failed ? 'Energy = LEDs × 2 W × hours. Tap a line to change it' : 'Tap a line to change it, or propose', failed ? 3500 : 9000); } };
    draw(); ui.o.append(el); enter(el, 0, 20); audio.paper(); sg.onclick = async () => { sg.disabled = true; ui.unidle(); audio.stampS(); await leave(el); res(s); };
  });
}
// Commit first, then see: will it last? The bar only runs once the council has said.
async function battery(G, s) {
  const { ui, audio } = G, e = C.energy(s), ok = C.lasts(s); let a = ui.ask(C.label(s), 'Will the battery last until 6:30 am?', 'The battery holds 56 Wh'); const g = await choice(G, ['It lasts', 'It runs out first'], 2, `LEDs × 2 W × ${C.fmt(C.hours(s.layers))} hours. Is that more than 56?`); await leave(a);
  const i = h('i', { class: ok ? '' : 'bad' }), eq = h('div', { class: 'e' }), el = h('div', { class: 'ebar' }, h('div', { class: 'b' }, i, h('u', { style: `left:${(56 / 84) * 100}%` }, h('span', {}, '56 Wh'))), eq); ui.o.append(el); enter(el, 0, 10); a = ui.ask('Simulated energy', (g === 0) === ok ? 'You called it' : 'Let us check'); eq.textContent = `${s.leds} × 2 W × ${C.fmt(C.hours(s.layers))} h`; await wait(900);
  await gsap.to(i, { width: `calc(${(e / 84) * 100}% - 8px)`, duration: 1.3, ease: 'power2.inOut' }); eq.textContent += ` = ${C.fmt(e)} Wh`; (ok ? audio.good() : audio.soft()); const v = h('div', { class: 'quote', style: 'top:452px' }, ok ? 'It lasts to 6:30 am.' : `Dark at ${C.clock(C.diesAt(s))}.`); ui.o.append(v); enter(v, 0.2, 6); await ui.tap(0, el, 3000, true); leave(v); leave(el); await leave(a);
}
// One neighbour at a time: their red line beside the ledger's reading. The student decides if it holds, then they stamp.
async function redLine(G, id, s, v, ask) {
  const { ui, stage, audio } = G, [red, led] = C.evidence(id, s), p = C.PEOPLE[id], holds = v[0] !== 'no'; stage.shot(S[id], 1.4); const a = ui.ask(p.name, ask ? 'Does their red line hold?' : 'Their red line, checked again'), el = h('div', { class: 'match paper' }, h('div', { class: 'red' }, h('h4', {}, 'Red line'), h('p', {}, red)), h('div', { class: 'led' }, h('h4', {}, 'Our ledger says'), h('p', {}, led))); ui.o.append(el); enter(el, 0.2, 16); audio.paper();
  if (ask) for (;;) { const c = await choice(G, ['It holds', 'It breaks'], 2, 'Compare the two sides of the paper', 'Does the reading on the right keep the promise on the left?'); if ((c === 0) === holds) break; audio.soft(); const q = a.querySelector('.q'); q.textContent = 'Read both sides once more'; enter(q, 0, 4); } else await wait(900);
  const mk = h('div', { class: 'mk ' + v[0] }, MARK[v[0]]), said = h('div', { class: 'quote' }, `“${v[1]}”`); el.append(mk); gsap.fromTo(mk, { scale: 1.7, opacity: 0, rotation: -12 }, { scale: 1, opacity: 1, rotation: -4, duration: 0.22, ease: 'power4.in' }); setTimeout(() => audio.stampS(), 200); ui.o.append(said); enter(said, 0.4, 6); await ui.tap(0, el, 2700, true); leave(said); leave(el); await leave(a);
}
const KEY = { sushila: (s) => `${C.pathLine(s)}|${C.lasts(s)}`, verma: (s) => `${C.windowOk(s)}`, farida: (s) => `${s.layers}`, kamal: (s) => `${C.energy(s)}` };

export async function s7(G) {
  const { ui, stage, world, props, audio } = G; G.rows = G.rows && G.rows.length > 1 ? G.rows : [row({ leds: 3, layers: 3, hood: 0 }, 3, 2, false), row({ leds: 2, layers: 3, hood: 0 }, 3, 3, false)]; benchOn(G, false); const view = () => { world.setTime(19.5); world.lamp(true, true); };
  world.setup(G.rows[G.rows.length - 1].s); view(); audio.night(1); stage.cut(S.lane); stage.shot(S.decide, 2.4); if (G.part !== 2) await ui.speak('g1'); let rung = false, s = { leds: null, layers: null, hood: null }, failed = false; const seen = {};
  const bell = setTimeout(() => { rung = true; audio.bell(); const el = h('div', { class: 'stamp', style: 'max-width:520px' }, 'The bell', h('small', {}, 'Decide with the evidence you have.')); ui.app.append(el); enter(el, 0, 0); setTimeout(() => leave(el), 6000); }, 150000);
  if (G.part === 2) { G.signed = { leds: 2, layers: 3, hood: 0 }; G.V = C.verdicts(G.signed); G.no = ['verma']; world.setup(G.signed); }   // a QA jump: signed, with one neighbour against
  else for (;;) {
    s = await sheet(G, { ...s }, failed); failed = false; await battery(G, s);
    if (!C.lasts(s)) { world.lamp(false); await wait(500); await ui.speak('g2'); world.lamp(true); failed = true; continue; }
    if (!G.rows.some((r) => same(r.s, s))) { ui.dissolve(); const k = await switchTest(G, s, { auto: true }), r = row(s, k, C.pathLine(s), C.windowOk(s)); G.rows.push(r); const v = await ui.verdict('New setting, tested on the bench', `Path reads line ${r.line}. ${r.win ? 'LEDs hidden from the bedroom.' : 'LEDs glare into the bedroom.'}`); await ui.tap(1600); await leave(v); ui.dissolve(); props.clearSheets(); benchOn(G, false); world.setup(s); view(); stage.cut(S.decide); }
    const V = C.verdicts(s), ids = Object.keys(C.PEOPLE), no = ids.filter((i) => V[i][0] === 'no');
    for (const i of ids) { const k = KEY[i](s); if (seen[i] !== k) await redLine(G, i, s, V[i], true); seen[i] = k; }   // on a second proposal, only what changed is judged again
    stage.shot(S.decide, 1.4); const a = ui.ask(C.label(s), no.length === 0 ? 'Every red line holds' : no.length === 1 ? 'One neighbour disagrees' : `${no.length} neighbours disagree`), box = h('div', { class: 'stamps' }); ui.o.append(box); ids.forEach((i, j) => { const c = h('div', { class: 'stp paper' }, h('h4', {}, C.PEOPLE[i].name), h('div', { class: 'mk ' + V[i][0] }, MARK[V[i][0]])); box.append(c); enter(c, j * 0.12, 16); }); await wait(700);
    const c = await choice(G, [no.length ? 'Sign it, with their note' : 'Sign it', 'Change the setting'], 2, 'Sign when the council can live with it', 'You can change the setting and ask everyone again'); leave(box); await leave(a); if (c === 1) continue;
    audio.stampS(); G.signed = { ...s }; G.V = V; G.no = no; break;
  }
  ui.step(9, 'Put it in writing'); clearTimeout(bell); if (!rung) audio.bell(); G.minor = {}; if (!G.no.length) await wait(2600);
  if (G.no.length) { await ui.speak('g4'); for (const i of G.no) { stage.shot(S[i], 1.5); const who = `Minority note for ${C.PEOPLE[i].name}`; let a = ui.ask(who, 'Why do they disagree?'); const because = await ui.reason({ label: who, lead: 'I disagree because', nudge: `Their red line: ${C.evidence(i, G.signed)[0].toLowerCase()}`, go: 'Next' }); await leave(a); a = ui.ask(who, 'Until when will they accept it?'); const until = await ui.reason({ label: who, lead: 'I will accept it until', nudge: 'What would have to change?', go: 'Pin the note' }); await leave(a); G.minor[i] = `${because.replace(/[.\s]+$/, '')}. ${until}`; } stage.shot(S.decide, 1.4); }
  const a = ui.ask('Review trigger', 'What would make you meet again?', 'Name something you could see or measure.'); G.trigger = (await ui.reason({ label: 'Review trigger', lead: 'The council meets again if', nudge: 'What could go wrong on the path, in the bedroom or in the battery?', go: 'Close the decision' })).replace(/^The council meets again if\s*/i, ''); await leave(a); audio.stampS();
}
