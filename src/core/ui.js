// The whole interface: nothing persistent on screen. Every element arrives on its own, in focus order,
// and leaves before the next one needs the space.
import gsap from 'gsap';
import { LINES, ON_RADIO } from '../vo/lines.js';
const VO = Object.fromEntries(LINES.map(([id, who, , text]) => [text, { id, who }]));
const BY = Object.fromEntries(LINES.map(([id, who, , text]) => [id, [who, text]]));

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

// Elements enter out of a soft blur and settle; they leave the same way.
export function enter(el, delay = 0, y = 14) {
  return gsap.fromTo(el, { opacity: 0, y }, { opacity: 1, y: 0, duration: 0.5, delay, ease: 'power3.out' });
}
export function leave(el, dur = 0.4) {
  if (!el || !el.isConnected) return Promise.resolve();
  if (el._scrim) leave(el._scrim, dur);
  return new Promise((r) => gsap.to(el, { opacity: 0, y: -8, duration: dur, ease: 'power2.in', onComplete: () => { el.remove(); r(); } }));
}

export class UI {
  constructor(app, stage, audio) {
    this.app = app; this.stage = stage; this.audio = audio;
    this.o = app.querySelector('#overlay');
    this.blackEl = h('div', { id: 'black' }); app.append(this.blackEl);
    this.barT = h('div', { class: 'bar t' }); this.barB = h('div', { class: 'bar b' }); app.append(this.barT, this.barB);
    this.spotEl = h('div', { id: 'spot', class: '' }); this.o.append(this.spotEl);
    this.sp = { x: 640, y: 360, r: 900, f: 90, a: 0 };
    this.pins = [];
    this.idleT = null;
    gsap.ticker.add(() => this.track());
    this.sound();
  }

  sound() {
    const on = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg>';
    const off = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
    const b = h('button', { id: 'snd', 'aria-label': 'Sound', html: off, onclick: () => { b.innerHTML = this.audio.toggle() ? on : off; if (this.audio.on) this.audio.bed(true); } });
    this.app.append(b);
    this.soundOn = () => { if (!this.audio.on) this.audio.toggle(); b.innerHTML = on; this.audio.bed(true); };
  }

  // ------------------------------------------------------------ cinema
  black(on, dur = 1.2) { return new Promise((r) => gsap.to(this.blackEl, { opacity: on ? 1 : 0, duration: dur, ease: 'power2.inOut', onComplete: r })); }
  // Cross-fade: hold a still of what is on screen, let the caller set up the next view, then melt into it.
  dissolve(dur = 0.7) {
    if (!this.sn) { this.sn = h('canvas', { id: 'snap', width: 1280, height: 720 }); this.app.querySelector('#gl').after(this.sn); this.sx = this.sn.getContext('2d', { alpha: false }); }
    gsap.killTweensOf(this.sn); this.stage.snap(this.sx); this.sn.style.opacity = 1; this.sn.style.display = 'block';
    return gsap.to(this.sn, { opacity: 0, duration: dur, delay: 0.06, ease: 'sine.inOut', onComplete: () => { this.sn.style.display = 'none'; } });
  }
  bars(on, dur = 1.0) { return gsap.to([this.barT, this.barB], { height: on ? 74 : 0, duration: dur, ease: 'power3.inOut' }); }

  async title({ k = '', h: head = '', s = '' }, hold = 2200) {
    const el = h('div', { class: 'title' },
      k ? h('div', { class: 'k' }, ...[...k].map((c) => h('span', {}, c === ' ' ? '\u00a0' : c))) : null,
      h('div', { class: 'h' }, ...[...head].map((c) => h('span', {}, c === ' ' ? '\u00a0' : c))),
      s ? h('div', { class: 's' }, s) : null);
    this.app.append(el);
    const tl = gsap.timeline();
    tl.from(el.querySelectorAll('.k span'), { opacity: 0, duration: 0.05, stagger: 0.035 });
    tl.from(el.querySelectorAll('.h span'), { opacity: 0, y: 26, duration: 0.8, stagger: 0.035, ease: 'power3.out' }, 0.2);
    if (s) tl.from(el.querySelector('.s'), { opacity: 0, duration: 0.8 }, '-=0.3');
    await tl;
    await wait(hold);
    await leave(el, 0.7);
  }
  stamp(html) { const el = h('div', { class: 'stamp', html }); this.app.append(el); enter(el, 0, 0); return el; }

