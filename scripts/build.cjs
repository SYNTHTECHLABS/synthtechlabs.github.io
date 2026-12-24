#!/usr/bin/env node
'use strict';
// Static site generator for synthtechlabs.github.io. No dependencies.
// Reads data/site.json and writes HTML, sitemap.xml, robots.txt and 404.html.
// Usage: node scripts/build.cjs [outDir]   (default: repository root)
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const out = path.resolve(process.argv[2] || root);
const D = JSON.parse(fs.readFileSync(path.join(root, 'data', 'site.json'), 'utf8'));
const BASE = D.base;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : '{' + k + '}'));
const published = D.projects.filter(p => p.published);
const short = p => p.name.replace(/^SYNTH\./, '');

const pagePath = (lang, p) => (lang === 'en' ? '' : '/de') + p;      // p like "/" or "/projects/x/"
const url = (lang, p) => BASE + pagePath(lang, p);
const L = lang => D.ui[lang];

function head(lang, p, title, desc, ld, ogType = 'website') {
  const alt = lang === 'en' ? 'de' : 'en';
  const verification = lang === 'en' && p === '/'
    ? '\n<meta name="google-site-verification" content="nXd4N_Zv0xzw0vEX6DnpRzRHtjSiBCZ8dpKs3fpPTRw" />'
    : '';
  return `<!doctype html>
<html lang="${L(lang).htmlLang}" data-theme="night">
<head>
<meta charset="utf-8">${verification}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#03060d">
<meta name="author" content="${esc(D.author)}">
<link rel="canonical" href="${url(lang, p)}">
<link rel="alternate" hreflang="${lang}" href="${url(lang, p)}">
<link rel="alternate" hreflang="${alt}" href="${url(alt, p)}">
<link rel="alternate" hreflang="x-default" href="${url('en', p)}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="SYNTH.UNIVERSE">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url(lang, p)}">
<meta property="og:image" content="${BASE}/assets/img/og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'de_DE'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="64x64" href="/assets/img/favicon-64.png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/chakra-petch-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/ibm-plex-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
`;
}

function header(lang, p, home) {
  const u = L(lang), pre = lang === 'en' ? '' : '/de';
  const a = (h, t) => `<a href="${home ? '' : pre + '/'}${h}">${esc(t)}</a>`;
  return `<a class="skip" href="#main">${esc(u.skip)}</a>
<header class="nav">
  <a class="brand" href="${pre}/" aria-label="SYNTH Tech Labs"><img src="/assets/img/logo-192.png" width="36" height="36" alt=""><span translate="no" class="notranslate">SYNTH<b>.UNIVERSE</b></span></a>
  <nav aria-label="Main">
    ${a('#universe', u.nav.universe)}${a('#projects', u.nav.projects)}${a('#architect', u.nav.architect)}${a('#start', u.nav.start)}
    <a href="${pre}/support/">${esc(u.nav.support)}</a>
    <a class="gh" href="${D.org}" rel="noopener">GitHub</a>
    <a class="lang" href="${pagePath(u.otherLang, p) || '/'}" hreflang="${u.otherLang}" lang="${u.otherLang}">${esc(u.otherLabel)}</a>
  </nav>
</header>
`;
}

function footer(lang) {
  const u = L(lang);
  return `<footer class="foot">
  <div class="foot-in">
    <div><b>${esc(u.footerTagline)}</b><p>${esc(u.licenseLine)}<br>${esc(u.noTracking)}</p></div>
    <ul>
      <li><a href="${D.main}">synthtechlabs.com</a></li>
      <li><a href="${D.org}" rel="noopener">GitHub</a></li>
      <li><a href="${lang === 'en' ? '' : '/de'}/support/">${esc(u.supportLink)}</a></li>
      <li><a href="${lang === 'en' ? '' : '/de'}/credits/">${esc(u.creditsLink)}</a></li>
      <li><a href="${D.legal.contact}" rel="noopener">${esc(u.contact)}</a></li>
      <li><a href="${D.legal.imprint}" rel="noopener">${esc(u.imprint)}</a></li>
      <li><a href="${D.legal.privacy}" rel="noopener">${esc(u.privacy)}</a></li>
    </ul>
  </div>
</footer>
<script src="/js/site.js" defer></script>
</body>
</html>
`;
}

const orgLd = {
  '@type': 'Organization', '@id': BASE + '/#org', name: 'SYNTH Tech Labs', url: D.main, logo: BASE + '/assets/img/logo-192.png',
  sameAs: [D.org, D.main],
  founder: { '@type': 'Person', name: D.author, jobTitle: 'Software Architect', url: D.main }
};

