// Writes one ready-made HTML file per page (so search engines see the text and a proper title), plus sitemap.xml and robots.txt.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
import { render, ROUTES, PRIVATE, href, meta, cutout, POSTS, FAQ, SB_URL, SB_KEY, excerpt, postHref, crumbs, crumbLabel } from '../dist-ssr/entry-server.js'

const SITE = (process.env.SITE_URL || 'https://christoskoltsis.gr').replace(/\/$/, '')
const INDEX = process.env.SITE_INDEX === 'true'
const BASE = process.env.SITE_BASE || '/'
const origin = new URL(SITE).origin
const abs = (p) => origin + p
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const template = readFileSync('dist/index.html', 'utf8')
// Links to Christos's profiles elsewhere (Google Business Profile, LinkedIn), so Google ties them to the site.
// SITE_SAMEAS is a comma-separated list set in deploy.yml.
const sameAs = (process.env.SITE_SAMEAS || '').split(',').map(s => s.trim()).filter(Boolean)
const home = abs(BASE)
const AREAS = [
  { '@type': 'City', name: 'Έδεσσα' },
  { '@type': 'AdministrativeArea', name: 'Πέλλα' },
  { '@type': 'City', name: 'Θεσσαλονίκη' },
  { '@type': 'AdministrativeArea', name: 'Κεντρική Μακεδονία' },
]
// City-level address only: no street address is published
const address = { '@type': 'PostalAddress', addressLocality: 'Έδεσσα', addressRegion: 'Πέλλα', addressCountry: 'GR' }
const person = {
  '@context': 'https://schema.org',
  '@graph': [
    // Tells Google the site's name, so results read "Χρήστος Κόλτσης" instead of the bare domain
    {
      '@type': 'WebSite',
      '@id': home + '#website',
      name: 'Χρήστος Κόλτσης',
      alternateName: ['Christos Koltsis', 'christoskoltsis.gr'],
      url: home,
      inLanguage: 'el',
    },
    {
      '@type': 'Person',
      '@id': home + '#christos',
      name: 'Χρήστος Κόλτσης',
      alternateName: ['Christos Koltsis', 'Κόλτσης Χρήστος'],
      jobTitle: 'Ασφαλιστικός & Χρηματοοικονομικός Σύμβουλος',
      worksFor: { '@type': 'Organization', name: 'NN Hellas' },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Πανεπιστήμιο Μακεδονίας' },
      telephone: '+30 6989118348',
      email: 'christos.koltsis@nnadvisors.gr',
      address,
      url: home,
      image: abs(cutout),
      ...(sameAs.length ? { sameAs } : {}),
    },
    {
      '@type': 'InsuranceAgency',
      '@id': home + '#office',
      name: 'Χρήστος Κόλτσης',
      description: 'Ασφαλιστικός και χρηματοοικονομικός σύμβουλος στην Έδεσσα: ασφάλεια υγείας, ζωής, αποταμίευση και σύνταξη, για ιδιώτες και επιχειρήσεις στη Βόρεια Ελλάδα.',
      url: home,
      telephone: '+30 6989118348',
      email: 'christos.koltsis@nnadvisors.gr',
      image: abs(cutout),
      address,
      areaServed: AREAS,
      knowsLanguage: 'el',
      founder: { '@id': home + '#christos' },
      ...(sameAs.length ? { sameAs } : {}),
    },
  ],
}

