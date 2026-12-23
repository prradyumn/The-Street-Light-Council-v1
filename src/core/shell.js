// The SKAI shell from the Figma file "SKAI final", page Electronic and engineering: exit tab and logo, sound and info
// keys, timer, progress rail, hint bulb, pop-up. Positions and sizes are Figma's own pixels (1920 x 1080 frame); each
// corner is scaled once in skai.css. It holds no game rules: scenes call setProgress(), ui.idle() feeds the hint.
import { h } from './ui.js';
const files = import.meta.glob('../skai/*.svg', { eager: true, query: '?url', import: 'default' }), A = {};
for (const [p, u] of Object.entries(files)) A[p.split('/').pop().replace('.svg', '')] = u;
// One asset at its Figma position. The file keeps its own width and height.
const pic = (name, x, y, cls = '') => h('img', { src: A[name], alt: '', draggable: 'false', class: cls, style: `left:${x}px;top:${y}px` });
const wire = (x, y, w, ht, r = 0) => h('span', { class: 'wire', style: `left:${x}px;top:${y}px;width:${w}px;height:${ht}px;border-radius:${r}px` });
const SEG = [542.502, 495.502, 448.502, 398.502, 348.502, 298.502, 248.502, 198.502, 148.502, 98.502];

export class Shell {
  constructor(app, ui, audio) {
    this.app = app; this.ui = ui; this.audio = audio; this.secs = 0; this.words = ''; this.waiting = [];
    const key = (id, label, x, ...kids) => h('button', { id, class: 'key', 'aria-label': label, style: `left:${x}px` }, wire(36, 0, 5, 32), wire(32, 30, 15, 6, 4), pic('key_frame', 0, 34), ...kids);
    // top left: exit and logo
    const exit = h('button', { id: 'exit', 'aria-label': 'Exit' }, pic('exit_frame', -3, -9), pic('exit_symbol', 19, 16, 'turn')); exit.onclick = () => this.confirmExit();
    const tl = h('div', { class: 'tl' }, pic('logo_panel', -34, -3), pic('logo_skai', 120, 24), pic('logo_space', 180.3, 31.75), exit);
    // top right: sound, information, timer
    const snd = key('snd', 'Sound', 17, pic('icon_sound', 20, 58)), info = key('info', 'Information', 117, h('b', {}, 'i')); this.time = h('b', {}, '00:00');
    const timer = h('div', { class: 'timer', role: 'timer', 'aria-label': 'Time played' }, wire(101, 0, 5, 32), wire(97, 30, 15, 6, 4), pic('timer_frame', 0, 34), this.time);
    const rep = h('button', { class: 'rep', 'aria-label': 'Replay narration' }, pic('popover_replay', 0, 0), h('b', {}, 'Replay', h('br'), 'Narration')), mute = h('button', { class: 'mute' }, pic('popover_mute_disc', 6, 2.8), pic('popover_mute_plus', 15.8, 16.2), pic('popover_mute_icon', 2.4, 0), h('b'));
    this.pop = h('div', { class: 'pop', hidden: '' }, pic('popover_frame', 0, 0), rep, mute); this.muteB = mute; this.repB = rep; this.sndB = snd;
    snd.onclick = () => { audio.click(); this.togglePop(); }; info.onclick = () => { audio.click(); this.info(); }; rep.onclick = () => { this.togglePop(false); audio.replay(); }; mute.onclick = () => { audio.toggle(); if (audio.on) audio.bed(true); this.sound(); };
    addEventListener('pointerdown', (e) => { if (!this.pop.hidden && !e.target.closest('.pop,#snd')) this.togglePop(false); });
    // right: the rail. Two segments are filled in the asset; the others are the same two pieces of it, moved.
    this.count = h('b', {}, '1/10'); this.segs = SEG.map((y) => h('span', { class: 'sg1', style: `top:${y}px` }));
    const rail = h('div', { class: 'rail', role: 'progressbar', 'aria-label': 'Progress', 'aria-valuemin': 0 }, pic('rail', 0, 0), ...this.segs, this.count, pic('rail_bolt', 4, 7, 'flip'), pic('rail_bolt', 75, 23, 'flip'), pic('rail_bolt', 75, 579), pic('rail_bolt', 24, 614)); this.rail = rail;
    // bottom left: the bulb and its small card
    this.bulb = h('button', { id: 'bulb', 'aria-label': 'Hint', disabled: true }, wire(-4, 0, 69, 5, 1), wire(60.5, 0, 4.5, 31, 1), pic('key_frame', 24.3, 33.4), pic('bulb_key_glow', 3.3, 12.9, 'glow'), wire(56.4, 29.5, 15, 6, 4), pic('bulb_base', 50.8, 59.6), pic('bulb', 39, 47.8));
    this.hintT = h('p'); const x = h('button', { class: 'x', 'aria-label': 'Close hint' }, pic('hint_close', 0, 0));
    this.card = h('div', { class: 'hint', role: 'status', hidden: '' }, pic('hint_wire', 61, 155.5), h('i', { style: 'left:93px;top:135.5px;width:7px;height:48px' }), h('i', { style: 'left:89px;top:140.5px;width:5px;height:38px' }), pic('hint_frame', 98, 21.5), pic('hint_panel', 103, 26.5), pic('hint_corner', 91, 14), pic('hint_corner_base', 107.3, 30.7), pic('hint_corner_bulb', 97, 20.6), this.hintT, x);
    this.bulb.onclick = () => { audio.click(); this.card.hidden ? this.openHint() : this.closeHint(); }; x.onclick = () => this.closeHint();
    this.el = h('div', { id: 'hud' }, tl, h('div', { class: 'tr' }, this.pop, snd, info, timer), rail, h('div', { class: 'bl' }, this.card, this.bulb)); app.append(this.el); this.sound(); this.setProgress(1, 10);
    // while a pop-up is open the keys belong to it, not to the game behind
    for (const n of ['keydown', 'keyup']) addEventListener(n, (e) => { if (!this.open) return; if (e.key === 'Escape' && n === 'keydown') this.open.close(0); if (e.key === 'Tab' && n === 'keydown') { const b = [...this.open.el.querySelectorAll('button')], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); } e.stopImmediatePropagation(); }, true);
  }
  start() { this.el.classList.add('on'); this.setTime(0); setInterval(() => { if (!this.open && !document.hidden) this.setTime(this.secs + 1); }, 1000); }
  setTime(s) { this.secs = s; this.time.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
  setProgress(done, total = 10) { this.count.textContent = `${done}/${total}`; this.count.classList.toggle('long', done > 9); this.rail.setAttribute('aria-valuenow', done); this.rail.setAttribute('aria-valuemax', total); this.segs.forEach((e, i) => e.classList.toggle('full', i < done)); }
  togglePop(on = this.pop.hidden) { this.pop.hidden = !on; this.sound(); }
  sound() { const on = this.audio.on; this.sndB.classList.toggle('off', !on); this.muteB.lastChild.replaceChildren(on ? 'Mute All' : 'Unmute All', h('br'), 'Sounds'); this.repB.disabled = !this.audio.lastVoice; }
  // The hint for the screen the student is on now. Empty when there is nothing to do but watch.
  setHint(words) { this.words = words || ''; this.bulb.disabled = !words; if (!words) this.closeHint(); }
  openHint() { if (!this.words) return; this.hintT.textContent = this.words; this.card.hidden = false; this.bulb.classList.add('lit'); this.app.classList.add('hinting'); }
  closeHint() { this.card.hidden = true; this.bulb.classList.remove('lit'); this.app.classList.remove('hinting'); }

  // A pop-up in the template's hint panel. actions: labels, the first is the main one. Resolves to the index pressed.
  modal({ title, sub = '', body = '', actions = ['Got it!'], bulb = true }) {
    return new Promise((res) => {
      const close = (i) => { if (!this.open) return; this.open = null; el.remove(); this.audio.resume(); back && back.focus && back.focus({ preventScroll: true }); this.waiting.splice(0).forEach((f) => f()); res(i); }, back = document.activeElement;
      const bs = actions.map((t, i) => h('button', { class: i ? 'second' : 'main', onclick: () => { this.audio.click(); close(i); } }, h('span', {}, t)));
      const el = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('div', { class: 'mbox' }, pic('modal_frame', 15, 16), pic('modal_panel', 26, 27), pic('modal_corner', 0, 0), ...(bulb ? [pic('modal_corner_base', 39.1, 35.1), pic('modal_corner_bulb', 17.3, 13.3)] : []), h('h2', { class: title.length > 8 ? 'long' : '' }, title), h('p', { class: 'sub' }, sub), h('p', { class: 'body' }, body), h('div', { class: 'acts' }, ...bs)));
      this.togglePop(false); this.closeHint(); this.app.append(el); this.open = { el, close }; this.audio.hold(); bs[0].focus({ preventScroll: true });
    });
  }
  // The QA list (Q key). It pauses the game like any pop-up.
  qa(list, go) {
    const close = () => { this.open = null; el.remove(); this.audio.resume(); this.waiting.splice(0).forEach((f) => f()); }, bs = list.map(([id, name], i) => h('button', { onclick: () => go(id) }, h('b', {}, String(i + 1)), name));
    const el = h('div', { class: 'qa', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'QA: jump to a step' }, h('div', {}, h('h2', {}, 'QA: jump to a step'), h('div', { class: 'l' }, ...bs), h('p', {}, 'Press 1 to 9, or 0 for step 10. Q closes this.')));
    this.togglePop(false); this.closeHint(); document.body.append(el); this.open = { el, close, qa: true }; this.audio.hold(); bs[0].focus({ preventScroll: true });
  }
  // Runs f now, or as soon as the open pop-up closes.
  whenClear(f) { this.open ? this.waiting.push(f) : f(); }
  info() { return this.modal({ title: 'Mission', sub: this.task ? `Now: ${this.task}` : 'Four neighbours. One lamp. One night’s battery.', body: 'The Pradhan wants one setting, signed, before the school bell. Tonight, you are the council.' }); }
  async confirmExit() { this.audio.click(); if (await this.modal({ title: 'Leave the lane?', body: 'Your progress will be lost.', actions: ['Stay', 'Leave'], bulb: false }) === 1) { location.hash = ''; location.reload(); } }
}