function card(lang, p) {
  const u = L(lang), t = p[lang], pre = lang === 'en' ? '' : '/de';
  const badge = p.status === 'soon' ? u.soon : (p.status === 'alpha' ? u.alpha : '');
  return `<article class="card${p.core ? ' core' : ''}${p.published ? '' : ' soon'}" data-cat="${p.category}">
  <div class="card-top"><span class="ico" aria-hidden="true">${p.icon}</span><span class="chip">${esc(D.categories[p.category][lang])}</span>${badge ? `<span class="badge ${p.status}">${esc(badge)}</span>` : ''}</div>
  <h3><a href="${pre}/projects/${p.slug}/" translate="no" class="notranslate">${esc(p.name)}</a></h3>
  <p>${esc(t.tagline)}</p>
  <div class="card-links"><a href="${pre}/projects/${p.slug}/">${esc(u.readMore)} →</a>${p.published ? `<a href="${D.org}/${p.repo}" rel="noopener">${esc(u.repo)} ↗</a>` : ''}</div>
</article>`;
}

function diagram(lang) {
  const pre = lang === 'en' ? '' : '/de';
  const core = D.projects.find(p => p.core), rest = D.projects.filter(p => !p.core);
  const R = 230, C = 300, n = rest.length;
  let svg = `<svg class="map notranslate" translate="no" viewBox="0 0 600 600" role="img" aria-label="${esc(core.name)} — ${esc(rest.map(short).join(', '))}">`;
  rest.forEach((p, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n, x = C + R * Math.cos(a), y = C + R * Math.sin(a);
    svg += `<line x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="ln"/>`;
  });
  rest.forEach((p, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n, x = C + R * Math.cos(a), y = C + R * Math.sin(a);
    svg += `<a href="${pre}/projects/${p.slug}/"><g class="nd${p.published ? '' : ' soon'}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-58" y="-19" width="116" height="38" rx="10"/><text y="5" text-anchor="middle">${esc(short(p))}</text></g></a>`;
  });
  svg += `<a href="${pre}/projects/${core.slug}/"><g class="nd core" transform="translate(${C} ${C})"><circle r="62"/><text y="-4" text-anchor="middle">SYNTH</text><text y="16" text-anchor="middle">CONTROL</text></g></a></svg>`;
  return svg;
}

function home(lang) {
  const u = L(lang), pre = lang === 'en' ? '' : '/de';
  const n = published.length;
  const title = u.page.homeTitle, desc = u.page.homeDesc;
  const ld = { '@context': 'https://schema.org', '@graph': [orgLd,
    { '@type': 'WebSite', '@id': BASE + '/#site', url: BASE + '/', name: 'SYNTH.UNIVERSE', inLanguage: ['en', 'de'], publisher: { '@id': BASE + '/#org' } },
    { '@type': 'WebPage', url: url(lang, '/'), name: title, description: desc, inLanguage: lang, isPartOf: { '@id': BASE + '/#site' } },
    { '@type': 'ItemList', name: u.projectsTitle, itemListElement: published.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: url(lang, `/projects/${p.slug}/`), name: p.name })) }] };
  const cats = [...new Set(D.projects.map(p => p.category))];
  const steps = u.steps.map((s, i) => `<li><h3><span>${i + 1}</span>${esc(s[0])}</h3><div class="code"><pre><code>${esc(s[1])}</code></pre><button class="copy" type="button" data-copy="${esc(s[1])}" data-done="${esc(u.copied)}">${esc(u.copy)}</button></div></li>`).join('\n');
  return head(lang, '/', title, desc, ld) + `<body class="home">
<script src="/assets/synth-intro/synth-intro.js"></script>
<synth-intro lang="${u.htmlLang}" param="boot" storage-key="synth_universe_boot" target=".brand img" label="SYNTH//UNIVERSE" meta="SYNTH.UNIVERSE|OPEN SOURCE · LIVE|REC ●"></synth-intro>
${header(lang, '/', true)}<main id="main">
<section class="hero" aria-labelledby="h-hero">
  <div class="hero-in">
    <p class="kicker">${esc(u.heroKicker)}</p>
    <h1 id="h-hero">${u.heroTitle}</h1>
    <p class="lead">${esc(u.heroText)}</p>
    <div class="cta"><a class="btn primary" href="${D.org}/synth-control" rel="noopener">${esc(u.ctaPrimary)}</a><a class="btn" href="#projects">${esc(u.ctaSecondary)}</a></div>
  </div>
  <picture class="hero-art"><img src="/assets/img/architect.webp" width="1585" height="850" alt="" fetchpriority="high"></picture>
</section>
<section class="facts" aria-label="Facts"><ul>${u.facts.map(f => `<li><b>${esc(fill(f[0], { n }))}</b><span>${esc(f[1])}</span></li>`).join('')}</ul></section>
<section id="universe" class="sec" aria-labelledby="h-uni">
  <p class="kicker">${esc(u.universeKicker)}</p><h2 id="h-uni">${esc(u.universeTitle)}</h2><p class="sub">${esc(u.universeText)}</p>
  <div class="map-wrap">${diagram(lang)}</div>
</section>
<section id="projects" class="sec" aria-labelledby="h-proj">
  <p class="kicker">${esc(u.projectsKicker)}</p><h2 id="h-proj">${esc(u.projectsTitle)}</h2><p class="sub">${esc(u.projectsText)}</p>
  <div class="filters" role="group" aria-label="${esc(u.projectsTitle)}"><button type="button" class="on" data-f="*">${esc(u.all)}</button>${cats.map(c => `<button type="button" data-f="${c}">${esc(D.categories[c][lang])}</button>`).join('')}</div>
  <div class="grid">
${D.projects.map(p => card(lang, p)).join('\n')}
  </div>
</section>
<section id="architect" class="sec arch" aria-labelledby="h-arch">
  <div class="arch-text">
    <p class="kicker">${esc(u.architectKicker)}</p><h2 id="h-arch">${esc(u.architectTitle)}</h2>
    <p class="sub">${esc(u.architectText)}</p>
    <ol class="principles">${u.principles.map((x, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><div><b>${esc(x[0])}</b><p>${esc(x[1])}</p></div></li>`).join('')}</ol>
    <p><a class="btn" href="${D.main}" rel="noopener">${esc(u.mainLink)} ↗</a></p>
  </div>
