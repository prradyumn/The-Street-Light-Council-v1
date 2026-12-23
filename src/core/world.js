// The lane. Blender traced six lights separately (sky, bare lamp, hooded lamp, dusk sun, dawn sun, house bulbs);
// one small shader mixes them, so any hour of the night and any lamp setting costs the same as a flat picture.
import * as THREE from '../../lib/three/build/three.module.js';
import gsap from '../../lib/gsap/index.js';
import { bytes, json, breathe } from './bytes.js';
import { GLTFLoader } from '../../lib/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../lib/three/addons/libs/meshopt_decoder.module.js';

export const LAMP = new THREE.Vector3(0.95, 5.02, -10);
const C = (h) => new THREE.Color(h);
const loadImg = (u) => new Promise((r, j) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => r(i), () => r(i)) : r(i)); i.onerror = j; i.src = u; });

// Three grey images -> one RGB texture (each channel is one light, so nothing bleeds between them).
async function pack(urls, size) {
  const imgs = await Promise.all(urls.map(loadImg));
  const out = new Uint8Array(size * size * 4).fill(255);
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  const rows = 256; for (let k = 0; k < 3; k++) { g.drawImage(imgs[k], 0, 0, size, size); for (let y = 0; y < size; y += rows) { const d = g.getImageData(0, y, size, rows).data, o = y * size * 4 + k; for (let i = 0; i < d.length; i += 4) out[o + i] = d[i]; await breathe(); } }
  const t = new THREE.DataTexture(out, size, size); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// Fine surface grain, made once: R plaster, G ground grit, B wood and cloth.
async function detail(n = 256) {
  const grid = (f) => { const a = new Float32Array(f * f); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return (x, y) => { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y); let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a1, b1) => a[((b1 % f + f) % f) * f + ((a1 % f + f) % f)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
  const a = [8, 24, 64, 128].map(grid), b = [12, 40, 100, 128].map(grid), w = [grid(96), grid(48)], out = new Uint8Array(n * n * 4).fill(255);
  for (let j = 0; j < n; j++) { if (j % 48 === 47) await breathe(); for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, o = (j * n + i) * 4;
    out[o] = 255 * (a[0](x, y) * 0.34 + a[1](x, y) * 0.28 + a[2](x, y) * 0.22 + a[3](x, y) * 0.16);
    const p = b[2](x, y); out[o + 1] = 255 * (b[0](x, y) * 0.25 + b[1](x, y) * 0.25 + (p > 0.68 ? 1 : p * 0.6) * 0.3 + b[3](x, y) * 0.2);
    out[o + 2] = 255 * (w[0](x, y * 0.06) * 0.6 + w[1](x, y * 0.12) * 0.4);
  } }
  const t = new THREE.DataTexture(out, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// The day in keyframes. h: hour (18 = 6 pm, 30.5 = 6:30 am).
const K = [
  { h: 15.5, zen: '#3f78ab', hor: '#cfc6a4', sky: ['#c4d9f2', 1.0], dusk: ['#ffe2b0', 1.0], dawn: 0, house: 0.15, stars: 0, fog: ['#b9b7a4', 0.004], sun: 0.42 },
  { h: 16.75, zen: '#38699a', hor: '#dcc08a', sky: ['#b4cbe8', 0.72], dusk: ['#ffc37a', 0.85], dawn: 0, house: 0.3, stars: 0, fog: ['#bda780', 0.006], sun: 0.2 },
  { h: 17.5, zen: '#234468', hor: '#d08a45', sky: ['#8fa9d2', 0.34], dusk: ['#ff9a48', 0.26], dawn: 0, house: 0.6, stars: 0.02, fog: ['#7e6549', 0.009], sun: 0.02 },
  { h: 18, zen: '#12263e', hor: '#4f4530', sky: ['#7590c6', 0.2], dusk: ['#ff7a33', 0.0], dawn: 0, house: 0.9, stars: 0.3, fog: ['#33302f', 0.011], sun: -0.1 },
  { h: 18.6, zen: '#0a1428', hor: '#232b40', sky: ['#6584c6', 0.17], dusk: ['#ff7a33', 0], dawn: 0, house: 1, stars: 0.8, fog: ['#161c2a', 0.012], sun: -0.2 },
  { h: 19.5, zen: '#0a152b', hor: '#1d2a46', sky: ['#6486cc', 0.17], dusk: ['#ff7a33', 0], dawn: 0, house: 1, stars: 1, fog: ['#19263f', 0.010], sun: -0.4 },
  { h: 22.4, zen: '#091327', hor: '#1a2742', sky: ['#6486cc', 0.165], dusk: ['#ff7a33', 0], dawn: 0, house: 1, stars: 1, fog: ['#18253d', 0.011], sun: -0.6 },
  { h: 23.2, zen: '#091327', hor: '#182540', sky: ['#6486cc', 0.165], dusk: ['#ff7a33', 0], dawn: 0, house: 0.05, stars: 1, fog: ['#18253d', 0.011], sun: -0.6 },
  { h: 28.5, zen: '#0a152b', hor: '#1c2a46', sky: ['#6486cc', 0.165], dusk: ['#ff7a33', 0], dawn: 0, house: 0.0, stars: 1, fog: ['#1b2a45', 0.013], sun: -0.4 },
  { h: 29.4, zen: '#0a1530', hor: '#25324c', sky: ['#6c8bcb', 0.18], dusk: ['#ff7a33', 0], dawn: 0, house: 0.05, stars: 0.7, fog: ['#1b2536', 0.022], sun: -0.2 },
  { h: 30.0, zen: '#1b3557', hor: '#7d6a5a', sky: ['#87a2cf', 0.24], dusk: ['#ff7a33', 0], dawn: 0, house: 0.25, stars: 0.15, fog: ['#4c5564', 0.022], sun: -0.08 },
  { h: 30.5, zen: '#33618f', hor: '#e6ab5c', sky: ['#a9c0e2', 0.36], dusk: ['#ff7a33', 0], dawn: 0.2, house: 0.2, stars: 0, fog: ['#a88a58', 0.012], sun: 0.0 },
  { h: 31.2, zen: '#4079ae', hor: '#f4c878', sky: ['#b4cbe8', 0.62], dusk: ['#ff7a33', 0], dawn: 1.5, house: 0.1, stars: 0, fog: ['#d8b274', 0.0085], sun: 0.12 },
].map((k) => ({ ...k, zen: C(k.zen), hor: C(k.hor), skyC: C(k.sky[0]), skyI: k.sky[1], duskC: C(k.dusk[0]), duskI: k.dusk[1], fogC: C(k.fog[0]), fogD: k.fog[1] }));

const VERT = `attribute vec4 color; varying vec2 vUv; varying vec3 vW, vN; varying float vK;
void main(){ vUv = uv; vK = pow(color.r, 0.4545) * 4.0;   /* stored linear, authored in sRGB */ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `
uniform sampler2D tAlb, tA, tB, tDet; uniform vec3 uSky, uDusk, uDawn, uHouse, uLampC, uFogC, uHor, uLamp; uniform vec3 uSun, uSunC; uniform float uBare, uHood, uFogD, uWet, uSunI, uRoom, uS[6];
varying vec2 vUv; varying vec3 vW, vN; varying float vK;
void main(){
  if (vK < 0.5 && vW.y > 1.9 && vW.x > 0.3 && vW.z > -13.0 && vW.z < 0.0) discard;   // tree stand-ins used only for the bake
  vec3 alb = texture2D(tAlb, vUv).rgb, A = texture2D(tA, vUv).rgb, B = texture2D(tB, vUv).rgb; A *= A * A; B *= B * B;
  vec3 N = normalize(vN + vec3(0.0, 1e-5, 0.0)), an = abs(N), V = cameraPosition - vW; float dist = length(V); V /= dist;
  bool flatN = an.y > 0.6; vec2 p = flatN ? vW.xz : an.x > an.z ? vW.zy : vW.xy; float k = floor(vK + 0.5);
  vec3 d1 = texture2D(tDet, p * (k > 2.5 ? 1.3 : 0.9)).rgb;
  #ifdef BUMP
  vec3 d2 = texture2D(tDet, p * 3.7 + 0.31).rgb;
  #else
  vec3 d2 = d1;
  #endif
  float h = k < 0.5 ? 0.5 : k < 1.5 ? d1.r * 0.6 + d2.r * 0.4 : k < 2.5 ? d1.g * 0.6 + d2.g * 0.4 : d1.b;
  float near = clamp(1.0 - dist / 16.0, 0.0, 1.0);
  alb *= 1.0 + (h - 0.45) * (k > 2.5 ? 0.45 : 0.9) * (0.35 + 0.65 * near);
  vec3 Ld = uLamp - vW; Ld /= max(length(Ld), 1e-4);
  float bump = 1.0;
  #ifdef BUMP
    vec3 px = dFdx(vW), py = dFdy(vW); vec3 r1 = cross(py, N), r2 = cross(N, px); float det = dot(px, r1);
    vec3 gr = (dFdx(h) * r1 + dFdy(h) * r2) * (det < 0.0 ? -1.0 : 1.0) * (k > 2.5 ? 0.006 : 0.02) * near / max(abs(det), 1e-12);
    gr *= min(1.0, 0.9 / max(length(gr), 1e-5)); vec3 N2 = normalize(N - gr);      // bounded: can never collapse to an invalid normal
    bump = clamp(dot(N2, Ld) / max(dot(N, Ld), 0.18), 0.35, 1.9);
  #else
    vec3 N2 = N;
  #endif
  float lamp = A.r * uS[0] * uBare + A.g * uS[1] * uHood; lamp = lamp * 2.7 / (1.0 + lamp * 1.15);   // eyes adapt: lift the dim end, hold the bright end
  vec3 L = uSky * A.b * uS[2] + uLampC * lamp * bump + uDusk * B.r * uS[3] + uDawn * B.g * uS[4] + uHouse * B.b * uS[5];
  L += uSky * 0.07;                                   // a breath of bounce light: no corner closes to pure black
  if (uRoom > 0.0 && vW.x < -2.45 && vW.y > 3.0 && vW.z > -11.8 && vW.z < -8.5) { vec3 q = vec3(-5.3, 3.75, -11.3) - vW; float r2 = dot(q, q); L += vec3(1.0, 0.56, 0.25) * uRoom * (0.3 + 0.7 * max(dot(N2, q / sqrt(r2 + 1e-4)), 0.0)) / (0.7 + r2); }   // the baby's night lamp
  vec3 col = alb * L;
  if (k == 2.0 && flatN && abs(vW.x) < 2.6) {     // damp bricks: puddle film catches the lamp and the sky
    float wet = smoothstep(0.50, 0.66, texture2D(tDet, vW.xz * 0.11 + 0.2).r + (0.5 - h) * 0.16) * uWet;
    vec3 Nw = normalize(mix(N2, vec3(0.0, 1.0, 0.0), 0.75)); vec3 H = normalize(Ld + V);
    float fr = 0.03 + 0.97 * pow(clamp(1.0 - dot(Nw, V), 0.0, 1.0), 5.0);
    col *= 1.0 - 0.45 * wet;
    col += wet * (uLampC * lamp * pow(max(dot(Nw, H), 0.0), 90.0) * 0.9 + uHor * fr * 0.34 * A.b);
    col += uLampC * lamp * pow(max(dot(N2, H), 0.0), 24.0) * 0.06;
  }
  float f = 1.0 - exp(-dist * uFogD * (1.0 + 0.6 * exp(-max(vW.y, 0.0) * 0.5)));
  float sg = pow(max(dot(-V, uSun), 0.0), 7.0) * uSunI;      // mist glows toward the sun
  col = clamp(col, 0.0, 24.0);
  gl_FragColor = vec4(mix(col, uFogC + uSunC * sg * 0.55, clamp(f * (1.0 + sg * 0.7), 0.0, 1.0)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const SKYF = `
uniform vec3 uZen, uHor, uFogC, uSun, uSunC; uniform float uStar, uRot, uSunI, uMoon; varying vec3 vD;
float h3(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
void main(){
  vec3 d = normalize(vD); float e = max(d.y, 0.0);
  vec3 col = mix(uHor, uZen, 1.0 - pow(1.0 - e, 3.2)); col = mix(col, uFogC, exp(-e * 11.0) * 0.75);
  float s = max(dot(d, uSun), 0.0); col += uSunC * uSunI * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.45 + pow(s, 5.0) * 0.22);
  if (uStar > 0.01) {
    float c = cos(uRot), n = sin(uRot); vec3 q = vec3(d.x * c - d.y * n, d.x * n + d.y * c, d.z);
    vec3 g = q * 92.0, i = floor(g); float r = h3(i + 7.0); vec3 o = vec3(h3(i + 1.3), h3(i + 2.9), h3(i + 5.1)) * 0.6 + 0.2;
    float m = smoothstep(0.17, 0.0, length(fract(g) - o)) * step(0.955, r) * (0.35 + 2.2 * pow(h3(i + 9.7), 5.0));
    float mw = exp(-pow(dot(q, normalize(vec3(0.5, 0.62, 0.35))) * 3.4, 2.0)); m += mw * 0.018;
    col += vec3(0.82, 0.9, 1.0) * m * uStar * smoothstep(0.02, 0.28, e);
  }
  vec3 mo = normalize(vec3(-0.34, 0.42, -0.85)); float md = distance(d, mo), sh = distance(d, normalize(mo + vec3(0.017, 0.008, 0.0)));
  col += vec3(1.0, 0.95, 0.84) * uMoon * (smoothstep(0.023, 0.0215, md) * smoothstep(0.0195, 0.0225, sh) * 1.3 + exp(-md * 26.0) * 0.05);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class World {
  constructor(stage) {
    this.stage = stage; this.hour = 29; this.bright = 0; this.set = { leds: 3, hood: 0 };
    const f3 = () => ({ value: new THREE.Color() });
    this.u = { tAlb: { value: null }, tA: { value: null }, tB: { value: null }, tDet: { value: null }, uSky: f3(), uDusk: f3(), uDawn: f3(), uHouse: f3(), uLampC: { value: C('#fff0d2') }, uFogC: f3(), uHor: f3(), uLamp: { value: LAMP }, uBare: { value: 0 }, uHood: { value: 0 }, uFogD: { value: 0.01 }, uWet: { value: 1 }, uRoom: { value: 0.75 }, uS: { value: [1, 1, 1, 1, 1, 1] } };
    this.su = { uZen: f3(), uHor: this.u.uHor, uFogC: this.u.uFogC, uSun: { value: new THREE.Vector3() }, uSunC: f3(), uStar: { value: 0 }, uRot: { value: 0 }, uSunI: { value: 0 }, uMoon: { value: 0 } };
    ['uSun', 'uSunC', 'uSunI'].forEach((k) => { this.u[k] = this.su[k]; }); this.amb = 1;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ uniforms: this.su, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: SKYF, side: THREE.BackSide, depthWrite: false }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -1; stage.scene.add(this.sky);
  }
  async load(A, step = () => {}) {
    const hi = this.stage.high, sz = hi ? 2048 : 1024;
    // everything is unpacked side by side; `step` counts the parts as they land
    const part = (p, w) => p.then((v) => { step(w); return v; }), glb = part(bytes(A.lane).then((b) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b, '')), 0.15), tA = part(pack([A.lm_bare, A.lm_hood, A.lm_sky], sz), 0.2), tB = part(pack([A.lm_dusk, A.lm_dawn, A.lm_house], 1024), 0.1), det = part(detail(hi ? 512 : 256), 0.05);
    const ai = await loadImg(A.lane_albedo); let src = ai; if (!hi) { src = document.createElement('canvas'); src.width = src.height = 2048; src.getContext('2d').drawImage(ai, 0, 0, 2048, 2048); } const alb = new THREE.Texture(src); alb.colorSpace = THREE.SRGBColorSpace; alb.flipY = false; alb.anisotropy = hi ? 8 : 4; alb.needsUpdate = true; this.u.tAlb.value = alb; step(0.15);
    this.u.tA.value = await tA;
    this.u.tB.value = await tB; this.u.tA.value.anisotropy = hi ? 8 : 4;
    this.u.tDet.value = await det;
    const S = await json(A.lane_scale); this.u.uS.value = ['bare', 'hood', 'sky', 'dusk', 'dawn', 'house'].map((k) => S[k]);
    const gl = await glb;
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, defines: hi ? { BUMP: 1 } : {}, side: THREE.FrontSide });   // cloth has a separate back; drawing both sides made them flicker
    this.win = new THREE.MeshBasicMaterial({ color: 0xffb35c }); this.bulb = new THREE.MeshBasicMaterial({ color: 0xffe2b0 });
    gl.scene.traverse((o) => { if (!o.isMesh) return; const n = (o.name + (o.parent ? o.parent.name : '') + (o.material.name || '')); o.material = /glow_win/.test(n) ? this.win : /glow_bulb/.test(n) ? this.bulb : mat; o.matrixAutoUpdate = false; });
    gl.scene.updateMatrixWorld(true); this.stage.scene.add(gl.scene); this.lane = gl.scene; this.foliage(await json(A.leaves)); this.fx(); this.setTime(this.hour);
  }
  // Neem sprays: one drawn leaf card, instanced around the branch tips, lit by the same lamp and sky.
  foliage(ends) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.strokeStyle = '#6b6a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 254); g.quadraticCurveTo(70, 120, 62, 8); g.stroke();
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = 232 - i * 25, l = 54 - Math.abs(i - 3.5) * 5; g.save(); g.translate(65, y); g.rotate(s * (0.95 - i * 0.03)); g.fillStyle = ['#5f7f2f', '#6f8f38', '#54742b', '#8a9142'][(i * 3 + (s > 0 ? 1 : 0)) % 4]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(11, -l * 0.45, 2, -l); g.quadraticCurveTo(-10, -l * 0.5, 0, 0); g.fill(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const per = this.stage.high ? 26 : 15, n = ends.length * per, geo = new THREE.PlaneGeometry(0.17, 0.34); geo.translate(0, -0.15, 0);
    const m = new THREE.ShaderMaterial({ uniforms: { ...this.u, tL: { value: t }, uT: (this.lt = { value: 0 }) }, side: THREE.DoubleSide, vertexShader: 'uniform float uT; varying vec2 vUv; varying vec3 vW, vN; varying float vS; void main(){ vUv = uv; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vS = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9, 78.2, 37.7))) * 43758.5); w.xyz += vec3(sin(uT * 1.1 + w.x * 2.0 + vS * 4.0), 0.0, cos(uT * 0.9 + w.z * 2.0)) * 0.018; vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform sampler2D tL; uniform vec3 uSky, uDusk, uDawn, uLampC, uFogC, uLamp; uniform float uBare, uHood, uFogD; varying vec2 vUv; varying vec3 vW, vN; varying float vS; void main(){ vec4 a = texture2D(tL, vUv); if (a.a < 0.5) discard; vec3 d = uLamp - vW; float r = length(d), wr = 0.35 + 0.65 * abs(dot(normalize(vN), d / r)); vec3 L = uSky * (0.55 + 0.4 * vS) + (uDusk + uDawn) * (0.25 + 0.5 * vS) + uLampC * wr * 1.5 / (1.0 + r * r) * (uBare + uHood * 1.6 * smoothstep(0.5, 0.62, d.y / r)); vec3 c = a.rgb * (0.65 + 0.5 * vS) * L; gl_FragColor = vec4(mix(c, uFogC, 1.0 - exp(-length(cameraPosition - vW) * uFogD)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const im = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D(), G = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.62; let k = 0; for (const e of ends) for (let i = 0; i < per; i++) { o.position.set(e[0] + G(), e[1] + G() * 0.7 + 0.05, e[2] + G()); o.rotation.set((Math.random() - 0.5) * 1.3, Math.random() * 6.28, (Math.random() - 0.5) * 1.3); o.scale.setScalar(0.7 + Math.random() * 0.8); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } im.frustumCulled = false; this.stage.scene.add(im);
    // loose straw over the haystack, so its outline is not a clean cone
    const sg = new THREE.PlaneGeometry(0.012, 0.34); sg.translate(0, 0.1, 0); const sc = document.createElement('canvas'); sc.width = sc.height = 4; const sx = sc.getContext('2d'); sx.fillStyle = '#b79a58'; sx.fillRect(0, 0, 4, 4); const sm = m.clone(); sm.uniforms = { ...m.uniforms, tL: { value: new THREE.CanvasTexture(sc) } }; sm.uniforms.tL.value.colorSpace = THREE.SRGBColorSpace; const N = this.stage.high ? 1500 : 700, si = new THREE.InstancedMesh(sg, sm, N), pr = [[1.15, 0.6], [0.95, 1.3], [0.5, 1.9], [0.06, 2.32]];
    for (let i = 0; i < N; i++) { const u = Math.random() ** 1.3 * 3, j = Math.min(2, Math.floor(u)), f = u - j, r = pr[j][0] + (pr[j + 1][0] - pr[j][0]) * f, y = pr[j][1] + (pr[j + 1][1] - pr[j][1]) * f, a = Math.random() * 6.28; o.position.set(3.95 + Math.cos(a) * r, 0.05 + y, -10.8 + Math.sin(a) * r); o.rotation.set((Math.random() - 0.5) * 1.6 + Math.sin(a) * 1.9, Math.random() * 3, (Math.random() - 0.5) * 1.6 - Math.cos(a) * 1.9); o.scale.setScalar(0.6 + Math.random() * 0.7); o.updateMatrix(); si.setMatrixAt(i, o.matrix); } si.frustumCulled = false; this.stage.scene.add(si);
  }
  fx() {
    { // open ground beyond the houses, so high shots never look into nothing
      const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform sampler2D tDet; uniform vec3 uSky, uDusk, uDawn, uFogC; uniform float uFogD; varying vec3 vW; void main(){ float n = texture2D(tDet, vW.xz * 0.013).r; vec3 a = mix(vec3(0.10, 0.12, 0.035), vec3(0.20, 0.17, 0.075), smoothstep(0.35, 0.65, n)); vec3 c = a * (uSky + (uDusk + uDawn) * 0.45); gl_FragColor = vec4(mix(c, uFogC, 1.0 - exp(-length(cameraPosition - vW) * uFogD)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
      g.rotation.x = -Math.PI / 2; g.position.set(0, -0.35, -30); this.stage.scene.add(g); }
    const st = this.stage;
    // light for the live props: lamp, sky, low sun
    this.spot = new THREE.SpotLight(0xfff0d2, 0, 16, 1.35, 0.6, 1.6); this.spot.position.copy(LAMP); this.spot.target.position.set(LAMP.x, 0, LAMP.z); st.scene.add(this.spot, this.spot.target);
    // the visible beam: an open cone, brightest near the lamp, with drifting dust in it
    this.cu = { uI: { value: 0 }, uT: { value: 0 }, uC: this.u.uLampC };
    const cone = (r) => { const g = new THREE.CylinderGeometry(0.14, r, 5, 40, 1, true); g.translate(0, -2.5, 0); return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...this.cu, uI: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vP, vN2, vV; void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN2 = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float uI, uT; uniform vec3 uC; varying vec3 vP, vN2, vV; void main(){ float y = -vP.y / 5.0; float e = clamp(abs(dot(normalize(vN2 + 1e-5), normalize(vV + 1e-5))), 0.0, 1.0); float a = pow(e, 2.2) * pow(clamp(1.0 - y, 0.0, 1.0), 1.7) * smoothstep(0.0, 0.03, y); a *= 0.9 + 0.1 * sin(vP.x * 5.0 + uT * 0.4) * sin(vP.z * 4.0 - uT * 0.3); gl_FragColor = vec4(uC * a * uI, a * uI); }' })); };
    this.cBare = cone(5.2); this.cHood = cone(3.1); [this.cBare, this.cHood].forEach((c) => { c.position.copy(LAMP); st.scene.add(c); });
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.06, 0.62], [0.16, 0.2], [0.34, 0.06], [0.62, 0.015], [1, 0]].forEach(([k, a]) => gr.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    this.dot = new THREE.CanvasTexture(cv);
    const gv = document.createElement('canvas'); gv.width = gv.height = 256; const g2 = gv.getContext('2d'), gg = g2.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 1], [0.05, 1], [0.1, 0.62], [0.2, 0.3], [0.38, 0.12], [0.65, 0.035], [1, 0]].forEach(([k, a]) => gg.addColorStop(k, `rgba(255,255,255,${a})`)); g2.fillStyle = gg; g2.fillRect(0, 0, 256, 256); this.dazzle = 1;
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gv), toneMapped: false, color: 0xffefd0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); this.halo.position.copy(LAMP).add(new THREE.Vector3(-0.05, -0.06, 0)); st.scene.add(this.halo);
    // dust and a few moths
    const n = st.high ? 160 : 70, pos = new Float32Array((n + 7) * 3); this.dn = n; this.seed = Array.from({ length: n + 7 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.dust = new THREE.Points(pg, new THREE.PointsMaterial({ map: this.dot, size: 0.035, color: 0xfff0d2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); this.dust.frustumCulled = false; st.scene.add(this.dust);
    gsap.ticker.add((t) => this.anim(t)); 
  }
  anim(t) {
    this.cu.uT.value = t; if (this.lt) this.lt.value = t; this.glare(); if (this.dust.material.opacity < 0.005) return; const p = this.dust.geometry.attributes.position, h = this.set.hood > 0;
    for (let i = 0; i < this.seed.length; i++) { const s = this.seed[i];
      if (i < this.dn) { const y = (s[1] + t * 0.004 * (1 + s[3])) % 1, r = Math.sqrt(s[0]) * (0.2 + (1 - y) * (h ? 2.2 : 3.2)), a = s[2] * 6.28 + t * 0.03 * (s[3] - 0.5); p.setXYZ(i, LAMP.x + Math.cos(a) * r, y * 4.7, LAMP.z + Math.sin(a) * r); }
      else { const w = 1.6 + s[0] * 1.8; p.setXYZ(i, LAMP.x + Math.sin(t * w + s[1] * 9) * (0.18 + 0.2 * s[2]), LAMP.y - 0.22 - 0.16 * s[3] + Math.sin(t * w * 1.7) * 0.12, LAMP.z + Math.cos(t * w * 1.2 + s[3] * 9) * (0.2 + 0.2 * s[0])); } }
    p.needsUpdate = true;
  }
  // Glare is about angle: a bare LED dazzles from anywhere below it; a hood hides it until you stand underneath.
  glare() { const c = this.stage.camera.position, d = this._d || (this._d = new THREE.Vector3()); d.copy(c).sub(LAMP); const r = d.length(); d.divideScalar(r); this.halo.scale.setScalar(this.dazzle * (1.3 + this.set.leds * 0.4) * THREE.MathUtils.clamp(r / 5.5, 0.8, 1.7)); const down = -d.y, hood = this.set.hood > 0, v = hood ? THREE.MathUtils.smoothstep(down, 0.52, 0.66) : THREE.MathUtils.smoothstep(down, -0.02, 0.1); this.halo.position.copy(LAMP).addScaledVector(d, 0.42); this.halo.position.y -= 0.03; this.halo.material.opacity = (this.haloK || 0) * v; this.halo.material.color.set('#fff0d4').multiplyScalar(0.8 + 0.1 * this.set.leds); }
  setTime(h) {
    this.hour = h; let i = 0; while (i < K.length - 2 && K[i + 1].h < h) i++; const a = K[i], b = K[i + 1], t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))), L = (x) => a[x] + (b[x] - a[x]) * t, u = this.u, su = this.su;
    su.uZen.value.lerpColors(a.zen, b.zen, t); u.uHor.value.lerpColors(a.hor, b.hor, t); u.uFogC.value.lerpColors(a.fogC, b.fogC, t); u.uFogD.value = L('fogD');
    u.uSky.value.lerpColors(a.skyC, b.skyC, t).multiplyScalar(L('skyI') * this.amb); u.uDusk.value.lerpColors(a.duskC, b.duskC, t).multiplyScalar(L('duskI')); const dw = L('dawn'); u.uDawn.value.set('#ffc27a').multiplyScalar(dw); const ho = L('house'); u.uHouse.value.set('#ffab5a').multiplyScalar(ho); this.ho = ho;
    su.uStar.value = L('stars'); su.uRot.value = (h - 18) * 0.085; const el = L('sun'), dawn = h > 24; su.uSun.value.set(dawn ? -0.3 : -0.62, el, dawn ? -0.92 : 0.75).normalize(); su.uSunC.value.set(dawn ? '#ffcf86' : '#ffb765'); su.uSunI.value = Math.max(0, Math.min(1, (el + 0.1) * 4)); su.uMoon.value = L('stars') * 0.9;
    this.win && this.win.color.set('#ff9d45').multiplyScalar(0.06 + 1.5 * ho); this.bulb && this.bulb.color.set('#ffdca6').multiplyScalar(0.2 + 3 * ho);
    const s = this.stage; s.hemi.color.copy(u.uSky.value); s.hemi.groundColor.copy(u.uSky.value).multiplyScalar(0.35); s.hemi.groundColor.r += u.uDusk.value.r * 0.12; s.hemi.groundColor.g += u.uDusk.value.g * 0.12; s.hemi.intensity = 1.45; s.key.color.copy(dawn ? u.uDawn.value : u.uDusk.value); s.key.intensity = 1.9; s.key.position.copy(su.uSun.value).multiplyScalar(50); s.scene.environmentIntensity = 0.018 + 0.42 * L('skyI');
    this.apply();
  }
  // Lamp output. bright 0..1 is the LEDs' own state (off, flicker, on); set = { leds, hood }.
  apply() {
    const { leds, hood } = this.set, I = this.bright * leds * [1, 0.83, 1.25][hood], u = this.u; u.uBare.value = hood ? 0 : I; u.uHood.value = hood ? I : 0;
    if (!this.spot) return; this.spot.angle = hood ? 0.95 : 1.4; this.spot.intensity = I * 17; const day = Math.min(1, this.stage.hemi.color.g * 1.4), vis = this.bright * (1 - 0.85 * day);
    this.cBare.material.uniforms.uI.value = hood ? 0 : 0.05 * leds * vis; this.cHood.material.uniforms.uI.value = hood ? 0.085 * leds * vis * [1, 0.83, 1.25][hood] : 0;
    this.haloK = this.bright;  this.dust.material.opacity = 0.16 * leds * vis; if (this.onLamp) this.onLamp(this.bright, this.set); this.stage.invalidate();
  }
  setup(s) { this.set = { leds: s.leds, hood: s.hood }; this.apply(); }
  lamp(on, quick = false) { gsap.killTweensOf(this, 'bright'); if (quick) { this.bright = on ? 1 : 0; this.apply(); return Promise.resolve(); } return gsap.to(this, on ? { keyframes: [{ bright: 0.7, duration: 0.04 }, { bright: 0.1, duration: 0.09 }, { bright: 0.85, duration: 0.05 }, { bright: 0.5, duration: 0.07 }, { bright: 1, duration: 0.5 }], onUpdate: () => this.apply() } : { keyframes: [{ bright: 0.35, duration: 0.12 }, { bright: 0.75, duration: 0.08 }, { bright: 0.12, duration: 0.3 }, { bright: 0.3, duration: 0.06 }, { bright: 0, duration: 0.5 }], onUpdate: () => this.apply() }); }
  time(h, dur, ease = 'none', cb) { const o = { h: this.hour }; return gsap.to(o, { h, duration: dur, ease, onUpdate: () => { this.setTime(o.h); cb && cb(o.h); } }); }
}