  // ------------------------------------------------------------ the radio: one line, then gone
  // speak(id) plays a scripted line; say(who, words) is for lines built from the student's own results.
  speak(id, o) { return this.say(BY[id][0], BY[id][1], o); }
  async say(who, line, { auto = 0 } = {}) {
    this.o.querySelectorAll('.radio').forEach((e) => e.remove());
    const words = line.split(' ');
    const el = h('div', { class: 'radio' }, h('div', { class: 'who' }, h('i'), who), h('div', { class: 'line' }, ...words.flatMap((w, i) => [h('span', {}, w), i < words.length - 1 ? ' ' : ''])));
    this.o.append(el);
    // the recorded voice, if this line has one: words appear in step with it
    const vo = VO[line], who0 = String(who).split(' ')[0];
    const url = vo && this.A && this.A['vo_' + vo.id];
    const radio = ON_RADIO[who0] === true;
    if (radio) this.audio.radio && this.audio.radio();
    let voice = null;
    if (url) { el.classList.add(radio ? 'onradio' : 'inperson'); voice = await this.audio.voice(url, radio); }
    enter(el.querySelector('.who'), 0, 6);
    // a tap while the line is still appearing finishes it; the next tap moves on
    const spans = el.querySelectorAll('.line span');
    const per = voice ? Math.max(0.03, (voice.dur * 0.9) / spans.length) : 0.045;
    const typing = gsap.to(spans, { opacity: 1, duration: 0.25, stagger: per, ease: 'none' });
    this.voice = voice;
    const skip = h('div', { class: 'hot', style: 'position:absolute;inset:0;z-index:19' });
    const finish = (e) => { if (e.type === 'keydown' && !['Space', 'Enter'].includes(e.code)) return; typing.progress(1); };
    skip.addEventListener('pointerdown', finish); addEventListener('keydown', finish);
    this.o.append(skip);
    await typing;
    skip.remove(); removeEventListener('keydown', finish);
    if (auto) await wait(auto);
    else await this.tap(voice ? Math.max(600, (voice.dur * 1000) - 600) : 1400);
    if (voice) voice.stop();
    await leave(el, 0.35);
  }
  async lines(list) { for (const [who, line, o] of list) await this.say(who, line, o); }

  // Wait for any tap / Space / Enter, with a quiet cue that appears only after a beat.
  tap(cueDelay = 1400) {
    return new Promise((res) => {
      const cue = h('div', { class: 'tapnext' }, 'Tap', h('i'));
      const catcher = h('div', { class: 'hot', style: 'position:absolute;inset:0;z-index:19' });
      this.o.append(catcher);
      const t = setTimeout(() => { this.o.append(cue); enter(cue, 0, 0); }, cueDelay);
      const born = performance.now();
      const done = (e) => {
        if (e && e.type === 'keydown' && !['Space', 'Enter'].includes(e.code)) return;
        if (performance.now() - born < 650) return;   // a fast double-tap must not skip the next line unread
        clearTimeout(t); catcher.remove(); leave(cue, 0.2); removeEventListener('keydown', done); this.audio.click(); res();
      };
      catcher.addEventListener('pointerdown', done);
      addEventListener('keydown', done);
    });
  }

