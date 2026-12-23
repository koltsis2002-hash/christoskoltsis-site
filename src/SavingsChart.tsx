import { type FormEvent, useEffect, useId, useState } from 'react'
import { ESCS, FREQS, RATE, SPREADS, TAX, project } from '../supabase/functions/site-lead/apotamieusi'

// The path of the savings over the years, in three versions (low, middle, high) and what the visitor paid in.
// Same formula as the server (apotamieusi.ts), so the page, the email and the Telegram message agree.
// No percentages of return on screen: only "μεσαίο σενάριο" and the words on the buttons.
const eur = (n: number) => Math.round(n).toLocaleString('el-GR') + ' €'
const ord = (y: number) => y + (y >= 20 && y % 10 === 0 ? 'ό' : 'ο')
const DEV = ['Μικρή διακύμανση', 'Μέτρια διακύμανση', 'Μεγάλη διακύμανση']
const FR: [number, string, string][] = [[1, 'Κάθε μήνα', 'τον μήνα'], [3, 'Τρίμηνο', 'κάθε τρίμηνο'], [6, 'Εξάμηνο', 'κάθε εξάμηνο'], [12, 'Χρόνο', 'κάθε χρόνο']]

const niceStep = (max: number) => {
  const p = Math.pow(10, Math.floor(Math.log10(max / 5)))
  return ([1, 2, 2.5, 5, 10].find(f => Math.ceil(max / (f * p)) <= 5) ?? 10) * p
}

