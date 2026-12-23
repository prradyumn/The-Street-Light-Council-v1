// The whole interface: nothing persistent on screen. Every element arrives on its own, in focus order,
// and leaves before the next one needs the space.
import gsap from 'gsap';
import { LINES, ON_RADIO } from '../vo/lines.js';
import { Shell } from './shell.js';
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
const HAND = '<svg viewBox="0 0 48 48" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 28V12a3 3 0 0 1 6 0v11l10 2.4c3 .8 4.4 2.6 4 5.6l-1.4 8.500c-.4 2.400-2 3.500-4.300 3.500H22c-2 0-3.300-.8-4.400-2.300L10.500 31c-1.600-2.300 1-5 3.300-3.400z"/></svg>';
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

// The next thing to do glows: a slow gold pulse, on one control or evenly across a whole group, never on one answer.
export function beckon(els, on = true, delay = 0.6, step = 0) {
  [].concat(els).forEach((el, i) => { if (!el) return; if (on && !el.classList.contains('beckon')) { el.style.setProperty('--bd', `${delay + i * step}s`); el.classList.add('beckon'); } else if (!on) el.classList.remove('beckon'); });
}
// Is this a real answer? At least `n` different words, and not one key held down.
export function realWords(s, n = 3) { const w = (s.toLowerCase().match(/[\p{L}\p{M}\d:.]+/gu) || []).filter((x) => !/(.)\1{3,}/u.test(x) && (/\d/.test(x) || !/^[a-z]+$/.test(x) || /[aeiouy]/.test(x))); return new Set(w).size >= n && w.join('').length >= n * 3; }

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

  // The shell owns the sound key; the front page button switches sound on through here.
  sound() { this.shell = new Shell(this.app, this, this.audio); this.soundOn = () => { if (!this.audio.on) this.audio.toggle(); this.audio.bed(true); this.shell.sound(); }; }

  // ------------------------------------------------------------ cinema
  black(on, dur = 1.2) { return new Promise((r) => gsap.to(this.blackEl, { opacity: on ? 1 : 0, duration: dur, ease: 'power2.inOut', onComplete: r })); }
  // Cross-fade: hold a still of what is on screen, let the caller set up the next view, then melt into it.
  dissolve(dur = 0.7) {
    if (!this.sn) { this.sn = h('canvas', { id: 'snap', width: 1280, height: 720 }); this.app.querySelector('#gl').after(this.sn); this.sx = this.sn.getContext('2d', { alpha: false }); }
    gsap.killTweensOf(this.sn); this.stage.snap(this.sx); this.sn.style.opacity = 1; this.sn.style.display = 'block';
    return gsap.to(this.sn, { opacity: 0, duration: dur, delay: 0.06, ease: 'sine.inOut', onComplete: () => { this.sn.style.display = 'none'; } });
  }
  // Make the dissolve still once behind the front page, so the first scene change does not have to.
  warm() { this.dissolve(0.01); }
  bars(on, dur = 1.0) { this.app.classList.toggle('barred', on); return gsap.to([this.barT, this.barB], { height: on ? 74 : 0, duration: dur, ease: 'power3.inOut' }); }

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
  async say(who, line, { auto = true } = {}) {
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
    // the story moves by itself and ignores taps, so nobody cuts a voice short by accident. Space or Enter still skips.
    const spans = el.querySelectorAll('.line span');
    const per = voice ? Math.max(0.03, (voice.dur * 0.9) / spans.length) : 0.045;
    const typing = gsap.to(spans, { opacity: 1, duration: 0.25, stagger: per, ease: 'none' });
    this.voice = voice;
    const finish = (e) => { if (['Space', 'Enter'].includes(e.code)) typing.progress(1); }; addEventListener('keydown', finish);
    await typing;
    removeEventListener('keydown', finish);
    // The line moves on by itself when the voice ends, or after reading time until voices exist.
    const left = typeof auto === 'number' ? auto : voice ? Math.max(600, voice.dur * 100 + 650) : Math.max(1500, words.length * 230);
    await this.tap(0, el, left, true);
    if (voice) voice.stop();
    await leave(el, 0.35);
  }
  async lines(list) { for (const [who, line, o] of list) await this.say(who, line, o); }

  // Moves on by itself once there has been time to read `host`; a thin bar under it shows how long. Taps do nothing; Space or Enter is sooner.
  tap(min = 0, host = null, ms = 0, bare = false) {
    host = host || [...this.o.querySelectorAll('.verdict, .radio')].pop() || null; const words = host ? host.textContent.trim().split(/\s+/).length : 8;
    ms = ms || Math.max(min, Math.min(9000, 1500 + words * 290));
    return new Promise((res) => {
      const bar = !bare && host ? h('div', { class: 'autobar', style: `--d:${ms}ms` }, h('i')) : null; if (bar) host.append(bar);
      const born = performance.now();
      const done = (e) => {
        if (e && e.type === 'keydown' && !['Space', 'Enter'].includes(e.code)) return;
        if (e && performance.now() - born < 450) return;   // a fast double-tap must not skip the next thing unread
        clearTimeout(t); bar && bar.remove(); removeEventListener('keydown', done); if (e) this.audio.click(); res();
      };
      const t = setTimeout(() => this.shell.whenClear(done), ms); addEventListener('keydown', done);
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
    const s = this.spotEl.style, sp = this.sp, key = [sp.x, sp.y, sp.r, sp.f, sp.a * 100].map(Math.round).join(); if (key === this.spKey) return; this.spKey = key;   // each write repaints the whole layer
    s.setProperty('--x', `${sp.x}px`); s.setProperty('--y', `${sp.y}px`); s.setProperty('--r', `${sp.r}px`); s.setProperty('--f', `${sp.f}px`);
    s.opacity = sp.a;
  }
  track() {
    if (this.spTarget && this.sp.a > 0) { const p = this.stage.toScreen(this.spTarget); this.sp.x += (p.x - this.sp.x) * 0.25; this.sp.y += (p.y - this.sp.y) * 0.25; this.paintSpot(); }
    for (const pin of this.pins) {
      const p = this.stage.toScreen(pin.at());
      const k = `${Math.round(p.x)}px ${Math.max(76, Math.round(p.y))}px`; if (k !== pin.k) { pin.k = k; pin.el.style.translate = k; }
    }
  }

  // ------------------------------------------------------------ questions and choices
  ask(k, q, d = '') { this.unstep();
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
  async cards(items, goLabel = 'Lock it in', sub = 'Pick the one you believe', nudge = '') {
    const wrap = h('div', { class: 'cards' + (items.length > 3 ? ' four' : ''), role: 'radiogroup' });
    let pick = -1, locked = false;
    const go = h('button', { class: 'go hot', html: `${goLabel} ${ARROW}`, disabled: true });
    const hint = h('div', { class: 'gohint' }, sub);
    const choose = (i) => {
      if (locked || i < 0 || i >= els.length) return;
      pick = i; this.audio.click();
      els.forEach((e, j) => { e.classList.toggle('sel', j === i); e.classList.toggle('dim', j !== i); e.setAttribute('aria-checked', j === i ? 'true' : 'false'); });
      go.disabled = false; hint.textContent = ''; beckon(els, false); beckon(go, true, 0.2); this.idle(go, `Sure? Press “${goLabel}”. Or tap another one`, 7000);
      gsap.fromTo(els[i].querySelector('.ic'), { scale: 0.85 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    };
    const els = items.map((it, i) => h('button', { class: 'card qcard hot', role: 'radio', 'aria-checked': 'false', onclick: () => choose(i) },
      h('div', { class: 'top' }, h('div', { class: 'ic', html: it.icon || '' }), h('kbd', {}, String(i + 1)), h('div', { class: 'tick', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' })),
      h('div', { class: 't' }, it.t), it.d ? h('div', { class: 'd' }, it.d) : null));
    wrap.append(...els);
    const foot = h('div', { class: 'qfoot' }, go, hint);
    this.o.append(wrap, foot);
    els.forEach((e, i) => { enter(e, 0.35 + i * 0.32, 22); setTimeout(() => this.audio.tick && this.audio.tick(), 350 + i * 320); });
    enter(foot, 0.35 + els.length * 0.32, 8); beckon(els, true, 1.6 + els.length * 0.32); this.idle(wrap, nudge || `Tap one, then press “${goLabel}”`, 9000);
    const key = (e) => {
      if (/^Digit[1-9]$/.test(e.code)) choose(+e.code.slice(5) - 1);
      else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && pick >= 0 && !locked && document.activeElement?.tagName !== 'TEXTAREA') go.click();
    };
    addEventListener('keydown', key);
    await new Promise((r) => go.addEventListener('click', r, { once: true }));
    removeEventListener('keydown', key);
    locked = true; this.unidle(); els.forEach((e) => { e.disabled = true; }); go.disabled = true; beckon(go, false);
    this.audio.good();
    const chosen = els[pick];
    await Promise.all([...els.filter((e) => e !== chosen).map((e) => leave(e, 0.3)), leave(foot, 0.3)]);
    await new Promise((r) => gsap.to(chosen, { scale: 1.05, duration: 0.3, ease: 'power2.out', yoyo: true, repeat: 1, onComplete: r }));
    await leave(wrap, 0.4);
    return pick;
  }

  // Write in your own words. `lead` is the start of the sentence, already on the paper; `starters` are openings to choose from.
  // Neither counts as an answer: the button wakes only when the student has added real words of their own.
  async reason({ label = 'Write here', lead = '', starters = [], words = 3, go: goLabel = 'Write it down', nudge = 'Finish the sentence in your own words' }) {
    const ta = h('textarea', { 'aria-label': `${label}. ${lead}`, placeholder: lead ? '…' : 'Write here…', maxlength: 150, class: 'hot' }), count = h('span', { class: 'cnt' }), field = h('div', { class: 'field paper' }, lead ? h('div', { class: 'lead' }, lead) : null, ta, count);
    const chips = starters.length ? h('div', { class: 'chips' }, h('span', { class: 'lbl' }, 'Start with'), ...starters.map((s) => h('button', { class: 'chip hot', onclick: () => { ta.value = s + ' '; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); check(); } }, s + '…'))) : null;
    const el = h('div', { class: 'reason' }, field, chips), go = h('button', { class: 'go hot', html: `${goLabel} ${ARROW}`, disabled: true });
    const own = () => { const v = ta.value.trim(), s = starters.filter((x) => v.startsWith(x)).sort((a, b) => b.length - a.length)[0]; return s ? v.slice(s.length) : v; };
    const check = () => { const ok = realWords(own(), words); go.disabled = !ok; count.textContent = ok ? '✓' : ta.value.trim() ? 'Add a few words of your own' : ''; count.classList.toggle('ok', ok); beckon(go, ok, 0.2); beckon(field, !ta.value.trim()); if (ta.value.trim()) this.idle(ok ? go : field, ok ? `When it says what you mean, press “${goLabel}”` : 'Keep going. Add a few words of your own', 8000); };
    ta.addEventListener('input', check); this.o.append(el, go); enter(field, 0.3); if (chips) enter(chips, 0.6); enter(go, 0.8, 10); check(); this.idle(field, nudge, 8000);
    await new Promise((r) => go.addEventListener('click', r, { once: true })); this.unidle(); this.audio.good(); ta.blur(); await Promise.all([leave(el), leave(go)]); return `${lead} ${ta.value.trim()}`.trim();
  }

  // Work out a number. The equation has one blank; the hints get closer with each miss, and the third shows the working.
  async number({ eq, unit = '', answer, hints = [] }) {
    const box = h('b', { class: 'blank' }, '?'), line = h('div', { class: 'calc' }, h('span', { html: eq }), ' = ', box, ' ' + unit), help = h('div', { class: 'calchelp' }), pad = h('div', { class: 'pad' }); let v = '', miss = 0;
    const show = () => { box.textContent = v || '?'; ok.disabled = !v; beckon(ok, !!v, 0.3); };
    const press = (k) => { if (pad.dataset.l) return; this.audio.click(); v = k === '⌫' ? v.slice(0, -1) : v.length < 5 && !(k === '.' && v.includes('.')) ? v + k : v; box.classList.remove('bad'); show(); this.idle(v ? ok : pad, v ? 'Is that the whole number? Press “Check”' : 'Multiply across, then type it here', 7000); };
    const keys = [...'1234567890.⌫'].map((k) => h('button', { class: 'seg hot', 'aria-label': k === '⌫' ? 'Delete' : k, onclick: () => press(k) }, k)), ok = h('button', { class: 'act hot', disabled: true }, 'Check'); pad.append(...keys, ok);
    this.o.append(line, help, pad); enter(line, 0.2, 10); enter(pad, 0.5, 14); beckon(box); this.idle(pad, 'Multiply across, then type it here', 9000);
    const key = (e) => { if (/^[0-9.]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter' && v) ok.click(); }; addEventListener('keydown', key);
    await new Promise((res) => { ok.onclick = () => { if (pad.dataset.l) return; if (Math.abs(parseFloat(v) - answer) < 0.051) { pad.dataset.l = 1; box.classList.add('ok'); this.audio.good(); res(); return; }
      this.audio.soft(); box.classList.add('bad'); help.innerHTML = hints[Math.min(miss, hints.length - 1)] || ''; enter(help, 0, 4); v = ''; ok.disabled = true; beckon(ok, false); this.idle(pad, 'Read the line under the sum, then try again', 7000); if (++miss >= 3) { pad.dataset.l = 1; setTimeout(() => { box.textContent = String(answer); box.classList.remove('bad'); box.classList.add('ok'); res(); }, 1600); } }; });
    removeEventListener('keydown', key); beckon(box, false); this.unidle(); leave(pad, 0.3); await wait(1300); await Promise.all([leave(line), leave(help)]); return miss;
  }

  async go(label = 'Continue', where = '') {
    const b = h('button', { class: 'go hot', html: `${label} ${ARROW}` });
    if (where) b.style.cssText = where;
    this.o.append(b); enter(b, 0, 10); beckon(b); this.idle(b, 'Press to carry on', 12000);
    await new Promise((r) => b.addEventListener('click', r, { once: true }));
    this.audio.click();
    leave(b, 0.25);
  }

  // ------------------------------------------------------------ the bench dock: one segmented control and one action
  dock(label, options, { value = 0, action = null, onChange = () => {}, pickFirst = false } = {}) {
    const segs = options.map((o, i) => h('button', { class: 'seg hot' + (i === value && !pickFirst ? ' on' : ''), onclick: () => { segs.forEach((s, j) => s.classList.toggle('on', j === i)); this.audio.click(); this.poke(); if (act) act.disabled = false; onChange(i); if (act) { beckon(act, !act.disabled, 0.3); beckon(segs, act.disabled); this.idle(act.disabled ? el : act, act.disabled ? 'That is what is fitted now. Pick a different one' : `Now press “${action}”`, 7000); } } }, o));
    const act = action ? h('button', { class: 'act hot', disabled: pickFirst || null }, action) : null;
    const el = h('div', { class: 'dock' }, h('span', { class: 'lab' }, label), ...segs, act);
    this.o.append(el); enter(el, 0, 18); beckon(segs, true, 1.4);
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
  async verdict(k, t, d = '', color = 'var(--go)') { this.unstep(); const hold = 0;
    const scrim = h('div', { class: 'scrim' });
    const el = h('div', { class: 'verdict' }, h('div', { class: 'k', style: `color:${color}` }, k), h('div', { class: 't' }, t), d ? h('div', { class: 'd' }, d) : null);
    this.o.append(scrim, el); enter(scrim, 0, 0); enter(el.querySelector('.k'), 0, 0); enter(el.querySelector('.t'), 0.15);
    el._scrim = scrim;
    if (hold) { await wait(hold); await leave(el); }
    return el;
  }

  // ------------------------------------------------------------ idle help: nothing until the student stalls
  // `at`: an element, a 3D point or a stage point. The words come only after a real pause, go at the first touch, and
  // come back if the student stalls again. They say how to play, never which answer to give.
  // `at` can also be a list of elements. `more` is a second hint, for a student who is still stuck after the first.
  idle(at, words, delay = 8000, more = '') {
    this.unidle(); if (!words) return; const el = at.nodeType ? at : Array.isArray(at) ? at[0] : null, dead = () => el && !el.isConnected; delay = Math.max(4000, delay * 0.6);
    // The words go in the template's hint card, and a hand shows where to tap. The bulb opens the words early.
    const show = () => { if (dead()) return this.unidle(); if (this.shell.open) { this.idleT = setTimeout(show, 1500); return; } if (!el) { const p = at.isVector3 ? this.stage.toScreen(at) : at; this.ringEl = h('div', { class: 'ring', style: `left:${p.x}px;top:${p.y}px` }); this.o.append(this.ringEl); enter(this.ringEl, 0, 0); } this.shell.openHint(); this.point(at); if (more) this.idleT = setTimeout(() => { if (dead()) return this.unidle(); this.shell.setHint(more); this.shell.openHint(); }, 9000); };
    const arm = (e) => { if (e && e.target.closest && e.target.closest('#hud, .modal')) return; clearTimeout(this.idleT); this.unpoint(); leave(this.ringEl, 0.2); this.ringEl = null; this.shell.closeHint(); if (e && dead()) return this.unidle(); this.idleT = setTimeout(show, delay); };
    this.shell.setHint(words); addEventListener('pointerdown', arm); addEventListener('keydown', arm); this.idleOff = () => { removeEventListener('pointerdown', arm); removeEventListener('keydown', arm); }; arm();
  }
  unidle() { clearTimeout(this.idleT); this.unpoint(); if (this.idleOff) { this.idleOff(); this.idleOff = null; } leave(this.ringEl, 0.2); this.ringEl = null; this.shell.setHint(''); }

  // A hand that taps the next control. Over a set of answers it visits every one in turn, so it never picks for the student.
  point(at) {
    this.unpoint(); const hand = (this.hand = h('div', { class: 'hand', 'aria-hidden': 'true', html: HAND })); this.o.append(hand); let i = 0, first = true;
    const free = (e) => e.isConnected && !e.disabled && e.offsetWidth, spots = () => { if (!at.nodeType && !Array.isArray(at)) return [at.isVector3 ? this.stage.toScreen(at) : at]; let E = Array.isArray(at) ? at.filter(free) : at.matches('button') ? [at] : [...at.querySelectorAll('button')].filter(free); if (!E.length || E.length > 5) E = [Array.isArray(at) ? at[0] : at]; const a = this.app.getBoundingClientRect(), s = a.width / 1280; return E.map((e) => { const r = e.getBoundingClientRect(); return { x: (r.left - a.left + r.width * 0.84) / s, y: (r.top - a.top + r.height * 0.66) / s }; }); };
    const hop = () => { if (this.hand !== hand) return; const P = spots(), p = P[i++ % P.length]; gsap.to(hand, { x: p.x, y: p.y, duration: first ? 0 : 0.55, ease: 'power2.inOut', onComplete: () => gsap.fromTo(hand.firstChild, { scale: 1 }, { scale: 0.8, duration: 0.2, yoyo: true, repeat: 1, ease: 'power2.inOut' }) }); if (first) gsap.fromTo(hand, { opacity: 0 }, { opacity: 1, duration: 0.3 }); first = false; this.handT = setTimeout(hop, 1350); };
    this.handT = setTimeout(hop, 350);   // after an open hint has slid the answers aside
  }
  unpoint() { clearTimeout(this.handT); if (this.hand) { gsap.killTweensOf(this.hand); this.hand.remove(); this.hand = null; } }

  // Says what this part of the game is about, once, as the rail moves on. It leaves by itself, or as soon as a question needs the space.
  step(n, words) { this.unstep(); this.shell.setProgress(n); this.shell.task = words; if (!words) return; const el = (this.stepEl = h('div', { class: 'quote step', role: 'status' }, h('b', {}, `Step ${n} of 10`), words)); this.app.append(el); enter(el, 0.7, -10); this.stepT = setTimeout(() => this.unstep(), 4800); }
  unstep() { clearTimeout(this.stepT); leave(this.stepEl, 0.3); this.stepEl = null; }
  poke() {}

  clear() { [...this.o.children].forEach((c) => { if (c !== this.spotEl) leave(c, 0.3); }); this.pins = []; this.unidle(); }
}
export { wait };
