import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import server  # noqa: E402


def write(path, text=''):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


class StorageTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, 'sub', 'data.json')

    def tearDown(self):
        self.tmp.cleanup()

    def test_missing_or_corrupt_file_reads_as_empty_list(self):
        self.assertEqual(server.read_json_list(self.path), [])
        write(self.path, '{not json')
        self.assertEqual(server.read_json_list(self.path), [])
        write(self.path, '{"a": 1}')
        self.assertEqual(server.read_json_list(self.path), [])

    def test_list_payload_replaces_everything(self):
        server.upsert_entries(self.path, [{'id': 1}, {'id': 2}])
        count = server.upsert_entries(self.path, [{'id': 2}])
        self.assertEqual(count, 1)
        self.assertEqual(server.read_json_list(self.path), [{'id': 2}])

    def test_dict_payload_merges_by_id_then_date(self):
        server.upsert_entries(self.path, [{'id': 'a', 'v': 1}, {'date': '2026-01-01', 'v': 1}])
        server.upsert_entries(self.path, {'id': 'a', 'v': 2})
        server.upsert_entries(self.path, {'date': '2026-01-01', 'v': 2})
        server.upsert_entries(self.path, {'id': 'b', 'v': 3})
        self.assertEqual(server.read_json_list(self.path), [
            {'id': 'a', 'v': 2}, {'date': '2026-01-01', 'v': 2}, {'id': 'b', 'v': 3}])

    def test_shrinking_write_truncates_file(self):
        server.upsert_entries(self.path, [{'id': i, 'pad': 'x' * 50} for i in range(20)])
        server.upsert_entries(self.path, [])
        with open(self.path, encoding='utf-8') as f:
            self.assertEqual(json.load(f), [])


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.base = self.tmp.name
        write(os.path.join(self.base, 'apps.json'),
              json.dumps({'/a/': {'dir': 'a', 'data': 'a-data.json', 'api': 'entries'}}))
        write(os.path.join(self.base, 'a', 'index.html'), '<h1>a</h1>')
        write(os.path.join(self.base, 'a', 'js', 'main.js'), 'console.log(1)')
        write(os.path.join(self.base, 'a', 'css', 'x.css'), 'body{}')
        write(os.path.join(self.base, 'a', 'sw.js'), '// sw')
        write(os.path.join(self.base, 'a', 'manifest.webmanifest'), '{}')
        write(os.path.join(self.base, 'a', 'icons', 'i.png'), 'png')
        write(os.path.join(self.base, 'a', 'a-data.json'), '[{"id": "secret"}]')
        write(os.path.join(self.base, 'outside.js'), 'nope')
        self.apps = server.load_apps(self.base)

    def tearDown(self):
        self.tmp.cleanup()

    def test_load_apps_builds_paths_and_merges_local_file(self):
        self.assertEqual(self.apps['/a/']['api'], '/a/api/entries')
        write(os.path.join(self.base, 'apps.local.json'),
              json.dumps({'/b/': {'dir': 'b', 'data': 'b.json', 'api': 'cycles'}}))
        apps = server.load_apps(self.base)
        self.assertEqual(sorted(apps), ['/a/', '/b/'])
        self.assertEqual(apps['/b/']['api'], '/b/api/cycles')

    def test_static_serves_only_app_assets(self):
        self.assertTrue(server.resolve_static(self.apps, '/a/js/main.js').endswith('main.js'))
        self.assertTrue(server.resolve_static(self.apps, '/a/css/x.css').endswith('x.css'))
        self.assertTrue(server.resolve_static(self.apps, '/a/sw.js').endswith('sw.js'))
        self.assertTrue(server.resolve_static(self.apps, '/a/manifest.webmanifest').endswith('manifest.webmanifest'))
        self.assertTrue(server.resolve_static(self.apps, '/a/icons/i.png').endswith('i.png'))
        self.assertIsNone(server.resolve_static(self.apps, '/a/a-data.json'))
        self.assertIsNone(server.resolve_static(self.apps, '/a/index.html'))

    def test_static_refuses_path_traversal(self):
        self.assertIsNone(server.resolve_static(self.apps, '/a/js/../../outside.js'))
        self.assertIsNone(server.resolve_static(self.apps, '/a/js/../a-data.json'))


class HttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        base = cls.tmp.name
        write(os.path.join(base, 'apps.json'),
              json.dumps({'/a/': {'dir': 'a', 'data': 'a-data.json', 'api': 'entries'}}))
        write(os.path.join(base, 'a', 'index.html'), '<h1>page</h1>')
        write(os.path.join(base, 'a', 'js', 'main.js'), 'export {}')
        apps = server.load_apps(base)
        cls.httpd = ThreadingHTTPServer(('127.0.0.1', 0), server.make_handler(apps))
        cls.port = cls.httpd.server_address[1]
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        cls.tmp.cleanup()

    def get(self, path):
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *a, **k):
                return None
        opener = urllib.request.build_opener(NoRedirect)
        try:
            return opener.open(f'http://127.0.0.1:{self.port}{path}')
        except urllib.error.HTTPError as e:
            return e

    def test_page_static_and_mime(self):
        page = self.get('/a/')
        self.assertEqual(page.status, 200)
        self.assertEqual(page.read(), b'<h1>page</h1>')
        js = self.get('/a/js/main.js')
        self.assertEqual(js.status, 200)
        self.assertIn('text/javascript', js.headers['Content-Type'])

    def test_missing_trailing_slash_redirects(self):
        r = self.get('/a')
        self.assertEqual(r.status, 301)
        self.assertEqual(r.headers['Location'], '/a/')

    def test_query_string_is_ignored(self):
        self.assertEqual(self.get('/a/api/entries?cache=1').status, 200)

    def test_api_round_trip(self):
        self.assertEqual(json.load(self.get('/a/api/entries')), [])
        req = urllib.request.Request(
            f'http://127.0.0.1:{self.port}/a/api/entries',
            data=json.dumps([{'id': 'x'}]).encode(), method='POST',
            headers={'Content-Type': 'application/json'})
        self.assertEqual(json.load(urllib.request.urlopen(req)), {'ok': True, 'count': 1})
        self.assertEqual(json.load(self.get('/a/api/entries')), [{'id': 'x'}])

    def test_bad_json_is_a_400(self):
        req = urllib.request.Request(f'http://127.0.0.1:{self.port}/a/api/entries', data=b'{oops', method='POST')
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(req)
        self.assertEqual(ctx.exception.code, 400)

    def test_unknown_paths_404(self):
        self.assertEqual(self.get('/nope').status, 404)
        self.assertEqual(self.get('/a/js/missing.js').status, 404)


if __name__ == '__main__':
    unittest.main()
