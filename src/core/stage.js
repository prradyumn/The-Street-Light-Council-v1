// One renderer, one pass, one steady frame loop. No post effects: glow is drawn as sprites, so there is nothing
// between the scene and the screen that can smear, flash or stall.
import * as THREE from '../../lib/three/build/three.module.js';
import { RoomEnvironment } from '../../lib/three/addons/environments/RoomEnvironment.js';
import gsap from '../../lib/gsap/index.js';

export function detectTier() {
  const q = new URLSearchParams(location.search).get('tier'); if (q) return q;
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8, touch = matchMedia('(pointer: coarse)').matches, ios = /iPhone|iPad|Mac/.test(navigator.platform || '');
  return mem < 4 || cores < 4 || (touch && !ios && mem <= 6) ? 'low' : 'high';     // unknown (Safari) counts as capable; the loop below corrects it
}

export class Stage {
  constructor(host) {
    this.tier = detectTier(); this.high = this.tier === 'high'; this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' }));
    r.setClearColor(0x0a1020, 1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; host.appendChild(r.domElement);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.04, 320); this.target = new THREE.Vector3(); this.scene.add(this.camera);   // the envelope hangs in front of the camera
    this.hemi = new THREE.HemisphereLight(0x8fa4d0, 0x24160e, 1); this.key = new THREE.DirectionalLight(0xffffff, 0); this.key.position.set(-6, 4, 7); this.scene.add(this.hemi, this.key);
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.3; pm.dispose();
    this.scale = 1; this.cap = this.high ? 1.5 : 1; this.skip = 1; this.n = 0; this.dts = []; this.tried = 0; this.fps = 0; this.slow = this.fast = 0; this.calm = 120; this.queued = false; this.ready = false;
    // Render after every other listener has moved its things this frame (a microtask runs once the ticker is done),
    // so the camera and the person it follows are always from the same moment.
    const go = () => { this.queued = false; this.tick(); }; gsap.ticker.add(() => { if (!this.queued) { this.queued = true; Promise.resolve().then(go); } });
    addEventListener('resize', () => this.resize());
  }
  // The stage is a 1280x720 box; dpr is what the screen shows of it, then the adaptive scale.
  resize(fit = this.fit || 1) {
    this.fit = fit; const want = Math.min(Math.max(devicePixelRatio * fit, this.high ? 1 : 0.8), this.cap) * this.scale, r = this.renderer; r.setPixelRatio(Math.max(0.5, want)); r.setSize(1280, 720, false); this.camera.aspect = 16 / 9; this.camera.updateProjectionMatrix(); if (this.ready) this.draw();
  }
  invalidate() {}
  // While the front page hides the lane there is nothing to draw.
  cover(on) { this.covered = on; this.dts.length = 0; this.calm = 90; }
  // Build every shader without freezing the page, then send textures to the graphics chip a few at a time.
  async warm(step = () => {}) {
    const r = this.renderer; await r.compileAsync(this.scene, this.camera); step(0.5); const T = new Set(); const add = (v) => { if (v && v.isTexture && v.image) T.add(v); };
    this.scene.traverse((o) => [].concat(o.material || []).forEach((m) => { for (const k in m) add(m[k]); for (const s of [m.uniforms, m.userData.wear]) if (s) for (const k in s) add(s[k].value); }));
    const L = [...T]; for (const t of L) { r.initTexture(t); step(0.5 / L.length); await new Promise((q) => setTimeout(q, 0)); }
  }
  // Smoothness first: only when frames stay long for about two seconds does the resolution drop a step. It climbs back
  // when there is room, and if dropping never helps (a battery saver, say) it returns to full sharpness and stays there.
  adapt(dt) {
    if (document.hidden || dt > 150) { this.dts.length = 0; this.slow = this.fast = 0; this.calm = 90; return; } if (this.calm > 0) { this.calm--; return; }
    this.dts.push(dt); if (this.dts.length < 60) return; const m = this.dts.slice().sort((a, b) => a - b)[30]; this.dts.length = 0; this.fps = Math.round(1000 / m); if (this.locked) return;
    if (m > 21) { this.fast = 0; if (++this.slow < 2) return; this.slow = 0; if (!this.first) this.first = m;
      if (this.steps >= 3 && m > this.first * 0.92) { this.scale = 1; this.locked = true; if (m > 24) this.skip = 2; this.resize(); return; }
      if (this.scale > 0.6) { if (this.climbed) this.top = this.scale * 0.85; this.scale *= 0.85; this.steps = (this.steps || 0) + 1; this.calm = 30; this.resize(); } else { this.locked = true; if (m > 24) this.skip = 2; }
    } else { this.slow = 0; if (this.scale < (this.top || 1) - 0.01 && ++this.fast >= 5) { this.fast = 0; this.climbed = true; this.scale = Math.min(this.top || 1, this.scale / 0.85); this.calm = 30; this.resize(); } }
  }
  tick() { const now = performance.now(), dt = now - (this.last || now); this.last = now; if (!this.ready || this.covered) return; this.adapt(dt); if (this.n++ % this.skip) return; this.draw(); }
  draw() { this.camera.lookAt(this.target); this.renderer.render(this.scene, this.camera); }
  // A still of the current frame, for dissolves. Drawn and copied in the same task, so it is never blank.
  snap(ctx) { this.draw(); ctx.drawImage(this.renderer.domElement, 0, 0, ctx.canvas.width, ctx.canvas.height); }

  shot(s, dur = 1.6, ease = 'power2.inOut') {
    const c = this.camera; if (this.reduced) dur = Math.min(dur, 0.4); gsap.killTweensOf([c.position, this.target, c]); const tl = gsap.timeline();
    if (s.pos) tl.to(c.position, { x: s.pos[0], y: s.pos[1], z: s.pos[2], duration: dur, ease }, 0); if (s.look) tl.to(this.target, { x: s.look[0], y: s.look[1], z: s.look[2], duration: dur, ease }, 0);
    if (s.fov) tl.to(c, { fov: s.fov, duration: dur, ease, onUpdate: () => c.updateProjectionMatrix() }, 0); return tl;
  }
  cut(s) { const c = this.camera; gsap.killTweensOf([c.position, this.target, c]); if (s.pos) c.position.set(...s.pos); if (s.look) this.target.set(...s.look); if (s.fov) { c.fov = s.fov; c.updateProjectionMatrix(); } c.lookAt(this.target); c.updateMatrixWorld(); }
  toScreen(v) { const p = v.clone().project(this.camera); return { x: (p.x * 0.5 + 0.5) * 1280, y: (-p.y * 0.5 + 0.5) * 720 }; }
}