  // ------------------------------------------------------------ spotlight: a soft hole that follows a world point or a screen point
  focus(target, { r = 150, f = 110, dur = 0.9, dim = 1 } = {}) {
    this.spTarget = target && target.isVector3 ? target : null;
    const p = target ? (target.isVector3 ? this.stage.toScreen(target) : target) : { x: 640, y: 360 };
    gsap.to(this.sp, { x: p.x, y: p.y, r: target ? r : 1100, f, a: target ? dim : 0, duration: dur, ease: 'power3.inOut', onUpdate: () => this.paintSpot() });
  }
  unfocus(dur = 0.7) { this.spTarget = null; gsap.to(this.sp, { a: 0, r: 1100, duration: dur, ease: 'power2.inOut', onUpdate: () => this.paintSpot() }); }
  paintSpot() {
    const s = this.spotEl.style, sp = this.sp;
    s.setProperty('--x', `${sp.x}px`); s.setProperty('--y', `${sp.y}px`); s.setProperty('--r', `${sp.r}px`); s.setProperty('--f', `${sp.f}px`);
    s.opacity = sp.a;
  }
  track() {
    if (this.spTarget && this.sp.a > 0) { const p = this.stage.toScreen(this.spTarget); this.sp.x += (p.x - this.sp.x) * 0.25; this.sp.y += (p.y - this.sp.y) * 0.25; this.paintSpot(); }
    for (const pin of this.pins) {
      const p = this.stage.toScreen(pin.at());
      pin.el.style.left = `${p.x}px`; pin.el.style.top = `${p.y}px`;
    }
  }

  // ------------------------------------------------------------ questions and choices
  ask(k, q, d = '') {
    const scrim = h('div', { class: 'scrim' });
    const el = h('div', { class: 'ask' }, h('div', { class: 'k' }, k), h('div', { class: 'q' }, q), d ? h('div', { class: 'd' }, d) : null);
    el._scrim = scrim;
    this.o.append(scrim, el); enter(scrim, 0, 0);
    enter(el.querySelector('.k'), 0, 0); enter(el.querySelector('.q'), 0.15);
    return el;
  }

