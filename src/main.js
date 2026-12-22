import './style.css';
import gsap from 'gsap';
import { Stage } from './core/stage.js';
import { World } from './core/world.js';
import { Props } from './core/props.js';
import { UI, h, enter, leave, ARROW } from './core/ui.js';
import { Audio } from './core/audio.js';
import { s1 } from './scenes/s1.js'; import { s2 } from './scenes/s2.js'; import { s3, s4 } from './scenes/s3.js'; import { s5 } from './scenes/s5.js'; import { s6 } from './scenes/s6.js'; import { s7 } from './scenes/s7.js'; import { s8 } from './scenes/s8.js';
import * as C from './sim/council.js'; import { S } from './scenes/kit.js';

const files = import.meta.glob('./assets/*.{webp,jpg,png,glb,json,mp3}', { eager: true, query: '?url', import: 'default' }), A = {};
for (const [p, u] of Object.entries(files)) A[p.split('/').pop().replace(/\.\w+$/, '')] = u;
const app = document.getElementById('app');
document.body.insertAdjacentHTML('beforeend', '<div id="rotate"><div><b>The Street Light Council</b>Turn your phone sideways to begin.</div></div>');
const fit = () => { const ae = document.activeElement; if (ae && ae.tagName === 'TEXTAREA' && app.dataset.scale) return; const de = document.documentElement, w = de.clientWidth || innerWidth, H = de.clientHeight || innerHeight, s = Math.min(w / 1280, H / 720); app.style.transform = `translate(${(w - 1280 * s) / 2}px, ${(H - 720 * s) / 2}px) scale(${s})`; app.dataset.scale = s; app.classList.toggle('small', s < 0.8); app.classList.toggle('tiny', s < 0.65); };
fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); document.addEventListener('focusout', () => setTimeout(fit, 300));
const audio = new Audio(), stage = new Stage(document.getElementById('gl'));
const dpr = () => stage.resize(+app.dataset.scale || 1); dpr(); addEventListener('resize', dpr); gsap.ticker.lagSmoothing(120, 20);
const ui = new UI(app, stage, audio); ui.A = A; const G = { stage, ui, audio, A }; window.__G = G; window.__gsap = gsap; window.__C = C; window.__S = S;
addEventListener('unhandledrejection', (e) => console.error('UNHANDLED', e.reason && (e.reason.stack || e.reason)));
const SC = { s1, s2, s3, s4, s5, s6, s7, s8 }, ORDER = Object.keys(SC);
async function boot() {
  const load = h('div', { id: 'load' }, h('div', {}, h('div', { class: 'k' }, 'Lighting the lane'), h('div', { class: 'p' }, h('i')))); app.append(load); const bar = load.querySelector('i'), step = (k) => { bar.style.width = `${k * 100}%`; };
  try { await Promise.all(['600 20px Mukta', '800 20px Mukta', '600 20px Caveat', '400 20px Rozha'].map((f) => document.fonts.load(f))); G.world = new World(stage); await G.world.load(A, step); G.props = new Props(stage, G.world); await G.props.load(A.props); step(1); } catch (e) { console.error('LOAD', e && e.stack); load.querySelector('.k').textContent = 'The lane could not load'; load.append(h('div', { style: 'position:absolute;bottom:120px;left:0;right:0;text-align:center;font:400 18px Mukta;color:#aeb6c6' }, String(e && e.message || e))); return; }
  // Rehearsal behind the loading screen: draw every kind of view once, so nothing is built or uploaded mid-game.
  const P = G.props, W = G.world, all = (v) => { P.bench.visible = P.pcard.visible = v; P.su.g.visible = P.su.sh.visible = v; P.kids.forEach((k) => { k.g.visible = k.sh.visible = v; }); }; all(true); P.kh.visible = P.kfoil.visible = true; const sh = P.mkSheet();
  for (const [v, hr, set, on] of [['lane', 16, { leds: 3, hood: 0 }, false], ['kit', 18, { leds: 3, hood: 0 }, true], ['room', 23, { leds: 2, hood: 2 }, true], ['path', 29, { leds: 3, hood: 0 }, true], ['pole', 31, { leds: 2, hood: 2 }, true], ['kamal', 20, { leds: 3, hood: 0 }, true]]) { W.setup(set); W.setTime(hr); W.lamp(on, true); stage.cut(S[v]); stage.draw(); await new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 60); }); }
  sh.removeFromParent(); all(false); P.setKit({ leds: 3, layers: 3, hood: 0 }, true); stage.ready = true; await new Promise((r) => setTimeout(r, 150)); await leave(load, 0.5); start();
}
function start() {
  const [from, flag] = location.hash.slice(1).split('-'); if (flag === 'fps') { const m = h('div', { class: 'stamp', style: 'left:auto;right:20px;top:auto;bottom:10px;z-index:70' }); app.append(m); let worst = 0, l = 0; gsap.ticker.add(() => { const n = performance.now(); if (l && n - l < 1000) worst = Math.max(worst, n - l); l = n; }); setInterval(() => { m.textContent = `${stage.fps} fps · slowest frame ${Math.round(worst)} ms · resolution ${stage.renderer.getPixelRatio().toFixed(2)}`; worst = 0; }, 1000); } G.world.setup({ leds: 3, hood: 0 }); G.world.setTime(18.35); G.world.lamp(true, true); stage.cut({ pos: [-1.3, 1.0, -1.2], look: [0.75, 3.1, -10], fov: 50 }); ui.black(false, 2.2);
  const drift = gsap.to(stage.camera.position, { x: -0.7, y: 1.5, z: -2.6, duration: 26, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  const el = h('div', { class: 'title', style: 'z-index:45;top:44%' }, h('div', { class: 'h' }, 'The Street Light Council'), h('div', { class: 's' }, 'Four neighbours, one lamp, one night’s battery. About 15 minutes, alone or as a team of four.')), go = h('button', { class: 'go hot', style: 'z-index:46;bottom:112px', html: `Enter the lane ${ARROW}` }); app.append(el, go); enter(el.children[0], 0.2); enter(el.children[1], 0.5); enter(go, 0.9, 10); let on = false;
  go.onclick = async () => { if (on) return; on = true; ui.soundOn(); await Promise.all([leave(el, 0.5), leave(go, 0.3)]); await ui.black(true, 0.7); drift.kill(); play(ORDER.includes(from) ? from : 's1'); };
}
async function play(from) { for (let i = ORDER.indexOf(from); i < ORDER.length; i++) { G.at = ORDER[i]; try { if (i > ORDER.indexOf(from)) ui.dissolve(1.0); const r = SC[ORDER[i]](G); if (i === ORDER.indexOf(from) && ORDER[i] !== 's1') ui.black(false, 0.8); await r; } catch (e) { console.error('SCENE', ORDER[i], e && e.stack); throw e; } ui.clear(); } }
boot();
