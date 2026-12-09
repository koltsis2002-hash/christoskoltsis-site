import { type FormEvent, useState } from 'react'
import { href } from './routes'

const LEAD_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co/functions/v1/site-lead'

// "Send me the result" form shared by the calculators. The server recomputes the figures from `answers`, never from `message`.
export function SendResult({ source, topic, answers, message }: { source: string; topic: string; answers: unknown; message: string }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', consent: false, website: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [t0] = useState(() => Date.now())
  const digits = f.phone.replace(/\D/g, '')
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())
  const valid = f.name.trim().length > 1 && emailOk && digits.length >= 10 && f.consent
  const set = (k: string, v: string | boolean) => setF(o => ({ ...o, [k]: v }))
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (!valid || state === 'sending') return
    setState('sending')
    try {
      const r = await fetch(LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), consent: f.consent, website: f.website, topic, source, message, answers, elapsed_ms: Date.now() - t0 }) })
      const j = await r.json().catch(() => ({}))
      setState(r.ok && j.ok ? 'ok' : 'err')
    } catch { setState('err') }
  }
  if (state === 'ok') return <div className="note"><b>Το έστειλα στο email σου!</b> Θα σε ενημερώσω σύντομα κι εγώ.</div>
  return <form className="sp-send" onSubmit={send}>
    <h3>Θες να σου το στείλω στο email;</h3>
    <label>Όνομα<input autoComplete="name" required value={f.name} onChange={e => set('name', e.target.value)} /></label>
    <label>Email<input type="email" autoComplete="email" inputMode="email" required value={f.email} onChange={e => set('email', e.target.value)} /></label>
    <label>Τηλέφωνο<input type="tel" autoComplete="tel" required value={f.phone} onChange={e => set('phone', e.target.value)} /></label>
    <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => set('website', e.target.value)} /></label>
    <label className="check"><input type="checkbox" checked={f.consent} onChange={e => set('consent', e.target.checked)} /><span>Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου μόνο για να επικοινωνήσεις μαζί μου. <a href={href('aporrito')}>Απόρρητο</a></span></label>
    {digits.length > 0 && digits.length < 10 && <p className="small" role="alert">Το τηλέφωνο θέλει 10 ψηφία.</p>}
    <button className="btn" disabled={!valid || state === 'sending'}>{state === 'sending' ? 'Αποστολή…' : 'Στείλε μου το αποτέλεσμα'}</button>
    {state === 'err' && <p className="small" role="alert">Κάτι δεν πήγε καλά. Δοκίμασε ξανά ή κάλεσέ με στο 6989118348.</p>}
  </form>
}
