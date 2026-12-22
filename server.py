#!/usr/bin/env python3
"""
Tracker server: serves each tracker app's page, its static files (css/, js/) and a tiny
JSON API backed by one file per app. Standard library only.

    python3 server.py [port] [--host HOST]        (default: 0.0.0.0:8080)

Apps are declared in apps.json (and, optionally, apps.local.json, which is git-ignored
and merged on top -- handy for private apps). Each entry looks like:

    "/daily-log/": { "dir": "daily-log", "data": "daily-log-data.json", "api": "entries" }

and gives you   GET  /daily-log/                 -> daily-log/index.html
                GET  /daily-log/css/*, js/*, icons/*, sw.js, manifest.webmanifest -> static files
                GET  /daily-log/api/entries      -> the JSON list in daily-log/daily-log-data.json
                POST /daily-log/api/entries      -> save it (see upsert_entries)

There is no authentication: run it on a trusted network only.
"""
import argparse
import http.server
import json
import mimetypes
import os
import socketserver
from urllib.parse import urlsplit

# File locking so two requests can't interleave writes (fcntl on Unix, no-op elsewhere).
try:
    import fcntl

    def lock_file(f, exclusive=False):
        fcntl.flock(f, fcntl.LOCK_EX if exclusive else fcntl.LOCK_SH)

    def unlock_file(f):
        fcntl.flock(f, fcntl.LOCK_UN)
except ImportError:  # pragma: no cover
    def lock_file(f, exclusive=False):
        pass

    def unlock_file(f):
        pass

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LANDING_HTML = os.path.join(BASE_DIR, 'landing.html')
STATIC_DIRS = ('css', 'js', 'icons')  # the only subfolders of an app that are served as files
STATIC_ROOT_FILES = ('sw.js', 'manifest.webmanifest')   # service worker + PWA manifest
MAX_BODY_BYTES = 25 * 1024 * 1024    # refuse absurd POST bodies
CONTENT_TYPES = {
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
}


# ---------------------------------------------------------------- app registry

def load_apps(base_dir=BASE_DIR):
    """Reads apps.json (+ apps.local.json) into {url_prefix: {html, data, api, dir}}."""
    apps = {}
    for name in ('apps.json', 'apps.local.json'):
        path = os.path.join(base_dir, name)
        if not os.path.exists(path):
            continue
        with open(path, 'r', encoding='utf-8') as f:
            declared = json.load(f)
        for prefix, spec in declared.items():
            app_dir = os.path.join(base_dir, spec['dir'])
            apps[prefix] = {
                'dir': app_dir,
                'html': os.path.join(app_dir, 'index.html'),
                'data': os.path.join(app_dir, spec['data']),
                'api': f"{prefix}api/{spec['api']}",
            }
    return apps


def app_for_page_path(apps, path):
    """The app whose page lives at this path (/x/, /x or /x/index.html), else None."""
    for prefix, app in apps.items():
        if path in (prefix, prefix.rstrip('/'), prefix + 'index.html'):
            return prefix, app
    return None


def app_for_api_path(apps, path):
    for app in apps.values():
        if path == app['api']:
            return app
    return None


def resolve_static(apps, path):
    """
    Maps /<app>/css/x.css, /<app>/js/x.js, /<app>/icons/x.png, /<app>/sw.js or
    /<app>/manifest.webmanifest to a file on disk, or None. Only the folders in
    STATIC_DIRS (and the two root files) are served, and anything that resolves outside them (../, symlinks) is refused.
    """
    for prefix, app in apps.items():
        if not path.startswith(prefix):
            continue
        rel = path[len(prefix):]
        if rel in STATIC_ROOT_FILES:
            target = os.path.join(app['dir'], rel)
            return target if os.path.isfile(target) else None
        top = rel.split('/', 1)[0]
        if top not in STATIC_DIRS:
            continue
        root = os.path.realpath(os.path.join(app['dir'], top))
        target = os.path.realpath(os.path.join(app['dir'], rel))
        if target.startswith(root + os.sep) and os.path.isfile(target):
            return target
    return None


# ---------------------------------------------------------------- JSON storage

def read_json_list(path):
    """The JSON list stored at path; [] if the file is missing, unreadable or not a list."""
    if not os.path.exists(path):
        return []
    try:
        with open(path, 'r', encoding='utf-8') as f:
            lock_file(f, exclusive=False)
            try:
                data = json.load(f)
                return data if isinstance(data, list) else []
            finally:
                unlock_file(f)
    except (json.JSONDecodeError, OSError):
        return []


