// Opens the squeezed game code inside the packed file (made by tools/pack.py), then starts it.
// A small gzip reader of our own, so tablets without DecompressionStream still play.
(() => {
  const el = document.getElementById('code'), bin = atob(el.textContent), src = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) src[i] = bin.charCodeAt(i);
  const n = src.length, out = new Uint8Array(src[n - 4] | src[n - 3] << 8 | src[n - 2] << 16 | src[n - 1] << 24); let p = 10, o = 0, hold = 0, have = 0;   // pack.py writes a plain 10-byte header; the last 4 bytes are the full size
  const bits = (k) => { while (have < k) { hold |= src[p++] << have; have += 8; } const v = hold & ((1 << k) - 1); hold >>>= k; have -= k; return v; };
  const tree = (len) => { const count = new Uint16Array(16), at = new Uint16Array(16), sym = new Uint16Array(len.length); for (const l of len) count[l]++; count[0] = 0; for (let i = 1; i < 16; i++) at[i] = at[i - 1] + count[i - 1]; len.forEach((l, i) => { if (l) sym[at[l]++] = i; }); return { count, sym }; };
  const next = (t) => { let c = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { c |= bits(1); const k = t.count[l]; if (c - k < first) return t.sym[i + c - first]; i += k; first = (first + k) << 1; c <<= 1; } throw new Error('The game file is damaged'); };
  const steps = (start, extra) => { const b = []; let v = start; for (const e of extra) { b.push([v, e]); v += 1 << e; } return b; };
  const L = steps(3, [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5]), D = steps(1, [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]); L.push([258, 0]);
  const fixed = [tree([...Array(288).keys()].map((i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))), tree(Array(30).fill(5))];
  for (let last = 0; !last;) {
    last = bits(1); const kind = bits(2);
    if (!kind) { hold = have = 0; const k = src[p] | src[p + 1] << 8; p += 4; out.set(src.subarray(p, p + k), o); p += k; o += k; continue; }
    let [lit, dist] = fixed;
    if (kind === 2) {
      const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, q = Array(19).fill(0), len = []; for (let i = 0; i < c; i++) q[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
      const t = tree(q); while (len.length < a + b) { const s = next(t); if (s < 16) len.push(s); else { const v = s === 16 ? len[len.length - 1] : 0; for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k--;) len.push(v); } }
      lit = tree(len.slice(0, a)); dist = tree(len.slice(a));
    }
    for (let s; (s = next(lit)) !== 256;) { if (s < 256) { out[o++] = s; continue; } const [lb, le] = L[s - 257], k = lb + bits(le), [db, de] = D[next(dist)], d = db + bits(de); for (let i = 0; i < k; i++, o++) out[o] = out[o - d]; }
  }
  if (o !== out.length) throw new Error('The game file is damaged');
  el.remove(); const s = document.createElement('script'); s.textContent = new TextDecoder().decode(out); document.body.append(s);
})();