</section>
<section id="start" class="sec" aria-labelledby="h-start">
  <p class="kicker">${esc(u.startKicker)}</p><h2 id="h-start">${esc(u.startTitle)}</h2><p class="sub">${esc(u.startText)}</p>
  <ol class="steps">${steps}</ol>
  <p class="sub">${esc(u.startAfter)}</p>
</section>
</main>
` + footer(lang);
}

function projectPage(lang, p) {
  const u = L(lang), t = p[lang], pre = lang === 'en' ? '' : '/de', pp = `/projects/${p.slug}/`;
  const related = D.projects.filter(x => x.slug !== p.slug && (x.category === p.category || x.core)).slice(0, 4);
  const ld = { '@context': 'https://schema.org', '@graph': [orgLd,
    Object.assign({
      '@type': 'SoftwareApplication', name: p.name, description: t.desc, url: url(lang, pp), inLanguage: lang,
      applicationCategory: p.category === 'business' ? 'BusinessApplication' : 'DeveloperApplication',
      operatingSystem: 'Android (Termux)', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      license: 'https://www.apache.org/licenses/LICENSE-2.0', author: { '@id': BASE + '/#org' }, publisher: { '@id': BASE + '/#org' }
    }, p.published ? { codeRepository: `${D.org}/${p.repo}`, downloadUrl: `${D.org}/${p.repo}` } : {}),
    ...(t.guide ? [{ '@type': 'HowTo', name: t.guide.title, description: t.guide.intro, inLanguage: lang, step: t.guide.blocks.flatMap(b => b.steps.map(x => ({ '@type': 'HowToStep', name: b.h, text: x }))) }] : []),
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'SYNTH.UNIVERSE', item: url(lang, '/') },
      { '@type': 'ListItem', position: 2, name: p.name, item: url(lang, pp) }] }] };
  const clone = `git clone ${D.org}/${p.repo}.git\ncd ${p.repo}\nbash install.sh`;
  return head(lang, pp, t.title, t.desc, ld) + `<body class="page">
