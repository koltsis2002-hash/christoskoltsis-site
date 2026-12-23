import { type FormEvent, useRef, useState } from 'react'
import { href } from './routes'
import { findings, TAX } from '../supabase/functions/site-lead/biz'
import { SavingsChart } from './SavingsChart'
import { vocative } from './name'
import { BIZ_FIELDS, bizFieldOk, bizSav } from '../supabase/functions/site-lead/apotamieusi'

// A short questionnaire for business owners on /epixeiriseis/. No prices. The visitor leaves name, email and phone, sees what is worth
// looking at first (same list as in the email, src/../biz.ts) and Christos gets the summary (Telegram / JARVIS) and calls back.
const LEAD_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co/functions/v1/site-lead'

type Opt = [string, string]
type Q = { id: string; q: string; hint?: string; many?: boolean; nums?: boolean; opts: Opt[]; show?: (a: Record<string, string | string[]>) => boolean }

const QS: Q[] = [
  { id: 'apotamieusi_exp', q: 'Θα σε ενδιέφερε να αξιοποιείς την αποταμίευσή σου και ως έξοδο της επιχείρησης;', hint: 'Αν ισχύει για την επιχείρησή σου, το συζητάμε μαζί με τον λογιστή σου.', opts: [['nai', 'Ναι, θέλω να το δω'], ['isos', 'Ίσως, πες μου περισσότερα'], ['oxi', 'Όχι τώρα']] },
  { id: 'sav', q: 'Με ποια ποσά να το υπολογίσω;', hint: 'Τρία νούμερα, όπως τα σκέφτεσαι εσύ. Μπορείς να τα αλλάξεις και μετά.', nums: true, opts: [], show: a => a.apotamieusi_exp === 'nai' || a.apotamieusi_exp === 'isos' },
  { id: 'endiaferon', q: 'Τι σε ενδιαφέρει περισσότερο;', hint: 'Διάλεξε όσα ισχύουν.', many: true, opts: [['ego', 'Προστασία για μένα και την οικογένειά μου'], ['omada', 'Παροχές για τους ανθρώπους μου'], ['synexeia', 'Να συνεχίσει η επιχείρηση αν λείψει κάποιος'], ['daneia', 'Να μη βαρύνουν τα δάνεια το σπίτι'], ['xoros', 'Χώρος, εξοπλισμός και δεδομένα']] },
  { id: 'apousia', q: 'Αν έλειπες εσύ για μερικούς μήνες, τι θα γινόταν με τη δουλειά;', opts: [['synexizei', 'Θα συνέχιζε κανονικά'], ['dyskolevei', 'Θα δυσκολευόταν'], ['stamata', 'Θα σταματούσε']] },
  { id: 'synetairoi', q: 'Έχεις συνεταίρους;', opts: [['oxi', 'Όχι'], ['enas', 'Ναι, έναν'], ['polloi', 'Ναι, περισσότερους']] },
]
const label = (id: string, v: string) => QS.find(q => q.id === id)?.opts.find(([k]) => k === v)?.[1] ?? v

