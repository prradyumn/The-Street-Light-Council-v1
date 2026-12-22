import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// One offline file, in reading order: front page, then styles and fonts, then the game. Browsers paint the front
// page while the rest is still downloading, instead of showing grey until all of it has arrived.
const frontFirst = () => ({ name: 'front-first', enforce: 'post', generateBundle: { order: 'post', handler(_, b) {
  const f = b['index.html']; let t = String(f.source);
  const cut = (open, close) => { const i = t.indexOf(open), j = t.indexOf(close, i) + close.length; if (i < 0 || j < i) throw new Error('front-first: missing ' + open); const s = t.slice(i, j); t = t.slice(0, i) + t.slice(j); return s; };
  cut('<!-- This is the source page', '-->'); cut('<script id="src-only"', '</script>');
  const js = cut('<script type="module"', '</script>'), k = t.indexOf('</style>') + 8, i = t.indexOf('<style', k), j = t.indexOf('</style>', i) + 8; if (i < 0) throw new Error('front-first: missing game styles');
  const css = t.slice(i, j); t = t.slice(0, i) + t.slice(j); const e = t.lastIndexOf('</body>'); f.source = t.slice(0, e) + css + '\n' + js + '\n' + t.slice(e);
} } });
export default defineConfig({
  plugins: [viteSingleFile(), frontFirst()],
  build: { assetsInlineLimit: 100000000, cssCodeSplit: false, chunkSizeWarningLimit: 5000, target: 'es2019' },
});
