import { type FormEvent, useMemo, useState } from 'react'
import type { Slide } from './Decks'
import { href } from './routes'
import { RATES, project, calc as calcCap, disclaimer, type Row, type Cap } from '../supabase/functions/site-lead/kefalaia'

// Lump-sum capital programme: same model as Christos's JARVIS (charges taken monthly, three scenario returns),
// plus the optional monthly payout as a percentage of the account value that depends on age.
// Shows percentages and amounts, so it needs Christos's and NN Hellas's approval before launch.
const eur = (n: number) => Math.round(n).toLocaleString('el-GR') + ' €'
const pct = (n: number) => n.toLocaleString('el-GR', { minimumFractionDigits: 1 }) + '%'

function Chart({ runs, amount }: { runs: Row[][]; amount: number }) {
  const W = 600, H = 280, L = 8, B = 26, T = 12
  const n = runs[0].length
  const max = Math.max(...runs[2].map(p => p.value), amount) * 1.05
  const x = (i: number) => L + (W - L * 2) * (n === 1 ? 1 : i / (n - 1))
  const y = (v: number) => T + (H - T - B) * (1 - v / max)
  const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const lo = runs[0].map(p => p.value), hi = runs[2].map(p => p.value)
  const band = line(hi) + hi.map((_, i) => `L${x(n - 1 - i).toFixed(1)},${y(lo[n - 1 - i]).toFixed(1)}`).join('') + 'Z'
  const ticks = [0, Math.floor((n - 1) / 2), n - 1]
  return <svg className="sav-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Γράφημα: η αξία του λογαριασμού με τα χρόνια, στα τρία σενάρια">
    <path d={band} className="sc-band" />
    <path d={line(runs[0].map(() => amount))} className="sc-paid" />
    <path d={line(lo)} className="sc-lo" />
    <path d={line(hi)} className="sc-hi" />
    <path d={line(runs[1].map(p => p.value))} className="sc-mid" />
    <line x1={L} x2={W - L} y1={H - B} y2={H - B} className="sc-axis" />
    {ticks.map(i => <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{i + 1}ο έτος</text>)}
  </svg>
}

function Calculator() {
  const [amount, setAmount] = useState(100000)
  const [age, setAge] = useState(60)
  const [years, setYears] = useState(10)
  const [withPayout, setWithPayout] = useState(true)
  const res = useMemo(() => RATES.map(r => project(amount, age, years, r, withPayout)), [amount, age, years, withPayout])
  const last = (k: number) => res[k].rows[years - 1]
  return <div className="sav-calc">
    <div className="sav-ctl">
      <label className="num-in"><span className="lbl"><span>Το κεφάλαιο που έχεις</span><b>{eur(amount)}</b></span>
        <input type="range" min={20000} max={500000} step={5000} value={amount} onChange={e => setAmount(+e.target.value)} /></label>
      <label className="num-in"><span className="lbl"><span>Η ηλικία σου</span><b>{age}</b></span>
        <input type="range" min={30} max={80} value={age} onChange={e => setAge(+e.target.value)} /></label>
      <label className="num-in"><span className="lbl"><span>Για πόσα χρόνια</span><b>{years}</b></span>
        <input type="range" min={5} max={30} value={years} onChange={e => setYears(+e.target.value)} /></label>
      <div className="sav-esc"><span>Τι θες να δεις;</span>
        <div className="seg3">
          <button type="button" aria-pressed={!withPayout} onClick={() => setWithPayout(false)}>Χωρίς καταβολές</button>
          <button type="button" aria-pressed={withPayout} onClick={() => setWithPayout(true)}>Με μηνιαίες καταβολές</button></div></div>
    </div>
    {withPayout
      ? <div className="pills3">
        <div><small>Μηνιαία καταβολή</small><b>{eur(res[1].first)} → {eur(res[1].last)}</b><span>από την 1η μέρα ως το τέλος, μεσαίο σενάριο</span></div>
        <div className="hot"><small>Σύνολο που παίρνεις</small><b>{eur(last(1).got)}</b><span>σε {years} χρόνια, μεσαίο σενάριο</span></div>
        <div><small>Μένει στον λογαριασμό</small><b>{eur(last(1).value)}</b><span>{eur(last(0).value)} – {eur(last(2).value)} στα τρία σενάρια</span></div>
      </div>
      : <div className="pills3">
        <div><small>Σήμερα</small><b>{eur(amount)}</b><span>το κεφάλαιό σου</span></div>
        <div className="hot"><small>Μεσαίο σενάριο</small><b>{eur(last(1).value)}</b><span>με {pct(RATES[1])} τον χρόνο</span></div>
        <div><small>Εύρος</small><b>{eur(last(0).value)} – {eur(last(2).value)}</b><span>{pct(RATES[0])} έως {pct(RATES[2])}</span></div>
      </div>}
    <Chart runs={res.map(r => r.rows)} amount={amount} />
    <p className="sav-leg"><span><i className="lm" />Μεσαίο σενάριο</span><span><i className="lb" />Από το χαμηλό ως το υψηλό σενάριο</span><span><i className="lp" />Το κεφάλαιο που έβαλες</span></p>
    <p className="small">{disclaimer(age, withPayout)}</p>
  </div>
}


