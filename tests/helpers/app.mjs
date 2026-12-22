/**
 * Test harness: loads the app in jsdom with a fake server behind fetch().
 *
 * The browser app is native ES modules, which jsdom can't run, so the modules are bundled
 * to one script with esbuild (a dev dependency) and inlined into index.html first.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const APP_DIR = join(ROOT, 'daily-log');

/** index.html with the module script replaced by an inline bundle. */
export async function bundledHtml(appDir = APP_DIR) {
  const out = await build({
    entryPoints: [join(appDir, 'js', 'main.js')],
    bundle: true,
    format: 'iife',
    write: false,
    logLevel: 'silent',
  });
  const html = readFileSync(join(appDir, 'index.html'), 'utf8');
  const script = out.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
  return html.replace(/<script type="module"[^>]*><\/script>/, () => `<script>${script}</script>`);
}

/**
 * Boots an app page.
 *   html     the page (defaults to the bundled modular app)
 *   entries  what the fake server returns for the entries endpoint
 *   cycles   what it returns for the Wildman endpoint
 *   serverUp false = every request fails like a dead network; entriesStatus: e.g. 404 for a static host
 *   storage  localStorage contents to start with ({ key: value })
 * Returns { window, document, localStorage, posts, entries(), flush(), clipboard }.
 */
export async function loadApp({ html, entries = [], cycles = [], serverUp = true, entriesStatus = 200, storage = {} } = {}) {
  let stored = JSON.parse(JSON.stringify(entries));
  const posts = [];
  const clipboard = [];
  const dom = new JSDOM(html ?? await bundledHtml(), {
    url: 'http://localhost:8080/daily-log/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.scrollTo = () => {};
      for (const [k, v] of Object.entries(storage)) window.localStorage.setItem(k, v);
      Object.defineProperty(window.navigator, 'clipboard', {
        value: { writeText: async (t) => { clipboard.push(t); } },
      });
      window.fetch = async (url, opts = {}) => {
        if (!serverUp) throw new TypeError('Failed to fetch');
        const json = (data, ok = true) => ({ ok, json: async () => JSON.parse(JSON.stringify(data)) });
        if (String(url).endsWith('/mwildman/api/cycles')) return json(cycles);
        if (String(url).endsWith('/daily-log/api/entries')) {
          if (entriesStatus !== 200) return json({}, false);
          if (opts.method === 'POST') {
            stored = JSON.parse(opts.body);
            posts.push(stored);
            return json({ ok: true, count: stored.length });
          }
          return json(stored);
        }
        return json({}, false);
      };
    },
  });
  const flush = async () => { for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r, 0)); };
  await flush();
  return { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage, posts, entries: () => stored, flush, clipboard };
}
