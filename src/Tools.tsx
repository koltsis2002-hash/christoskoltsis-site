import { Share } from './Share'
import { useMemo, useState } from 'react'
import { href } from './routes'
import { TopicCard, type DeckKey } from './Decks'
import { SendResult } from './SendResult'
import { Banner } from './Banner'
import { calc as calcPension } from '../supabase/functions/site-lead/syntaxi'
import { calc as calcCover } from '../supabase/functions/site-lead/kalypsi'

const eur = (n: number) => (isFinite(n) ? Math.round(n) : 0).toLocaleString('el-GR') + ' €'

/* ---------- Σύνταξη, σε 3 βήματα ---------- */
// The visitor gives both pension figures; the site never assumes what the state will pay.
// The calculation is shared with the lead function (supabase/functions/site-lead/syntaxi.ts), so the email shows the same numbers.
export function Pension() {
  const [step, setStep] = useState(0)
  const [age, setAge] = useState(35), [state, setState] = useState(''), [want, setWant] = useState('')
  const st = Number(state) || 0, wa = Number(want) || 0
  const res = useMemo(() => calcPension({ age, state: st, want: wa }), [age, st, wa])
  const money = (v: string, set: (s: string) => void, id: string) => <label className="money-in" htmlFor={id}>
    <input id={id} inputMode="numeric" placeholder="Γράψε ποσό" value={v} onChange={e => set(e.target.value.replace(/\D/g, '').slice(0, 5))} /><span>€ τον μήνα</span></label>
  const steps = [
    { q: 'Πόσο χρονών είσαι;', ok: true, node: <><div className="bigval">{age}<small>ετών</small></div><div className="num-in"><input type="range" aria-label="Ηλικία" min={20} max={62} value={age} onChange={e => setAge(+e.target.value)} /></div></> },
    { q: 'Πόση σύνταξη υπολογίζεις να παίρνεις από το κράτος;', hint: 'Γράψε το ποσό που περιμένεις εσύ. Αν δεν ξέρεις, βάλε μια δική σου εκτίμηση ή 0.', ok: state !== '', node: money(state, setState, 'pen-state') },
    { q: 'Πόση σύνταξη θα ήθελες να παίρνεις;', hint: 'Το ποσό με το οποίο θα ζούσες άνετα, σε σημερινά χρήματα.', ok: want !== '', node: money(want, setWant, 'pen-want') },
  ]
  const done = step >= steps.length
  return <>
    <span className="tag">Εργαλείο · Σύνταξη</span>
    <h1>Τρεις ερωτήσεις για <em>το αύριο</em></h1>
    <p className="lead">Απάντησε σε τρία πράγματα και δες πόσο πρέπει να βάζεις στην άκρη κάθε μήνα, για να ζεις στη σύνταξη όπως θέλεις.</p>
    <Banner k="syntaxi" />
    <div className="card stepper">
      <div className="dots">{steps.map((_, j) => <span key={j} className={j < step ? 'on' : j === step ? 'cur' : ''} />)}<span className={done ? 'cur' : ''} /></div>
      {!done ? <>
        <div className="q2">
          <div className="q2-t"><h2>{steps[step].q}</h2>{steps[step].hint && <p className="small">{steps[step].hint}</p>}</div>
          <div className="q2-a">{steps[step].node}</div>
        </div>
        <div className="actions">{step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>← Πίσω</button>}<button className="btn" disabled={!steps[step].ok} onClick={() => setStep(step + 1)}>Επόμενο →</button></div>
      </> : <>
        <h2>Το αποτέλεσμά σου</h2>
        <div className="pills3">
          <div><small>Θέλεις</small><b>{eur(wa)}</b><span>/μήνα</span></div>
          <div><small>Από το κράτος (όπως το υπολογίζεις)</small><b>{eur(st)}</b><span>/μήνα</span></div>
          <div className="hot"><small>Βάλε στην άκρη</small><b>{eur(res.monthly)}</b><span>/μήνα</span></div>
        </div>
        <div className="res2"><div>
        {res.gap > 0 ? <>
          <p>Τόσο χρειάζεται κάθε μήνα από σήμερα μέχρι τα 67 σου, για να καλύψεις τα <b>{eur(res.gap)}</b> τον μήνα που λείπουν.</p>
          <p>Για να καλύψεις τα {eur(res.gap)} τον μήνα ως τα 85, χρειάζεσαι κεφάλαιο <b>{eur(res.capital)}</b> σε σημερινά χρήματα (περίπου {eur(res.capitalNominal)} με πληθωρισμό 2%).</p>
          {res.delayMonthly !== null && <div className="note"><b>Τι κοστίζει να περιμένεις:</b> αν ξεκινήσεις {res.delayYears} {res.delayYears === 1 ? 'χρόνο' : 'χρόνια'} αργότερα, χρειάζεσαι {eur(res.delayMonthly)} τον μήνα αντί για {eur(res.monthly)}, δηλαδή {eur(res.delayMonthly - res.monthly)} παραπάνω κάθε μήνα.</div>}
        </> : <p>Με όσα υπολογίζεις, η σύνταξη που θέλεις καλύπτεται. Αξίζει πάντως να το ξαναδούμε μαζί κάθε λίγα χρόνια.</p>}
        </div><div>
        <SendResult source="syntaxi" topic="Σύνταξη" answers={{ age, state: st, want: wa }}
          message={`Σύνταξη: ${age} ετών, θέλει ${eur(wa)}, από το κράτος ${eur(st)}, ${res.gap > 0 ? `λείπουν ${eur(res.gap)}/μήνα, βάλε στην άκρη ${eur(res.monthly)}/μήνα` : 'καλύπτεται'}`} />
        </div></div>
        <div className="actions"><button className="btn" onClick={() => document.getElementById('rantevou')?.scrollIntoView({ behavior: 'smooth' })}>Ας το σχεδιάσουμε μαζί</button><button className="btn ghost" onClick={() => setStep(0)}>Από την αρχή</button></div>
        <Share text="Δες πόσα να βάζεις κάθε μήνα για τη σύνταξη που θέλεις, σε 3 ερωτήσεις:" />
      </>}
    </div>
    <p className="small disclaimer">Ενδεικτικός υπολογισμός με απλές παραδοχές: μεσαίο σενάριο απόδοσης μετά τις χρεώσεις, πληθωρισμός 2%, κεφάλαιο που φτάνει ως τα 85. Τα ποσά σύνταξης τα δίνεις εσύ. Ποσά σε σημερινά χρήματα. Δεν είναι επενδυτική συμβουλή και δεν εγγυάται αποδόσεις.</p>
  </>
}

