import { type FormEvent, useMemo, useState } from 'react'
import { href } from './routes'
import { type Kid, type Model, MODEL_LABEL, calc, sanitize } from '../supabase/functions/site-lead/spoudes'

const LEAD_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co/functions/v1/site-lead'
const eur = (n: number) => (isFinite(n) ? Math.round(n) : 0).toLocaleString('el-GR') + ' €'
const MODELS: Model[] = ['home', 'city', 'abroad']
const FIELDS: [keyof Kid, string, boolean][] = [['housing', 'Στέγαση', true], ['food', 'Φαγητό', false], ['transport', 'Μετακίνηση', false], ['books', 'Βιβλία και υλικά', false], ['other', 'Άλλα έξοδα', false]]
const NAMES = ['πρώτου παιδιού', 'δεύτερου παιδιού', 'τρίτου παιδιού']

type Draft = { age: number; model: Model; years: number; amounts: Record<string, string>; tuition: string }
const blank = (): Draft => ({ age: 12, model: 'city', years: 4, amounts: {}, tuition: '' })
const n = (s: string | undefined) => Number(s) || 0

export function Spoudes() {
  const [step, setStep] = useState(0)
  const [count, setCount] = useState(1)
  const [d, setD] = useState<Draft[]>([blank(), blank(), blank()])
  const upd = (i: number, p: Partial<Draft>) => setD(o => o.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const kids = useMemo(() => sanitize({ kids: d.slice(0, count).map(k => ({
    age: k.age, model: k.model, years: k.years, months: 12, tuition: n(k.tuition),
    housing: k.model === 'home' ? 0 : n(k.amounts.housing), food: n(k.amounts.food), transport: n(k.amounts.transport), books: n(k.amounts.books), other: n(k.amounts.other) })) })!, [d, count])
  const res = useMemo(() => calc(kids), [kids])
  const done = step > count
  const year = new Date().getFullYear()
  const kid = step >= 1 && step <= count ? step - 1 : -1
  const k = kid >= 0 ? d[kid] : null
  const any = k ? Object.values(k.amounts).some(v => n(v) > 0) || n(k.tuition) > 0 : false

  const num = (v: string, set: (s: string) => void, id: string, label: string, unit: string) =>
    <label className="money-in sp-row" htmlFor={id}><span className="sp-lbl">{label}</span>
      <input id={id} inputMode="numeric" placeholder="0" value={v} onChange={e => set(e.target.value.replace(/\D/g, '').slice(0, 5))} /><span>{unit}</span></label>

  return <>
    <span className="tag">Εργαλείο · Σπουδές παιδιών</span>
    <h1>Πόσο θα κοστίσουν <em>οι σπουδές</em>;</h1>
    <p className="lead">Γράψε τα έξοδα που υπολογίζεις εσύ και δες το κόστος σε σημερινά χρήματα και με πληθωρισμό, μαζί με το ποσό που χρειάζεται να βάζεις στην άκρη κάθε μήνα.</p>
    <div className="card stepper sp">
      <div className="dots">{Array.from({ length: count + 2 }, (_, j) => <span key={j} className={j < step ? 'on' : j === step ? 'cur' : ''} />)}</div>
      {step === 0 && <>
        <h2>Πόσα παιδιά θα σπουδάσουν;</h2>
        <div className="seg3">{[1, 2, 3].map(c => <button key={c} aria-pressed={count === c} onClick={() => setCount(c)}>{c}</button>)}</div>
        <div className="actions"><button className="btn" onClick={() => setStep(1)}>Επόμενο →</button></div>
      </>}
      {k && <>
        <h2>Στοιχεία {count > 1 ? NAMES[kid] : 'του παιδιού'}</h2>
        <div className="num-in"><span className="lbl">Πόσων χρονών είναι σήμερα;<b>{k.age} ετών</b></span>
          <input type="range" aria-label="Ηλικία παιδιού" min={0} max={17} value={k.age} onChange={e => upd(kid, { age: +e.target.value })} /></div>
        <fieldset><legend>Πού θα σπουδάσει;</legend>
          <div className="seg3">{MODELS.map(m => <button key={m} aria-pressed={k.model === m} onClick={() => upd(kid, { model: m })}>{MODEL_LABEL[m]}</button>)}</div></fieldset>
        <div className="num-in"><span className="lbl">Πόσα χρόνια σπουδών;<b>{k.years}</b></span>
          <input type="range" aria-label="Χρόνια σπουδών" min={1} max={8} value={k.years} onChange={e => upd(kid, { years: +e.target.value })} /></div>
        <p className="small">Γράψε ό,τι υπολογίζεις εσύ, σε σημερινά χρήματα. Όσα δεν σε αφορούν, άφησέ τα κενά.</p>
        {FIELDS.filter(([key]) => !(key === 'housing' && k.model === 'home')).map(([key, label]) => num(k.amounts[key] ?? '', v => upd(kid, { amounts: { ...k.amounts, [key]: v } }), `sp${kid}${key}`, label, '€ τον μήνα'))}
        {num(k.tuition, v => upd(kid, { tuition: v }), `sp${kid}t`, 'Δίδακτρα και εγγραφή', '€ τον χρόνο')}
        <div className="actions"><button className="btn ghost" onClick={() => setStep(step - 1)}>← Πίσω</button><button className="btn" disabled={!any} onClick={() => setStep(step + 1)}>{step === count ? 'Δες το αποτέλεσμα →' : 'Επόμενο →'}</button></div>
      </>}
      {done && <>
        <h2>Το αποτέλεσμά σου</h2>
        <div className="pills3">
          <div><small>Συνολικό κόστος σήμερα</small><b>{eur(res.totalToday)}</b><span>σε σημερινά χρήματα</span></div>
          <div><small>Με πληθωρισμό 2%</small><b>{eur(res.totalNominal)}</b><span>όπως θα έχει πάει</span></div>
          <div className="hot"><small>Βάλε στην άκρη</small><b>{eur(res.saveTotal)}</b><span>/μήνα</span></div>
        </div>
        <p>Αν ξεκινήσεις από σήμερα και βάζεις στην άκρη {eur(res.saveTotal)} τον μήνα μέχρι να γίνει {count > 1 ? 'κάθε παιδί 18' : 'το παιδί 18'}, φτάνεις στο ποσό που χρειάζεσαι.</p>
        <div className="sp-table" role="region" aria-label="Κόστος ανά έτος" tabIndex={0}><table>
          <thead><tr><th>Έτος</th>{count > 1 && kids.map((_, i) => <th key={i}>Παιδί {i + 1}</th>)}<th>Σήμερα</th><th>Με 2%</th></tr></thead>
          <tbody>{res.rows.map(r => <tr key={r.t} className={r.kids > 1 ? 'ov' : ''}><td>{year + r.t}<small> · σε {r.t} {r.t === 1 ? 'χρόνο' : 'χρόνια'}</small></td>
            {count > 1 && r.nominal.map((x, i) => <td key={i}>{x ? eur(x) : '—'}</td>)}<td>{eur(r.totalToday)}</td><td><b>{eur(r.totalNominal)}</b></td></tr>)}</tbody></table></div>
        {res.overlap.length > 0 && <div className="note"><b>Τι σημαίνει που οι σπουδές πέφτουν μαζί:</b> στα έτη {year + res.overlap[0]}–{year + res.overlap[res.overlap.length - 1]} σπουδάζουν ταυτόχρονα περισσότερα από ένα παιδιά. Η πιο βαριά χρονιά είναι το {year + res.peak.t}, με {eur(res.peak.totalNominal)}. Γι' αυτό αξίζει να ξεκινήσεις νωρίς και να μοιράσεις το βάρος σε πολλά χρόνια.</div>}
        {res.delayTotal !== null && <div className="note"><b>Τι κοστίζει να περιμένεις:</b> αν ξεκινήσεις {res.delayYears} {res.delayYears === 1 ? 'χρόνο' : 'χρόνια'} αργότερα, χρειάζεσαι {eur(res.delayTotal)} τον μήνα αντί για {eur(res.saveTotal)}, δηλαδή {eur(res.delayTotal - res.saveTotal)} παραπάνω κάθε μήνα.</div>}
        <SendResult kids={kids} res={res} />
        <div className="actions"><button className="btn" onClick={() => document.getElementById('rantevou')?.scrollIntoView({ behavior: 'smooth' })}>Ας το σχεδιάσουμε μαζί</button><button className="btn ghost" onClick={() => setStep(0)}>Από την αρχή</button></div>
      </>}
    </div>
    <p className="small disclaimer">Ενδεικτικός υπολογισμός με τα ποσά που έγραψες εσύ, πληθωρισμό 2% και μεσαίο σενάριο απόδοσης, μετά τις χρεώσεις. Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή.</p>
  </>
}

function SendResult({ kids, res }: { kids: Kid[]; res: ReturnType<typeof calc> }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', consent: false, website: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [t0] = useState(() => Date.now())
  const digits = f.phone.replace(/\D/g, '')
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())
  const valid = f.name.trim().length > 1 && emailOk && (digits.length === 0 || digits.length >= 10) && f.consent
  const set = (k: string, v: string | boolean) => setF(o => ({ ...o, [k]: v }))
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (!valid || state === 'sending') return
    setState('sending')
    const message = `Σπουδές ${kids.length} παιδιών: ${eur(res.totalToday)} σήμερα, ${eur(res.totalNominal)} με 2%, ${eur(res.saveTotal)}/μήνα`
    try {
      const r = await fetch(LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), consent: f.consent, website: f.website, topic: 'Σπουδές', source: 'spoudes', message, answers: { kids }, elapsed_ms: Date.now() - t0 }) })
      const j = await r.json().catch(() => ({}))
      setState(r.ok && j.ok ? 'ok' : 'err')
    } catch { setState('err') }
  }
  if (state === 'ok') return <div className="note"><b>Το έστειλα στο email σου!</b> Θα σε ενημερώσω σύντομα κι εγώ.</div>
  return <form className="sp-send" onSubmit={send}>
    <h3>Θες να σου το στείλω στο email;</h3>
    <label>Όνομα<input autoComplete="name" required value={f.name} onChange={e => set('name', e.target.value)} /></label>
    <label>Email<input type="email" autoComplete="email" inputMode="email" required value={f.email} onChange={e => set('email', e.target.value)} /></label>
    <label>Τηλέφωνο (προαιρετικά)<input type="tel" autoComplete="tel" value={f.phone} onChange={e => set('phone', e.target.value)} /></label>
    <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => set('website', e.target.value)} /></label>
    <label className="check"><input type="checkbox" checked={f.consent} onChange={e => set('consent', e.target.checked)} /><span>Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου μόνο για να επικοινωνήσεις μαζί μου. <a href={href('aporrito')}>Απόρρητο</a></span></label>
    <button className="btn" disabled={!valid || state === 'sending'}>{state === 'sending' ? 'Αποστολή…' : 'Στείλε μου το αποτέλεσμα'}</button>
    {state === 'err' && <p className="small" role="alert">Κάτι δεν πήγε καλά. Δοκίμασε ξανά ή κάλεσέ με στο 6989118348.</p>}
  </form>
}
