#!/usr/bin/env python3
"""Spēļu serveris: anonīms skaits un redaktora «Publicēt». Tikai Python standarta bibliotēka.

  POST /api/<slug>/start | finish   +1 šodienas skaitam (bez IP, sīkdatnēm un identifikatoriem)
  GET  /api/<slug>/stats            skaits pa dienām          (X-Key)
  PUT  /api/<slug>/quest            jauna quest.json versija  (X-Key)

Mapes: <root>/live/<slug>/   = ko nginx rāda apmeklētājiem (quest.json, img/)
       <root>/private/<slug>/ = key.sha256, counts.json, versions/ (nginx tās nekad nerāda)
Spēle bez key.sha256 (paraugs) ir tikai lasāma.
Jauna parole: spele_api.py key <slug>
"""
import base64, binascii, datetime, hashlib, hmac, json, os, re, secrets, sys, tempfile, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(os.environ.get('SPELE_ROOT', '/srv/spele'))
PORT = int(os.environ.get('SPELE_PORT', '8014'))
MAX = 24 * 1024 * 1024
KEEP = 30
LOCK = threading.Lock()
SLUG = re.compile(r'^[a-z0-9][a-z0-9-]{0,40}$')
DATA = re.compile(r'^data:image/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$')
MAGIC = {'webp': lambda b: b[:4] == b'RIFF' and b[8:12] == b'WEBP', 'jpeg': lambda b: b[:3] == b'\xff\xd8\xff', 'png': lambda b: b[:8] == b'\x89PNG\r\n\x1a\n'}


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent)
    with os.fdopen(fd, 'wb') as f:
        f.write(data)
    os.chmod(tmp, 0o644)
    os.replace(tmp, path)


def store_images(node, folder):
    """Attēlus no data: adresēm saglabā failos un JSON atstāj tikai ceļu."""
    if isinstance(node, dict):
        return {k: store_images(v, folder) for k, v in node.items()}
    if isinstance(node, list):
        return [store_images(v, folder) for v in node]
    if isinstance(node, str) and node.startswith('data:'):
        m = DATA.match(node)
        if not m:
            raise ValueError('image')
        raw = base64.b64decode(m[2], validate=True)
        if not MAGIC[m[1]](raw):
            raise ValueError('image')
        name = f"u-{hashlib.sha256(raw).hexdigest()[:16]}.{'jpg' if m[1] == 'jpeg' else m[1]}"
        if not (folder / name).exists():
            write(folder / name, raw)
        return f'img/{name}'
    return node


class Api(BaseHTTPRequestHandler):
    server_version, sys_version = 'spele', ''
    timeout = 30

    def reply(self, code, body=b''):
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def target(self):
        p = self.path.split('?')[0].strip('/').split('/')
        if len(p) != 3 or p[0] != 'api' or not SLUG.match(p[1]) or not (ROOT / 'private' / p[1]).is_dir():
            return None, None
        return p[1], p[2]

    def allowed(self, slug):
        try:
            want = (ROOT / 'private' / slug / 'key.sha256').read_text().strip()
        except OSError:
            return False
        got = hashlib.sha256(self.headers.get('X-Key', '').encode()).hexdigest()
        return hmac.compare_digest(want, got)

    def do_POST(self):
        slug, what = self.target()
        if not slug or what not in ('start', 'finish'):
            return self.reply(404)
        path = ROOT / 'private' / slug / 'counts.json'
        with LOCK:
            counts = json.loads(path.read_text()) if path.exists() else {}
            day = counts.setdefault(datetime.date.today().isoformat(), {})
            day[what] = day.get(what, 0) + 1
            write(path, json.dumps(counts).encode())
        self.reply(204)

    def do_GET(self):
        slug, what = self.target()
        if not slug or what != 'stats':
            return self.reply(404)
        if not self.allowed(slug):
            return self.reply(403)
        path = ROOT / 'private' / slug / 'counts.json'
        self.reply(200, path.read_bytes() if path.exists() else b'{}')

    def do_PUT(self):
        slug, what = self.target()
        if not slug or what != 'quest':
            return self.reply(404)
        if not self.allowed(slug):
            return self.reply(403)
        size = int(self.headers.get('Content-Length') or 0)
        if not 0 < size <= MAX:
            return self.reply(413)
        try:
            quest = json.loads(self.rfile.read(size))
            if not isinstance(quest, dict) or not isinstance(quest.get('tasks'), list) or not quest['tasks'] or not quest.get('title'):
                raise ValueError('quest')
            quest = store_images(quest, ROOT / 'live' / slug / 'img')
        except (ValueError, binascii.Error, RecursionError):
            return self.reply(400)
        body = json.dumps(quest, ensure_ascii=False).encode()
        with LOCK:
            live = ROOT / 'live' / slug / 'quest.json'
            old = ROOT / 'private' / slug / 'versions'
            if live.exists():
                write(old / f"{datetime.datetime.now():%Y%m%d-%H%M%S-%f}.json", live.read_bytes())
                for f in sorted(old.glob('*.json'))[:-KEEP]:
                    f.unlink()
            write(live, body)
        self.reply(200, body)

    def log_message(self, *a):  # nginx jau raksta žurnālu; te IP adreses neglabājam
        pass


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'key' and SLUG.match(sys.argv[2]):
        key = '-'.join(secrets.token_hex(2) for _ in range(4))
        write(ROOT / 'private' / sys.argv[2] / 'key.sha256', hashlib.sha256(key.encode()).hexdigest().encode())
        print(key)
    else:
        ThreadingHTTPServer(('127.0.0.1', PORT), Api).serve_forever()