  // Cards arrive one by one; tapping one selects it; the go button appears only once something is chosen.
  // Choice cards. One question, up to three answers, each led by an icon so it reads before the words do.
  // Tap or press 1–3 to choose; the action button sits in its slot from the start (disabled, with a hint),
  // so nothing jumps when the student picks. Enter confirms.
  async cards(items, goLabel = 'Lock it in', sub = 'Pick the one you believe') {
    const wrap = h('div', { class: 'cards' + (items.length > 3 ? ' four' : ''), role: 'radiogroup' });
    let pick = -1, locked = false;
    const go = h('button', { class: 'go hot', html: `${goLabel} ${ARROW}`, disabled: true });
    const hint = h('div', { class: 'gohint' }, sub);
    const choose = (i) => {
      if (locked || i < 0 || i >= els.length) return;
      pick = i; this.audio.click();
      els.forEach((e, j) => { e.classList.toggle('sel', j === i); e.classList.toggle('dim', j !== i); e.setAttribute('aria-checked', j === i ? 'true' : 'false'); });
      go.disabled = false; hint.textContent = '';
      gsap.fromTo(els[i].querySelector('.ic'), { scale: 0.85 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    };
    const els = items.map((it, i) => h('button', { class: 'card qcard hot', role: 'radio', 'aria-checked': 'false', onclick: () => choose(i) },
      h('div', { class: 'top' }, h('div', { class: 'ic', html: it.icon || '' }), h('kbd', {}, String(i + 1)), h('div', { class: 'tick', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' })),
      h('div', { class: 't' }, it.t), it.d ? h('div', { class: 'd' }, it.d) : null));
    wrap.append(...els);
    const foot = h('div', { class: 'qfoot' }, go, hint);
    this.o.append(wrap, foot);
    els.forEach((e, i) => { enter(e, 0.35 + i * 0.32, 22); setTimeout(() => this.audio.tick && this.audio.tick(), 350 + i * 320); });
    enter(foot, 0.35 + els.length * 0.32, 8);
    const key = (e) => {
      if (/^Digit[1-9]$/.test(e.code)) choose(+e.code.slice(5) - 1);
      else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && pick >= 0 && !locked && document.activeElement?.tagName !== 'TEXTAREA') go.click();
    };
    addEventListener('keydown', key);
    await new Promise((r) => go.addEventListener('click', r, { once: true }));
    removeEventListener('keydown', key);
    locked = true; els.forEach((e) => { e.disabled = true; }); go.disabled = true;
    this.audio.good();
    const chosen = els[pick];
    await Promise.all([...els.filter((e) => e !== chosen).map((e) => leave(e, 0.3)), leave(foot, 0.3)]);
    await new Promise((r) => gsap.to(chosen, { scale: 1.05, duration: 0.3, ease: 'power2.out', yoyo: true, repeat: 1, onComplete: r }));
    await leave(wrap, 0.4);
    return pick;
  }

  // Say why. The chosen guess stays on screen as context; starters fill the box; a gentle counter says
  // when it is enough. Starters are prompts to think with, not answers.
  async reason(stem, starters, minLen = 10, goLabel = 'Write it down', whole = false) {
    const chosen = null;
    const ta = h('textarea', { 'aria-label': stem, placeholder: 'Write here…', maxlength: 170 });
    const count = h('span', { class: 'cnt' }, '');
    const chips = h('div', { class: 'chips' }, h('span', { class: 'lbl' }, whole ? 'Or use' : 'Start with'), ...starters.map((s) => h('button', { class: 'chip hot', onclick: () => { ta.value = s + (whole ? '' : ' '); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); check(); } }, whole ? s : s + '…')));
    const ctx = chosen ? h('div', { class: 'ctx' }, h('div', { class: 'ic', html: chosen.icon || '' }), h('div', {}, h('div', { class: 'k' }, 'Your guess'), h('div', { class: 't' }, chosen.t))) : null;
    const field = h('div', { class: 'field' }, ta, count);
    const el = h('div', { class: 'reason' }, ctx, h('div', { class: 'stem' }, stem), field, chips);
    ta.classList.add('hot');
    const go = h('button', { class: 'go hot', html: `${goLabel} ${ARROW}`, disabled: true });
    const check = () => {
      const v0 = ta.value.trim(), st = whole ? null : starters.filter((x) => v0.startsWith(x.trim())).sort((a, b) => b.length - a.length)[0];
      const n = st ? minLen - 8 + (v0.length - st.trim().length) : v0.length; go.disabled = n < minLen;   // a starter alone is not an answer
      count.textContent = n < minLen ? `${minLen - n} more letters` : '✓ enough';
      count.classList.toggle('ok', n >= minLen);
    };
    ta.addEventListener('input', check); check();
    this.o.append(el);
    if (ctx) enter(ctx, 0, 8);
    enter(el.querySelector('.stem'), 0.15); enter(field, 0.4); enter(chips, 0.8);
    setTimeout(() => { this.o.append(go); enter(go, 0, 10); }, 1100);
    await new Promise((r) => go.addEventListener('click', r, { once: true }));
    this.audio.good();
    await Promise.all([leave(el), leave(go)]);
    return ta.value.trim();
  }

  async go(label = 'Continue', where = '') {
    const b = h('button', { class: 'go hot', html: `${label} ${ARROW}` });
    if (where) b.style.cssText = where;
    this.o.append(b); enter(b, 0, 10);
    await new Promise((r) => b.addEventListener('click', r, { once: true }));
    this.audio.click();
    leave(b, 0.25);
  }

  // ------------------------------------------------------------ the bench dock: one segmented control and one action
  dock(label, options, { value = 0, action = null, onChange = () => {}, pickFirst = false } = {}) {
    const segs = options.map((o, i) => h('button', { class: 'seg hot' + (i === value && !pickFirst ? ' on' : ''), onclick: () => { segs.forEach((s, j) => s.classList.toggle('on', j === i)); this.audio.click(); this.poke(); if (act) act.disabled = false; onChange(i); } }, o));
    const act = action ? h('button', { class: 'act hot', disabled: pickFirst || null }, action) : null;
    const el = h('div', { class: 'dock' }, h('span', { class: 'lab' }, label), ...segs, act);
    this.o.append(el); enter(el, 0, 18);
    const lock = (on) => {
      [...segs, act].forEach((b) => { if (b) { b.disabled = on || (b === act && b.dataset.off === '1'); } });
      el.style.pointerEvents = on ? 'none' : ''; gsap.to(el, { opacity: on ? 0.3 : 1, duration: 0.3, overwrite: 'auto' });
    };
    return { el, act, segs, lock, close: () => leave(el), pressed: () => new Promise((r) => act.addEventListener('click', () => { this.poke(); r(); }, { once: true })) };
  }

  // A live readout pinned to a 3D point.
  pin(a, { l = '', cls = '' } = {}) {
    const at = typeof a === 'function' ? a : () => a;
    const v = h('span', { class: 'v' }), u = h('span', { class: 'u' }), sb = h('div', { class: 'sb' });
    const el = h('div', { class: 'read ' + cls }, l ? h('div', { class: 'l' }, l) : null, h('div', {}, v, u), sb);
    this.o.append(el);
    const pin = { el, at, set: (val, unit = '', c = null, sub = null) => { v.textContent = val; u.textContent = unit; if (c !== null) el.className = 'read ' + c; if (sub !== null) sb.textContent = sub; } };
    this.pins.push(pin); this.track(); enter(el, 0, 8);
    pin.close = () => { this.pins = this.pins.filter((p) => p !== pin); return leave(el, 0.3); };
    return pin;
  }
  clearPins() { return Promise.all(this.pins.slice().map((p) => p.close())); }

  // A one-line finding at the top, over a soft scrim that fades the scene behind the words.
  async verdict(k, t, d = '', color = 'var(--go)') { const hold = 0;
    const scrim = h('div', { class: 'scrim' });
    const el = h('div', { class: 'verdict' }, h('div', { class: 'k', style: `color:${color}` }, k), h('div', { class: 't' }, t), d ? h('div', { class: 'd' }, d) : null);
    this.o.append(scrim, el); enter(scrim, 0, 0); enter(el.querySelector('.k'), 0, 0); enter(el.querySelector('.t'), 0.15);
    el._scrim = scrim;
    if (hold) { await wait(hold); await leave(el); }
    return el;
  }

  // ------------------------------------------------------------ idle help: nothing until the student stalls
  idle(at, words, delay = 9000) {
    this.unidle();
    this.idleArgs = [at, words, delay];
    this.idleT = setTimeout(() => {
      const p = at.isVector3 ? this.stage.toScreen(at) : at;
      this.ringEl = h('div', { class: 'ring', style: `left:${p.x}px;top:${p.y}px` });
      this.nudgeEl = h('div', { class: 'nudge', style: `left:${p.x + 46}px;top:${p.y - 12}px` }, words);
      this.o.append(this.ringEl, this.nudgeEl); enter(this.ringEl, 0, 0); enter(this.nudgeEl, 0.2, 0);
    }, delay);
  }
  unidle() { clearTimeout(this.idleT); this.idleArgs = null; leave(this.ringEl, 0.2); leave(this.nudgeEl, 0.2); this.ringEl = this.nudgeEl = null; }
  poke() { if (this.idleArgs) { const a = this.idleArgs; this.unidle(); } }

  clear() { [...this.o.children].forEach((c) => { if (c !== this.spotEl) leave(c, 0.3); }); this.pins = []; this.unidle(); }
}
export { wait };
