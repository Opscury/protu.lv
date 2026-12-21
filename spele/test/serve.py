"""Lokāls serveris pārbaudēm: dist/ + API, tāpat kā nginx uz servera. python3 test/serve.py [ports]"""
import http.server, os, pathlib, signal, subprocess, sys, tempfile, urllib.error, urllib.request
here = pathlib.Path(__file__).resolve().parent.parent
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
root = pathlib.Path(os.environ.get('SPELE_ROOT') or tempfile.mkdtemp())
for d in (here / 'dist').iterdir():
    (root / 'private' / d.name).mkdir(parents=True, exist_ok=True)
api = subprocess.Popen([sys.executable, here / 'server/spele_api.py'], env={**os.environ, 'SPELE_ROOT': str(root), 'SPELE_PORT': str(port + 1)})

signal.signal(signal.SIGTERM, lambda *_: sys.exit())
class S(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split('?')[0].split('#')[0].lstrip('/')
        live = root / 'live' / p
        return str(live if live.is_file() else here / 'dist' / p)
    def proxy(self):
        n = int(self.headers.get('Content-Length') or 0)
        req = urllib.request.Request(f'http://127.0.0.1:{port + 1}{self.path}', data=self.rfile.read(n) if n else (b'' if self.command != 'GET' else None), method=self.command, headers={k: v for k, v in self.headers.items() if k.lower() in ('x-key', 'content-type')})
        try: r = urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req)
        except urllib.error.HTTPError as e: r = e
        body = r.read(); self.send_response(r.status); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self): self.proxy() if self.path.startswith('/api/') else super().do_GET()
    do_POST = do_PUT = proxy
    def log_message(self, *a): pass
S.extensions_map.update({'.mjs': 'text/javascript', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp'})
try: http.server.ThreadingHTTPServer(('127.0.0.1', port), S).serve_forever()
finally: api.terminate()
