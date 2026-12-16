import { type FormEvent, useState } from 'react'
import { href } from './routes'

const LEAD_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co/functions/v1/site-lead'

// Nobody sees a result or a simulation without leaving contact details. The calculators show this form after the last
// question; once it is sent the result opens and the server mails the same figures (it recomputes them from `answers`).
export function Gate({ source, topic, answers, message, onDone }: { source: string; topic: string; answers: unknown; message: string; onDone: (sent: boolean) => void }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', consent: false, website: '' })
  const [busy, setBusy] = useState(false)
  const [t0] = useState(() => Date.now())
  const digits = f.phone.replace(/\D/g, '')
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())
  const valid = f.name.trim().length > 1 && emailOk && digits.length >= 10 && f.consent
  const set = (k: string, v: string | boolean) => setF(o => ({ ...o, [k]: v }))
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (!valid || busy) return
    setBusy(true)
    let ok = false
    try {
      const r = await fetch(LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), consent: f.consent, website: f.website, topic, source, message, answers, elapsed_ms: Date.now() - t0 }) })
      const j = await r.json().catch(() => ({}))
      ok = r.ok && !!j.ok
    } catch { ok = false }
    onDone(ok)
  }
  return <form className="sp-send qz-form" onSubmit={send}>
    <h2>Πού να σου στείλω το αποτέλεσμα;</h2>
    <p className="small">Άφησε τα στοιχεία σου για να δεις το αποτέλεσμα. Το βλέπεις αμέσως και σου έρχεται και στο email.</p>
    <label>Όνομα<input autoComplete="name" required value={f.name} onChange={e => set('name', e.target.value)} /></label>
    <label>Email<input type="email" autoComplete="email" inputMode="email" required value={f.email} onChange={e => set('email', e.target.value)} /></label>
    {f.email.trim().length > 3 && !emailOk && <p className="small" role="alert">Έλεγξε το email, π.χ. onoma@gmail.com</p>}
    <label>Τηλέφωνο <small>(για να σε καλέσω και να το δούμε μαζί)</small><input type="tel" autoComplete="tel" inputMode="tel" required value={f.phone} onChange={e => set('phone', e.target.value)} /></label>
    {digits.length > 0 && digits.length < 10 && <p className="small" role="alert">Το τηλέφωνο θέλει 10 ψηφία.</p>}
    <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => set('website', e.target.value)} /></label>
    <label className="check"><input type="checkbox" checked={f.consent} onChange={e => set('consent', e.target.checked)} /><span>Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου μόνο για να επικοινωνήσεις μαζί μου. <a href={href('aporrito')}>Απόρρητο</a></span></label>
    <button className="btn" disabled={!valid || busy}>{busy ? 'Αποστολή…' : 'Δες το αποτέλεσμα →'}</button>
  </form>
}

export const sentNote = (sent: boolean) => sent ? 'Το έστειλα και στο email σου! Αν δεν το δεις σε λίγα λεπτά, κοίτα και στα ανεπιθύμητα.' : 'Το email δεν έφυγε από εδώ. Πάρε με στο 6989118348 και τα λέμε.'
