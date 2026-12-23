"""Packs the game into one offline file, dist/index.html. python3 tools/pack.py   Needs only Python.
index.html runs as it is on a web server; this is for a file that opens with a double click. It puts the pictures,
voices and fonts inside the page, joins the modules in order, and squeezes the code (tools/unpack.js opens it again)."""
import base64, graphlib, gzip, json, pathlib, posixpath, re, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; LIMIT = 6_000_000
MIME = {'.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.json': 'application/json'}
def stop(why): sys.exit('PACK STOPPED: ' + why)
def read(p): return (ROOT/p).read_text(encoding='utf-8')
def data(p):
    if not (ROOT/p).is_file(): stop('missing file ' + p)
    return f'data:{MIME[pathlib.Path(p).suffix]};base64,' + base64.b64encode((ROOT/p).read_bytes()).decode()
def css(p, text):   # every url() in a stylesheet becomes the file itself
    return re.sub(r"url\((['\"]?)(?!data:|#)([^'\")]+)\1\)", lambda m: f"url('{data(posixpath.normpath(posixpath.join(posixpath.dirname(p), m[2])))}')", text)

html = read('index.html')
def find(spec, frm):
    if spec.startswith('.'): return posixpath.normpath(posixpath.join(posixpath.dirname(frm), spec))
    stop(f'{frm} imports "{spec}": give its path, starting with a dot, so older browsers find it too')

# Each module becomes a function that fills its own object. Imports and exports must start a line or follow "; ".
AT = r'(?:^|(?<=; ))'
IMPORT = re.compile(AT + r'import\s+(?:(\w+)|\*\s+as\s+(\w+)|\{([^}]*)\})\s+from\s+[\'"]([^\'"]+)[\'"];?', re.M)
LIST = re.compile(AT + r'export\s*\{([^}]*)\}(?:\s*from\s*[\'"]([^\'"]+)[\'"])?;?', re.M)
NAMED = re.compile(AT + r'export\s+(?=(?:const|let|var|class|function|async\s+function)\s+(\w+))', re.M)
def pairs(s): return [(a, b or a) for a, b in re.findall(r'(\w+)(?:\s+as\s+(\w+))?', re.sub(r'//.*|/\*.*?\*/', '', s))]
code, needs, gives, wants = {}, {}, {}, []
def load(p):
    if p in code: return
    if not (ROOT/p).is_file(): stop('missing module ' + p)
    code[p] = ''; needs[p] = []; gives[p] = set(); out = []
    def dep(spec): d = find(spec, p); needs[p].append(d); load(d); return f'M[{json.dumps(d)}]'
    def imp(m):
        o = dep(m[4]); d = needs[p][-1]
        if m[2]: wants.extend((p, d, n) for n in re.findall(r'(?<![\w.$])' + m[2] + r'\.(\w+)', src)); return f'const {m[2]} = {o};'
        ns = [('default', m[1])] if m[1] else pairs(m[3]); wants.extend((p, d, a) for a, _ in ns)
        return 'const { ' + ', '.join(f'{a}: {b}' for a, b in ns) + f' }} = {o};'
    def lst(m):
        o = dep(m[2]) + '.' if m[2] else ''; ns = pairs(m[1]); gives[p].update(b for _, b in ns)
        if o: wants.extend((p, needs[p][-1], a) for a, _ in ns)
        out.extend(f'{b}: {{ enumerable: true, get: () => {o}{a} }}' for a, b in ns); return ''
    def named(m): gives[p].add(m[1]); out.append(f'{m[1]}: {{ enumerable: true, get: () => {m[1]} }}'); return ''
    src = read(p); body = NAMED.sub(named, LIST.sub(lst, IMPORT.sub(imp, src)))
    left = re.search(r'^(?:import|export)\b.*|import\.meta.*', body, re.M)
    if left: stop(f'{p} has an import or export this packer does not know: {left[0][:90]}')
    code[p] = f'// {p}\n(() => {{ const X = M[{json.dumps(p)}] = {{}}; Object.defineProperties(X, {{ {", ".join(out)} }});\n{body}\n}})();\n'
load('src/main.js')
for p, d, n in wants:
    if n not in gives[d]: stop(f'{p} uses {n}, but {d} does not export it')
try: order = list(graphlib.TopologicalSorter(needs).static_order())
except graphlib.CycleError as e: stop('modules import each other in a circle: ' + ' > '.join(e.args[1]))
js = '"use strict";(() => { const M = {};\n' + ''.join(code[p] for p in order) + '})();'

# The lists in files.js must match the folders, so nothing is left behind and nothing is dead weight.
lines = re.findall(r"^\s*\['(\w+)',", read('src/vo/lines.js'), re.M); listed = read('src/core/files.js')
files = [f'src/{d}/{n}' for d, n in [('assets', n) for n in re.findall(r"'(\w+\.(?:glb|webp|json))'", listed)] + [('assets', f'vo_{i}.mp3') for i in lines] + [('skai', n) for n in re.findall(r"'(\w+\.svg)'", listed)]]
real = {p.relative_to(ROOT).as_posix() for d in ('assets', 'skai') for p in (ROOT/'src'/d).iterdir() if p.suffix in MIME}
if set(files) != real: stop('src/core/files.js and the folders differ: ' + ', '.join(sorted(set(files) ^ real)))

def swap(t, a, b):
    if t.count(a) != 1: stop('index.html should hold this once: ' + a[:70])
    return t.replace(a, b)
html = re.sub(r'<!-- Browsers do not run separate.*?-->\n<script id="src-only">.*?</script>\n', '', html, flags=re.S)
if 'src-only' in html: stop('could not take the source-page script out of index.html')
html = re.sub(r'(<img src=")([^"]+)', lambda m: m[1] + data(m[2]), css('index.html', html))
for s in ('src/style.css', 'src/skai/skai.css'): html = swap(html, f'<link rel="stylesheet" href="{s}">', f'<style>\n{css(s, read(s))}</style>')
squeezed = base64.b64encode(gzip.compress(js.encode(), 9, mtime=0)).decode()
html = swap(html, '<script type="module" src="src/main.js"></script>', '<script>window.FILES=' + json.dumps({f: data(f) for f in files}) + f'</script>\n<script id="code" type="text/plain">{squeezed}</script>\n<script>\n{read("tools/unpack.js")}</script>')
(ROOT/'dist').mkdir(exist_ok=True); (ROOT/'dist'/'index.html').write_text(html, encoding='utf-8'); size = len(html.encode())
print(f'dist/index.html  {size/1e6:.2f} MB  ({len(order)} modules, {len(files)} files, {(LIMIT-size)/1e6:.2f} MB left under {LIMIT/1e6:.0f} MB)')
if size > LIMIT: stop('the file is over the limit')
