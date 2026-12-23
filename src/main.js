import './style.css';
import './skai/skai.css';
import gsap from 'gsap';
import { Stage } from './core/stage.js';
import { World } from './core/world.js';
import { Props } from './core/props.js';
import { Envelope } from './core/envelope.js';
import { UI, h } from './core/ui.js';
import { Audio } from './core/audio.js';
import { s1 } from './scenes/s1.js'; import { s2 } from './scenes/s2.js'; import { s3, s4 } from './scenes/s3.js'; import { s5 } from './scenes/s5.js'; import { s6 } from './scenes/s6.js'; import { s7 } from './scenes/s7.js'; import { s8 } from './scenes/s8.js';
import * as C from './sim/council.js'; import { S } from './scenes/kit.js';

const files = import.meta.glob('./assets/*.{webp,jpg,png,glb,json,mp3}', { eager: true, query: '?url', import: 'default' }), A = {};
for (const [p, u] of Object.entries(files)) A[p.split('/').pop().replace(/\.\w+$/, '')] = u;
const app = document.getElementById('app'), front = document.getElementById('front'), enterB = document.getElementById('enter');
document.body.insertAdjacentHTML('beforeend', '<div id="rotate"><div><b>The Street Light Council</b>Turn your phone sideways to begin.</div></div>');
const fit = () => { const ae = document.activeElement; if (ae && ae.tagName === 'TEXTAREA' && app.dataset.scale) return; const de = document.documentElement, w = de.clientWidth || innerWidth, H = de.clientHeight || innerHeight, s = Math.min(w / 1280, H / 720); app.style.transform = `translate(${(w - 1280 * s) / 2}px, ${(H - 720 * s) / 2}px) scale(${s})`; app.dataset.scale = s; app.classList.toggle('small', s < 0.8); app.classList.toggle('tiny', s < 0.65); };
fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); document.addEventListener('focusout', () => setTimeout(fit, 300));
const audio = new Audio(), stage = new Stage(document.getElementById('gl'));
const dpr = () => stage.resize(+app.dataset.scale || 1); dpr(); addEventListener('resize', dpr); gsap.ticker.lagSmoothing(120, 20);
// QA: Q opens a list of the ten steps and jumps to one. A jump reloads, so no half-finished scene is left running.
const JUMP = [['s1', 'Cold open and notes'], ['s2', 'Four letters'], ['s3', 'First tests'], ['s4', 'One change at a time'], ['s5', 'Speak for a neighbour'], ['s6', 'Three LEDs all night'], ['s6b', 'Work out the energy'], ['s7', 'Agree on one setting'], ['s7b', 'Put it in writing'], ['s8', 'Final test and letter']];
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /TEXTAREA|INPUT/.test(e.target.tagName) || !window.__G) return; const sh = ui.shell, qa = sh.open && sh.open.qa;
  if (e.code === 'KeyQ' && (qa || !sh.open)) { e.preventDefault(); e.stopImmediatePropagation(); qa ? sh.open.close() : sh.qa(JUMP, jump); } else if (qa && /^(Digit|Numpad)\d$/.test(e.code)) { e.stopImmediatePropagation(); jump(JUMP[(+e.code.slice(-1) + 9) % 10][0]); }
}, true);
const jump = (id) => { location.hash = `${id}-qa`; location.reload(); };
const ui = new UI(app, stage, audio); ui.A = A; const G = { stage, ui, audio, A }; window.__G = G; window.__gsap = gsap; window.__C = C; window.__S = S;
addEventListener('unhandledrejection', (e) => console.error('UNHANDLED', e.reason && (e.reason.stack || e.reason)));
const SC = { s1, s2, s3, s4, s5, s6, s7, s8 }, ORDER = Object.keys(SC);
// The rail has ten segments. The night (s6) and the decision (s7) take two each: watch then work it out, decide then sign.
const STEP = { s1: 1, s2: 2, s3: 3, s4: 4, s5: 5, s6: 6, s7: 8, s8: 10 };
const TASK = { s2: 'Read four letters', s3: 'Test the lamp as it is', s4: 'Change one thing, test again', s5: 'Speak for a neighbour', s6: 'Watch three LEDs all night', s7: 'Agree on one setting', s8: 'Final test, then one letter' };

