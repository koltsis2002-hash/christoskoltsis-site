// Layout guard: opens every page at phone, tablet, laptop and very wide widths and fails if anything
// pokes out of its card or makes the page scroll sideways. Run `npm run check:layout` after `npm run build`.
// Needs Playwright (installed globally in the cloud sessions: NODE_PATH=$(npm root -g)).
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const DIST = new URL('../dist/', import.meta.url).pathname
const WIDTHS = [360, 390, 600, 768, 1024, 1239, 1240, 1300, 1366, 1440, 1536, 1680, 1800, 1920, 2200, 2560, 3000]
const PAGES = ['/', '/stigmes/', '/ygeia/', '/zoi/', '/apotamieusi/', '/diaxeirisi/', '/epixeiriseis/', '/careapp/', '/ergaleia/', '/erotimatologio/', '/xartis/', '/syntaxi/', '/spoudes/', '/blog/', '/epikoinonia/', '/aporrito/', '/r/abc123def456', '/r/abc123def456?stop=1', '/r/form12345678']
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' }

const server = createServer(async (req, res) => {
  let p = join(DIST, decodeURIComponent(req.url.split('?')[0]))
  try { if ((await stat(p)).isDirectory()) p = join(p, 'index.html') } catch { /* falls through to 404 */ }
  if (req.url.startsWith('/r/')) p = join(DIST, '404.html')
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }); res.end(await readFile(p)) } catch { res.writeHead(404); res.end() }
}).listen(0)
const base = `http://localhost:${server.address().port}`

const inPage = () => {
  const out = [], vw = document.documentElement.clientWidth
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${vw})`)
  const label = el => (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' "' + (el.textContent || '').trim().slice(0, 28) + '"'
  document.querySelectorAll('.card').forEach(card => {
    const cr = card.getBoundingClientRect()
    if (!cr.width) return
    card.querySelectorAll('h1,h2,h3,p,strong,span,a,button,label,li,td,th').forEach(el => {
      const r = el.getBoundingClientRect()
      if (!r.width || getComputedStyle(el).visibility === 'hidden') return
      if (el.closest('.sp-table, .sav-chart, .hp, [hidden]')) return
      const range = document.createRange(); range.selectNodeContents(el)
      const t = range.getBoundingClientRect()
      if (t.width && (t.right > cr.right + 1 || t.left < cr.left - 1)) { out.push(`${label(el)} text leaves its card`); return }
      if (r.right > cr.right + 1 || r.left < cr.left - 1) out.push(`${label(el)} leaves its card`)
      else if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') out.push(`${label(el)} is wider than its box`)
    })
  })
  return [...new Set(out)]
}

const browser = await chromium.launch()
let bad = 0
for (const w of WIDTHS) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } })
  await page.route(/supabase\.co/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }))
  // Ο σύνδεσμος του αυτόματου email (hofa-form): Πέμπτη → Παρασκευή, Σάββατο έως 12:00, Δευτέρα
  const FORM = { ok: true, greeting: 'Μαρία', program: 'hofa-form', occasion: 'A', phone: '6912 ••• 678', hasPhone: true, response: null, days: [{ key: '2026-12-18', label: 'Παρασκευή 18/12' }, { key: '2026-12-19', label: 'Σάββατο 19/12 (έως 12:00)' }, { key: '2026-12-21', label: 'Δευτέρα 21/12' }], daySlots: { '2026-12-19': ['10:00–11:00', '11:00–12:00'] }, slots: ['10:00–11:00', '11:00–12:00', '12:00–13:00', '13:00–14:00', '14:00–15:00', '17:00–18:00', '18:00–19:00'] }
  await page.route(/functions\/v1\/link-page/, r => /t=form/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FORM) }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, greeting: 'Αγαπητή κυρία Παπαδοπούλου', program: 'hofa', occasion: 'A', phone: '6912 ••• 678', hasPhone: true, response: null, days: ['Τρίτη 8/12', 'Τετάρτη 9/12', 'Πέμπτη 10/12', 'Παρασκευή 11/12', 'Δευτέρα 14/12'].map((label, i) => ({ key: '2026-12-0' + i, label })), slots: ['10:00–12:00', '12:00–14:00', '17:00–19:00', '19:00–21:00'] }) }))
  for (const path of PAGES) {
    await page.goto(base + path); await page.waitForTimeout(250)
    const issues = await page.evaluate(inPage)
    if (issues.length) { bad += issues.length; console.log(`✗ ${w}px ${path}\n   ${issues.slice(0, 6).join('\n   ')}`) }
  }
  await page.close()
}
await browser.close(); server.close()
console.log(bad ? `\n${bad} layout problem(s)` : '✓ layout ok: every page fits at every width')
process.exit(bad ? 1 : 0)
