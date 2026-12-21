#!/usr/bin/env python3
"""NETRUN//GM: optional local server for chats on phones.

Serves the tools and relays the chats the GM shares to phones in the
same network. Uses only the Python standard library and stays in the
local network.

    python3 chat-server.py                              # port 8000
    python3 chat-server.py 8080                         # another port
    python3 chat-server.py --allow https://example.org  # GM page hosted elsewhere

The GM opens NETRUN//GM in a browser on this computer: either
http://localhost:<port>/netrun.html, or the GitHub Pages copy and enters
localhost:<port> as server address in the chat editor (an https page may only
reach this server through localhost).
Players open the address it prints (http://<this computer's IP>:<port>/chat.html)
on their phones and type a chat's four-digit code: a phone gets that one chat
and nothing else. Only this computer can change the chats; phones only read.
Rulebook PDFs, ZIPs and hidden files are never served.
"""
import json
import os
import socket
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))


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

lock = threading.Condition()
store = {'v': 0, 'data': {'chats': [], 'contacts': [], 'crew': '', 'typing': None}}


def view(data, code):
    """The one chat behind a code, with only the senders it uses; None if the code is unknown."""
    ch = next((c for c in data.get('chats', []) if isinstance(c, dict) and c.get('code') == code), None)
    if ch is None:
        return None
    used = {m.get('from') for m in ch.get('msgs', [])}
    typing = data.get('typing')
    return {
        'chat': {k: ch.get(k) for k in ('id', 'title', 'color', 'msgs')},
        'contacts': [c for c in data.get('contacts', []) if c.get('id') in used or (typing and typing.get('from') == c.get('id'))],
        'crew': data.get('crew', ''),
        'typing': typing if typing and typing.get('ch') == ch.get('id') else None,
    }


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
            code = q.get('code', [''])[0]
            try:
                seen = int(q.get('v', ['-1'])[0])
            except ValueError:
                seen = -1
            with lock:
                known = view(store['data'], code) is not None
            if not known:
                time.sleep(0.4)  # slows down guessing codes
                return self.send_json(404, {'error': 'unknown code'})
            with lock:
                lock.wait_for(lambda: store['v'] != seen, timeout=25)
                v, data = store['v'], view(store['data'], code)
            if data is None:
                return self.send_json(404, {'error': 'unknown code'})
            if v == seen:
                return self.send_json(204)
            return self.send_json(200, {'v': v, 'data': data})
        name = os.path.basename(u.path).lower()
        if name.startswith('.') or name.endswith(BLOCKED) or '/.' in u.path:
            return self.send_error(404)
        return super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path != '/api/chat':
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
