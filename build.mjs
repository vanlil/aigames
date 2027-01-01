// Builds the static site into dist/. No dependencies, needs Node 18 or newer.
// SITE_URL is set by the GitHub workflow. Locally: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const { site, categories } = JSON.parse(readFileSync('games.json', 'utf8'));
const base = (process.env.SITE_URL || 'http://localhost:8000').replace(/^http:\/\/(?!localhost)/, 'https://').replace(/\/+$/, '') + '/';
const games = categories.flatMap(c => c.games.map(g => ({ ...g, category: c.name })));

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Adds a version to the address, so browsers load a changed file at once instead of using their cached copy.
const asset = f => `${f}?v=${createHash('sha256').update(readFileSync(`src/${f}`)).digest('hex').slice(0, 8)}`;
const shortUrl = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

const ids = new Set();
for (const g of games) {
  if (ids.has(g.id)) throw new Error(`Duplicate id: ${g.id}`);
  ids.add(g.id);
  for (const key of ['name', 'genre', 'url', 'alt']) if (!g[key]) throw new Error(`${g.id}: "${key}" is missing`);
  for (const w of [640, 1280]) if (!existsSync(`src/shots/${g.id}-${w}.webp`)) throw new Error(`Missing src/shots/${g.id}-${w}.webp`);
}

for (const s of site.slices) if (!ids.has(s.id)) throw new Error(`Header slice "${s.id}" is not in the list of games`);

// Every build checks that the games are still there. Only a 404 or 410 stops it.
// Some sites block scripts or are slow, that is just a warning.
const dead = [];
await Promise.all(games.map(async g => {
  try {
    const r = await fetch(g.url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) });
    await r.body?.cancel();
    if (r.status === 404 || r.status === 410) dead.push(`${g.name}: ${r.status} ${g.url}`);
    else if (!r.ok) console.warn(`Could not verify ${g.name} (${r.status}) ${g.url}`);
  } catch { console.warn(`Could not reach ${g.name} ${g.url}`); }
}));
if (dead.length) {
  console.error(`No longer online, fix or remove in games.json:\n${dead.join('\n')}`);
  process.exit(1);
}

let updated = new Date().toISOString().slice(0, 10);
try { updated = execSync('git log -1 --format=%cs', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || updated; } catch {}

// Fills every row: one larger game with four small ones beside it, then rows of three or four.
const layout = n => {
  const rows = m => {
    const threes = (4 - m % 4) % 4, fours = (m - 3 * threes) / 4;
    return fours < 0 ? null : [...Array(3 * threes).fill('third'), ...Array(4 * fours).fill('quarter')];
  };
  const rest = n >= 5 && rows(n - 5);
  return rest ? ['lead', ...Array(4).fill('quarter'), ...rest] : rows(n) || Array(n).fill('third');
};

const card = (g, first, size) => {
  const author = g.author && (g.authorUrl ? `<a href="${esc(g.authorUrl)}" rel="noopener">${esc(g.author)}</a>` : esc(g.author));
  const sizes = `(max-width: 40rem) 92vw, ${{ lead: 46, third: 30, quarter: 23 }[size]}vw`;
  return `<li class="game ${size}" id="${g.id}">
<picture><img src="${asset(`shots/${g.id}-640.webp`)}" srcset="${asset(`shots/${g.id}-640.webp`)} 640w, ${asset(`shots/${g.id}-1280.webp`)} 1280w" sizes="${sizes}" width="1280" height="720" alt="${esc(g.alt)}"${first ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}></picture>
<h3><a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.name)}</a></h3>
<p>${esc(g.genre)}${author ? ` by ${author}` : ''}</p>
<p class="url">${esc(shortUrl(g.url))}</p>
</li>`;
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${base}#website`, url: base, name: site.name, description: site.description, inLanguage: 'en' },
    {
      '@type': 'CollectionPage', '@id': `${base}#page`, url: base, name: site.title, description: site.description, inLanguage: 'en',
      isPartOf: { '@id': `${base}#website` }, dateModified: updated,
      primaryImageOfPage: { '@type': 'ImageObject', url: `${base}og.jpg`, width: 1200, height: 630 },
      mainEntity: {
        '@type': 'ItemList', numberOfItems: games.length,
        itemListElement: games.map((g, i) => ({
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': ['VideoGame', 'WebApplication'], '@id': `${base}#${g.id}`, name: g.name, url: g.url, description: `${g.alt}.`,
            image: `${base}shots/${g.id}-1280.webp`, genre: [g.genre, g.category], gamePlatform: 'Web browser',
            applicationCategory: 'GameApplication', operatingSystem: 'Any',
            ...(g.author && { author: { '@type': 'Person', name: g.author, ...(g.authorUrl && { url: g.authorUrl }) } }),
          },
        })),
      },
    },
  ],
};

