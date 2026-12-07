import { type FormEvent, useRef, useState } from 'react'
import { href } from './routes'

// A short questionnaire for business owners on /epixeiriseis/. No prices: the answers go to Christos as a summary
// (Telegram / JARVIS) and he calls back. Plain lead (phone required), so the lead function needs no change.
const LEAD_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co/functions/v1/site-lead'

type Opt = [string, string]
type Q = { id: string; q: string; hint?: string; many?: boolean; opts: Opt[]; show?: (a: Record<string, string | string[]>) => boolean }

const QS: Q[] = [
  { id: 'eidos', q: 'Τι είδους επιχείρηση έχεις;', opts: [['katastima', 'Κατάστημα ή εστίαση'], ['grafeio', 'Γραφείο ή υπηρεσίες'], ['paragogi', 'Παραγωγή, κατασκευές ή αγροτική'], ['eleftheros', 'Ελεύθερος επαγγελματίας'], ['allo', 'Κάτι άλλο']] },
  { id: 'atoma', q: 'Πόσα άτομα δουλεύουν μαζί σου;', opts: [['1', 'Μόνο εγώ'], ['2-5', '2 έως 5'], ['6-20', '6 έως 20'], ['20+', 'Πάνω από 20']] },
  { id: 'synetairoi', q: 'Έχεις συνεταίρους;', opts: [['oxi', 'Όχι'], ['enas', 'Ναι, έναν'], ['polloi', 'Ναι, περισσότερους']] },
  { id: 'daneio', q: 'Έχει η επιχείρηση δάνειο;', opts: [['oxi', 'Όχι'], ['egg', 'Ναι, με εγγυητή εμένα ή την οικογένειά μου'], ['nai', 'Ναι, χωρίς προσωπική εγγύηση']] },
  { id: 'apousia', q: 'Αν έλειπες εσύ για μερικούς μήνες, τι θα γινόταν με τη δουλειά;', opts: [['synexizei', 'Θα συνέχιζε κανονικά'], ['dyskolevei', 'Θα δυσκολευόταν'], ['stamata', 'Θα σταματούσε']] },
  { id: 'prosopiko', q: 'Έχουν οι άνθρωποί σου σήμερα κάποια κάλυψη από την επιχείρηση;', show: a => a.atoma !== '1', opts: [['oxi', 'Όχι'], ['ygeia', 'Ναι, υγείας'], ['syntaxi', 'Ναι, σύνταξης'], ['ola', 'Και τα δύο']] },
  { id: 'endiaferon', q: 'Τι σε ενδιαφέρει περισσότερο;', hint: 'Διάλεξε όσα ισχύουν.', many: true, opts: [['ego', 'Προστασία για μένα και την οικογένειά μου'], ['omada', 'Παροχές για τους ανθρώπους μου'], ['synexeia', 'Να συνεχίσει η επιχείρηση αν λείψει κάποιος'], ['daneia', 'Να μη βαρύνουν τα δάνεια το σπίτι'], ['xoros', 'Χώρος, εξοπλισμός και δεδομένα']] },
]
const label = (id: string, v: string) => QS.find(q => q.id === id)?.opts.find(([k]) => k === v)?.[1] ?? v