/* ---------- Πόση ασφάλεια ζωής χρειάζομαι, σε 6 βήματα ---------- */
// Every figure is the visitor's own; the result is capital in today's money, never a price or a program.
export function LifeCover() {
  const [step, setStep] = useState(0)
  const [income, setIncome] = useState(''), [years, setYears] = useState(15), [share, setShare] = useState(75)
  const [debts, setDebts] = useState(''), [kids, setKids] = useState(''), [have, setHave] = useState('')
  const v = { income: Number(income) || 0, years, share, debts: Number(debts) || 0, kids: Number(kids) || 0, have: Number(have) || 0 }
  const res = useMemo(() => calcCover(v), [income, years, share, debts, kids, have])
  const money = (val: string, set: (s: string) => void, id: string, unit = '€') => <label className="money-in" htmlFor={id}>
    <input id={id} inputMode="numeric" placeholder="Γράψε ποσό" value={val} onChange={e => set(e.target.value.replace(/\D/g, '').slice(0, 7))} /><span>{unit}</span></label>
  const steps = [
    { q: 'Πόσα φέρνεις στο σπίτι κάθε μήνα;', hint: 'Το καθαρό σου εισόδημα, αυτό που μπαίνει στον λογαριασμό.', ok: income !== '' && v.income > 0, node: money(income, setIncome, 'kal-inc', '€ τον μήνα') },
    { q: 'Για πόσα χρόνια θέλεις να είναι καλυμμένοι οι δικοί σου;', hint: 'Για παράδειγμα, μέχρι να τελειώσει το μικρότερο παιδί τις σπουδές του.', ok: true, node: <><div className="bigval">{years}<small>{years === 1 ? 'χρόνο' : 'χρόνια'}</small></div><div className="num-in"><input type="range" aria-label="Χρόνια" min={1} max={30} value={years} onChange={e => setYears(+e.target.value)} /></div></> },
    { q: 'Πόσο από το εισόδημά σου θα χρειάζονταν;', hint: 'Αν λείψεις εσύ, κάποια έξοδα του σπιτιού μειώνονται. Διάλεξε όσο σου μοιάζει πιο σωστό.', ok: true, node: <div className="seg3">{[100, 75, 50].map(x => <button key={x} type="button" aria-pressed={share === x} onClick={() => setShare(x)}>{x === 100 ? 'Όλο' : x === 75 ? 'Τα 3/4' : 'Το μισό'}</button>)}</div> },
    { q: 'Πόσα δάνεια θα ήθελες να κλείσουν;', hint: 'Το υπόλοιπο από στεγαστικό, καταναλωτικό ή άλλο δάνειο. Αν δεν έχεις, γράψε 0.', ok: debts !== '', node: money(debts, setDebts, 'kal-debt') },
    { q: 'Πόσα να μείνουν στην άκρη για τα παιδιά;', hint: <>Για σπουδές ή ένα πρώτο ξεκίνημα. Αν δεν ξέρεις, δες το <a href={href('spoudes')}>κόστος των σπουδών</a>. Αν δεν χρειάζεται, γράψε 0.</>, ok: kids !== '', node: money(kids, setKids, 'kal-kids') },
    { q: 'Τι υπάρχει ήδη;', hint: 'Αποταμιεύσεις και ασφάλειες ζωής που έχεις ήδη. Αν δεν υπάρχει κάτι, γράψε 0.', ok: have !== '', node: money(have, setHave, 'kal-have') },
  ]
  const done = step >= steps.length
  const parts: [string, number][] = [['Εισόδημα για τους δικούς σου', res.income], ['Δάνεια που κλείνουν', v.debts], ['Για τα παιδιά', v.kids]]
  const top = Math.max(1, res.need)
  return <>
    <span className="tag">Εργαλείο · Ζωή</span>
    <h1>Πόση ασφάλεια ζωής <em>χρειάζομαι;</em></h1>
    <p className="lead">Έξι απλές ερωτήσεις, με τα δικά σου νούμερα. Στο τέλος βλέπεις πόσο κεφάλαιο θα χρειάζονταν οι δικοί σου για να συνεχίσουν τη ζωή τους, αν λείψεις εσύ.</p>
    <Banner k="zoi" />
    <div className="card stepper">
      <div className="dots">{steps.map((_, j) => <span key={j} className={j < step ? 'on' : j === step ? 'cur' : ''} />)}<span className={done ? 'cur' : ''} /></div>
      {!done ? <>
        <div className="q2">
          <div className="q2-t"><h2>{steps[step].q}</h2>{steps[step].hint && <p className="small">{steps[step].hint}</p>}</div>
          <div className="q2-a">{steps[step].node}</div>
        </div>
        <div className="actions">{step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>← Πίσω</button>}<button className="btn" disabled={!steps[step].ok} onClick={() => setStep(step + 1)}>{step === steps.length - 1 ? 'Δες το αποτέλεσμα →' : 'Επόμενο →'}</button></div>
      </> : <>
        <h2>Το αποτέλεσμά σου</h2>
        {res.covered ? <p>Με όσα έχεις ήδη, οι δικοί σου είναι καλυμμένοι για όσα υπολόγισες. Αξίζει να το ξαναδούμε μαζί όταν αλλάξει κάτι στη ζωή σου: νέο παιδί, νέο σπίτι, νέα δουλειά.</p> : <>
          <div className="pills3">
            <div><small>Χρειάζονται συνολικά</small><b>{eur(res.need)}</b><span>σε σημερινά χρήματα</span></div>
            <div><small>Υπάρχουν ήδη</small><b>{eur(v.have)}</b><span>αποταμιεύσεις και ασφάλειες</span></div>
            <div className="hot"><small>Κεφάλαιο που λείπει</small><b>{eur(res.capital)}</b><span>{res.times >= 1 ? `περίπου ${res.times.toFixed(1).replace('.', ',')} φορές το ετήσιο εισόδημά σου` : 'για να είναι ήσυχοι οι δικοί σου'}</span></div>
          </div>
          <div className="res2"><div>
            <h3>Από τι αποτελείται</h3>
            <div className="cover-bars">{parts.filter(([, n]) => n > 0).map(([l, n]) => <div key={l}><span>{l}</span><b>{eur(n)}</b><i style={{ width: `${(100 * n) / top}%` }} /></div>)}
              {v.have > 0 && <div className="minus"><span>Μείον όσα υπάρχουν ήδη</span><b>−{eur(Math.min(v.have, res.need))}</b><i style={{ width: `${(100 * Math.min(v.have, res.need)) / top}%` }} /></div>}</div>
          </div><div>
            <div className="note"><b>Τι σημαίνει:</b> αν λείψεις εσύ, με ένα κεφάλαιο {eur(res.capital)} οι δικοί σου θα είχαν {share === 100 ? 'όλο' : share === 75 ? 'τα 3/4 από' : 'το μισό από'} το εισόδημά σου για {years} {years === 1 ? 'χρόνο' : 'χρόνια'}{v.debts > 0 ? ', χωρίς δάνεια' : ''}{v.kids > 0 ? ' και με τα χρήματα για τα παιδιά στην άκρη' : ''}.</div>
            <p className="small">Το πόσο κοστίζει μια τέτοια κάλυψη εξαρτάται από την ηλικία, την υγεία και τη διάρκεια. Το βρίσκουμε μαζί, πάνω στα δικά σου νούμερα.</p>
          </div></div>
        </>}
        <div className="actions"><button className="btn" onClick={() => document.getElementById('rantevou')?.scrollIntoView({ behavior: 'smooth' })}>Ας το σχεδιάσουμε μαζί</button><button className="btn ghost" onClick={() => setStep(0)}>Από την αρχή</button></div>
        <Share text="Δες πόση ασφάλεια ζωής χρειάζεσαι, σε 6 απλές ερωτήσεις:" />
      </>}
    </div>
    <p className="small disclaimer">Ενδεικτικός υπολογισμός με τα ποσά που έγραψες εσύ, σε σημερινά χρήματα. Υποθέτουμε ότι η απόδοση των χρημάτων καλύπτει περίπου τον πληθωρισμό, γι' αυτό δεν προστίθεται κανένα από τα δύο. Δεν είναι προσφορά ούτε ασφαλιστική συμβουλή.</p>
  </>
}