const LEAD_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co/functions/v1/site-lead'

// The ΚΕΦΑΛΑΙΑ questionnaire: three questions, then the visitor's details, then both views (without and with monthly payouts)
export function CapitalQuiz() {
  const [step, setStep] = useState(0)
  const [c, setC] = useState<Cap>({ amount: 100000, age: 60, years: 10 })
  const [f, setF] = useState({ name: '', email: '', phone: '', consent: false, website: '' })
  const [sent, setSent] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [t0] = useState(() => Date.now())
  const res = useMemo(() => calcCap(c), [c])
  const digits = f.phone.replace(/\D/g, '')
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())
  const ok = f.name.trim().length > 1 && emailOk && (digits.length === 0 || digits.length >= 10) && f.consent
  const Q = [
    { q: 'Πόσο είναι το κεφάλαιο που έχεις;', node: <><div className="bigval">{eur(c.amount)}</div><div className="num-in"><input type="range" aria-label="Κεφάλαιο" min={20000} max={500000} step={5000} value={c.amount} onChange={e => setC({ ...c, amount: +e.target.value })} /></div></> },
    { q: 'Πόσων χρονών είσαι;', node: <><div className="bigval">{c.age}<small>χρονών</small></div><div className="num-in"><input type="range" aria-label="Ηλικία" min={30} max={80} value={c.age} onChange={e => setC({ ...c, age: +e.target.value })} /></div></> },
    { q: 'Για πόσα χρόνια θες να το δούμε;', node: <><div className="bigval">{c.years}<small>χρόνια</small></div><div className="num-in"><input type="range" aria-label="Χρόνια" min={5} max={30} value={c.years} onChange={e => setC({ ...c, years: +e.target.value })} /></div></> },
  ]
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!ok || sent === 'sending') return
    setSent('sending')
    try {
      const r = await fetch(LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), consent: f.consent, website: f.website, topic: 'Διαχείριση κεφαλαίων', source: 'kefalaia',
        message: `Κεφάλαια: ${eur(c.amount)}, ${c.age} ετών, ${c.years} χρόνια`, answers: c, elapsed_ms: Date.now() - t0 }) })
      const j = await r.json().catch(() => ({}))
      setSent(r.ok && j.ok ? 'ok' : 'err')
    } catch { setSent('err') }
    setStep(4)
    requestAnimationFrame(() => document.querySelector('.cq')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
  }
  const set = (k: string, v: string | boolean) => setF(o => ({ ...o, [k]: v }))
  const first = f.name.trim().split(' ')[0]
  const Out = ({ withPayout }: { withPayout: boolean }) => {
    const rows = (withPayout ? res.pay : res.none).map(r => r.rows)
    const last = (k: number) => rows[k][c.years - 1]
    return <section className="card sav-calc">
      <span className="tag">{withPayout ? 'Με μηνιαίες καταβολές' : 'Χωρίς καταβολές'}</span>
      {withPayout
        ? <div className="pills3">
          <div><small>Μηνιαία καταβολή</small><b>{eur(res.pay[1].first)} → {eur(res.pay[1].last)}</b><span>από την 1η μέρα ως το τέλος, μεσαίο σενάριο</span></div>
          <div className="hot"><small>Σύνολο που παίρνεις</small><b>{eur(last(1).got)}</b><span>σε {c.years} χρόνια, μεσαίο σενάριο</span></div>
          <div><small>Μένει στον λογαριασμό</small><b>{eur(last(1).value)}</b><span>{eur(last(0).value)} – {eur(last(2).value)} στα τρία σενάρια</span></div>
        </div>
        : <div className="pills3">
          <div><small>Σήμερα</small><b>{eur(c.amount)}</b><span>το κεφάλαιό σου</span></div>
          <div className="hot"><small>Μεσαίο σενάριο</small><b>{eur(last(1).value)}</b><span>με {pct(RATES[1])} τον χρόνο</span></div>
          <div><small>Εύρος</small><b>{eur(last(0).value)} – {eur(last(2).value)}</b><span>{pct(RATES[0])} έως {pct(RATES[2])}</span></div>
        </div>}
      <Chart runs={rows} amount={c.amount} />
      <p className="sav-leg"><span><i className="lm" />Μεσαίο σενάριο</span><span><i className="lb" />Από το χαμηλό ως το υψηλό σενάριο</span><span><i className="lp" />Το κεφάλαιο που έβαλες</span></p>
      <p className="small">{disclaimer(c.age, withPayout)}</p>
    </section>
  }
  if (step === 4) return <div className="quiz cq">
    <span className="tag">Τα αποτελέσματά σου</span>
    <h2 className="quiz-h">{first}, <em>τα κεφάλαιά σου σε δύο εκδοχές</em></h2>
    <p className="lead">Με κεφάλαιο {eur(c.amount)}, στα {c.age} σου, για {c.years} χρόνια. Βλέπεις δύο εκδοχές: τι γίνεται αν το αφήσεις να δουλεύει, και τι αν παίρνεις κάθε μήνα μια καταβολή.</p>
    <div className="cq-two"><Out withPayout={false} /><Out withPayout /></div>
    <div className="card cta"><h2>Ας τα πούμε από κοντά</h2>
      <p>{sent === 'ok' ? (digits ? 'Έλαβα τις απαντήσεις σου και θα σε καλέσω σύντομα. Θα σου έρθει και email με τα αποτελέσματα. Αν δεν το δεις σε λίγα λεπτά, κοίτα και στα ανεπιθύμητα.' : 'Έλαβα τις απαντήσεις σου. Θα σου έρθει και email με τα αποτελέσματα, και θα σου γράψω εγώ. Αν δεν το δεις σε λίγα λεπτά, κοίτα και στα ανεπιθύμητα.') : 'Οι απαντήσεις δεν έφτασαν σε μένα από εδώ. Πάρε με στο 6989118348 και τα λέμε.'}</p>
      <div className="actions"><a className="btn" href="tel:6989118348">Πάρε με τηλέφωνο</a><button className="btn ghost" onClick={() => { setStep(0); setSent('idle') }}>Από την αρχή</button></div></div>
  </div>
  return <div className="quiz cq">
    <span className="tag">Ερωτηματολόγιο · 1 λεπτό</span>
    <h2 className="quiz-h">Οι ερωτήσεις για σένα</h2>
    <p className="lead">Τρεις ερωτήσεις. Στο τέλος βλέπεις τα κεφάλαιά σου σε δύο εκδοχές, χωρίς και με μηνιαίες καταβολές, και σου τα στέλνω και στο email. Χωρίς υποχρέωση.</p>
    <div className="card stepper qz">
      <div className="qz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={4} aria-valuenow={step + 1} aria-label="Πρόοδος"><span style={{ width: `${((step + 1) / 4) * 100}%` }} /></div>
      <div className="qz-part"><b>Κεφάλαια</b><small>{step + 1} από 4</small></div>
      {step < 3 ? <>
        <div className="q2"><div className="q2-t"><h2 id="cq-q">{Q[step].q}</h2></div><div className="q2-a">{Q[step].node}</div></div>
        <div className="actions">{step > 0 && <button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>← Πίσω</button>}<button type="button" className="btn" onClick={() => setStep(step + 1)}>Επόμενο →</button></div>
      </> : <form onSubmit={submit} className="qz-form">
        <h2>Πού να σου στείλω τα αποτελέσματα;</h2>
        <label>Όνομα<input autoComplete="name" required value={f.name} onChange={e => set('name', e.target.value)} /></label>
        <label>Email<input type="email" inputMode="email" autoComplete="email" required value={f.email} onChange={e => set('email', e.target.value)} /></label>
        {f.email.trim().length > 3 && !emailOk && <p className="small" role="alert">Έλεγξε το email, π.χ. onoma@gmail.com</p>}
        <label>Τηλέφωνο <small>(προαιρετικό: αν το αφήσεις, σε καλώ εγώ)</small><input type="tel" autoComplete="tel" value={f.phone} onChange={e => set('phone', e.target.value)} /></label>
        {digits.length > 0 && digits.length < 10 && <p className="small" role="alert">Το τηλέφωνο θέλει 10 ψηφία, ή άφησέ το κενό.</p>}
        <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => set('website', e.target.value)} /></label>
        <label className="check"><input type="checkbox" checked={f.consent} onChange={e => set('consent', e.target.checked)} /><span>Συμφωνώ να χρησιμοποιηθούν οι απαντήσεις και τα στοιχεία μου μόνο για να επικοινωνήσεις μαζί μου. <a href={href('aporrito')}>Απόρρητο</a></span></label>
        <div className="actions"><button type="button" className="btn ghost" onClick={() => setStep(2)}>← Πίσω</button><button className="btn" disabled={!ok || sent === 'sending'}>{sent === 'sending' ? 'Αποστολή…' : 'Δες τα αποτελέσματα →'}</button></div>
      </form>}
    </div>
  </div>
}

export const CAPITAL_EXAMPLE: Slide = { tag: 'Παράδειγμα', title: 'Δες πώς θα μπορούσε να δουλέψει', body: <Calculator /> }
