// A sealed letter you can really open. The wax cracks, the flap curls back, a sheet folded in three slides out and
// unfolds, one matter to a panel. It hangs in front of the camera, so the same single render pass draws it.
// open(): the letter comes out and unfolds. shut(): everything runs back. The wax stays cracked.
import * as THREE from '../../lib/three/build/three.module.js';

const VERT = `uniform vec4 uCurl; varying vec2 vUv; varying vec3 vN, vP;
void main(){ vec3 p = position; float s = p.y - uCurl.z; p.z += uCurl.x * p.x * p.x + uCurl.y * s * s; vUv = uv; vP = position;
  vN = normalize(normalMatrix * normalize(normal + vec3(-2.0 * uCurl.x * p.x, -2.0 * uCurl.y * s, 0.0))); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const FRAG = `uniform sampler2D tMap, tFib; uniform vec3 uCol, uBack; uniform float uInk, uWax, uDim, uPat; varying vec2 vUv; varying vec3 vN, vP;
void main(){ vec3 n = normalize(vN); bool f = gl_FrontFacing; if (!f) n = -n; vec3 L = normalize(vec3(-0.5, 0.72, 0.85)), H = normalize(L + vec3(0.0, 0.0, 1.0));
  float fib = texture2D(tFib, vP.xy * 2.3).r, d = max(dot(n, L), 0.0); vec3 c = f ? uCol : uBack; if (!f) { vec2 q = fract(mat2(0.7, 0.7, -0.7, 0.7) * vP.xy * 46.0) - 0.5; c *= 1.0 + uPat * 0.3 * smoothstep(0.3, 0.18, abs(length(q) - 0.05) * 1.6); } vec4 m = texture2D(tMap, vUv); if (f) c = mix(c, m.rgb, m.a * uInk);
  c *= mix(1.0 + (fib - 0.5) * 0.17, 1.0, uWax); c *= 0.34 + 0.82 * d; c += uWax * (vec3(1.0, 0.82, 0.74) * pow(max(dot(n, H), 0.0), 42.0) * 0.5 + 0.05 * (m.r - 0.5) * m.a);
  gl_FragColor = vec4(c * uDim, 1.0);
  #include <colorspace_fragment>
}`;
const W = 1, H = 0.64, FL = 0.4, LW = 0.93, LH = 0.335;
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; if (f) f(c.getContext('2d'), w, h); return c; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export class Envelope {
  constructor(stage, gsap) {
    this.stage = stage; this.gsap = gsap; const g = (this.g = new THREE.Group()); g.visible = false; stage.camera.add(g); this.k = { x: 0, y: -1.2, rx: 0, rz: 0, drop: 0, seal: 0, flap: 0, slide: 0, fwd: 0, top: 0, bot: 0, dark: 0 };
    const fib = canvas(256, 256, (c) => { c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = Math.random() > 0.5 ? 255 : 0; c.strokeStyle = `rgba(${v},${v},${v},${0.05 + Math.random() * 0.11})`; c.lineWidth = 0.5 + Math.random(); const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 6.3, l = 3 + Math.random() * 13; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { if (x + ox < -20 || x + ox > 276 || y + oy < -20 || y + oy > 276) continue; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l, x + ox + Math.cos(a + 0.7) * l * 1.6, y + oy + Math.sin(a + 0.7) * l * 1.6); c.stroke(); } } });
    this.fib = new THREE.CanvasTexture(fib); this.fib.wrapS = this.fib.wrapT = THREE.RepeatWrapping;
    const col = (h) => new THREE.Color(h);
    this.mat = (o) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { tMap: { value: o.map || this.blank || (this.blank = tex(canvas(4, 4))) }, tFib: { value: this.fib }, uCol: { value: col(o.col || '#dcc596') }, uBack: { value: col(o.back || o.col || '#dcc596') }, uInk: { value: 1 }, uWax: { value: o.wax ? 1 : 0 }, uDim: { value: 1 }, uPat: { value: o.pat || 0 }, uCurl: { value: new THREE.Vector4(o.cx || 0, 0, o.y0 || 0, 0) } } });
    // soft shadows are pictures of shadows: no shadow maps, no extra pass
    const sh = (w, h, blur, a) => { const c = canvas(256, 256, (x) => { x.filter = 'none'; const N = 26; for (let i = 0; i < N; i++) { const k = (blur * i) / N; x.fillStyle = `rgba(6,5,10,${a / N * 1.7})`; x.beginPath(); x.roundRect(k, k, 256 - 2 * k, 256 - 2 * k, blur - k * 0.6); x.fill(); } }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, toneMapped: false })); };
    this.dark = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ color: 0x050a16, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); this.dark.position.z = -0.5; g.add(this.dark);
    const E = (this.E = new THREE.Group()); g.add(E); this.sh = sh(W * 1.22, H * 1.32, 60, 0.6); this.sh.position.set(0.02, -0.035, -0.05); E.add(this.sh);
    E.add(new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.mat({ col: '#b79f6f' })));
    // the pocket: two side folds, then the bottom fold over them, each casting on the one below
    this.pocketC = canvas(1024, 656); this.pocketT = tex(this.pocketC); const ps = new THREE.Shape(); ps.moveTo(-W / 2, -H / 2); ps.lineTo(W / 2, -H / 2); ps.lineTo(W / 2, H / 2); ps.lineTo(0.03, -0.02); ps.quadraticCurveTo(0, -0.045, -0.03, -0.02); ps.lineTo(-W / 2, H / 2); const pg = new THREE.ShapeGeometry(ps, 10), pp = pg.attributes.position, pu = pg.attributes.uv; for (let i = 0; i < pp.count; i++) pu.setXY(i, pp.getX(i) / W + 0.5, pp.getY(i) / H + 0.5);
    this.pocketMat = this.mat({ map: this.pocketT }); const pocket = new THREE.Mesh(pg, this.pocketMat); pocket.position.z = 0.02; E.add(pocket);
    // the flap: a grid narrowed to a rounded tip, so it can really bend
    const fg = new THREE.PlaneGeometry(1, FL, 28, 22), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const t = 0.5 - fp.getY(i) / FL, r = 0.86; let w = 0.5 * (1 - t * 0.965); if (t > r) w = 0.5 * (1 - r * 0.965) * Math.sqrt(Math.max(0, 1 - ((t - r) / (1 - r)) ** 2)); fp.setXY(i, fp.getX(i) * 2 * w, -t * FL); }
    const lining = '#8fa3ad', edge = tex(canvas(512, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,205,.30)'); gr.addColorStop(0.08, 'rgba(255,240,205,.05)'); gr.addColorStop(1, 'rgba(120,85,40,.16)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }));
    this.F = new THREE.Group(); this.F.position.set(0, H / 2, 0.026); E.add(this.F); this.flapMat = this.mat({ map: edge, col: '#e0ca9d', back: lining, pat: 1 }); this.F.add(new THREE.Mesh(fg, this.flapMat)); this.fsh = sh(0.8, 0.5, 118, 0.26); this.fsh.position.set(0.01, 0.13, 0.0215); E.add(this.fsh);
    // wax, in two halves that share a jagged edge: the upper one goes with the flap, the lower one stays
    this.waxC = canvas(256, 256); this.waxT = tex(this.waxC); this.waxMat = this.mat({ map: this.waxT, col: '#a92f22', back: '#7d1f16', wax: 1 }); const R = 0.083, zig = [[-1, 0], [-0.7, 0.2], [-0.42, 0.13], [-0.12, 0.3], [0.1, 0.05], [0.42, -0.04], [0.7, -0.2], [1, 0]], rim = (a) => R * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7));
    const half = (up) => { const s = new THREE.Shape(), a0 = up ? 0 : Math.PI; for (let i = 0; i <= 26; i++) { const a = a0 + (Math.PI * i) / 26, r = rim(a); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } (up ? zig.slice(1, -1) : zig.slice(1, -1).reverse()).forEach(([x, y]) => s.lineTo(x * R, y * R)); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelOffset: -0.005, bevelSegments: 4 }), q = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / (2.3 * R) + 0.5, q.getY(i) / (2.3 * R) + 0.5); return new THREE.Mesh(geo, this.waxMat); };
    this.sealY = -FL + 0.045; this.up = half(true); this.F.add(this.up); this.lo = half(false); this.lo.position.set(0, H / 2 + this.sealY, 0.0345); E.add(this.lo);
    { const s = new THREE.Shape(); for (let i = 0; i <= 52; i++) { const a = (Math.PI * i) / 26, r = rim(a); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelOffset: -0.005, bevelSegments: 4 }), q = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / (2.3 * R) + 0.5, q.getY(i) / (2.3 * R) + 0.5); this.whole = new THREE.Mesh(geo, this.waxMat); this.whole.position.set(0, H / 2 + this.sealY, 0.036); E.add(this.whole); }   // unbroken until it is opened
    // the letter: three panels hinged on their creases
    this.paperC = canvas(1024, 1106); this.paperT = tex(this.paperC); const LG = (this.L = new THREE.Group()); g.add(LG); this.lsh = sh(LW * 1.14, LH * 3.3, 46, 0.5); this.lsh.position.z = -0.02; LG.add(this.lsh);
    const panel = (i, pivot) => { const geo = new THREE.PlaneGeometry(LW, LH, 16, 8), u = geo.attributes.uv; for (let k = 0; k < u.count; k++) u.setY(k, (2 - i + u.getY(k)) / 3); geo.translate(0, pivot, 0); const m = this.mat({ map: this.paperT, col: '#f3ead3', back: '#e6dabd' }); return new THREE.Mesh(geo, m); };
    this.mid = panel(1, 0); LG.add(this.mid); this.T = new THREE.Group(); this.T.position.y = LH / 2; this.T.add(panel(0, LH / 2)); this.B = new THREE.Group(); this.B.position.y = -LH / 2; this.B.add(panel(2, -LH / 2)); LG.add(this.T, this.B);
    this.pose(); gsap.ticker.add((t) => { if (g.visible) this.pose(t); });
  }
  // Put everything where the numbers in `k` say.
  pose(t = 0) {
    const k = this.k, c = this.stage.camera, z = 1.05, s = (540 / 720) * 2 * z * Math.tan((c.fov * Math.PI) / 360), PI = Math.PI; this.g.position.set(0, 0, -z); this.g.scale.setScalar(s); this.dark.material.opacity = k.dark; this.dark.visible = k.dark > 0.01;
    this.E.position.set(k.x, k.y + 0.02 - k.drop * 0.2, -k.drop * 0.12); const sx = k.rx + Math.sin(t * 0.9) * 0.012 * (1 - k.drop), sway = Math.sin(t * 0.7) * 0.02 * (1 - k.drop); this.E.rotation.set(sx, sway, k.rz);
    this.F.rotation.x = -k.flap * PI * 1.03;   // a little past flat, so it leans away and the letter passes in front
    this.F.position.z = 0.026 - k.flap * 0.029; this.flapMat.uniforms.uCurl.value.y = -Math.sin(Math.min(1, k.flap * 1.05) * PI) * 0.95 + k.flap * 0.1; this.fsh.material.opacity = Math.max(0, 1 - k.flap * 2.6); this.fsh.visible = k.flap < 0.4;
    // the upper wax rides the bending flap
    const cy = this.flapMat.uniforms.uCurl.value.y, sy = this.sealY; this.whole.visible = k.seal < 0.05; this.up.visible = this.lo.visible = !this.whole.visible; this.up.position.set(0, sy + k.seal * 0.004, 0.0085 + cy * sy * sy); this.up.rotation.set(Math.atan(2 * cy * sy), 0, k.seal * 0.05); this.lo.position.y = H / 2 + sy - k.seal * 0.006; this.lo.rotation.z = -k.seal * 0.035;
    const f = k.fwd, y0 = -0.09 + k.slide * 0.52; this.L.position.set(k.x, (k.y + 0.02 - k.drop * 0.2 + y0) * (1 - f) + (k.y + 0.075) * f, 0.004 - k.drop * 0.12 * (1 - f) + f * 0.1); this.L.rotation.set(sx * (1 - f), sway * (1 - f), k.rz * (1 - f)); this.L.visible = k.flap > 0.3 || k.slide > 0;
    this.T.rotation.x = (1 - k.top) * PI * 0.996 + 0.07 * k.top; this.T.position.z = 0.0022 * (1 - k.top); this.B.rotation.x = -(1 - k.bot) * PI * 0.998 - 0.07 * k.bot; this.B.position.z = 0.0008 * (1 - k.bot); this.lsh.visible = f > 0.02; this.lsh.material.opacity = f; this.lsh.scale.y = 0.36 + 0.32 * (k.top + k.bot); this.lsh.position.y = (k.top - k.bot) * LH * 0.5 - 0.015;
    const dim = 1 - 0.4 * f; this.E.children.forEach((o) => { if (o.material && o.material.uniforms) o.material.uniforms.uDim.value = dim; }); this.flapMat.uniforms.uDim.value = dim; this.waxMat.uniforms.uDim.value = dim;
  }
  write({ name, who, rows }) {
    const fold = (c, pts, col, w, h) => { c.save(); c.shadowColor = 'rgba(70,45,15,.5)'; c.shadowBlur = 16; c.shadowOffsetY = 3; c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.closePath(); c.fill(); c.restore(); };
    { const c = this.pocketC.getContext('2d'), w = 1024, h = 656; c.clearRect(0, 0, w, h); fold(c, [[0, 0], [0.56, 0.6], [0, 1]], '#d5bd8c', w, h); fold(c, [[1, 0], [0.44, 0.6], [1, 1]], '#d3ba88', w, h); fold(c, [[-0.02, 1.02], [0.47, 0.5], [0.5, 0.485], [0.53, 0.5], [1.02, 1.02]], '#ddc697', w, h); c.fillStyle = '#3b2a4a'; c.font = '600 74px Caveat'; c.textAlign = 'center'; c.fillText(name, w / 2, h - 66); this.pocketT.needsUpdate = true; }
    { const c = this.waxC.getContext('2d'); c.clearRect(0, 0, 256, 256); c.textAlign = 'center'; c.font = '400 128px Rozha'; const l = name.replace('The ', '')[0]; for (const [dx, dy, s] of [[3, 4, 'rgba(70,10,6,.75)'], [-3, -3, 'rgba(255,170,140,.55)'], [0, 0, '#97271b']]) { c.fillStyle = s; c.fillText(l, 128 + dx, 171 + dy); c.strokeStyle = s; c.lineWidth = 6; c.beginPath(); c.arc(128 + dx, 128 + dy, 86, 0, 7); c.stroke(); } this.waxT.needsUpdate = true; }
    const c = this.paperC.getContext('2d'), w = 1024, h = 1106, ph = h / 3; c.fillStyle = '#f3ead3'; c.fillRect(0, 0, w, h); c.textAlign = 'left'; for (const y of [ph, ph * 2]) { const gr = c.createLinearGradient(0, y - 26, 0, y + 26); gr.addColorStop(0, 'rgba(120,90,45,0)'); gr.addColorStop(0.47, 'rgba(120,90,45,.26)'); gr.addColorStop(0.53, 'rgba(255,255,245,.75)'); gr.addColorStop(1, 'rgba(255,255,245,0)'); c.fillStyle = gr; c.fillRect(0, y - 26, w, 52); }
    c.fillStyle = '#3a2c1c'; c.font = '400 66px Rozha'; c.fillText(name, 70, 98); c.font = '400 38px Mukta'; c.fillStyle = '#6b5636'; c.fillText(who, 70, 148);
    rows.forEach(([lab, txt, red], i) => { let y = i ? ph * i + 104 : 214; c.font = '600 38px Mukta'; c.fillStyle = red ? '#a3261a' : '#6b5636'; c.fillText(lab, 70, y); c.font = `${red ? 800 : 600} 58px Mukta`; c.fillStyle = red ? '#a3261a' : '#2f2416'; let l = ''; y += 62; for (const q of txt.split(' ')) { if (c.measureText(l + q).width > w - 140) { c.fillText(l, 70, y); l = ''; y += 64; } l += q + ' '; } c.fillText(l, 70, y); }); this.paperT.needsUpdate = true;
  }
  // Deal a fresh, sealed envelope from below.
  show(p) { const k = this.k, g = this.gsap; this.write(p); this.tl && this.tl.kill(); g.killTweensOf(k); Object.assign(k, { x: 0.12, y: -1.25, rx: -0.5, rz: 0.16, drop: 0, seal: 0, flap: 0, slide: 0, fwd: 0, top: 0, bot: 0 }); this.g.visible = true; this.broken = false; g.to(k, { dark: 0.42, duration: 0.6 }); return g.to(k, { x: 0, y: 0, rx: 0, rz: -0.012, duration: 0.95, ease: 'power3.out' }); }
  open(on = () => {}) {
    const k = this.k, first = !this.broken; if (first) { this.broken = true; this.tl = this.gsap.timeline({ paused: true }).to(k, { flap: 1, duration: 0.62, ease: 'power2.inOut' }, 0.05).to(k, { drop: 1, duration: 0.6, ease: 'power2.inOut' }, 0.42).to(k, { slide: 1, duration: 0.55, ease: 'power2.inOut' }, 0.5).to(k, { fwd: 1, duration: 0.5, ease: 'power2.inOut' }, 0.92).to(k, { top: 1, duration: 0.5, ease: 'power2.out' }, 1.12).to(k, { bot: 1, duration: 0.55, ease: 'power2.out' }, 1.42); }
    this.tl.eventCallback('onComplete', on); if (first) { on('crack'); this.gsap.to(k, { seal: 1, duration: 0.14, ease: 'power4.out' }); this.gsap.fromTo(k, { rz: -0.03 }, { rz: -0.012, duration: 0.4, ease: 'elastic.out(1,0.4)' }); this.gsap.delayedCall(0.2, () => { if (this.held) this.tl.timeScale(1).play(); }); } else this.tl.timeScale(1.5).play(); this.held = true;
  }
  shut() { this.held = false; if (this.tl) this.tl.timeScale(2.4).reverse(); }
  away(last) { const k = this.k; this.shut(); if (last) this.gsap.to(k, { dark: 0, duration: 0.5 }); return this.gsap.to(k, { x: -0.25, y: 1.2, rz: 0.2, rx: 0.4, duration: 0.55, ease: 'power2.in', onComplete: () => { this.g.visible = false; } }); }
}
