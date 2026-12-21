#!/usr/bin/env python3
"""NETRUN//GM: optional local server for chats on phones.

Serves the tools and relays the chats the GM shares to phones in the
same network. Uses only the Python standard library and stays in the
local network.

    python3 server/chat-server.py                              # port 8000
    python3 server/chat-server.py 8080                         # another port
    python3 server/chat-server.py --allow https://example.org  # GM page hosted elsewhere

The GM opens NETRUN//GM in a browser on this computer: either
http://localhost:<port>/netrun.html, or the GitHub Pages copy and enters
localhost:<port> as server address in the chat editor (an https page may only
reach this server through localhost).
Players open the address it prints (http://<this computer's IP>:<port>/chat.html)
on their phones and type four-digit chat codes: a phone gets the chats of
its codes and nothing else. Players pick a name and may write in a chat
when the GM allows it for that chat; everything else only this computer changes.
Rulebook PDFs, ZIPs and hidden files are never served.
"""
import json
import os
import re
import uuid
import socket
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # the site: one folder up from server/


def parse_args(argv):
    port, allow, i = 8000, ['https://thismusicdude.github.io'], 0
    while i < len(argv):
        if argv[i] == '--allow' and i + 1 < len(argv):
            allow.append(argv[i + 1].rstrip('/'))
            i += 2
            continue
        if argv[i].isdigit():
            port = int(argv[i])
        i += 1
    return port, set(allow)


PORT, ALLOW = parse_args(sys.argv[1:])
MAX_BODY = 8 * 1024 * 1024
BLOCKED = ('.pdf', '.zip', '.py', '.md')

MAX_CODES = 20                 # chats one phone may follow
MAX_NAME, MAX_TEXT = 24, 500
SAY_GAP = 0.8                  # seconds between two messages from one phone
CODE_RE = re.compile(r'^\d{4}$')
ID_RE = re.compile(r'^[A-Za-z0-9_-]{6,40}$')

lock = threading.Condition()
store = {
    'v': 0,
    'data': {'chats': [], 'contacts': [], 'crew': '', 'typing': None},
    'pending': [],   # player messages the GM page has not taken over yet
    'inbox': [],     # (seq, message) for the GM page
    'seq': 0,
}
last_say = {}  # phone address → time of its last message


def clean(s, n):
    s = re.sub(r'[\x00-\x08\x0b-\x1f\x7f]', '', str(s or '')).strip()
    return s[:n]


def chat_by_code(data, code):
    return next((c for c in data.get('chats', []) if isinstance(c, dict) and c.get('code') == code), None)


def view(data, codes):
    """The chats behind the codes, with only the senders they use, plus the codes nobody uses."""
    chats, used, unknown, names = [], set(), [], set()
    for code in codes:
        ch = chat_by_code(data, code)
        if ch is None:
            unknown.append(code)
            continue
        msgs = list(ch.get('msgs', []))
        for p in store['pending']:
            if p['ch'] == ch.get('id'):
                msgs.append({'id': p['id'], 'from': 'p:' + p['name'], 'text': p['text'], 'sent': p['at'], 'pending': True})
                names.add(p['name'])
        chats.append({'code': code, 'id': ch.get('id'), 'title': ch.get('title'), 'color': ch.get('color'),
                      'write': bool(ch.get('write')), 'msgs': msgs})
        used |= {m.get('from') for m in msgs}
    typing = data.get('typing')
    ids = {c['id'] for c in chats}
    typing = typing if typing and typing.get('ch') in ids else None
    contacts = [c for c in data.get('contacts', []) if c.get('id') in used or (typing and typing.get('from') == c.get('id'))]
    contacts += [{'id': 'p:' + n, 'name': n, 'player': True} for n in sorted(names)]
    return {'chats': chats, 'contacts': contacts, 'crew': data.get('crew', ''), 'typing': typing}, unknown


def origin_ok(origin):
    """Pages that may talk to the API from another address: the GitHub Pages copy,
    --allow origins and localhost; same-address requests carry no foreign origin."""
    if not origin:
        return True
    if origin in ALLOW or origin in (f'http://{IP}:{PORT}',):
        return True
    host = urlparse(origin).hostname
    return urlparse(origin).scheme == 'http' and host in ('localhost', '127.0.0.1', '[::1]', '::1')