${header(lang, pp, false)}<main id="main">
<article class="sec proj">
  <p class="crumb"><a href="${pre}/#projects">← ${esc(u.page.back)}</a></p>
  <p class="kicker">${esc(D.categories[p.category][lang])}${p.status === 'soon' ? ' · ' + esc(u.soon) : p.status === 'alpha' ? ' · ' + esc(u.alpha) : ''}</p>
  <h1><span class="ico" aria-hidden="true">${p.icon}</span> <span translate="no" class="notranslate">${esc(p.name)}</span></h1>
  <p class="lead">${esc(t.tagline)}</p>
  <p class="sub">${esc(t.summary)}</p>
  <div class="cta">${p.published ? `<a class="btn primary" href="${D.org}/${p.repo}" rel="noopener">${esc(u.page.sourceCode)} ↗</a>` : `<span class="note">${esc(u.page.notPublished)}</span>`}</div>
  <h2>${esc(u.page.highlights)}</h2>
  <ul class="ticks">${t.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
  ${p.shots ? `<h2>${esc(u.page.screenshots)}</h2>
  <div class="shots">${p.shots.map(s => `<figure><img src="/assets/img/${p.slug}/${s.file}" width="${s.w}" height="${s.h}" loading="lazy" alt="${esc(s[lang])}"><figcaption>${esc(s[lang])}</figcaption></figure>`).join('')}</div>` : ''}
  ${p.published ? `<h2>${esc(u.page.install)}</h2>
  ${p.core ? '' : `<h3>${esc(u.page.viaControl)}</h3><p>${esc(fill(u.page.viaControlText, { name: p.name, port: p.port }))}</p>`}
  <h3>${esc(u.page.standalone)}</h3>
  <div class="code"><pre><code>${esc(clone)}</code></pre><button class="copy" type="button" data-copy="${esc(clone)}" data-done="${esc(u.copied)}">${esc(u.copy)}</button></div>
  <h3>${esc(u.page.requirements)}</h3><p>${esc(u.page.reqDefault)}</p>` : ''}
  <dl class="meta"><div><dt>${esc(u.page.license)}</dt><dd>${esc(u.page.licenseValue)}</dd></div><div><dt>${esc(u.page.status)}</dt><dd>${esc(p.status === 'soon' ? u.soon : u.alpha)}</dd></div><div><dt>${esc(u.page.port)}</dt><dd>${p.port}</dd></div></dl>
  ${t.guide ? `<section id="${t.guide.id}"><h2>${esc(t.guide.title)}</h2><p class="sub">${esc(t.guide.intro)}</p>
  ${t.guide.blocks.map(b => `<h3>${esc(b.h)}</h3><ol class="stepslist">${b.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`).join('\n  ')}
  <p class="note">${esc(t.guide.note)}</p>
  ${p.published ? `<p><a href="${D.org}/${p.repo}/blob/main/docs/API-KEYS.md" rel="noopener">${esc(t.guide.more)} ↗</a></p>` : ''}</section>` : ''}
  <h2>${esc(u.page.related)}</h2>
  <div class="grid">
${related.map(x => card(lang, x)).join('\n')}
  </div>
</article>
</main>
` + footer(lang);
}


function supportPage(lang) {
  const u = L(lang), S = D.support, t = S[lang], pre = lang === 'en' ? '' : '/de', pp = '/support/';
  const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const ld = { '@context': 'https://schema.org', '@graph': [orgLd,
    { '@type': 'FAQPage', inLanguage: lang, mainEntity: t.faq.map(f => ({ '@type': 'Question', name: f.q.replace(/`/g, ''), acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/`/g, '') } })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'SYNTH.UNIVERSE', item: url(lang, '/') },
      { '@type': 'ListItem', position: 2, name: t.kicker, item: url(lang, pp) }] }] };
  return head(lang, pp, t.title, t.desc, ld) + `<body class="page">
${header(lang, pp, false)}<main id="main">
<article class="sec proj">
  <p class="crumb"><a href="${pre}/">← SYNTH.UNIVERSE</a></p>
  <p class="kicker">${esc(t.kicker)}</p>
  <h1>${esc(t.h1)}</h1>
  <p class="lead">${esc(t.lead)}</p>
  <h2>${esc(t.channelsH)}</h2>
  <div class="grid">
${S.channels.map(c => `<article class="card"><h3>${esc(c[lang].h)}</h3><p>${esc(c[lang].t)}</p><div class="card-links"><a href="${c.url === 'CONTACT' ? D.legal.contact : c.url}" rel="noopener">${esc(c[lang].a)} ↗</a></div></article>`).join('\n')}
  </div>
  <h2>${esc(t.beforeH)}</h2>
  <ul class="ticks">${t.before.map(x => `<li>${md(x)}</li>`).join('')}</ul>
  <h2>${esc(t.neverH)}</h2>
  <p class="note">${esc(t.never)}</p>
  <h2>${esc(t.faqH)}</h2>
  ${t.faq.map(f => `<h3>${md(f.q)}</h3><p>${md(f.a)}</p>`).join('\n  ')}
  <h2>${esc(t.ppH)}</h2>
  <p class="sub">${esc(t.ppIntro)}</p>
  <dl class="faqdl">${t.pp.map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
  <p><a class="btn primary" href="${pre}/projects/paypal-sync/#api-keys">${esc(t.guideLink)} →</a></p>
  <h2>${esc(t.issuesH)}</h2>
  <p class="sub">${esc(t.issuesIntro)}</p>
  <ul class="ticks">${published.map(x => `<li><a href="${D.org}/${x.repo}/issues" rel="noopener" translate="no" class="notranslate">${esc(x.name)} ↗</a></li>`).join('')}</ul>
</article>
</main>
` + footer(lang);
}

function creditsPage(lang) {
  const u = L(lang), C = D.credits, t = C[lang], pre = lang === 'en' ? '' : '/de', pp = '/credits/';
  const ld = { '@context': 'https://schema.org', '@graph': [orgLd,
    { '@type': 'WebPage', name: t.title, url: url(lang, pp), inLanguage: lang, description: t.desc, publisher: { '@id': BASE + '/#org' } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'SYNTH.UNIVERSE', item: url(lang, '/') },
      { '@type': 'ListItem', position: 2, name: t.kicker, item: url(lang, pp) }] }] };
  const used = it => it.use.includes('all') ? esc(t.everywhere) : it.use.map(s => { const p = D.projects.find(x => x.slug === s); return `<a href="${pre}/projects/${s}/">${esc(p.name)}</a>`; }).join(', ');
  return head(lang, pp, t.title, t.desc, ld) + `<body class="page">
${header(lang, pp, false)}<main id="main">
<article class="sec proj">
  <p class="crumb"><a href="${pre}/">← SYNTH.UNIVERSE</a></p>
  <p class="kicker">${esc(t.kicker)}</p>
  <h1>${esc(t.h1)}</h1>
  <p class="lead">${esc(t.lead)}</p>
  <div class="grid">
${C.items.map(i => `<article class="card"><h3><a href="${i.url}" rel="noopener" translate="no" class="notranslate">${esc(i.name)} ↗</a></h3><p class="sub">${esc(i.by)}</p><p>${esc(i[lang])}</p><p class="sub">${esc(t.usedIn)}: ${used(i)}</p></article>`).join('\n')}
  </div>
  <h2>${esc(t.legalH)}</h2>
  <p class="note">${esc(t.legal)}</p>
</article>
</main>
` + footer(lang);
}

function notFound() {
  const u = L('en');
  return head('en', '/404.html', u.page.notFoundTitle + ' · SYNTH.UNIVERSE', u.page.notFoundText, { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Not found' }).replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"') + `<body class="page">
${header('en', '/', true)}<main id="main"><section class="sec"><h1>${esc(u.page.notFoundTitle)}</h1><p class="sub">${esc(u.page.notFoundText)}</p><p><a class="btn primary" href="/">SYNTH.UNIVERSE</a> <a class="btn" href="/de/">Deutsch</a></p></section></main>
` + footer('en');
}

function write(rel, content) {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
}

const urls = [];
for (const lang of ['en', 'de']) {
  write(lang === 'en' ? 'index.html' : 'de/index.html', home(lang));
  if (lang === 'en') urls.push('/');
  write((lang === 'en' ? '' : 'de/') + 'support/index.html', supportPage(lang));
  if (lang === 'en') urls.push('/support/');
  write((lang === 'en' ? '' : 'de/') + 'credits/index.html', creditsPage(lang));
  if (lang === 'en') urls.push('/credits/');
  for (const p of D.projects) {
    write((lang === 'en' ? '' : 'de/') + `projects/${p.slug}/index.html`, projectPage(lang, p));
    if (lang === 'en') urls.push(`/projects/${p.slug}/`);
  }
}
write('404.html', notFound());
const today = process.env.SITE_DATE || new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(p => `<url><loc>${url('en', p)}</loc><lastmod>${today}</lastmod><xhtml:link rel="alternate" hreflang="en" href="${url('en', p)}"/><xhtml:link rel="alternate" hreflang="de" href="${url('de', p)}"/></url>\n<url><loc>${url('de', p)}</loc><lastmod>${today}</lastmod><xhtml:link rel="alternate" hreflang="en" href="${url('en', p)}"/><xhtml:link rel="alternate" hreflang="de" href="${url('de', p)}"/></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
write('.nojekyll', '');
console.log(`built ${urls.length * 2} pages + 404 into ${out}`);
