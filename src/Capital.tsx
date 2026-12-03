import { useMemo, useState } from 'react'
import type { Slide } from './Decks'

// Lump-sum capital programme: same model as Christos's JARVIS (charges taken monthly, three scenario returns),
// plus the optional monthly payout as a percentage of the account value that depends on age.
// Shows percentages and amounts, so it needs Christos's and NN Hellas's approval before launch.
const RATES = [2.6, 6.3, 9.9]
const FEE = 24.92
const CHG = [0.02, 0.015]
const PAYOUT: number[] = [
  ...Array(8).fill(0.21), ...Array(7).fill(0.22), ...Array(6).fill(0.23), ...Array(5).fill(0.24), ...Array(4).fill(0.25),
  ...Array(3).fill(0.26), ...Array(3).fill(0.27), ...Array(2).fill(0.28), ...Array(3).fill(0.29), 0.3,
  0.3, 0.31, 0.31, 0.32, 0.33, 0.33, 0.34, 0.35, 0.35, 0.36, 0.37, 0.38, 0.39, 0.4, 0.42, 0.43, 0.44, 0.46, 0.47, 0.49, 0.51, 0.54,
  0.56, 0.59, 0.62, 0.66, 0.7, 0.75, 0.81, 0.88, 0.96, 1.06, 1.19, 1.36, 1.59, 1.92, 2.45, 3.4, 5, 5, 5,
]
const payoutPct = (age: number) => PAYOUT[Math.min(Math.max(age, 18), 100) - 18]

type Row = { value: number; got: number }
function project(amount: number, age: number, years: number, rate: number, payout: boolean) {
  const g = Math.pow(1 + rate / 100, 1 / 12) - 1
  let av = amount, got = 0, first = 0, last = 0
  const rows: Row[] = []
  for (let y = 1; y <= years; y++) {
    const c = y <= 10 ? CHG[0] : CHG[1]
    for (let m = 0; m < 12; m++) {
      av = Math.max(av * (1 + g) - (av * c / 12 + FEE / 12), 0)
      if (payout) {
        const p = av * payoutPct(age + y - 1) / 100
        av -= p; got += p
        if (!first) first = p
        last = p
      }
    }
    rows.push({ value: av, got })
  }
  return { rows, first, last }
}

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
    <p className="small">Ενδεικτικός υπολογισμός με τα τρία σενάρια απόδοσης ({pct(RATES[0])}, {pct(RATES[1])} και {pct(RATES[2])} τον χρόνο), αφού αφαιρεθούν οι χρεώσεις του προγράμματος. {withPayout ? `Η μηνιαία καταβολή είναι ένα ποσοστό της αξίας του λογαριασμού που εξαρτάται από την ηλικία (στα ${age} είναι ${pct(payoutPct(age))} τον μήνα) και μειώνει τον λογαριασμό. ` : ''}Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή.</p>
  </div>
}

export const CAPITAL_EXAMPLE: Slide = { tag: 'Παράδειγμα', title: 'Δες πώς θα μπορούσε να δουλέψει', body: <Calculator /> }