// Assets use relative paths so the site works on any host and port. The 404 page is
// served for any path, so it needs the absolute path instead.
const head = (title, extra, root = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}${asset('style.css')}">
${extra}
</head>`;

const first = categories[0].games[0];
const html = `${head(site.title, `<meta name="description" content="${esc(site.description)}">
<link rel="canonical" href="${base}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#37298a">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="fonts/anton.woff2" as="font" type="font/woff2" crossorigin>
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(site.title)}">
<meta property="og:description" content="${esc(site.description)}">
<meta property="og:url" content="${base}">
<meta property="og:image" content="${base}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Screenshots from the games in the collection">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`)}
<body>
<a class="skip" href="#main">Skip to the games</a>
<header>
<div class="top"><h1>${esc(site.heading)}</h1><div class="pick"><svg viewBox="0 0 120 24" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<path transform="translate(${i * 24})" d="M12 1.5l3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L12 18.2l-6.6 3.7 1.4-7.4L1.3 9.3l7.5-.9z"/>`).join('')}</svg><p>${esc(site.tagline)}</p></div><a class="repo" href="${esc(site.repo)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8v8M17 10c0 4-10 2-10 6"/><circle cx="7" cy="5" r="2.7"/><circle cx="7" cy="19" r="2.7"/><circle cx="17" cy="7" r="2.7"/></svg>View on GitHub</a></div>
<div class="slices" aria-hidden="true">${site.slices.map(s => `<i style="background:url(${asset(`shots/${s.id}-1280.webp`)}) ${s.x}% ${s.y}%/auto ${s.zoom}% no-repeat"></i>`).join('')}</div>
</header>
<nav aria-label="Categories"><ul>${categories.map(c => `<li><a href="#${c.id}" style="--band:var(--${c.id})">${esc(c.name)}</a></li>`).join('')}</ul></nav>
<main id="main">
${categories.map(c => {
  const sizes = layout(c.games.length);
  return `<section class="band" id="${c.id}" style="--band:var(--${c.id})" aria-labelledby="${c.id}-title">
<h2 id="${c.id}-title">${esc(c.name)}</h2>
<ul class="grid">
${c.games.map((g, i) => card(g, g === first, sizes[i])).join('\n')}
</ul>
</section>`;
}).join('\n')}
</main>
<footer><p>All games, names and screenshots belong to their creators. This page only links to them.</p><p><a href="${esc(site.repo)}" target="_blank" rel="noopener">View on GitHub</a></p></footer>
</body>
</html>
`;

mkdirSync('dist', { recursive: true });
for (const f of readdirSync('dist')) rmSync(`dist/${f}`, { recursive: true, force: true });
cpSync('src', 'dist', { recursive: true });
writeFileSync('dist/index.html', html);
writeFileSync('dist/404.html', `${head('Page not found | ' + site.name, '<meta name="robots" content="noindex">', new URL(base).pathname)}
<body><main class="lost"><h1>Nothing here</h1><p><a href="${new URL(base).pathname}">Go to the games</a></p></main></body>
</html>
`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
<url><loc>${base}</loc><lastmod>${updated}</lastmod>
${games.map(g => `<image:image><image:loc>${base}shots/${g.id}-1280.webp</image:loc></image:image>`).join('\n')}
</url>
</urlset>
`);
writeFileSync('dist/site.webmanifest', JSON.stringify({ name: site.name, short_name: site.name, start_url: './', display: 'browser', background_color: '#ffffff', theme_color: '#37298a', icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: 'apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] }, null, 2));
console.log(`Built ${games.length} games for ${base}`);