/* ---------- Χάρτης κάλυψης ---------- */
const AREAS = [['Νοσοκομείο', 'Αν χρειαστεί χειρουργείο σε ιδιωτικό νοσοκομείο'], ['Γιατροί & εξετάσεις', 'Για τα καθημερινά: παιδίατρος, αιματολογικές, check-up'],
  ['Εισόδημα', 'Αν δεν μπορείς να δουλέψεις για μήνες'], ['Οικογένεια', 'Αν λείψεις εσύ'], ['Σπίτι', 'Σεισμός, φωτιά, ζημιά σε γείτονα'], ['Σύνταξη', 'Ένα δεύτερο εισόδημα για μετά']]
const LV: [string, number][] = [['Καλυμμένο', 2], ['Δεν ξέρω', 1], ['Ακάλυπτο', 0]]
export function CoverMap() {
  const [a, setA] = useState<Record<string, number>>({})
  const n = Object.keys(a).length, done = n === AREAS.length
  const gaps = AREAS.filter(([k]) => a[k] !== undefined && a[k] < 2).map(([k]) => k)
  return <>
    <span className="tag">Εργαλείο · Χάρτης κάλυψης</span>
    <h1>Ο χάρτης <em>της προστασίας σου</em></h1>
    <p className="lead">Πάτα σε κάθε περιοχή πόσο καλυμμένος νιώθεις. Ο χάρτης χρωματίζεται και βλέπεις αμέσως πού υπάρχουν κενά.</p>
    <div className="map">{AREAS.map(([k, d]) => <div key={k} className={'tile lv' + (a[k] ?? 'x')}>
      <h3>{k}</h3><p>{d}</p>
      <div className="seg3">{LV.map(([l, v]) => <button key={l} aria-pressed={a[k] === v} onClick={() => setA({ ...a, [k]: v })}>{l}</button>)}</div>
    </div>)}</div>
    {done && <div className="card cta"><h2>{gaps.length ? `Έχεις ${gaps.length} ${gaps.length === 1 ? 'σημείο' : 'σημεία'} να δούμε` : 'Μπράβο, φαίνεσαι καλυμμένος!'}</h2>
      <p>{gaps.length ? `Ξεκίνα από: ${gaps.join(', ')}. Ένα σύντομο τηλεφώνημα αρκεί για να δούμε τι σου ταιριάζει.` : 'Αξίζει πάντως μια δεύτερη ματιά στα ποσά και στους όρους που έχεις.'}</p>
      <div className="actions"><a className="btn" href={href('epikoinonia')}>Πάρε με τηλέφωνο</a><button className="btn ghost" onClick={() => setA({})}>Από την αρχή</button></div></div>}
    <p className="small disclaimer">Εργαλείο αυτοαξιολόγησης. Οι απαντήσεις σου δεν αποθηκεύονται πουθενά.</p>
  </>
}

