// Worn industrial surfaces with no textures. Blender bakes a MASK vertex colour on every prop
// (R ambient occlusion, G convex edges, B cavities); this shader turns it into chipped paint on edges,
// grime and rust in creases, darker occluded corners and a little colour variation from world-space noise.
import * as THREE from '../../lib/three/build/three.module.js';

// Ready-made cloudy noise in a small tile. One lookup replaces four octaves of maths per call.
const NZ = (() => { const n = 128, d = new Uint8Array(n * n * 4), g = [8, 16, 32, 64].map((f) => { const a = Array.from({ length: f * f }, Math.random); return (x, y) => { const X = x * f / n, Y = y * f / n, i = Math.floor(X), j = Math.floor(Y); let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (p, r) => a[(r % f) * f + (p % f)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = g[0](x, y) * 0.5 + g[1](x, y) * 0.25 + g[2](x, y) * 0.125 + g[3](x, y) * 0.0625, o = (y * n + x) * 4; d[o] = d[o + 1] = d[o + 2] = v * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
const NOISE = `uniform sampler2D uNz; float wfbm(vec3 p){ return texture2D(uNz, p.xy * 0.125 + p.z * vec2(0.047, 0.083)).r; }`;

// Look of each material name coming from Blender. wear: edge chipping, grime: dirt in creases, rust: how much
// of that dirt turns orange, scale: noise frequency (per cm), bare: the metal under the paint.
export const LOOKS = {
  galv: { color: 0x8f979c, rough: 0.5, metal: 0.85, wear: 0, grime: 0.7, rust: 0.55 },
  alu: { color: 0xb9bec2, rough: 0.35, metal: 0.9, wear: 0, grime: 0.4, rust: 0 },
  housing: { color: 0x4a5157, rough: 0.5, metal: 0.4, wear: 0.4, grime: 0.6, rust: 0.2, bare: 0x9aa0a3 },
  white: { color: 0xdcdcd6, rough: 0.5, metal: 0, wear: 0, grime: 0.4, rust: 0 },
  black: { color: 0x141416, rough: 0.5, metal: 0, wear: 0, grime: 0.2, rust: 0 },
  box: { color: 0x6f7f78, rough: 0.55, metal: 0.2, wear: 0.8, grime: 0.8, rust: 0.6 },
  conc: { color: 0x827e76, rough: 0.95, metal: 0, wear: 0, grime: 0.8, rust: 0.1 },
  tabletop: { color: 0x7d5532, rough: 0.55, metal: 0, wear: 0.3, grime: 0.5, rust: 0, clearcoat: 0.2, grain: 1, grainDir: [1, 0, 0], bare: 0xa98256, scale: 24 },
  board: { color: 0xe6e2d6, rough: 0.55, metal: 0, wear: 0, grime: 0.35, rust: 0, scale: 40 },
  ic: { color: 0x17181a, rough: 0.5, metal: 0, wear: 0, grime: 0.15, rust: 0, scale: 90 },
  tin: { color: 0xc9ced2, rough: 0.28, metal: 0.95, wear: 0, grime: 0.25, rust: 0, scale: 60 },
  resist: { color: 0xc9ad7c, rough: 0.5, metal: 0, wear: 0, grime: 0.2, rust: 0, scale: 90 },
  w_red: { color: 0xc23526, rough: 0.35, metal: 0, wear: 0, grime: 0.15, rust: 0, clearcoat: 0.3, scale: 60 },
  w_black: { color: 0x1b1b1d, rough: 0.35, metal: 0, wear: 0, grime: 0.1, rust: 0, clearcoat: 0.3, scale: 60 },
  w_yellow: { color: 0xdba922, rough: 0.35, metal: 0, wear: 0, grime: 0.15, rust: 0, clearcoat: 0.3, scale: 60 },
  w_blue: { color: 0x2f62b5, rough: 0.35, metal: 0, wear: 0, grime: 0.1, rust: 0, clearcoat: 0.3, scale: 60 },
  w_green: { color: 0x2f8f55, rough: 0.35, metal: 0, wear: 0, grime: 0.1, rust: 0, clearcoat: 0.3, scale: 60 },
  cell: { color: 0xc9731f, rough: 0.3, metal: 0.55, wear: 0.2, grime: 0.2, rust: 0, scale: 50 },
  cellblk: { color: 0x1c1c20, rough: 0.35, metal: 0.4, wear: 0.2, grime: 0.2, rust: 0, scale: 50 },
  ldr: { color: 0xd8cbb0, rough: 0.35, metal: 0, wear: 0, grime: 0.1, rust: 0, clearcoat: 0.6, scale: 60 },
  trim: { color: 0x2458b8, rough: 0.4, metal: 0, wear: 0, grime: 0.15, rust: 0, scale: 80 },
  brass: { color: 0xc39a52, rough: 0.35, metal: 0.95, wear: 0, grime: 0.3, rust: 0, scale: 80 },
  card: { color: 0xa98556, rough: 0.95, metal: 0, wear: 0, grime: 0.25, rust: 0, scale: 70 },
  stick: { color: 0x8a6238, rough: 0.55, metal: 0, wear: 0.2, grime: 0.5, rust: 0, scale: 8 },
  skin: { color: 0x74462e, rough: 0.6, metal: 0, wear: 0, grime: 0.2, rust: 0, scale: 6 },
  leather: { color: 0x4b2f20, rough: 0.6, metal: 0, wear: 0.4, grime: 0.4, rust: 0, scale: 9 },
  shoe: { color: 0x17181a, rough: 0.4, metal: 0, wear: 0.3, grime: 0.5, rust: 0, scale: 9 },
};

export const wearLow = { on: false };
export function wearMaterial(name, over = {}) {
  const L = { ...(LOOKS[name] || { color: 0x808080, rough: 0.5, metal: 0.5, wear: 0, grime: 0.4, rust: 0, scale: 0.05 }), ...over };
  const p = { name, color: L.color, roughness: L.rough, metalness: L.metal, envMapIntensity: 1 };
  const m = L.clearcoat && !wearLow.on ? new THREE.MeshPhysicalMaterial({ ...p, clearcoat: L.clearcoat, clearcoatRoughness: 0.4 }) : new THREE.MeshStandardMaterial(p);   // the cheaper material wherever there is no lacquer
  m.userData.look = L;
  const u = {
    uNz: { value: NZ }, uWear: { value: L.wear }, uGrime: { value: L.grime }, uRust: { value: L.rust }, uScale: { value: L.scale === undefined ? 3 : L.scale },
    uBare: { value: new THREE.Color(L.bare === undefined ? 0x8a8c8e : L.bare) }, uRustCol: { value: new THREE.Color(0x5a2a12) },
    uGrain: { value: L.grain || 0 }, uGrainDir: { value: new THREE.Vector3(...(L.grainDir || [0, 1, 0])).normalize() },
  };
  m.userData.wear = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 color;\nvarying vec4 vMask;\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vMask = color;\n  vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vMask; varying vec3 vWP;\nuniform float uWear, uGrime, uRust, uScale, uGrain; uniform vec3 uBare, uRustCol, uGrainDir;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wAo = vMask.r, wEdge = vMask.g, wCav = vMask.b;
        vec3 wp = vWP * uScale;
        float wN = wfbm(wp), wN2 = wfbm(wp * 5.3 + 11.0);
        float wStreak = smoothstep(0.55, 0.95, wfbm(vec3(wp.x * 3.0, wp.y * 0.35, wp.z * 3.0)));
        float wChip = smoothstep(0.42, 0.7, wEdge * 0.85 + wN2 * 0.6 - 0.18) * uWear;
        float wGrime = clamp(wCav * 0.8 + (1.0 - wAo) * 0.9 + smoothstep(0.5, 0.85, wN) * 0.45 + wStreak * 0.6, 0.0, 1.0) * uGrime;
        vec3 wCol = diffuseColor.rgb * (0.82 + 0.36 * wN);
        if (uGrain > 0.0) {   // wood: growth rings stretched along the grain, fine fibres, a few darker streaks
          float wAl = dot(wp, uGrainDir); vec3 wPp = wp - wAl * uGrainDir;
          float wRing = fract(wfbm(wPp * 1.6 + vec3(wAl * 0.05)) * 7.0 + length(wPp.xz) * 0.0);
          float wFib = wfbm(wPp * 22.0 + vec3(wAl * 0.4));
          float wG = smoothstep(0.15, 0.55, wRing) * smoothstep(1.0, 0.7, wRing);
          wCol *= mix(0.62, 1.14, mix(wG, wFib, 0.35)) * uGrain + (1.0 - uGrain);
        }
        wCol = mix(wCol, uBare * (0.7 + 0.5 * wN2), wChip);
        wCol = mix(wCol, uRustCol * (0.8 + 0.6 * wN2), clamp(wGrime * uRust * 0.9 + wChip * uRust * 0.35, 0.0, 1.0));
        wCol *= mix(1.0, 0.45, wGrime * 0.75);
        wCol *= mix(0.55, 1.0, wAo);
        diffuseColor.rgb = wCol;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + wGrime * 0.35 - wChip * 0.15 + (wN2 - 0.5) * 0.12, 0.04, 1.0);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = clamp(mix(metalnessFactor, 0.9, wChip) * (1.0 - wGrime * uRust * 0.6), 0.0, 1.0);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= wAo;
        reflectedLight.indirectSpecular *= mix(0.25, 1.0, wAo);
        reflectedLight.directSpecular *= mix(0.5, 1.0, wAo);`);
  };
  m.customProgramCacheKey = () => 'wear' + (m.isMeshPhysicalMaterial ? 'P' : 'S');
  return m;
}

// Swap every Blender material on an object for its worn version (one shared material per name).
const cache = {};
export function dress(obj, over = {}) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material && o.material.name;
    const key = n + JSON.stringify(over[n] || {});
    o.material = cache[key] || (cache[key] = wearMaterial(n, over[n]));
    if (!o.geometry.attributes.color) {   // no masks baked: neutral masks
      const c = new Float32Array(o.geometry.attributes.position.count * 4).fill(1);
      for (let i = 0; i < c.length; i += 4) { c[i + 1] = 0; c[i + 2] = 0; }
      o.geometry.setAttribute('color', new THREE.BufferAttribute(c, 4));
    }
  });
}

// gltfpack quantises positions and keeps the dequantising transform on the mesh node. To reuse a geometry
// elsewhere (instancing, swapping), un-quantise it and bake that transform in.
export function flatGeom(node) {
  const mesh = node.isMesh ? node : node.getObjectByProperty('isMesh', true);
  node.updateMatrixWorld(true);
  const M = node.isMesh ? node.matrix.clone() : new THREE.Matrix4().copy(node.matrixWorld).invert().multiply(mesh.matrixWorld);
  const g = mesh.geometry.clone();
  for (const k of ['position', 'normal']) {
    const a = g.attributes[k]; if (!a) continue;
    const f = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
    g.setAttribute(k, new THREE.BufferAttribute(f, 3));
  }
  g.applyMatrix4(M);
  g.userData.mat = mesh.material && mesh.material.name;
  return g;
}
