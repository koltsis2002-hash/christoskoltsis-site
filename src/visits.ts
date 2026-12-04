import { SB_URL, SB_KEY } from './posts'

// Anonymous visit counter: page, where the visitor came from on arrival, phone or computer.
// No cookies, no IP, nothing stored in the browser. Only counts on the real domain.
let last = '', first = true
export function countVisit(path: string) {
  if (typeof location === 'undefined' || !/(^|\.)christoskoltsis\.gr$/.test(location.hostname) || navigator.webdriver || path === last) return
  last = path
  let ref: string | null = null, src: string | null = null
  if (first) {
    const q = new URLSearchParams(location.search)
    src = (q.get('apo') || q.get('utm_source') || '').slice(0, 40) || null
    try { const h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; if (h && !h.endsWith('christoskoltsis.gr')) ref = h.slice(0, 100) } catch { /* no referrer */ }
    first = false
  }
  const device = matchMedia('(max-width: 899px)').matches ? 'kinito' : 'ypologistis'
  fetch(`${SB_URL}/rest/v1/site_visits`, { method: 'POST', keepalive: true, headers: { apikey: SB_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ path: path.slice(0, 200), ref, src, device }) }).catch(() => {})
}