export function ToolsPage() {
  const T: [string, string, string, string][] = [
    [href('xartis'), '1 λεπτό', 'Ο χάρτης της προστασίας σου', 'Έξι περιοχές, ένα πάτημα στην καθεμιά, και βλέπεις τα κενά σου.'],
    [href('syntaxi'), '3 ερωτήσεις', 'Πόσο να βάζω για τη σύνταξη', 'Ένα νούμερο για κάθε μήνα, από σήμερα.'],
    [href('kalypsi'), '6 ερωτήσεις', 'Πόση ασφάλεια ζωής χρειάζομαι', 'Πόσο κεφάλαιο θα χρειάζονταν οι δικοί σου, αν λείψεις εσύ.'],
    [href('spoudes'), 'Σπουδές', 'Πόσο θα κοστίσουν οι σπουδές', 'Το κόστος για ένα έως τρία παιδιά, και πόσο βάζεις στην άκρη κάθε μήνα.'],
    [href('erotimatologio'), '5 λεπτά', 'Τι χρειάζεσαι πραγματικά;', 'Λίγες απλές ερωτήσεις, και βλέπεις ποια ανάγκη σου έρχεται πρώτη.'],
  ]
  return <>
    <span className="tag">Εργαλεία</span>
    <h1>Δοκίμασε <em>μόνος σου</em></h1><p className="lead">Μικρά, δωρεάν εργαλεία, χωρίς εγγραφή. Για να έρθεις στη συζήτηση με καθαρή εικόνα.</p>
    <div className="deck-more">{(['ygeia', 'zoi', 'apotamieusi', 'diaxeirisi', 'epixeiriseis'] as DeckKey[]).map(k => <TopicCard key={k} k={k} />)}</div>
    <h2 className="section">Εργαλεία</h2>
    <div className="grid">{T.map(([h, tag, t, d]) => <a className="card" key={t} href={h} {...(h.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>
      <span className="tag">{tag}</span><h3>{t}</h3><p>{d}</p><span className="more">Άνοιξε →</span></a>)}</div>
  </>
}
