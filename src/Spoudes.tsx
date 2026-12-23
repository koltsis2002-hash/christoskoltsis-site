import { Share } from './Share'
import { useMemo, useState } from 'react'
import { Gate, sentNote } from './Gate'
import { Banner } from './Banner'
import { type Kid, type Model, MODEL_LABEL, calc, sanitize } from '../supabase/functions/site-lead/spoudes'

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
  // null = the result is still locked: it opens only after the visitor has left contact details
  const [sent, setSent] = useState<boolean | null>(null)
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
    <Banner k="spoudes" />
    <div className="card stepper sp">
      <div className="dots">{Array.from({ length: count + 2 }, (_, j) => <span key={j} className={j < step ? 'on' : j === step ? 'cur' : ''} />)}</div>
      {step === 0 && <>
        <div className="q2">
          <div className="q2-t"><h2>Πόσα παιδιά θα σπουδάσουν;</h2><p className="small">Για κάθε παιδί θα γράψεις χωριστά τα έξοδά του.</p></div>
          <div className="q2-a"><div className="seg3">{[1, 2, 3].map(c => <button key={c} aria-pressed={count === c} onClick={() => setCount(c)}>{c}</button>)}</div></div>
        </div>
        <div className="actions"><button className="btn" onClick={() => setStep(1)}>Επόμενο →</button></div>
      </>}
      {k && <>
        <div className="q2">
        <div className="q2-t"><h2>Στοιχεία {count > 1 ? NAMES[kid] : 'του παιδιού'}</h2>
        <div className="num-in"><span className="lbl">Πόσων χρονών είναι σήμερα;<b>{k.age} ετών</b></span>
          <input type="range" aria-label="Ηλικία παιδιού" min={0} max={17} value={k.age} onChange={e => upd(kid, { age: +e.target.value })} /></div>
        <fieldset><legend>Πού θα σπουδάσει;</legend>
          <div className="seg3">{MODELS.map(m => <button key={m} aria-pressed={k.model === m} onClick={() => upd(kid, { model: m })}>{MODEL_LABEL[m]}</button>)}</div></fieldset>
        <div className="num-in"><span className="lbl">Πόσα χρόνια σπουδών;<b>{k.years}</b></span>
          <input type="range" aria-label="Χρόνια σπουδών" min={1} max={8} value={k.years} onChange={e => upd(kid, { years: +e.target.value })} /></div></div>
        <div className="q2-a"><p className="small">Γράψε ό,τι υπολογίζεις εσύ, σε σημερινά χρήματα. Όσα δεν σε αφορούν, άφησέ τα κενά.</p>
        {FIELDS.filter(([key]) => !(key === 'housing' && k.model === 'home')).map(([key, label]) => num(k.amounts[key] ?? '', v => upd(kid, { amounts: { ...k.amounts, [key]: v } }), `sp${kid}${key}`, label, '€ τον μήνα'))}
        {num(k.tuition, v => upd(kid, { tuition: v }), `sp${kid}t`, 'Δίδακτρα και εγγραφή', '€ τον χρόνο')}</div>
        </div>
        <div className="actions"><button className="btn ghost" onClick={() => setStep(step - 1)}>← Πίσω</button><button className="btn" disabled={!any} onClick={() => setStep(step + 1)}>{step === count ? 'Δες το αποτέλεσμα →' : 'Επόμενο →'}</button></div>
      </>}
      {done && sent === null && <Gate source="spoudes" topic="Σπουδές" answers={{ kids }} message={`Σπουδές ${kids.length} παιδιών: ${eur(res.totalToday)} σήμερα, ${eur(res.totalNominal)} με 2%, ${eur(res.saveTotal)}/μήνα`} onDone={setSent} />}
      {done && sent !== null && <>
        <h2>Το αποτέλεσμά σου</h2>
        <div className="pills3">
          <div><small>Συνολικό κόστος σήμερα</small><b>{eur(res.totalToday)}</b><span>σε σημερινά χρήματα</span></div>
          <div><small>Με πληθωρισμό 2%</small><b>{eur(res.totalNominal)}</b><span>όπως θα έχει πάει</span></div>
          <div className="hot"><small>Βάλε στην άκρη</small><b>{eur(res.saveTotal)}</b><span>/μήνα</span></div>
        </div>
        <div className="res2"><div>
        <p>Αν ξεκινήσεις από σήμερα και βάζεις στην άκρη {eur(res.saveTotal)} τον μήνα μέχρι να γίνει {count > 1 ? 'κάθε παιδί 18' : 'το παιδί 18'}, φτάνεις στο ποσό που χρειάζεσαι.</p>
        <div className="sp-table" role="region" aria-label="Κόστος ανά έτος" tabIndex={0}><table>
          <thead><tr><th>Έτος</th>{count > 1 && kids.map((_, i) => <th key={i}>Παιδί {i + 1}</th>)}<th>Σήμερα</th><th>Με 2%</th></tr></thead>
          <tbody>{res.rows.map(r => <tr key={r.t} className={r.kids > 1 ? 'ov' : ''}><td>{year + r.t}<small> · σε {r.t} {r.t === 1 ? 'χρόνο' : 'χρόνια'}</small></td>
            {count > 1 && r.nominal.map((x, i) => <td key={i}>{x ? eur(x) : '—'}</td>)}<td>{eur(r.totalToday)}</td><td><b>{eur(r.totalNominal)}</b></td></tr>)}</tbody></table></div>
        </div><div>
        {res.overlap.length > 0 && <div className="note"><b>Τι σημαίνει που οι σπουδές πέφτουν μαζί:</b> στα έτη {year + res.overlap[0]}–{year + res.overlap[res.overlap.length - 1]} σπουδάζουν ταυτόχρονα περισσότερα από ένα παιδιά. Η πιο βαριά χρονιά είναι το {year + res.peak.t}, με {eur(res.peak.totalNominal)}. Γι' αυτό αξίζει να ξεκινήσεις νωρίς και να μοιράσεις το βάρος σε πολλά χρόνια.</div>}
        {res.delayTotal !== null && <div className="note"><b>Τι κοστίζει να περιμένεις:</b> αν ξεκινήσεις {res.delayYears} {res.delayYears === 1 ? 'χρόνο' : 'χρόνια'} αργότερα, χρειάζεσαι {eur(res.delayTotal)} τον μήνα αντί για {eur(res.saveTotal)}, δηλαδή {eur(res.delayTotal - res.saveTotal)} παραπάνω κάθε μήνα.</div>}
        <p className="note">{sentNote(sent)}</p>
        </div></div>
        <div className="actions"><button className="btn" onClick={() => document.getElementById('rantevou')?.scrollIntoView({ behavior: 'smooth' })}>Ας το σχεδιάσουμε μαζί</button><button className="btn ghost" onClick={() => { setStep(0); setSent(null) }}>Από την αρχή</button></div>
        <Share text="Δες πόσο θα κοστίσουν οι σπουδές του παιδιού σου, σε 2 λεπτά:" />
      </>}
    </div>
    <p className="small disclaimer">Ενδεικτικός υπολογισμός με τα ποσά που έγραψες εσύ, πληθωρισμό 2% και μεσαίο σενάριο απόδοσης, μετά τις χρεώσεις. Το μηνιαίο ποσό ανεβαίνει 2% κάθε χρόνο, όσο και ο πληθωρισμός. Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή.</p>
  </>
}
