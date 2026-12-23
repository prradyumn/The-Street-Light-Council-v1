"""Plays the game live from its source files. python3 tools/serve.py [port]   (then open http://localhost:5190/)
Needs only Python. Edit a file, refresh the page, and the change is there."""
import functools, http.server, pathlib, sys, urllib.parse
ROOT = pathlib.Path(__file__).resolve().parents[1]
class Page(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.json': 'application/json'}
    def send_head(self):   # never hand out .env, .git or anything else hidden
        if any(p.startswith('.') for p in urllib.parse.unquote(urllib.parse.urlsplit(self.path).path).split('/')): self.send_error(404); return None
        return super().send_head()
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()   # always check for a newer file
    def log_request(self, code='-', size='-'):
        if '-v' in sys.argv or str(getattr(code, 'value', code)) >= '400': super().log_request(code, size)
if __name__ == '__main__':
    port = next((int(a) for a in sys.argv[1:] if a.isdigit()), 5190)
    with http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Page, directory=str(ROOT))) as s:
        print(f'The Street Light Council: http://localhost:{port}/   (Ctrl+C to stop)', flush=True)
        try: s.serve_forever()
        except KeyboardInterrupt: pass