def upsert_entries(path, payload):
    """
    Writes to the data file under an exclusive lock and returns the new entry count.

    - list payload: the client's complete, authoritative state (the daily log POSTs its
      whole entries array on every save, deletions included), so the file is replaced.
    - dict payload: one record, merged into what is on disk by 'id' (falling back to
      'date'), for clients that only send the record they changed.
    """
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path):
        with open(path, 'w', encoding='utf-8') as f:
            json.dump([], f)

    with open(path, 'r+', encoding='utf-8') as f:
        lock_file(f, exclusive=True)
        try:
            if isinstance(payload, list):
                new_data = payload
            else:
                try:
                    existing = json.load(f)
                except json.JSONDecodeError:
                    existing = []
                if not isinstance(existing, list):
                    existing = []

                item = payload
                if isinstance(item, dict):
                    key = 'id' if 'id' in item else ('date' if 'date' in item else None)
                    if key:
                        idx = next((i for i, el in enumerate(existing)
                                    if isinstance(el, dict) and el.get(key) == item[key]), None)
                        if idx is not None:
                            existing[idx] = item
                        else:
                            existing.append(item)
                    else:
                        existing.append(item)
                new_data = existing

            f.seek(0)
            json.dump(new_data, f, indent=2)
            f.truncate()
            return len(new_data)
        finally:
            unlock_file(f)


# ---------------------------------------------------------------- HTTP

def make_handler(apps):
    class Handler(http.server.BaseHTTPRequestHandler):
        def _send_json(self, data, status=200):
            body = json.dumps(data).encode('utf-8')
            self.send_response(status)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _send_file(self, filepath, content_type=None):
            if not os.path.isfile(filepath):
                self.send_response(404)
                self.end_headers()
                self.wfile.write(f'{os.path.basename(filepath)} not found'.encode('utf-8'))
                return
            if content_type is None:
                ext = os.path.splitext(filepath)[1].lower()
                content_type = CONTENT_TYPES.get(ext) or mimetypes.guess_type(filepath)[0] or 'application/octet-stream'
            with open(filepath, 'rb') as f:
                body = f.read()
            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            self.wfile.write(body)

        def _redirect(self, location):
            self.send_response(301)
            self.send_header('Location', location)
            self.end_headers()

        def do_GET(self):
            path = urlsplit(self.path).path

            if path in ('/', '/index.html'):
                self._send_file(LANDING_HTML, 'text/html; charset=utf-8')
                return

            api_app = app_for_api_path(apps, path)
            if api_app:
                self._send_json(read_json_list(api_app['data']))
                return

            page = app_for_page_path(apps, path)
            if page:
                prefix, app = page
                if path == prefix.rstrip('/'):
                    # The page loads css/ and js/ by relative URL, which needs the trailing slash.
                    self._redirect(prefix)
                    return
                self._send_file(app['html'], 'text/html; charset=utf-8')
                return

            static = resolve_static(apps, path)
            if static:
                self._send_file(static)
                return

            self.send_response(404)
            self.end_headers()

        def do_POST(self):
            api_app = app_for_api_path(apps, urlsplit(self.path).path)
            if not api_app:
                self.send_response(404)
                self.end_headers()
                return

            length = int(self.headers.get('Content-Length', 0))
            if length > MAX_BODY_BYTES:
                self._send_json({'ok': False, 'error': 'payload too large'}, status=413)
                return
            body = self.rfile.read(length)
            try:
                payload = json.loads(body)
                total_count = upsert_entries(api_app['data'], payload)
                self._send_json({'ok': True, 'count': total_count})
            except (json.JSONDecodeError, ValueError) as e:
                self._send_json({'ok': False, 'error': str(e)}, status=400)

        def log_message(self, format, *args):
            pass  # quiet; remove to log requests

    return Handler


def main():
    parser = argparse.ArgumentParser(description='Serve the tracker apps.')
    parser.add_argument('port', nargs='?', type=int, default=8080)
    parser.add_argument('--host', default='0.0.0.0', help='interface to bind (default: all, for LAN access)')
    args = parser.parse_args()

    apps = load_apps()
    if not apps:
        raise SystemExit('no apps found: create apps.json (see README)')
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer((args.host, args.port), make_handler(apps)) as httpd:
        print(f'Serving on http://{"localhost" if args.host == "0.0.0.0" else args.host}:{args.port}/')
        for prefix in apps:
            print(f'  {prefix}')
        print('Press Ctrl+C to stop.')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print()


if __name__ == '__main__':
    main()
