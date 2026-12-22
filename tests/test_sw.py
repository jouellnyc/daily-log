import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools'))
import update_sw  # noqa: E402


class ServiceWorkerTests(unittest.TestCase):
    def test_precache_list_is_current(self):
        self.assertTrue(update_sw.is_current(), 'sw.js is stale: run `npm run build:sw`')

    def test_every_app_file_is_listed(self):
        files = update_sw.app_files()
        for needed in ('index.html', 'manifest.webmanifest', 'js/main.js', 'css/layout.css', 'icons/icon-192.png'):
            self.assertIn(needed, files)
        self.assertNotIn('sw.js', files)
        self.assertFalse([f for f in files if f.endswith('-data.json')])


if __name__ == '__main__':
    unittest.main()