// The front page is already on screen (index.html). Load behind it and count up on its one button.
async function boot() {
  const label = enterB.querySelector('span'), bar = enterB.querySelector('i'); let done = 0;
  const step = (k) => { done = Math.min(1, done + k); label.textContent = `Lighting the lane · ${Math.round(done * 100)}%`; bar.style.transform = `scaleX(${done})`; };
  try {
    const fonts = Promise.all(['400 20px Mukta', '600 20px Mukta', '800 20px Mukta', '600 20px Caveat', '400 20px Rozha', '500 20px "Chakra Petch"', '600 20px "Chakra Petch"', '700 20px "Chakra Petch"', '400 20px Inter', '600 20px Inter'].map((f) => document.fonts.load(f)));
    G.world = new World(stage); const lane = G.world.load(A, step); await fonts; await lane; G.props = new Props(stage, G.world); await G.props.load(A.props); step(0.1); G.env = new Envelope(stage, gsap);
    await stage.warm((k) => step(k * 0.15)); await rehearse(); step(1);
  } catch (e) { console.error('LOAD', e && e.stack); label.textContent = 'The lane could not load. Refresh to try again.'; return; }
  stage.cover(true); stage.ready = true; label.textContent = 'Enter the lane'; enterB.disabled = false;
  const [hash, flag] = location.hash.slice(1).split('-'), from = hash.replace('b', ''); if (hash !== from) G.part = 2;
  enterB.onclick = () => { enterB.disabled = true; ui.soundOn(); if (flag === 'fps') meter(); stage.cover(false); front.classList.add('off'); setTimeout(() => { front.remove(); ui.shell.start(); play(ORDER.includes(from) ? from : 's1'); }, 720); };
  if (flag === 'qa') enterB.click();   // after a QA jump, straight in
}
// Draw every kind of view once, one per frame, so nothing is built or uploaded in the middle of the game.
async function rehearse() {
  const P = G.props, W = G.world, all = (v) => { P.bench.visible = P.pcard.visible = v; P.su.g.visible = P.su.sh.visible = v; P.kids.forEach((k) => { k.g.visible = k.sh.visible = v; }); G.env.g.visible = v; }; all(true); P.kh.visible = P.kfoil.visible = true; const sh = P.mkSheet();
  for (const [v, hr, set, on] of [['lane', 16, { leds: 3, hood: 0 }, false], ['kit', 18, { leds: 3, hood: 0 }, true], ['room', 23, { leds: 2, hood: 2 }, true], ['path', 29, { leds: 3, hood: 0 }, true], ['pole', 31, { leds: 2, hood: 2 }, true], ['kamal', 20, { leds: 3, hood: 0 }, true]]) { W.setup(set); W.setTime(hr); W.lamp(on, true); stage.cut(S[v]); stage.draw(); await new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 60); }); }
  sh.removeFromParent(); all(false); P.setKit({ leds: 3, layers: 3, hood: 0 }, true); ui.warm();
}
function meter() { const m = h('div', { class: 'stamp', style: 'left:auto;right:20px;top:auto;bottom:10px;z-index:70' }); app.append(m); let worst = 0, l = 0; gsap.ticker.add(() => { const n = performance.now(); if (l && n - l < 1000) worst = Math.max(worst, n - l); l = n; }); setInterval(() => { m.textContent = `${stage.fps} fps · slowest frame ${Math.round(worst)} ms · resolution ${stage.renderer.getPixelRatio().toFixed(2)}`; worst = 0; }, 1000); }
async function play(from) { for (let i = ORDER.indexOf(from); i < ORDER.length; i++) { G.at = ORDER[i]; if (!G.part) ui.step(STEP[ORDER[i]], TASK[ORDER[i]]); try { if (i > ORDER.indexOf(from)) ui.dissolve(1.0); const r = SC[ORDER[i]](G); if (i === ORDER.indexOf(from) && ORDER[i] !== 's1') ui.black(false, 0.8); await r; } catch (e) { console.error('SCENE', ORDER[i], e && e.stack); throw e; } G.part = 0; ui.clear(); } }
boot();
