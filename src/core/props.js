// Everything that moves or that the camera gets close to: the solar light, the kit bench, and the people
// who use the lane (always seen from behind). Modelled in Blender, lit live by the lamp, sky and low sun.
import * as THREE from '../../lib/three/build/three.module.js';
import gsap from '../../lib/gsap/index.js';
import { bytes } from './bytes.js';
import { GLTFLoader } from '../../lib/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../lib/three/addons/libs/meshopt_decoder.module.js';
import { dress, wearLow } from './wear.js';
import { LAMP } from './world.js';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const TABLE = new THREE.Vector3(0.3, 0, -7.4); export const TOP = 0.76;

// Woven cloth: a weave, a border near the hem, darker folds, and a gentle sway that grows toward the hem.
function cloth(col, { border = null, y0 = 0, y1 = 100, check = 0, sway = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const u = { uT: { value: 0 }, uB: { value: new THREE.Color(border || col) }, uY: { value: new THREE.Vector2(y0, y1) }, uCk: { value: check }, uSw: { value: sway }, uHasB: { value: border ? 1 : 0 } }; m.userData.u = u;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec4 vMk; varying vec3 vO; uniform float uT, uSw; uniform vec2 uY;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vMk = color; vec3 oP = (modelMatrix * vec4(position, 1.0)).xyz - (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vO = oP * 100.0;`)
      .replace('#include <project_vertex>', `vec4 mvPosition = modelMatrix * vec4(transformed, 1.0); float hm = 1.0 - clamp((vO.y - uY.x) / (uY.y - uY.x), 0.0, 1.0); hm *= hm; mvPosition.xyz += vec3(sin(uT * 3.1 + vO.y * 0.05) * 0.018, 0.0, sin(uT * 6.2 + vO.x * 0.09) * 0.014) * hm * uSw; mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vMk; varying vec3 vO; uniform vec3 uB; uniform vec2 uY; uniform float uCk, uHasB;')
      .replace('#include <color_fragment>', `float an = atan(vO.z, vO.x); float wv = 0.93 + 0.07 * sin(vO.y * 14.0) * sin(an * 260.0); float hh = (vO.y - uY.x);
        diffuseColor.rgb *= wv * mix(0.35, 1.0, vMk.r * vMk.r);
        if (uCk > 0.5) diffuseColor.rgb *= 1.0 - 0.22 * step(0.78, fract(vO.y * 0.085)) - 0.22 * step(0.8, fract(an * 4.5));
        if (uHasB > 0.5) { float b = step(2.0, hh) * step(hh, 9.0) + step(11.0, hh) * step(hh, 12.2); float mo = step(13.5, hh) * step(hh, 40.0) * step(0.86, sin(an * 26.0) * sin(vO.y * 0.55)); diffuseColor.rgb = mix(diffuseColor.rgb, uB * wv * mix(0.4, 1.0, vMk.r), clamp(b + mo * 0.8, 0.0, 1.0)); }`); };
  m.customProgramCacheKey = () => 'cloth'; return m;
}

export class Props {
  constructor(stage, world) { this.stage = stage; this.world = world; wearLow.on = !stage.high; }
  async load(url) {
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await bytes(url), ''); this.src = {};
    const root = g.scene; root.updateMatrixWorld(true);
    root.children.slice().forEach((n) => { this.src[n.name] = n; });
    const CL = { shawl: cloth('#7a2b33', { border: '#c9983e', y0: 58, y1: 125 }), saree: cloth('#cfc8b8', { border: '#7a2b33', y0: 4, y1: 78, sway: 1.4 }), sweater: cloth('#27456f', { check: 1, sway: 0 }), sweater2: cloth('#7a2436', { check: 1, sway: 0 }), trouser: cloth('#4a4d55', { sway: 0 }), cap: cloth('#c4472f', { check: 0, sway: 0 }), cap2: cloth('#d8a233', { sway: 0 }), bag: cloth('#2f7d74', { sway: 0 }), bag2: cloth('#b8542e', { sway: 0 }) }; this.cl = CL;
    root.traverse((o) => { if (o.isMesh) o.userData.mn = o.material.name; }); const swap = []; root.traverse((o) => { if (o.isMesh && CL[o.material.name]) { swap.push([o, CL[o.material.name]]); } });
    const glass = []; root.traverse((o) => { if (o.isMesh && o.material.name === 'ledglass') glass.push(o); }); dress(root); swap.forEach(([o, m]) => { o.material = m; });
    this.glass = new THREE.MeshStandardMaterial({ color: 0xf3f6ff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, envMapIntensity: 2.5, depthWrite: false }); glass.forEach((o) => { o.material = this.glass; });
    this.pole(); this.kit(); this.people(); this.papers();
    gsap.ticker.add((t) => { for (const k in CL) CL[k].userData.u.uT.value = t; });
  }
  part(n, parent, scale, pos = [0, 0, 0]) { const g = new THREE.Group(); g.add(this.src[n].clone()); g.scale.setScalar(scale); g.position.set(...pos); parent.add(g); return g; }

  // ---------------------------------------------------------------- the solar street light
  pole() {
    const P = (this.poleG = new THREE.Group()); P.position.set(LAMP.x + 1.1, 0, LAMP.z); this.stage.scene.add(P); const k = LAMP.y / 5.22;
    const b = this.part('pole', P, 0.01); b.scale.y = 0.01 * k; const pn = this.part('panel', P, 0.01, [0, -5.22 + LAMP.y, 0]);
    const cells = cv(1024, 672, (c, w, h) => { c.fillStyle = '#e4e6e6'; c.fillRect(0, 0, w, h); const nx = 9, ny = 6, cw = (w - 30) / nx, ch = (h - 30) / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = 15 + i * cw + 3, y = 15 + j * ch + 3, a = cw - 6, d = ch - 6, q = 13; const g = c.createLinearGradient(x, y, x + a, y + d); const t = 0.9 + Math.random() * 0.2; g.addColorStop(0, `rgb(${12 * t},${22 * t},${52 * t})`); g.addColorStop(0.5, `rgb(${17 * t},${32 * t},${72 * t})`); g.addColorStop(1, `rgb(${10 * t},${18 * t},${44 * t})`); c.fillStyle = g; c.beginPath(); c.moveTo(x + q, y); c.lineTo(x + a - q, y); c.lineTo(x + a, y + q); c.lineTo(x + a, y + d - q); c.lineTo(x + a - q, y + d); c.lineTo(x + q, y + d); c.lineTo(x, y + d - q); c.lineTo(x, y + q); c.fill();
        c.strokeStyle = 'rgba(190,200,215,.32)'; c.lineWidth = 0.8; for (let s = 1; s < 18; s++) { c.beginPath(); c.moveTo(x, y + d * s / 18); c.lineTo(x + a, y + d * s / 18); c.stroke(); } c.strokeStyle = 'rgba(215,220,228,.85)'; c.lineWidth = 2.4; for (const s of [0.2, 0.5, 0.8]) { c.beginPath(); c.moveTo(x + a * s, y); c.lineTo(x + a * s, y + d); c.stroke(); } }
      const dg = c.createLinearGradient(0, h * 0.8, 0, h); dg.addColorStop(0, 'rgba(150,130,100,0)'); dg.addColorStop(1, 'rgba(150,130,100,.35)'); c.fillStyle = dg; c.fillRect(0, 0, w, h); });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.64), this.stage.high ? new THREE.MeshPhysicalMaterial({ map: cells, roughness: 0.25, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6 }) : new THREE.MeshStandardMaterial({ map: cells, roughness: 0.16, metalness: 0.35, envMapIntensity: 1.8 }));
    face.rotation.x = -Math.PI / 2 + 0.419; face.position.set(0, 5.577 - 5.22 + LAMP.y, 0.005); P.add(face); this.panelFace = face;
    const L = (this.lampG = new THREE.Group()); L.position.set(LAMP.x, LAMP.y, LAMP.z); this.stage.scene.add(L); this.part('lamp', L, 0.01);
    this.lh = this.part('lamp_hood', L, 0.01); this.lf = this.part('lamp_foil', L, 0.01); this.lampLeds = [];
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.028, 24), new THREE.MeshBasicMaterial({ color: 0x777770 })); m.rotation.x = Math.PI / 2; m.position.set(-0.13 + i * 0.08, -0.009, 0); L.add(m); this.lampLeds.push(m); }
    // battery-box charge light
    this.boxLed = new THREE.Mesh(new THREE.CircleGeometry(0.011, 16), new THREE.MeshBasicMaterial({ color: 0x4dff88 })); this.boxLed.position.set(-0.07, 2.92 * k, 0.247); P.add(this.boxLed);
    this.world.onLamp = (b1, s) => this.lampState(b1, s); this.lampState(this.world.bright, this.world.set);
  }
  lampState(b, s) {
    this.lampLeds.forEach((m, i) => m.material.color.set(i < s.leds ? '#fff4dc' : '#55534d').multiplyScalar(i < s.leds ? 0.35 + 5 * b : 0.6)); this.lh.visible = s.hood > 0; this.lf.visible = s.hood === 2; if (this.kitLeds) this.kitGlow(b, s);
  }

  // ---------------------------------------------------------------- the kit bench under the pole
  kit() {
    const T = (this.bench = new THREE.Group()); T.position.copy(TABLE); this.stage.scene.add(T); this.part('table', T, 0.01);
    const K = (this.K = new THREE.Group()); K.position.set(0.02, TOP, 0.02); T.add(K); const S = 0.001;
    ['k_board', 'k_parts', 'k_ldr', 'k_collar', 'k_batt'].forEach((n) => this.part(n, K, S));
    const top = cv(1650, 550, (c, w, h) => { c.fillStyle = '#e9e5d9'; c.fillRect(0, 0, w, h); c.fillStyle = '#d2ccbc'; c.fillRect(0, h / 2 - 15, w, 30); c.strokeStyle = '#c4452f'; c.lineWidth = 5; [38, h - 112].forEach((y) => { c.beginPath(); c.moveTo(60, y); c.lineTo(w - 60, y); c.stroke(); }); c.strokeStyle = '#2b57a8'; [112, h - 38].forEach((y) => { c.beginPath(); c.moveTo(60, y); c.lineTo(w - 60, y); c.stroke(); });
      const hole = (x, y) => { c.fillStyle = '#c9c2b0'; c.fillRect(x - 8, y - 8, 16, 16); c.fillStyle = '#1f1d1a'; c.fillRect(x - 5.5, y - 5.5, 11, 11); }; for (let i = 0; i < 60; i++) { const x = 78 + i * 25.4; if (i % 6 !== 5) [62, 88, h - 88, h - 62].forEach((y) => hole(x, y)); for (let j = 0; j < 5; j++) { hole(x, 146 + j * 22); hole(x, h - 146 - j * 22); } }
      c.fillStyle = '#8a8474'; c.font = '600 17px sans-serif'; for (let i = 0; i < 60; i += 5) { c.fillText(String(i + 1), 72 + i * 25.4, 133); c.fillText(String(i + 1), 72 + i * 25.4, h - 122); } });
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.163, 0.053), new THREE.MeshStandardMaterial({ map: top, roughness: 0.6 })); tp.rotation.x = -Math.PI / 2; tp.position.y = 0.00905; K.add(tp);
    const sq = cv(256, 256, (c) => { c.fillStyle = '#e8d6ae'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#a5502c'; c.lineWidth = 13; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 7; i++) { const y = 52 + i * 25; c.lineTo(i % 2 ? 58 : 198, y); c.lineTo(i % 2 ? 58 : 198, y + 25); } c.stroke(); });
    const lf = new THREE.Mesh(new THREE.CircleGeometry(0.0042, 32), new THREE.MeshStandardMaterial({ map: sq, roughness: 0.2 })); lf.rotation.x = -Math.PI / 2; lf.position.set(-0.0585, 0.02015, -0.004); K.add(lf);
    this.LDR = new THREE.Vector3(-0.0585, 0.024, -0.004); this.kitLeds = [32, 46, 60].map((x) => { const g = new THREE.Group(); g.position.set(x * S, 0, -0.004); K.add(g); this.part('k_led', g, S, [0, 0.0205, 0]); const legs = new THREE.Group(); [-1.27, 1.27].forEach((d) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0003, 0.0003, 0.014, 6), new THREE.MeshStandardMaterial({ color: 0xb9bec2, metalness: 0.9, roughness: 0.3 })); l.position.set(d * S, 0.014, 0); legs.add(l); }); g.add(legs);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.0013, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); core.position.y = 0.0228; g.add(core); const hal = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.world.dot, color: 0xfff0d6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); hal.position.y = 0.024; hal.material.color.multiplyScalar(2.4); hal.scale.setScalar(0.062); g.add(hal); return { g, core, hal, on: true }; });
    this.kl = new THREE.PointLight(0xfff0d6, 0, 0.6, 1.6); this.kl.position.set(TABLE.x + 0.02 + 0.046, TOP + 0.045, TABLE.z + 0.02 + 0.004); this.stage.scene.add(this.kl);
    this.kh = new THREE.Group(); this.kh.position.set(0.046, 0.009, -0.004); K.add(this.kh); this.part('k_hood', this.kh, S); this.kfoil = this.part('k_foil', this.kh, S);
    // tracing paper: test sheets drop on; shades stay on. Drawn in one pass: two would re-check the shader on every frame
    const pm = (this.paperM = new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false })); this.sheets = []; this.mkSheet = () => { const g = new THREE.PlaneGeometry(0.021, 0.021, 6, 6); const p = g.attributes.position; const a = Math.random() * 6; for (let i = 0; i < p.count; i++) p.setZ(i, 0.0005 * Math.sin(p.getX(i) * 260 + a) + 0.0004 * Math.cos(p.getY(i) * 220 + a)); g.computeVertexNormals(); const m = new THREE.Mesh(g, pm); m.rotation.set(-Math.PI / 2, 0, (Math.random() - 0.5) * 0.5); m.renderOrder = 5; K.add(m); return m; };
    this.shades = [0, 1].map((i) => { const m = this.mkSheet(); m.material = pm.clone(); m.material.color.set('#e2c078'); m.position.set(this.LDR.x, 0.0237 + i * 0.0006, this.LDR.z); m.scale.setScalar(0.78); m.visible = false; return m; });
    this.setKit({ leds: 3, layers: 3, hood: 0 }, true); this.bench.visible = false;
  }
  kitGlow(b, s) { this.kitLeds.forEach((l, i) => { const on = i < s.leds ? b : 0; l.core.material.color.set('#fff6e4').multiplyScalar(0.5 + 7 * on); l.hal.material.opacity = on * (s.hood ? 0.45 : 0.95); }); this.kl.intensity = (this.bench.visible ? 1 : 0) * b * s.leds * (s.hood ? 0.0011 : 0.0014) * [1, 0.83, 1.35][s.hood]; }
  setKit(s, quick = false) {
    const d = quick ? 0 : 0.6; this.kitLeds.forEach((l, i) => { const on = i < s.leds; if (on === l.on && !quick) return; l.on = on; if (quick) { l.g.position.y = on ? 0 : 0.2; l.g.visible = on; } else { l.g.visible = true; gsap.to(l.g.position, { y: on ? 0 : 0.09, duration: d, ease: on ? 'bounce.out' : 'power2.in', onComplete: () => { l.g.visible = on; } }); } });
    const hv = s.hood > 0; if (hv) this.kh.visible = true; this.kfoil.visible = s.hood === 2; gsap.to(this.kh.position, { y: hv ? 0.009 : 0.14, duration: d, ease: hv ? 'power3.out' : 'power2.in', onComplete: () => { this.kh.visible = hv; } }); if (quick) { this.kh.position.y = hv ? 0.009 : 0.14; this.kh.visible = hv; }
    this.shades.forEach((m, i) => { m.visible = i < 3 - s.layers; });
  }
  addSheet() { const m = this.mkSheet(), i = this.sheets.length; this.sheets.push(m); const y = 0.0252 + i * 0.0012; m.position.set(this.LDR.x + 0.02, 0.085, this.LDR.z + 0.03); gsap.to(m.position, { x: this.LDR.x, z: this.LDR.z, duration: 0.55, ease: 'power2.out' }); gsap.to(m.position, { y, duration: 0.55, ease: 'power1.in' }); gsap.from(m.rotation, { z: 1.4, x: -1.1, duration: 0.55 }); return i + 1; }
  clearSheets() { this.sheets.forEach((m, i) => gsap.to(m.position, { x: this.LDR.x - 0.12, y: 0.09, duration: 0.45, delay: i * 0.04, ease: 'power2.in', onComplete: () => { m.removeFromParent(); m.geometry.dispose(); } })); this.sheets = []; }
  at(x, y, z) { return this.K.localToWorld(new THREE.Vector3(x, y, z)); }

  // ---------------------------------------------------------------- people
  people() {
    const blob = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.world.dot, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false })); m.material.map = cv(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }); m.rotation.x = -Math.PI / 2; m.position.y = 0.045; return m; };
    const S = (this.su = { g: new THREE.Group(), z: 0, ph: 0, h: 1.5 }); this.part('su_shawl', S.g, 0.01); this.part('su_saree', S.g, 0.01); S.f = [-0.09, 0.09].map((x) => this.part('su_foot', S.g, 0.01, [x, 0, 0])); S.st = this.part('su_stick', S.g, 0.01, [0.33, 0, -0.14]); S.sh = blob(); this.stage.scene.add(S.g, S.sh); S.g.visible = S.sh.visible = false;
    this.kids = ['a', 'b'].map((t, i) => { const k = { g: new THREE.Group(), h: i ? 1.05 : 1.2, ph: i * 1.3 }; const s = 0.01 * (i ? 0.88 : 1); k.b = this.part('kid_' + t, k.g, s); k.l = [-0.075, 0.075].map((x) => this.part('kid_leg_' + t, k.g, s, [x * s * 100, 0.55 * s * 100, 0])); k.sh = blob(); this.stage.scene.add(k.g, k.sh); k.g.visible = k.sh.visible = false; return k; });
  }
  shadow(a) { const p = a.g.position, dx = p.x - LAMP.x, dz = p.z - LAMP.z, d = Math.hypot(dx, dz) || 0.01, len = Math.min(3.2, (a.h * d) / (LAMP.y - a.h)) + 0.5; a.sh.visible = a.g.visible; a.sh.position.set(p.x + (dx / d) * (len / 2 - 0.2), 0.05, p.z + (dz / d) * (len / 2 - 0.2)); a.sh.scale.set(0.6, len, 1); a.sh.rotation.z = Math.atan2(-dx, -dz); const lit = this.world.bright; a.sh.material.opacity = 0.25 + 0.45 * lit * Math.max(0, 1 - d / 9); }
  // Sushila-ji's walk: short steps, a sway, the stick landing with every second step.
  walkSu(z0, z1, dur, { x = -0.35, onStep = () => {} } = {}) { const S = this.su; S.g.visible = true; let last = 0; const o = { z: z0 }; const tw = gsap.to(o, { z: z1, duration: dur, ease: 'none', onUpdate: () => { const s = (z0 - o.z) / 0.38, st = Math.sin(s * Math.PI); S.g.position.set(x + st * 0.018, Math.abs(Math.cos(s * Math.PI)) * 0.016, o.z); S.g.rotation.set(0.02, st * 0.035, st * 0.022); S.f.forEach((f, i) => { const q = (s + i) % 2; f.position.z = q < 1 ? 0.13 - q * 0.26 : -0.13 + (q - 1) * 0.26; f.position.y = q < 1 ? Math.sin(q * Math.PI) * 0.045 : 0; }); const k = (s / 2) % 1; S.st.position.z = k < 0.35 ? -0.02 - k * 0.75 : -0.28 + (k - 0.35) * 0.4; S.st.position.y = k < 0.35 ? Math.sin((k / 0.35) * Math.PI) * 0.06 : 0; S.st.rotation.x = k < 0.35 ? -0.12 : 0.1 - (k - 0.35) * 0.3; if (Math.floor(s) !== last) { last = Math.floor(s); onStep(last % 2 === 0); } this.shadow(S); } }); tw.at = () => S.g.position; return tw; }
  walkKids(z0, z1, dur, onStep = () => {}) { this.kids.forEach((k) => { k.g.visible = true; }); const o = { z: z0 }; let last = 0; return gsap.to(o, { z: z1, duration: dur, ease: 'none', onUpdate: () => { this.kids.forEach((k, i) => { const s = (z0 - o.z) / 0.42 + k.ph, a = Math.sin(s * Math.PI) * 0.5; k.g.position.set(i ? 0.42 : -0.1, Math.abs(Math.cos(s * Math.PI)) * 0.03, o.z + i * 0.5); k.g.rotation.z = Math.sin(s * Math.PI) * 0.03; k.l[0].rotation.x = a; k.l[1].rotation.x = -a; this.shadow(k); }); const s = Math.floor((z0 - o.z) / 0.42); if (s !== last) { last = s; onStep(); } } }); }
  hide() { this.su.g.visible = this.su.sh.visible = false; this.kids.forEach((k) => { k.g.visible = k.sh.visible = false; }); }

  // ---------------------------------------------------------------- notes on the pole, and the path card
  papers() {
    this.notes = new THREE.Group(); this.poleG.add(this.notes); const N = [['Brighter, please.', 'I walk at five.', 'Sushila', '#f3ead2', -0.17, 1.72, 5], ['DIMMER!', 'The baby sleeps facing this pole.', 'The Vermas', '#e8eef2', 0.16, 1.66, -4], ['On EARLIER.', 'Children come home at 6:15.', 'Farida', '#f6e3a8', -0.13, 1.30, -5], ['Fewer hours.', 'Batteries cost money.', 'Kamal', '#ecdcc8', 0.18, 1.24, 3]];
    N.forEach(([a, b, c1, col, x, y, r]) => { const t = cv(420, 420, (c, w) => { c.fillStyle = col; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(90,120,170,.25)'; for (let i = 90; i < w; i += 46) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } c.fillStyle = '#2a2a52'; c.font = "600 56px 'Caveat','Segoe Print','Comic Sans MS',cursive"; c.fillText(a, 30, 100, w - 60); c.font = "600 43px 'Caveat','Segoe Print','Comic Sans MS',cursive"; const ws = b.split(' '); let l = '', yy = 175; ws.forEach((q) => { if (c.measureText(l + q).width > w - 70) { c.fillText(l, 30, yy); l = ''; yy += 50; } l += q + ' '; }); c.fillText(l, 30, yy); c.fillText('— ' + c1, 150, 375); });
      const g = new THREE.PlaneGeometry(0.3, 0.3, 8, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -1.1 * p.getX(i) ** 2 + 0.25 * Math.max(0, -p.getY(i)) ** 2); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide })); m.position.set(x, y, 0.1); m.rotation.z = r * 0.0175; this.notes.add(m); m.userData.p = new THREE.Vector3(x, y, 0.1); const pin = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc23526, roughness: 0.3 })); pin.position.set(x, y + 0.125, 0.105); this.notes.add(pin); });
    // path card: five lines, 1 smallest. Legibility follows the light that reaches it.
    this.LINES = ['MIND THE OPEN DRAIN', 'LOOSE BRICK AHEAD', 'STEP BY THE PUMP', 'KEEP LEFT', 'PATH']; const sz = [25, 34, 48, 70, 118], ys = [574, 506, 426, 322, 180]; this.cardC = document.createElement('canvas'); this.cardC.width = 720; this.cardC.height = 620; this.cardT = new THREE.CanvasTexture(this.cardC); this.cardT.colorSpace = THREE.SRGBColorSpace; this.cardT.anisotropy = 8; this.cardYs = ys; this.cardSz = sz;
    this.drawCard = (line) => { const c = this.cardC.getContext('2d'); c.fillStyle = '#efe8d6'; c.fillRect(0, 0, 720, 620); this.LINES.forEach((t, i) => { const n = i + 1, ok = n >= line; c.font = `800 ${sz[i]}px Mukta, sans-serif`; c.textAlign = 'center'; c.filter = 'none'; if (ok) { c.fillStyle = '#1d1a16'; c.fillText(t, 360, ys[i]); } else { const m = c.measureText(t).width; c.globalAlpha = 0.2; c.fillStyle = '#4a4338'; for (let k = 0; k < 26; k++) c.fillText(t, 360 + (Math.random() - 0.5) * sz[i] * 0.55, ys[i] + (Math.random() - 0.5) * sz[i] * 0.4); c.globalAlpha = 1; } }); this.cardT.needsUpdate = true; };
    this.pcard = new THREE.Group(); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.62), new THREE.MeshStandardMaterial({ map: this.cardT, roughness: 0.9 })); f.position.set(0, 0.45, 0.012); const bd = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.68, 0.02), new THREE.MeshStandardMaterial({ color: 0x5b3f26, roughness: 0.7 })); bd.position.y = 0.45; this.pcard.add(f, bd); [-0.3, 0.3].forEach((x) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 8), bd.material); l.position.set(x, 0.24, -0.14); l.rotation.x = 0.35; l.scale.y = 0.85; this.pcard.add(l); }); this.pcard.position.set(-0.1, 0.03, -11.6); this.pcard.rotation.x = -0.12; this.stage.scene.add(this.pcard); this.pcard.visible = false; this.cardFace = f;
  }
  cardPt(i) { return this.cardFace.localToWorld(new THREE.Vector3(0, 0.31 - (this.cardYs[i] - this.cardSz[i] * 0.33) / 1000, 0)); }
}
