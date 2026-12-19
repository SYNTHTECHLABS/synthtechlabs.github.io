#!/usr/bin/env node
'use strict';
// Checks the built site: build is up to date, links resolve, SEO basics, no personal strings.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), cp = require('node:child_process');
const root = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
let fail = 0; const ok = m => console.log('ok    ' + m), bad = m => { console.log('FAIL  ' + m); fail = 1; };
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === '.git' || e.name === 'node_modules') continue; const f = path.join(d, e.name); e.isDirectory() ? walk(f, o) : o.push(f); } return o; };

const date = (fs.existsSync(path.join(root, 'sitemap.xml')) ? fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').match(/<lastmod>([\d-]+)</) : null);
cp.execFileSync('node', [path.join(root, 'scripts', 'build.cjs'), tmp], { env: Object.assign({}, process.env, { SITE_DATE: date ? date[1] : '2000-01-01' }), stdio: 'ignore' });
const generated = walk(tmp).map(f => path.relative(tmp, f));
const drift = generated.filter(r => !fs.existsSync(path.join(root, r)) || !fs.readFileSync(path.join(root, r)).equals(fs.readFileSync(path.join(tmp, r))));
drift.length ? bad('generated files differ from build output (run node scripts/build.cjs): ' + drift.slice(0, 5).join(', ')) : ok('built output is up to date (' + generated.length + ' files)');

const pages = generated.filter(f => f.endsWith('.html') && f !== '404.html');
const exists = u => { let p = u.split('#')[0].split('?')[0]; if (!p) return true; const f = path.join(root, p); return fs.existsSync(f) && (!fs.statSync(f).isDirectory() || fs.existsSync(path.join(f, 'index.html'))); };
for (const r of pages) {
  const s = fs.readFileSync(path.join(root, r), 'utf8');
  const title = (s.match(/<title>([^<]*)<\/title>/) || [])[1] || '', desc = (s.match(/name="description" content="([^"]*)"/) || [])[1] || '';
  if (title.length < 15 || title.length > 100) bad(`${r}: title length ${title.length}`);
  if (desc.length < 60 || desc.length > 330) bad(`${r}: description length ${desc.length}`);
  if ((s.match(/<h1[ >]/g) || []).length !== 1) bad(`${r}: needs exactly one h1`);
  if (!/<link rel="canonical" href="https:\/\/synthtechlabs\.github\.io\//.test(s)) bad(`${r}: canonical missing`);
  if (!/hreflang="de"/.test(s) || !/hreflang="en"/.test(s)) bad(`${r}: hreflang missing`);
  for (const m of s.matchAll(/(?:href|src)="(\/[^"]*)"/g)) if (!exists(decodeURI(m[1]))) bad(`${r}: broken internal link ${m[1]}`);
  for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { bad(`${r}: invalid JSON-LD`); } }
}
ok(pages.length + ' pages checked (title, description, h1, canonical, hreflang, links, JSON-LD)');
const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const missing = pages.filter(r => !sm.includes('<loc>https://synthtechlabs.github.io/' + r.replace(/index\.html$/, '') + '</loc>'));
missing.length ? bad('not in sitemap: ' + missing.join(', ')) : ok('all pages in sitemap.xml');

const forbidden = [/@googlemail|@gmail/i, /R[üu]stung/i, /defen[cs]e industry/i, /co-authored/i, /generated (by|with)/i, /\btested by\b/i];
const texts = walk(root).filter(f => /\.(html|json|md|css|js|cjs|xml|txt)$/.test(f) && !/assets\/synth-intro|node_modules|tests\/check/.test(f));
let hit = 0;
for (const f of texts) { const s = fs.readFileSync(f, 'utf8'); for (const re of forbidden) if (re.test(s)) { bad(`${path.relative(root, f)} matches ${re}`); hit = 1; } }
if (!hit) ok('no personal or attribution strings');
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? 'SOME TESTS FAILED' : 'ALL TESTS PASSED'); process.exit(fail);
