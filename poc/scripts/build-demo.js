// Builds dist/demo.html: the whole front end plus sample listings in one file,
// so the demo opens anywhere with no server. The real site uses server.js.
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');
const [html, css, app, search, tenant, sample] = await Promise.all([
  read('public/index.html'), read('public/styles.css'), read('public/app.js'),
  read('lib/search.js'), read('config/tenant.json'), read('data/sample-listings.json'),
]);

const { _note, ...config } = JSON.parse(tenant);
const demo = { config, listings: JSON.parse(sample).listings };
// JSON inside a script tag: stop "</script>" in the data from closing it.
const dataJs = `window.DEMO_DATA = ${JSON.stringify(demo).replace(/</g, '\\u003c')};`;
const searchJs = search.replace(/^export /gm, '');
const appJs = app.replace(/^import .*$/m, '');

const out = html
  .replace('<link rel="stylesheet" href="/styles.css">', () => `<style>\n${css}</style>`)
  .replace('<script type="module" src="/app.js"></script>', () => `<script>${dataJs}</script>\n<script type="module">\n${searchJs}\n${appJs}</script>`)
  .replace('href="/"', 'href="#"')
  .replace('<title>Telluride listings: MLS proof of concept</title>', '<title>Telluride listings demo</title>\n  <meta name="claude:search" content="A demo real estate listings site for Telluride and Mountain Village, Colorado, running on invented sample listings. Type a plain-English search such as three beds in Mountain Village under five million, filter by area, type, beds and price, and open a listing for details. Proof of concept for a site that reads listings from an MLS over the RESO Web API, similar to a Zillow-style home search.">');

await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await writeFile(new URL('../dist/demo.html', import.meta.url), out);
console.log(`dist/demo.html (${(out.length / 1024).toFixed(0)} KB)`);
