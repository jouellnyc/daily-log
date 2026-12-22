#!/usr/bin/env python3
"""
Regenerates the file list and cache version inside daily-log/sw.js.

The service worker pre-caches every file the app needs so it opens offline; this script
lists them (index.html, manifest, css/, js/, icons/) and hashes their contents so phones
drop the old copy when anything changes.

    python3 tools/update_sw.py          rewrite sw.js
    python3 tools/update_sw.py --check  exit 1 if sw.js is out of date (used by the tests)
"""
import hashlib
import os
import re
import sys

APP_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'daily-log')
SW_PATH = os.path.join(APP_DIR, 'sw.js')
TOP_LEVEL = ('index.html', 'manifest.webmanifest')
FOLDERS = ('css', 'js', 'icons')
BLOCK = re.compile(r'(// BEGIN GENERATED\n).*?(// END GENERATED)', re.S)


def app_files():
    files = list(TOP_LEVEL)
    for folder in FOLDERS:
        for root, _, names in os.walk(os.path.join(APP_DIR, folder)):
            for name in names:
                files.append(os.path.relpath(os.path.join(root, name), APP_DIR).replace(os.sep, '/'))
    return sorted(files)


def generated_block():
    files = app_files()
    digest = hashlib.sha1()
    for rel in files:
        digest.update(rel.encode())
        with open(os.path.join(APP_DIR, rel), 'rb') as f:
            digest.update(f.read())
    listing = ',\n'.join(f"  '{rel}'" for rel in files)
    return (f"const VERSION = '{digest.hexdigest()[:10]}';\n"
            f"const FILES = [\n  './',\n{listing},\n];\n")


def render(current):
    return BLOCK.sub(lambda m: m.group(1) + generated_block() + m.group(2), current)


def is_current():
    with open(SW_PATH, encoding='utf-8') as f:
        current = f.read()
    return render(current) == current


if __name__ == '__main__':
    if '--check' in sys.argv:
        ok = is_current()
        print('sw.js is up to date' if ok else 'sw.js is stale: run python3 tools/update_sw.py')
        sys.exit(0 if ok else 1)
    with open(SW_PATH, encoding='utf-8') as f:
        updated = render(f.read())
    with open(SW_PATH, 'w', encoding='utf-8') as f:
        f.write(updated)
    print('updated', os.path.relpath(SW_PATH))