export function BizQuiz() {
  const [a, setA] = useState<Record<string, string | string[]>>({})
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'q' | 'contact' | 'done'>('q')
  const [f, setF] = useState({ name: '', company: '', email: '', phone: '', consent: false, website: '' })
  const [sent, setSent] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [t0] = useState(() => Date.now())
  const timer = useRef<number>(undefined)
  const box = useRef<HTMLDivElement>(null)

  const list = QS.filter(q => !q.show || q.show(a))
  const q = list[Math.min(i, list.length - 1)]
  const val = a[q.id]
  const ok = q.nums ? BIZ_FIELDS.every(x => bizFieldOk(x, a[x.id])) : q.many ? Array.isArray(val) && val.length > 0 : !!val
  const total = list.length + 1, at = phase === 'q' ? i : list.length
  const scroll = () => requestAnimationFrame(() => box.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
  const next = () => { if (!ok) return; if (i + 1 < list.length) setI(i + 1); else setPhase('contact'); scroll() }
  const back = () => { clearTimeout(timer.current); if (phase === 'contact') setPhase('q'); else setI(Math.max(0, i - 1)); scroll() }
  const pick = (v: string) => {
    const na = { ...a, [q.id]: v }; setA(na)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { if (i + 1 < QS.filter(x => !x.show || x.show(na)).length) setI(i + 1); else setPhase('contact'); scroll() }, 320)
  }
  const toggle = (v: string) => { const cur = Array.isArray(val) ? val : []; setA(o => ({ ...o, [q.id]: cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v] })) }

  const digits = f.phone.replace(/\D/g, '')
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())
  const contactOk = f.name.trim().length > 1 && emailOk && digits.length >= 10 && f.consent
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!contactOk || sent === 'sending') return
    const lines = list.map(x => {
      if (x.nums) return `Αποταμίευση επιχείρησης: ${a.sav_monthly} € τον μήνα, ${a.sav_years} χρόνια, ${a.sav_age} ετών`
      const v = a[x.id]
      return `${x.q} ${Array.isArray(v) ? v.map(k => label(x.id, k)).join(', ') : label(x.id, String(v ?? ''))}`
    })
    const message = [f.company.trim() && `Επωνυμία: ${f.company.trim()}`, ...lines].filter(Boolean).join('\n')
    setSent('sending')
    try {
      const r = await fetch(LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), consent: f.consent, website: f.website,
        topic: 'Επιχείρηση (ερωτηματολόγιο)', source: 'epixeirisi', message, answers: a, elapsed_ms: Date.now() - t0 }) })
      const j = await r.json().catch(() => ({}))
      setSent(r.ok && j.ok ? 'ok' : 'err')
    } catch { setSent('err') }
    setPhase('done'); scroll()
  }

  if (phase === 'done') {
    const look = findings(a), sv = bizSav(a)
    return <div ref={box} className="card stepper qz" id="erotiseis">
      <span className="tag">Ευχαριστώ{f.name.trim() ? ', ' + vocative(f.name) : ''}</span>
      <h2>{sent === 'ok' ? 'Έλαβα τις απαντήσεις σου' : 'Οι απαντήσεις δεν έφτασαν'}</h2>
      {sent === 'ok' ? <>
        <p>Θα σε καλέσω σύντομα για να τα δούμε μαζί, χωρίς καμία δέσμευση. Θα σου έρθει και email με τα παρακάτω. Από τις απαντήσεις σου, αξίζει να δούμε πρώτα:</p>
        <ul className="sav-know">{look.map(t => <li key={t}>{t}</li>)}</ul>
        <p className="note">{TAX}</p>
        {sv && <SavingsChart business init={{ monthly: sv.budget, years: sv.years, age: sv.age, freq: sv.freq, esc: sv.esc }} />}
      </> : <p>Πάρε με απευθείας στο 6989118348 και τα λέμε.</p>}
      <div className="actions"><a className="btn" href="tel:6989118348">Πάρε με τηλέφωνο</a><a className="btn ghost" href={href('epikoinonia')}>Επικοινωνία</a></div>
    </div>
  }

  return <div ref={box} className="card stepper qz" id="erotiseis">
    <div className="qz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={at + 1} aria-label="Πρόοδος"><span style={{ width: `${((at + 1) / total) * 100}%` }} /></div>
    <div className="qz-part"><b>Η επιχείρησή σου</b><small>{at + 1} από {total}</small></div>
    {phase === 'q' ? <>
      <div className="q2"><div className="q2-t"><h3 id="bq-q">{q.q}</h3>{q.hint && <p className="qz-hint">{q.hint}</p>}</div>
        <div className="q2-a">{q.nums ? <div className="biz-nums">{BIZ_FIELDS.map(x => { const v = String(a[x.id] ?? ''), bad = v !== '' && !bizFieldOk(x, v)
          return <label key={x.id} htmlFor={'bq-' + x.id}><span>{x.label}</span><span className="biz-num"><input id={'bq-' + x.id} inputMode="numeric" autoComplete="off" value={v} aria-invalid={bad} aria-describedby={'bq-e-' + x.id} onChange={e => setA(o => ({ ...o, [x.id]: e.target.value.replace(/\D/g, '').slice(0, 5) }))} />{x.unit}</span><small id={'bq-e-' + x.id} role="alert">{bad ? `Από ${x.min.toLocaleString('el-GR')} έως ${x.max.toLocaleString('el-GR')}` : ''}</small></label> })}</div> : <div className="qz-opts" role={q.many ? 'group' : 'radiogroup'} aria-labelledby="bq-q">
          {q.opts.map(([v, l]) => q.many
            ? <label className="pick" key={v}><input type="checkbox" checked={Array.isArray(val) && val.includes(v)} onChange={() => toggle(v)} /><span>{l}</span></label>
            : <label className="pick" key={v}><input type="radio" name={'bq-' + q.id} checked={val === v} onChange={() => pick(v)} /><span>{l}</span></label>)}
        </div>}</div></div>
      <div className="actions">{i > 0 && <button className="btn ghost" onClick={back}>← Πίσω</button>}<button className="btn" disabled={!ok} onClick={next}>Επόμενο →</button></div>
    </> : <form onSubmit={submit} className="qz-form">
      <h3>Πού να σου στείλω τα αποτελέσματα;</h3>
      <label>Όνομα<input autoComplete="name" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
      <label>Επωνυμία επιχείρησης <small>(προαιρετικό)</small><input autoComplete="organization" value={f.company} onChange={e => setF({ ...f, company: e.target.value })} /></label>
      <label>Email<input type="email" inputMode="email" autoComplete="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
      {f.email.trim().length > 3 && !emailOk && <p className="small" role="alert">Έλεγξε το email, π.χ. onoma@gmail.com</p>}
      <label>Τηλέφωνο<input type="tel" autoComplete="tel" required value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
      {digits.length > 0 && digits.length < 10 && <p className="small" role="alert">Το τηλέφωνο θέλει 10 ψηφία.</p>}
      <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => setF({ ...f, website: e.target.value })} /></label>
      <label className="check"><input type="checkbox" checked={f.consent} onChange={e => setF({ ...f, consent: e.target.checked })} /><span>Συμφωνώ να χρησιμοποιηθούν οι απαντήσεις και τα στοιχεία μου μόνο για να επικοινωνήσεις μαζί μου. <a href={href('aporrito')}>Απόρρητο</a></span></label>
      <div className="actions"><button type="button" className="btn ghost" onClick={back}>← Πίσω</button><button className="btn" disabled={!contactOk || sent === 'sending'}>{sent === 'sending' ? 'Αποστολή…' : 'Στείλε →'}</button></div>
    </form>}
  </div>
}