const ld = (o) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`
const author = { '@type': 'Person', name: 'Χρήστος Κόλτσης', url: home }

// Posts Christos writes in /grafo/: baked in at build time (the deploy also runs daily, so new posts get their own page)
let posts = []
try {
  const r = await fetch(`${SB_URL}/rest/v1/site_posts?select=id,created_at,updated_at,title,body,image_url&published=eq.true&order=created_at.desc&limit=100`, { headers: { apikey: SB_KEY } })
  if (r.ok) posts = await r.json()
} catch { /* build the site without them; the page still loads them in the browser */ }

// Breadcrumbs for Google: the same parents shown above the title, then the page itself
const trail = (key, last) => { const c = crumbs(key, !!last); return c.length ? ld({ '@type': 'BreadcrumbList', itemListElement: [...c.map(([k, l]) => [l, abs(href(k))]), last ?? [crumbLabel(key), abs(href(key))]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }) : '' }

// Extra structured data per page: questions on the four topic pages, Article on guides
function extra(key) {
  return trail(key) + extra1(key)
}
function extra1(key) {
  if (FAQ[key]) return ld({ '@type': 'FAQPage', mainEntity: FAQ[key].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
  const g = key.startsWith('arthro-') && POSTS.find(p => p.id === key.slice(7))
  if (g) return ld({ '@type': 'Article', headline: g.title, description: g.lead, author, publisher: author, inLanguage: 'el', mainEntityOfPage: abs(href(key)), image: abs(BASE + 'og.jpg') })
  return ''
}

// Share images (1200×630) for the pages that have a topic photo; the rest use og.jpg
const OG = { ygeia: 'ygeia', zoi: 'zoi', apotamieusi: 'apotamieusi', spoudes: 'spoudes', syntaxi: 'syntaxi', kalypsi: 'zoi', epikoinonia: 'thema', epixeiriseis: 'epixeiriseis', careapp: 'careapp' }

function head(key, o = {}) {
  const m = { ...meta(key), ...o }, url = o.url ?? abs(href(key)), img = o.image ?? abs(BASE + (OG[key] ? `img/og/${OG[key]}.jpg` : 'og.jpg'))
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta name="robots" content="${INDEX && !PRIVATE.includes(key) ? 'index, follow' : 'noindex, nofollow'}" />`,
    `<meta property="og:type" content="${key.startsWith('arthro-') || o.url ? 'article' : 'website'}" />`,
    `<meta property="og:locale" content="el_GR" />`,
    `<meta property="og:site_name" content="Χρήστος Κόλτσης" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${img}" />`,
    o.image ? '' : `<meta property="og:image:width" content="1200" />`,
    o.image ? '' : `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    key === 'arxiki' ? `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>` : '',
    o.url ? '' : extra(key),
  ].filter(Boolean).join('\n')
}

const baked = (list) => `<script type="application/json" id="posts-data">${JSON.stringify(list).replace(/</g, '\\u003c')}</script>`
const page = (key, extraHead = '', o = {}, list = null, id = null) => template
  .replace('<!--head-->', head(key, o) + extraHead)
  .replace('<div id="root"></div>', `<div id="root">${render(key, list, id)}</div>`)
const write = (path, html) => {
  const file = 'dist' + path.slice(BASE.length - 1) + 'index.html'
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

const list = posts.map(({ updated_at, ...p }) => p)
for (const key of ROUTES) write(href(key), key === 'blog' && list.length ? page(key, baked(list), {}, list) : page(key))
for (const p of posts) {
  const url = abs(postHref(p.id)), description = excerpt(p.body, 155)
  const article = ld({ '@type': 'BlogPosting', headline: p.title, description, datePublished: p.created_at, dateModified: p.updated_at || p.created_at, author, publisher: author, inLanguage: 'el', mainEntityOfPage: url, ...(p.image_url ? { image: p.image_url } : {}) })
  write(postHref(p.id), page('blog', article + trail('blog', [p.title, url]) + baked(list), { title: `${p.title} · Χρήστος Κόλτσης`, description, url, ...(p.image_url ? { image: p.image_url } : {}) }, list, p.id))
}
// GitHub Pages serves this for every unknown address. The /r/<code> personal pages arrive here: the small script
// hides the home page text at once and sets the privacy tags before the page loads (src/Referral.tsx takes over).
const hideHome = `<script>if(/^\\/r\\//.test(location.pathname)){var d=document,m=d.createElement('meta'),s=d.createElement('style');m.name='referrer';m.content='no-referrer';d.head.appendChild(m);s.id='rf-hide';s.textContent='#root{visibility:hidden}';d.head.appendChild(s);d.title='Χρήστος Κόλτσης'}</script>`
writeFileSync('dist/404.html', page('arxiki', hideHome).replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, nofollow" />'))

writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.filter(k => !PRIVATE.includes(k)).map(k => `  <url><loc>${abs(href(k))}</loc></url>`).join('\n')}
${posts.map(p => `  <url><loc>${abs(postHref(p.id))}</loc><lastmod>${(p.updated_at || p.created_at).slice(0, 10)}</lastmod></url>`).join('\n')}
</urlset>
`)
writeFileSync('dist/robots.txt', INDEX
  ? `User-agent: *\nAllow: /\n\nSitemap: ${abs(BASE + 'sitemap.xml')}\n`
  : `User-agent: *\nDisallow: /\n`)

rmSync('dist-ssr', { recursive: true, force: true })
console.log(`prerendered ${ROUTES.length} pages and ${posts.length} posts for ${SITE} (${INDEX ? 'indexable' : 'noindex'})`)