export function BizQuiz() {
  const [a, setA] = useState<Record<string, string | string[]>>({})
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'q' | 'contact' | 'done'>('q')
  const [f, setF] = useState({ name: '', company: '', phone: '', consent: false, website: '' })
  const [sent, setSent] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [t0] = useState(() => Date.now())
  const timer = useRef<number>(undefined)
  const box = useRef<HTMLDivElement>(null)

  const list = QS.filter(q => !q.show || q.show(a))
  const q = list[Math.min(i, list.length - 1)]
  const val = a[q.id]
  const ok = q.many ? Array.isArray(val) && val.length > 0 : !!val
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
  const contactOk = f.name.trim().length > 1 && digits.length >= 10 && f.consent
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!contactOk || sent === 'sending') return
    const lines = list.map(x => {
      const v = a[x.id]
      return `${x.q} ${Array.isArray(v) ? v.map(k => label(x.id, k)).join(', ') : label(x.id, String(v ?? ''))}`
    })
    const message = [f.company.trim() && `Επωνυμία: ${f.company.trim()}`, ...lines].filter(Boolean).join('\n')
    setSent('sending')
    try {
      const r = await fetch(LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: f.name.trim(), phone: f.phone.trim(), consent: f.consent, website: f.website,
        topic: 'Επιχείρηση (ερωτηματολόγιο)', source: 'epixeirisi', message, elapsed_ms: Date.now() - t0 }) })
      const j = await r.json().catch(() => ({}))
      setSent(r.ok && j.ok ? 'ok' : 'err')
    } catch { setSent('err') }
    setPhase('done'); scroll()
  }

  if (phase === 'done') {
    const want = Array.isArray(a.endiaferon) ? a.endiaferon : []
    const look = [
      (a.apousia !== 'synexizei' || want.includes('synexeia')) && 'Τι γίνεται με την επιχείρηση αν λείψεις εσύ ή ένας βασικός άνθρωπος.',
      a.synetairoi !== 'oxi' && 'Ένα σχέδιο για τους συνεταίρους, ώστε να ξέρει ο καθένας τι γίνεται.',
      a.daneio === 'egg' && 'Πώς τα επιχειρηματικά δάνεια δεν θα βαρύνουν το σπίτι σου.',
      (want.includes('omada') || (a.atoma !== '1' && a.prosopiko !== 'ola')) && 'Παροχές για τους ανθρώπους σου, που τους κρατούν κοντά σου.',
      want.includes('ego') && 'Προστασία για σένα και την οικογένειά σου.',
    ].filter(Boolean) as string[]
    return <div ref={box} className="card stepper qz" id="erotiseis">
      <span className="tag">Ευχαριστώ{f.name.trim() ? ', ' + f.name.trim().split(' ')[0] : ''}</span>
      <h2>{sent === 'ok' ? 'Έλαβα τις απαντήσεις σου' : 'Οι απαντήσεις δεν έφτασαν'}</h2>
      {sent === 'ok' ? <>
        <p>Θα σε καλέσω σύντομα για να τα δούμε μαζί, χωρίς καμία δέσμευση. Από τις απαντήσεις σου, αξίζει να δούμε:</p>
        <ul className="sav-know">{(look.length ? look : ['Μια γενική εικόνα της προστασίας της επιχείρησής σου.']).map(t => <li key={t}>{t}</li>)}</ul>
      </> : <p>Πάρε με απευθείας στο 6989118348 και τα λέμε.</p>}
      <div className="actions"><a className="btn" href="tel:6989118348">Πάρε με τηλέφωνο</a><a className="btn ghost" href={href('epikoinonia')}>Επικοινωνία</a></div>
    </div>
  }

  return <div ref={box} className="card stepper qz" id="erotiseis">
    <div className="qz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={at + 1} aria-label="Πρόοδος"><span style={{ width: `${((at + 1) / total) * 100}%` }} /></div>
    <div className="qz-part"><b>Η επιχείρησή σου</b><small>{at + 1} από {total}</small></div>
    {phase === 'q' ? <>
      <div className="q2"><div className="q2-t"><h3 id="bq-q">{q.q}</h3>{q.hint && <p className="qz-hint">{q.hint}</p>}</div>
        <div className="q2-a"><div className="qz-opts" role={q.many ? 'group' : 'radiogroup'} aria-labelledby="bq-q">
          {q.opts.map(([v, l]) => q.many
            ? <label className="pick" key={v}><input type="checkbox" checked={Array.isArray(val) && val.includes(v)} onChange={() => toggle(v)} /><span>{l}</span></label>
            : <label className="pick" key={v}><input type="radio" name={'bq-' + q.id} checked={val === v} onChange={() => pick(v)} /><span>{l}</span></label>)}
        </div></div></div>
      <div className="actions">{i > 0 && <button className="btn ghost" onClick={back}>← Πίσω</button>}<button className="btn" disabled={!ok} onClick={next}>Επόμενο →</button></div>
    </> : <form onSubmit={submit} className="qz-form">
      <h3>Πού να σε καλέσω;</h3>
      <label>Όνομα<input autoComplete="name" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
      <label>Επωνυμία επιχείρησης <small>(προαιρετικό)</small><input autoComplete="organization" value={f.company} onChange={e => setF({ ...f, company: e.target.value })} /></label>
      <label>Τηλέφωνο<input type="tel" autoComplete="tel" required value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
      {digits.length > 0 && digits.length < 10 && <p className="small" role="alert">Το τηλέφωνο θέλει 10 ψηφία.</p>}
      <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => setF({ ...f, website: e.target.value })} /></label>
      <label className="check"><input type="checkbox" checked={f.consent} onChange={e => setF({ ...f, consent: e.target.checked })} /><span>Συμφωνώ να χρησιμοποιηθούν οι απαντήσεις και τα στοιχεία μου μόνο για να επικοινωνήσεις μαζί μου. <a href={href('aporrito')}>Απόρρητο</a></span></label>
      <div className="actions"><button type="button" className="btn ghost" onClick={back}>← Πίσω</button><button className="btn" disabled={!contactOk || sent === 'sending'}>{sent === 'sending' ? 'Αποστολή…' : 'Στείλε →'}</button></div>
    </form>}
  </div>
}
