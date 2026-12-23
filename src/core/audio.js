import { bytes } from './bytes.js';
// Every sound is synthesised live with Web Audio: zero bytes of audio files.
// Sound stays off until the student taps "Sound on" (brief); captions carry every cue.
export class Audio {
  constructor() { this.on = false; this.ctx = null; }
  ensure() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended' && !this.held) this.ctx.resume();
    return this.ctx;
  }
  toggle() { this.on = !this.on; if (this.on) { this.ensure(); this.chime(0.25); } else { this.bed(false); this.hum(0); if (this.curVoice) this.curVoice.stop(); } return this.on; }
  env(node, t, a, peak, d) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    node.connect(g); g.connect(this.master);
    return g;
  }
  tone(freq, type, a, peak, d, when = 0) {
    if (!this.on) return;
    const c = this.ensure(), t = c.currentTime + when;
    const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
    this.env(o, t, a, peak, d); o.start(t); o.stop(t + a + d + 0.05);
    return o;
  }
  noise(dur, filterType, f0, f1, peak = 0.3, when = 0) {
    if (!this.on) return;
    const c = this.ensure(), t = c.currentTime + when;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = filterType; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); this.env(f, t, 0.02, peak, dur); s.start(t); s.stop(t + dur + 0.1);
  }
  click() { this.tone(1400, 'sine', 0.003, 0.12, 0.06); }
  whoosh() { this.noise(0.5, 'bandpass', 300, 3000, 0.25); }
  drum() { if (!this.on) return; const o = this.tone(70, 'sine', 0.005, 0.7, 0.5); o && o.frequency.exponentialRampToValueAtTime(38, this.ctx.currentTime + 0.4); }
  chime(vol = 0.35) { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 'sine', 0.01, vol, 0.9, i * 0.09)); }
  good() { [660, 990].forEach((f, i) => this.tone(f, 'triangle', 0.01, 0.25, 0.35, i * 0.08)); }
  soft() { this.tone(220, 'triangle', 0.01, 0.22, 0.35); }
  buzz() { if (!this.on) return; const o = this.tone(92, 'square', 0.02, 0.12, 0.7); }
  snap() { this.noise(0.25, 'highpass', 2000, 600, 0.5); this.tone(120, 'sawtooth', 0.005, 0.3, 0.3); }
  groan() { if (!this.on) return; const o = this.tone(150, 'sawtooth', 0.05, 0.16, 1.0); o && o.frequency.exponentialRampToValueAtTime(70, this.ctx.currentTime + 0.9); this.noise(0.5, 'highpass', 3000, 5000, 0.12, 0.05); }
  stomp() { if (!this.on) return; const o = this.tone(58, 'sine', 0.004, 0.9, 0.9); o && o.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.7); this.noise(0.7, 'lowpass', 420, 60, 0.45); }
  splat() { this.noise(0.35, 'lowpass', 1400, 200, 0.55); this.tone(90, 'sine', 0.005, 0.5, 0.25); this.noise(0.6, 'bandpass', 2500, 900, 0.18, 0.08); }
  thud() { if (!this.on) return; const o = this.tone(140, 'sine', 0.005, 0.5, 0.22); o && o.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.2); }
  splash() { this.noise(1.2, 'lowpass', 3000, 300, 0.35); }
  crowd() { for (let i = 0; i < 4; i++) this.noise(1.6, 'bandpass', 600 + i * 300, 900 + i * 200, 0.12, i * 0.25); }
  // Servo whirr: a short filtered sawtooth whose pitch follows joint speed.
  whirr(speed = 1) {
    if (!this.on) return;
    const now = performance.now();
    if (now - (this._lastWhirr || 0) < 90) return;
    this._lastWhirr = now;
    const c = this.ensure(), t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 180 + Math.min(speed, 4) * 90;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    o.connect(f); this.env(f, t, 0.01, 0.07, 0.12); o.start(t); o.stop(t + 0.18);
  }
  // The night: air, crickets, and a very quiet tanpura (Pa Sa Sa Sa) so silence never feels like a fault.
  bed(on = true) {
    if (!this.on && on) return;
    if (on && !this._bed) {
      const c = this.ensure(), g = c.createGain(); g.gain.value = 0.16; g.connect(this.master);
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const ag = c.createGain(); ag.gain.value = 0.35; s.connect(f); f.connect(ag); ag.connect(g); s.start();
      const cr = (this.crick = c.createGain()); cr.gain.value = 0.0; cr.connect(g);
      const os = [[4300, 17, 0.9], [4720, 21, 0.6]].map(([hz, tr, v]) => { const o = c.createOscillator(); o.frequency.value = hz; const am = c.createGain(); am.gain.value = 0; const l = c.createOscillator(); l.type = 'square'; l.frequency.value = tr; const lg = c.createGain(); lg.gain.value = 0.05 * v; const l2 = c.createOscillator(); l2.frequency.value = 0.55 * v; const l2g = c.createGain(); l2g.gain.value = 0.05 * v; l.connect(lg); lg.connect(am.gain); l2.connect(l2g); l2g.connect(am.gain); o.connect(am); am.connect(cr); o.start(); l.start(); l2.start(); return [o, l, l2]; });
      let k = 0; const N = [98, 130.8, 130.8, 65.4]; const pl = () => { if (!this._bed) return; const t = c.currentTime, f0 = N[k++ % 4]; for (let h = 1; h < 9; h++) { const o = c.createOscillator(); o.frequency.value = f0 * h * (1 + 0.0004 * h); const e = c.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.16 / h ** 0.8, t + 0.03 + h * 0.035); e.gain.exponentialRampToValueAtTime(0.0008, t + 4.2 - h * 0.2); o.connect(e); e.connect(g); o.start(t); o.stop(t + 4.4); } };
      this._bed = { s, g, os, iv: setInterval(pl, 1500) }; pl();
    } else if (!on && this._bed) { clearInterval(this._bed.iv); this._bed.s.stop(); this._bed.os.flat().forEach((o) => o.stop()); this._bed = null; }
  }
  night(k) { if (this.crick) this.crick.gain.setTargetAtTime(k, this.ctx.currentTime, 0.6); }
  step(stick) { this.noise(0.09, 'lowpass', 900, 250, 0.16); if (stick) { this.tone(420, 'triangle', 0.002, 0.16, 0.06, 0.05); this.noise(0.05, 'bandpass', 1500, 900, 0.18, 0.05); } }
  crack() { this.noise(0.05, 'highpass', 1800, 4200, 0.42); this.noise(0.07, 'bandpass', 900, 500, 0.3, 0.035); this.tone(310, 'triangle', 0.001, 0.2, 0.05); }
  paper() { this.noise(0.16, 'highpass', 2600, 5200, 0.1); }
  relay(on) { this.tone(on ? 1900 : 900, 'square', 0.001, 0.09, 0.02); this.noise(0.05, 'highpass', 3000, 2000, 0.12); }
  stampS() { this.tone(110, 'sine', 0.003, 0.5, 0.16); this.noise(0.09, 'lowpass', 1200, 200, 0.4); }
  bell() { [0, 0.55, 1.1].forEach((w) => [[830, 0.3], [1660, 0.16], [2260, 0.14], [3480, 0.07]].forEach(([f, v], i) => this.tone(f, 'sine', 0.002, v, 1.5 - i * 0.25, w))); }
  // The magnet's hum: pitch and loudness follow the current (0..1). Stays on until hum(0).
  hum(level = 0.5) {
    if (!this.on && !this._hum) return;
    if (!this.on) level = 0;
    const c = this.ensure();
    if (!this._hum) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 100;
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = 50;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
      const g = c.createGain(); g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(this.master); o.start(); o2.start();
      this._hum = { o, o2, f, g };
    }
    const t = c.currentTime, k = Math.max(0, Math.min(1, level));
    this._hum.g.gain.setTargetAtTime(k * 0.14, t, 0.08);
    this._hum.f.frequency.setTargetAtTime(300 + k * 900, t, 0.08);
    this._hum.o.frequency.setTargetAtTime(96 + k * 12, t, 0.1);
  }
  // A voice line (ElevenLabs mp3). On the radio it goes through a band-limited, slightly driven chain with a
  // little static; in person it plays clean. The mill bed and hum duck underneath. Returns { dur, stop }.
  // Say the last line again. hold() and resume() stop and restart every sound while a pop-up is open.
  replay() { if (this.lastVoice) return this.voice(...this.lastVoice); }
  hold() { this.held = true; if (this.ctx) this.ctx.suspend(); }
  resume() { this.held = false; if (this.ctx) this.ctx.resume(); }
  async voice(url, radio = false) {
    if (url) this.lastVoice = [url, radio];
    if (!this.on || !url) return null;
    const c = this.ensure();
    this.vbuf = this.vbuf || {};
    if (!this.vbuf[url]) {
      try { const ab = await bytes(url); this.vbuf[url] = await c.decodeAudioData(ab); } catch (e) { return null; }
    }
    if (this.curVoice) this.curVoice.stop();
    const src = c.createBufferSource(); src.buffer = this.vbuf[url];
    const out = c.createGain(); out.gain.value = radio ? 1.5 : 1.25;
    let head = src;
    if (radio) {
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3300;
      const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1700; pk.gain.value = 5; pk.Q.value = 0.9;
      const sh = c.createWaveShaper(); const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
      sh.curve = curve;
      src.connect(hp); hp.connect(pk); pk.connect(sh); sh.connect(lp); head = lp;
      // static under the line
      const n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
      const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2600; nf.Q.value = 0.7;
      const ng = c.createGain(); ng.gain.value = 0.018;
      n.connect(nf); nf.connect(ng); ng.connect(this.master); n.start();
      src.onended = () => { try { n.stop(); } catch (e) {} };
    }
    head.connect(out); out.connect(this.master);
    // duck the bed and hum
    if (this._bed) this._bed.g.gain.setTargetAtTime(0.05, c.currentTime, 0.15);
    src.start();
    const dur = src.buffer.duration;
    const restore = () => { if (this._bed) this._bed.g.gain.setTargetAtTime(0.16, c.currentTime, 0.4); };
    const v = { dur, stop: () => { try { out.gain.setTargetAtTime(0, c.currentTime, 0.06); src.stop(c.currentTime + 0.25); } catch (e) {} restore(); } };
    src.addEventListener('ended', restore);
    this.curVoice = v;
    return v;
  }

  radio() { this.noise(0.18, 'bandpass', 2400, 1600, 0.12); this.tone(1750, 'square', 0.002, 0.04, 0.05, 0.02); }
  tick() { this.tone(2200, 'sine', 0.002, 0.06, 0.04); }
  // Scrap hitting the floor: a crash of filtered noise and inharmonic metal partials.
  clang(k = 1) {
    if (!this.on) return;
    this.noise(1.1, 'lowpass', 5000, 300, 0.5 * k);
    [187, 431, 977, 1613].forEach((f, i) => this.tone(f * (0.95 + Math.random() * 0.1), 'triangle', 0.003, 0.18 * k, 0.8 + i * 0.3, Math.random() * 0.06));
    const o = this.tone(55, 'sine', 0.004, 0.8 * k, 0.6); o && o.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.5);
  }
  clunk() { this.tone(240, 'square', 0.002, 0.18, 0.08); this.noise(0.12, 'bandpass', 1800, 900, 0.3); }
  spark() { for (let i = 0; i < 6; i++) this.noise(0.05 + Math.random() * 0.06, 'highpass', 3000 + Math.random() * 4000, 2000, 0.35, i * 0.035 + Math.random() * 0.02); this.tone(70, 'sine', 0.002, 0.4, 0.25); }
}