const useCompact = () => {
  const q = '(max-width: 640px)'
  const [c, setC] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => setC(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return c
}

export type SavingsInit = { monthly: number; years: number; age: number; freq: number; esc: number }

export function SavingsChart({ init, bizOption, bizStart = false }: { init: SavingsInit; bizOption: boolean; bizStart?: boolean }) {
  const id = useId()
  const [cur, setCur] = useState({ m: init.monthly, y: init.years })
  const [draft, setDraft] = useState({ m: String(init.monthly), y: String(init.years) })
  const [err, setErr] = useState({ m: '', y: '' })
  const [freq, setFreq] = useState(init.freq)
  const [esc, setEsc] = useState(init.esc)
  const [dev, setDev] = useState(1)
  const [biz, setBiz] = useState(bizOption && bizStart)
  const compact = useCompact()

  const apply = (e: FormEvent) => {
    e.preventDefault()
    const m = Number(draft.m), y = Number(draft.y)
    const em = Number.isFinite(m) && draft.m.trim() !== '' && m >= 50 && m <= 10000 ? '' : 'Γράψε από 50 έως 10.000 €.'
    const ey = Number.isInteger(y) && y >= 10 && y <= 60 ? '' : 'Γράψε από 10 έως 60 χρόνια.'
    setErr({ m: em, y: ey })
    if (!em && !ey) setCur({ m: Math.round(m), y })
  }

  const sp = SPREADS[dev], years = cur.y
  const mid = project(cur.m, years, init.age, freq, esc)
  const lo = project(cur.m, years, init.age, freq, esc, RATE - sp)
  const hi = project(cur.m, years, init.age, freq, esc, RATE + sp)
  const M = mid[years].value, L = lo[years].value, H = hi[years].value, P = mid[years].paid
  const tax = P * TAX, net = P - tax
  const fr = FR.find(f => f[0] === freq)![2]

  const W = compact ? 340 : 900, Ht = compact ? 270 : 390, fs = compact ? 13.5 : 18
  const padL = compact ? 76 : 100, padR = compact ? 12 : biz ? 262 : 206, padT = 12, padB = compact ? 34 : 42
  const iw = W - padL - padR, ih = Ht - padT - padB
  const top = Math.max(H, P), step = niceStep(top), ymax = Math.ceil(top / step) * step || step
  const X = (y: number) => padL + iw * y / years, Y = (v: number) => padT + ih * (1 - v / ymax)
  const path = (rows: typeof mid, f: (r: typeof mid[0]) => number) => rows.map((r, i) => (i ? 'L' : 'M') + X(r.y).toFixed(1) + ' ' + Y(f(r)).toFixed(1)).join(' ')
  const band = path(hi, r => r.value) + ' ' + lo.slice().reverse().map(r => 'L' + X(r.y).toFixed(1) + ' ' + Y(r.value).toFixed(1)).join(' ') + ' Z'

  const yt: number[] = []
  for (let v = 0; v <= ymax + 1; v += step) yt.push(v)
  const tk = years <= 30 ? 5 : 10
  const xt: number[] = []
  for (let y = tk; y <= years; y += tk) xt.push(y)

  let ends: { t: string; y: number; cls: string }[] = []
  if (!compact) {
    const items = [{ t: eur(H), v: H, cls: 'sv-e' }, { t: eur(M), v: M, cls: 'sv-e sv-em' }, { t: eur(L), v: L, cls: 'sv-e' }, { t: eur(P) + ' πληρωμές', v: P, cls: 'sv-e sv-ep' },
      ...(biz ? [{ t: eur(net) + ' μετά το όφελος', v: net, cls: 'sv-e sv-ep' }] : [])].sort((a, b) => b.v - a.v)
    const gap = fs + 10
    const ys = items.map(i => Y(i.v) + fs * 0.35)
    for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] < gap) ys[i] = ys[i - 1] + gap
    const over = ys[ys.length - 1] - (Ht - padB)
    if (over > 0) for (let i = 0; i < ys.length; i++) ys[i] -= over
    ends = items.map((it, i) => ({ t: it.t, y: ys[i], cls: it.cls }))
  }

  const desc = `Με ${eur(cur.m)} τον μήνα (πληρωμή ${FR.find(f => f[0] === freq)![1].toLowerCase()}) και αύξηση ${esc}% τον χρόνο, στο ${ord(years)} έτος η αξία είναι από ${eur(L)} έως ${eur(H)}, με μεσαίο σενάριο ${eur(M)}. Οι καταβολές είναι ${eur(P)}.`
  const oneYear = (y: number) => ord(y) + ' έτος'

  return <div className="sv">
    <h3 className="sv-h">Πώς μπορεί να εξελιχθεί η αξία</h3>
    <form className="sv-form" onSubmit={apply} noValidate>
      <div className="sv-f"><label htmlFor={id + 'm'}>Κάθε μήνα (€)</label>
        <input id={id + 'm'} type="number" inputMode="numeric" min={50} max={10000} step={10} value={draft.m} aria-invalid={!!err.m} aria-describedby={id + 'em'} onChange={e => setDraft(d => ({ ...d, m: e.target.value }))} />
        <span className="sv-err" id={id + 'em'} role="alert">{err.m}</span></div>
      <div className="sv-f"><label htmlFor={id + 'y'}>Χρόνια</label>
        <input id={id + 'y'} type="number" inputMode="numeric" min={10} max={60} step={1} value={draft.y} aria-invalid={!!err.y} aria-describedby={id + 'ey'} onChange={e => setDraft(d => ({ ...d, y: e.target.value }))} />
        <span className="sv-err" id={id + 'ey'} role="alert">{err.y}</span></div>
      <div className="sv-f"><span className="sv-lab" id={id + 'e'}>Αύξηση κάθε χρόνο</span>
        <div className="sv-chips" role="group" aria-labelledby={id + 'e'}>{ESCS.map(e => <button type="button" key={e} aria-pressed={e === esc} onClick={() => setEsc(e)}>{e}%</button>)}</div></div>
      <div className="sv-f"><span className="sv-lab" id={id + 'p'}>Πώς πληρώνεις</span>
        <div className="sv-chips" role="group" aria-labelledby={id + 'p'}>{FREQS.map(n => <button type="button" key={n} aria-pressed={n === freq} onClick={() => setFreq(n)}>{FR.find(f => f[0] === n)![1]}</button>)}</div></div>
      {bizOption && <div className="sv-f"><span className="sv-lab" id={id + 'w'}>Για ποιον είναι</span>
        <div className="sv-chips" role="group" aria-labelledby={id + 'w'}>{[[false, 'Για μένα'], [true, 'Για την επιχείρησή μου']].map(([v, l]) => <button type="button" key={String(v)} aria-pressed={v === biz} onClick={() => setBiz(v as boolean)}>{l as string}</button>)}</div></div>}
      <button className="btn sv-go" type="submit">Υπολογισμός</button>
    </form>

    <div className="sv-k3" aria-live="polite">
      {biz ? <>
        <div><b>{eur(P)}</b><small>καταβολές σε {years} χρόνια</small><small>{eur(cur.m * freq)} {fr}, αύξηση {esc}% τον χρόνο</small></div>
        <div><b>{eur(tax)}</b><small>φόρος που μπορεί να γλιτώνεις</small><small>πραγματικό κόστος {eur(net)}</small></div>
        <div className="hot"><b>{eur(M)}</b><small>συνολική αξία στο {oneYear(years)}</small><small>ενδεικτική, μεσαίο σενάριο</small></div>
      </> : <>
        <div><b>{eur(cur.m * freq)}</b><small>{fr}, αύξηση {esc}% τον χρόνο</small></div>
        <div><b>{eur(P)}</b><small>καταβολές σε {years} χρόνια</small></div>
        <div className="hot"><b>{eur(M)}</b><small>ενδεικτική αξία, μεσαίο σενάριο</small></div>
      </>}
    </div>

    <div className="sv-bar">
      <div className="sv-chips" role="group" aria-label="Πόσο μπορεί να κινηθεί η απόδοση">{DEV.map((k, i) => <button type="button" key={k} aria-pressed={i === dev} onClick={() => setDev(i)}>{k}</button>)}</div>
      <div className="sv-legend" aria-hidden="true"><span><i className="l-mid" />Μεσαίο σενάριο</span><span><i className="l-band" />Εύρος</span><span><i className="l-paid" />Καταβολές</span>{biz && <span><i className="l-net" />Μετά το όφελος</span>}</div>
    </div>

    <svg className="sv-svg" viewBox={`0 0 ${W} ${Ht}`} role="img" aria-labelledby={id + 't ' + id + 'd'} style={{ fontSize: fs }}>
      <title id={id + 't'}>Πορεία της αξίας σε {years} χρόνια</title>
      <desc id={id + 'd'}>{desc}</desc>
      {yt.map(v => <g key={v}><line x1={padL} x2={padL + iw} y1={Y(v)} y2={Y(v)} className="sv-grid" /><text x={padL - 8} y={Y(v) + fs * 0.35} textAnchor="end">{Math.round(v).toLocaleString('el-GR')} €</text></g>)}
      {xt.map(y => <text key={y} x={X(y)} y={Ht - padB + fs + 6} textAnchor="middle">{ord(y)}</text>)}
      <text x={padL} y={Ht - padB + fs + 6} textAnchor="middle">έτος</text>
      <path d={band} className="sv-band" />
      <path d={path(hi, r => r.value)} className="sv-edge" />
      <path d={path(lo, r => r.value)} className="sv-edge" />
      <path d={path(mid, r => r.paid)} className="sv-paid" />
      {biz && <path d={path(mid, r => r.paid * (1 - TAX))} className="sv-net" />}
      <path d={path(mid, r => r.value)} className="sv-mid" />
      {ends.map(e => <text key={e.t} x={padL + iw + 12} y={e.y} className={e.cls}>{e.t}</text>)}
    </svg>
    {compact && <ul className="sv-ends"><li><span>Υψηλό</span><b>{eur(H)}</b></li><li className="m"><span>Μεσαίο σενάριο</span><b>{eur(M)}</b></li><li><span>Χαμηλό</span><b>{eur(L)}</b></li><li><span>Πληρωμές</span><b>{eur(P)}</b></li>{biz && <li><span>Μετά το όφελος</span><b>{eur(net)}</b></li>}</ul>}

    <p className="sv-sum">Στο {ord(years)} έτος: από {eur(L)} έως {eur(H)}, με το μεσαίο σενάριο {eur(M)}. Καταβολές {eur(P)}{biz && <>, ή {eur(net)} μετά το φορολογικό όφελος</>}.</p>

    {biz && <div className="sv-biz">
      <h4>Τι σου μένει συνολικά, με το μεσαίο σενάριο</h4>
      <table><tbody>
        <tr><td>Πλήρωσες συνολικά</td><td>{eur(P)}</td></tr>
        <tr><td>Φόρος που μπορεί να γλιτώνεις</td><td>− {eur(tax)}</td></tr>
        <tr><td>Πραγματικό κόστος για την επιχείρηση</td><td>{eur(net)}</td></tr>
        <tr><td>Αξία στο {oneYear(years)}</td><td>{eur(M)}</td></tr>
        <tr className="tot"><td>Συνολικό όφελος<br /><small>αξία μείον πραγματικό κόστος</small></td><td>{eur(M - net)}</td></tr>
        <tr className="sub"><td>από την αύξηση της αξίας</td><td>{eur(M - P)}</td></tr>
        <tr className="sub"><td>από τον φόρο που γλιτώνεις</td><td>{eur(tax)}</td></tr>
      </tbody></table>
      <p>Με χαμηλότερη ή υψηλότερη απόδοση το συνολικό όφελος είναι από {eur(L - net)} έως {eur(H - net)}. Το φορολογικό όφελος εξαρτάται από την επιχείρησή σου και το συμβόλαιο· το συζητάμε μαζί με τον λογιστή σου.</p>
    </div>}
    <p className="sv-fine">Ενδεικτικός υπολογισμός με τα ποσά που έδωσες εσύ, μετά τις χρεώσεις. Η γραμμή είναι το μεσαίο σενάριο· η σκιά δείχνει πού μπορεί να βρεθεί η αξία με χαμηλότερη ή υψηλότερη απόδοση. Οι αποδόσεις δεν είναι εγγυημένες. Αν σταματήσεις τα πρώτα χρόνια, μπορεί να πάρεις λιγότερα από όσα έβαλες. Δεν είναι επενδυτική συμβουλή.</p>
  </div>
}