def lan_ip():
    """This computer's address in the local network (no packet is sent)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        return s.getsockname()[0]
    except OSError:
        return '127.0.0.1'
    finally:
        s.close()


IP = lan_ip()
URL = f'http://{IP}:{PORT}/chat.html'


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def send_json(self, code, obj=None):
        body = b'' if obj is None else json.dumps(obj).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.cors()
        self.end_headers()
        if body:
            self.wfile.write(body)

    def cors(self):
        origin = self.headers.get('Origin')
        if origin and origin_ok(origin):
            self.send_header('Access-Control-Allow-Origin', origin)
            self.send_header('Vary', 'Origin')

    def do_OPTIONS(self):
        # preflight from the GitHub Pages copy (also Chrome's local network check)
        if not urlparse(self.path).path.startswith('/api/') or not origin_ok(self.headers.get('Origin')):
            return self.send_error(403)
        self.send_response(204)
        self.cors()
        self.send_header('Access-Control-Allow-Methods', 'GET, POST')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Access-Control-Max-Age', '600')
        self.send_header('Content-Length', '0')
        self.end_headers()

    def is_local(self):
        return self.client_address[0] in ('127.0.0.1', '::1', '::ffff:127.0.0.1')

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == '/api/info':
            return self.send_json(200, {'url': URL, 'ip': IP, 'port': PORT})
        if u.path == '/api/chat':
            # long poll: answer at once if the phone is behind, else wait up to 25 s for a change
            q = parse_qs(u.query)
            codes = [c for c in q.get('codes', [''])[0].split(',') if CODE_RE.match(c)][:MAX_CODES]
            try:
                seen = int(q.get('v', ['-1'])[0])
            except ValueError:
                seen = -1
            with lock:
                _, unknown = view(store['data'], codes)
            if unknown:
                time.sleep(0.4)  # slows down guessing codes
            with lock:
                if not unknown and codes:
                    lock.wait_for(lambda: store['v'] != seen, timeout=25)
                v = store['v']
                data, unknown = view(store['data'], codes)
            if v == seen and not unknown:
                return self.send_json(204)
            return self.send_json(200, {'v': v, 'data': data, 'unknown': unknown})
        if u.path == '/api/inbox':
            # the GM page collects what players wrote
            if not self.is_local() or not origin_ok(self.headers.get('Origin')):
                return self.send_error(403)
            try:
                since = int(parse_qs(u.query).get('since', ['-1'])[0])
            except ValueError:
                since = -1
            with lock:
                lock.wait_for(lambda: store['seq'] > since, timeout=25)
                items = [m for n, m in store['inbox'] if n > since]
                seq = store['seq']
            if not items and since >= 0:
                return self.send_json(204)
            return self.send_json(200, {'seq': seq, 'items': items})
        name = os.path.basename(u.path).lower()
        if name.startswith('.') or name.endswith(BLOCKED) or '/.' in u.path:
            return self.send_error(404)
        return super().do_GET()

    def read_json(self, limit):
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > limit or 'json' not in (self.headers.get('Content-Type') or ''):
            return None
        try:
            return json.loads(self.rfile.read(n))
        except Exception:
            return None

    def say(self):
        """A player writes from a phone: only into a chat of its code, and only if the GM allows writing there."""
        if not origin_ok(self.headers.get('Origin')):
            return self.send_error(403)
        d = self.read_json(8192)
        if not isinstance(d, dict):
            return self.send_error(400)
        code, name, text = str(d.get('code', '')), clean(d.get('name'), MAX_NAME), clean(d.get('text'), MAX_TEXT)
        mid = str(d.get('id', ''))
        if not CODE_RE.match(code) or not name or not text:
            return self.send_error(400)
        if not ID_RE.match(mid):
            mid = uuid.uuid4().hex[:16]
        ip, now = self.client_address[0], time.time()
        with lock:
            ch = chat_by_code(store['data'], code)
            if ch is None:
                return self.send_json(404, {'error': 'unknown code'})
            if not ch.get('write'):
                return self.send_json(403, {'error': 'closed'})
            if now - last_say.get(ip, 0) < SAY_GAP:
                return self.send_json(429, {'error': 'slow down'})
            last_say[ip] = now
            msg = {'id': mid, 'ch': ch.get('id'), 'name': name, 'text': text, 'at': int(now * 1000)}
            if not any(p['id'] == mid for p in store['pending']):
                store['pending'].append(msg)
                store['seq'] += 1
                store['inbox'].append((store['seq'], msg))
                del store['inbox'][:-500]
                store['v'] += 1
                lock.notify_all()
        return self.send_json(204)

    def do_POST(self):
        path = urlparse(self.path).path
        if path == '/api/say':
            return self.say()
        if path != '/api/chat':
            return self.send_error(404)
        if not self.is_local():
            return self.send_error(403, 'Only the GM computer can change the chats')
        if not origin_ok(self.headers.get('Origin')) or 'json' not in (self.headers.get('Content-Type') or ''):
            return self.send_error(403, 'Unknown page')
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > MAX_BODY:
            return self.send_error(413)
        try:
            data = json.loads(self.rfile.read(n))
            assert isinstance(data, dict) and isinstance(data.get('chats'), list)
        except Exception:
            return self.send_error(400)
        with lock:
            store['v'] += 1
            store['data'] = data
            # messages the GM page took over (or whose chat is gone) are no longer pending
            have = {m.get('id') for c in data['chats'] if isinstance(c, dict) for m in c.get('msgs', [])}
            chats = {c.get('id') for c in data['chats'] if isinstance(c, dict)}
            store['pending'] = [p for p in store['pending'] if p['id'] not in have and p['ch'] in chats]
            lock.notify_all()
        return self.send_json(204)

    def log_message(self, fmt, *args):
        if '/api/' not in self.path:
            super().log_message(fmt, *args)


def main():
    srv = ThreadingHTTPServer(('0.0.0.0', PORT), Handler)
    srv.daemon_threads = True
    print('NETRUN//GM chat server')
    print(f'  GM (this computer):  http://localhost:{PORT}/netrun.html')
    print(f'                       or GitHub Pages, chat editor → server address localhost:{PORT}')
    print(f'  Players (phones):    {URL}')
    print('  Phones must be in the same Wi-Fi. Stop with Ctrl+C.')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\nstopped')


if __name__ == '__main__':
    main()
