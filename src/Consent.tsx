import { useEffect, useState } from 'react'
import { href } from './routes'

// Google Analytics 4, only after the visitor says yes (GDPR). Before that nothing loads and no cookie is set.
// The choice is kept in this browser (localStorage 'ga-consent' = 'yes' | 'no'); "Ρυθμίσεις cookies" in the footer reopens it.
const GA_ID = 'G-Z36W7DTCZD'
const KEY = 'ga-consent'
const live = () => typeof location !== 'undefined' && /(^|\.)christoskoltsis\.gr$/.test(location.hostname) && !navigator.webdriver

type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void }
let loaded = false
function loadGA() {
  if (loaded || !live()) return
  loaded = true
  const w = window as W
  w.dataLayer = w.dataLayer || []
  w.gtag = function () { w.dataLayer!.push(arguments) }
  w.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
  w.gtag('js', new Date())
  // Page changes inside the site are counted by GA4's enhanced measurement (browser history changes)
  w.gtag('config', GA_ID, { anonymize_ip: true })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(s)
}

function clearGA() {
  // Remove the _ga cookies on this domain and its parent
  const host = location.hostname.replace(/^www\./, '')
  document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => n.startsWith('_ga')).forEach(n => {
    for (const d of ['', `; domain=${host}`, `; domain=.${host}`]) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`
  })
}

const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const save = (v: string) => { try { localStorage.setItem(KEY, v) } catch { /* private mode */ } }

export function openConsent() { dispatchEvent(new Event('ga-consent-open')) }

export function Consent({ hidden }: { hidden?: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!live()) return
    const v = read()
    if (v === 'yes') loadGA(); else if (v !== 'no') setShow(true)
    const open = () => setShow(true)
    addEventListener('ga-consent-open', open)
    return () => removeEventListener('ga-consent-open', open)
  }, [])
  if (!show || hidden) return null
  const choose = (yes: boolean) => {
    save(yes ? 'yes' : 'no'); setShow(false)
    if (yes) loadGA()
    else if (loaded) { clearGA(); location.reload() }
    else clearGA()
  }
  return <div className="consent" role="dialog" aria-live="polite" aria-label="Cookies">
    <p><b>Μου επιτρέπεις να μετρήσω την επίσκεψή σου;</b> Με το Google Analytics βλέπω ποιες σελίδες σου φαίνονται χρήσιμες, για να τις κάνω καλύτερες. Χωρίς διαφημίσεις. <a href={href('aporrito')}>Περισσότερα</a></p>
    <div className="consent-btns"><button className="btn ghost" onClick={() => choose(false)}>Όχι, ευχαριστώ</button><button className="btn" onClick={() => choose(true)}>Ναι, εντάξει</button></div>
  </div>
}
