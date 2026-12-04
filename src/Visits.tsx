import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { keyFromPath, meta } from './routes'

type V = { at: string; path: string; ref: string | null; src: string | null; device: string }
const SOURCES: [RegExp, string][] = [[/google/, 'Google'], [/facebook|fb\./, 'Facebook'], [/instagram/, 'Instagram'], [/viber/, 'Viber'], [/whatsapp|wa\.me/, 'WhatsApp'], [/linkedin/, 'LinkedIn'], [/bing/, 'Bing']]
const source = (v: V) => { const s = (v.src || v.ref || '').toLowerCase(); if (!s) return null; return SOURCES.find(([r]) => r.test(s))?.[1] ?? s }
const page = (path: string) => { const m = path.match(/\/blog\/(\d+)\/?$/); return m ? `Δημοσίευση #${m[1]}` : meta(keyFromPath(path)).title.replace(/ · Χρήστος Κόλτσης$/, '') }
const top = (items: string[], n = 10) => Object.entries(items.reduce<Record<string, number>>((a, k) => ((a[k] = (a[k] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, n)

// Christos's own view of the anonymous visit counter: last 30 days
export function Visits({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<V[] | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    const since = new Date(Date.now() - 30 * 864e5).toISOString()
    sb.from('site_visits').select('at,path,ref,src,device').gte('at', since).order('at', { ascending: false }).limit(20000)
      .then(({ data, error }) => { if (error) setErr(error.message); else setRows(data as V[]) })
  }, [sb])
  if (err) return <p className="small" role="alert">Δεν φόρτωσαν οι επισκέψεις: {err}</p>
  if (!rows) return <p className="lead">Φορτώνουν οι επισκέψεις…</p>
  if (!rows.length) return <p className="lead">Δεν υπάρχουν ακόμα επισκέψεις στις τελευταίες 30 μέρες. Η μέτρηση ξεκινά από τη στιγμή που ανέβηκε.</p>
  const week = rows.filter(r => Date.now() - Date.parse(r.at) < 7 * 864e5).length
  const mobile = Math.round(100 * rows.filter(r => r.device === 'kinito').length / rows.length)
  const arrivals = rows.filter(r => r.ref || r.src)
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5).toDateString(); return rows.filter(r => new Date(r.at).toDateString() === d).length })
  const max = Math.max(1, ...days)
  const pages = top(rows.map(r => page(r.path))), srcs = top(arrivals.map(r => source(r)!), 8)
  const pmax = pages[0]?.[1] ?? 1
  return <div className="grid" style={{ gap: 18 }}>
    <div className="vis-k"><div><small>30 μέρες</small><b>{rows.length}</b>σελίδες</div><div><small>7 μέρες</small><b>{week}</b>σελίδες</div><div><small>Από κινητό</small><b>{mobile}%</b>των σελίδων</div></div>
    <div className="card"><h3>Κάθε μέρα, τελευταίες 30 μέρες</h3><div className="vis-days" aria-hidden="true">{days.map((n, i) => <span key={i} style={{ height: `${(100 * n) / max}%` }} title={String(n)} />)}</div></div>
    <div className="card"><h3>Ποιες σελίδες διαβάζουν</h3><table className="vis-t"><tbody>{pages.map(([p, n]) => <tr key={p}><td>{p}<div className="vis-bar" style={{ width: `${(100 * n) / pmax}%` }} /></td><td>{n}</td></tr>)}</tbody></table></div>
    <div className="card"><h3>Από πού ήρθαν</h3>{srcs.length ? <table className="vis-t"><tbody>{srcs.map(([s, n]) => <tr key={s}><td>{s}</td><td>{n}</td></tr>)}</tbody></table> : <p className="small">Όλοι μέχρι τώρα άνοιξαν το σάιτ απευθείας.</p>}
      <p className="small">{rows.length - arrivals.length > 0 ? `Οι υπόλοιπες σελίδες είναι από κόσμο που ήταν ήδη μέσα στο σάιτ ή το άνοιξε απευθείας.` : ''} Όταν βάζεις σύνδεσμο σε ανάρτηση, γράψε στο τέλος <b>?apo=instagram</b> (ή facebook, viber) για να φαίνεται εδώ.</p></div>
  </div>
}
