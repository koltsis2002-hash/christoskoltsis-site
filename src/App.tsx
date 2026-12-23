import { CareAppBanner, CareAppCard, CareAppPage } from './CareApp'
import { Channels, FooterIcons } from './social'
import { Share } from './Share'
import { countVisit } from './visits'
import { Consent, openConsent } from './Consent'
import { type FormEvent, type ReactElement, useEffect, useRef, useState } from 'react'
import { MOMENTS, POSTS } from './data'
import cutout from './cutout.webp'
import mark from './mark.webp'
import logo from './logo.webp'
import { useDepth, useFx } from './Fx'
import { Pension, CoverMap, ToolsPage, LifeCover } from './Tools'
import { QuizPage } from './Quiz'
import { Spoudes } from './Spoudes'
import { Banner } from './Banner'
import { Articles } from './Articles'
import { Grafo } from './Grafo'
import { GoogleReviews } from './Reviews'
import { postParam, bakedId } from './posts'
import { DECKS, Deck, DeckPage, Topic, TopicCard, type DeckKey } from './Decks'
import { href, keyFromPath, currentKey, meta, BASE, HASH, OLD, ROUTES, crumbs, crumbLabel, related } from './routes'

const PHONE = '6989118348'
const MAIL = 'christos.koltsis@nnadvisors.gr'
const NAV = [['ygeia', 'ΥΓΕΙΑ'], ['zoi', 'ΖΩΗ'], ['apotamieusi', 'ΑΠΟΤΑΜΙΕΥΣΗ'], ['diaxeirisi', 'ΚΕΦΑΛΑΙΑ'], ['epixeiriseis', 'ΕΠΙΧΕΙΡΗΣΕΙΣ'], ['blog', 'ΑΡΘΡΑ']]
const MORE = [['stigmes', 'Στιγμές ζωής'], ['erotimatologio', 'Ερωτηματολόγιο'], ['ergaleia', 'Εργαλεία'], ['epikoinonia', 'Επικοινωνία']]
const DECK_KEYS = Object.keys(DECKS) as DeckKey[]

const ICON: Record<string, ReactElement> = {
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18" />,
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  key: <><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M17 6l3 3M15 8l2 2" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></>,
  cap: <><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" /></>,
}
const Ico = ({ n }: { n: string }) => <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[n]}</svg>

function Words({ text, from = 0 }: { text: string; from?: number }) {
  return <>{text.split(' ').map((w, i) => <span key={i}>{i > 0 && ' '}<span className="w" style={{ ['--d' as string]: from + i }}>{w}</span></span>)}</>
}

function Posts({ n }: { n?: number }) {
  return <div className="grid">{POSTS.slice(0, n).map(p => (
    <a className="card post" key={p.id} href={href('arthro-' + p.id)}>
      <span className="tag">{p.cat}</span><h3>{p.title}</h3><p>{p.lead}</p><span className="more">Διάβασε →</span>
    </a>))}</div>
}

function MomentCards() {
  return <div className="moments">{MOMENTS.map(m => <a key={m.id} className="card moment" href={href('stigmi-' + m.id)}><Ico n={m.icon} /><h3>{m.title}</h3><p>{m.lead}</p><span className="more">Δες τι χρειάζεσαι →</span></a>)}
    <a className="card moment" href={href('spoudes')}><Ico n="cap" /><h3>Σπουδές παιδιών</h3><p>Δες από τώρα πόσο θα κοστίσουν και πώς το ετοιμάζεις.</p><span className="more">Υπολόγισε →</span></a></div>
}

function Home() {
  const hero = useRef<HTMLElement>(null)
  useDepth(hero)
  return <>
    <section className="hero2" id="sxetika" ref={hero}>
      <div className="hero-copy">
        <span className="tag rise" style={{ ['--d' as string]: 0 }}>Γεια σου, είμαι ο Χρήστος</span>
        <h1 className="hero-title"><Words text="Ο σύμβουλός σου για ό,τι μετράει," /> <em><Words text="με απλά λόγια." from={6} /></em></h1>
        <p className="rise" style={{ ['--d' as string]: 9 }}>Είμαι ασφαλιστικός και χρηματοοικονομικός σύμβουλος στην Έδεσσα και σε βοηθάω να διαλέξεις με σιγουριά αυτό που σου ταιριάζει. Πρώτα σε ακούω, μετά σου τα εξηγώ με απλό τρόπο, και εσύ παίρνεις την απόφαση που σου κάνει.</p>
        <div className="actions rise" style={{ ['--d' as string]: 10 }}><a className="btn" href={href('epikoinonia')}>Πάρε με τηλέφωνο</a><a className="btn ghost" href={href('stigmes')}>Τι σε απασχολεί;</a></div>
      </div>
      <figure className="cut"><span className="sig-w sig-l" aria-hidden="true">ΧΡΗΣΤΟΣ</span><img src={cutout} alt="Ο Χρήστος Κόλτσης, ασφαλιστικός και χρηματοοικονομικός σύμβουλος στην Έδεσσα" width={447} height={897} fetchPriority="high" /><span className="sig-w sig-r" aria-hidden="true">ΚΟΛΤΣΗΣ</span></figure>
    </section>

    <CareAppBanner />

    <h2 className="section">Λίγα λόγια για μένα</h2>
    <p className="lead">Ποιος είμαι και πώς δουλεύω.</p>
    <section className="about2">
      <div className="bio">
        <p>Είμαι οικονομολόγος και συνεργάζομαι με τη NN Hellas ως ασφαλιστικός και χρηματοοικονομικός σύμβουλος. Βοηθάω οικογένειες και επιχειρήσεις σε όλη τη Βόρεια Ελλάδα.</p>
        <p>Πιστεύω ότι μια καλή απόφαση ξεκινά από μια καθαρή εξήγηση.</p>
      </div>
      <ul className="cv">
        <li><b>NN Hellas</b><span>Ασφαλιστικός &amp; Χρηματοοικονομικός Σύμβουλος, από τον Δεκέμβριο 2025</span></li>
        <li><b>Τράπεζα της Ελλάδος</b><span>Πιστοποίηση ασφαλιστικής διαμεσολάβησης</span></li>
        <li><b>Πανεπιστήμιο Μακεδονίας</b><span>Πτυχίο Οικονομικών Επιστημών</span></li>
        <li><b>Πανεπιστήμιο Μακεδονίας</b><span>MSc Εφαρμοσμένη Οικονομική &amp; Χρηματοοικονομική</span></li>
      </ul>
    </section>

    <h2 className="section">Σε ποια στιγμή της ζωής σου βρίσκεσαι;</h2>
    <p className="lead">Κάθε στιγμή φέρνει τις δικές της ερωτήσεις. Διάλεξε τη δική σου.</p>
    <MomentCards />

    <h2 className="section">Πώς δουλεύει, με απλά λόγια</h2>
    <p className="lead">Τέσσερα θέματα, τέσσερις σύντομες παρουσιάσεις. Διάλεξε όποιο σε απασχολεί.</p>
    <div className="deck-more">{DECK_KEYS.map(k => <TopicCard key={k} k={k} />)}</div>
    <h2 className="section">Δοκίμασε μόνος σου, σε λίγα λεπτά</h2>
    <p className="lead">Απλά εργαλεία, χωρίς υποχρέωση. Δες πού βρίσκεσαι και τι αξίζει να κάνεις πρώτο.</p>
    <div className="grid">
      <a className="card" href={href('erotimatologio')}><span className="tag">5 λεπτά</span><h3>Τι χρειάζεσαι πραγματικά;</h3><p>Λίγες απλές ερωτήσεις, και βλέπεις ποια ανάγκη σου έρχεται πρώτη.</p><span className="more">Ξεκίνα →</span></a>
      <a className="card" href={href('xartis')}><span className="tag">1 λεπτό</span><h3>Ο χάρτης της προστασίας σου</h3><p>Έξι περιοχές, ένα πάτημα στην καθεμιά.</p><span className="more">Ξεκίνα →</span></a>
      <a className="card" href={href('kalypsi')}><span className="tag">6 ερωτήσεις</span><h3>Πόση ασφάλεια ζωής χρειάζομαι;</h3><p>Πόσο κεφάλαιο θα χρειάζονταν οι δικοί σου, με τα δικά σου νούμερα.</p><span className="more">Υπολόγισε →</span></a>
      <a className="card" href={href('syntaxi')}><span className="tag">3 ερωτήσεις</span><h3>Πόσο να βάζω για τη σύνταξη;</h3><p>Ένα νούμερο για κάθε μήνα, από σήμερα.</p><span className="more">Υπολόγισε →</span></a>
      <a className="card" href={href('spoudes')}><span className="tag">Σπουδές</span><h3>Πόσο θα κοστίσουν οι σπουδές;</h3><p>Το κόστος, και πόσο βάζεις στην άκρη κάθε μήνα.</p><span className="more">Υπολόγισε →</span></a>
    </div>

    <h2 className="section">Διάβασε πριν αποφασίσεις</h2>
    <p className="lead">Σύντομα άρθρα, με απλά λόγια.</p>
    <Posts n={3} />
    <GoogleReviews />
    <Callback />
  </>
}

function Moments() {
  return <>
    <span className="tag">Στιγμές ζωής</span>
    <h1>Η ασφάλεια αλλάζει <em>μαζί σου</em></h1>
    <p className="lead">Δεν χρειάζονται όλοι τα ίδια. Βρες τη στιγμή που σου μοιάζει και δες τι αξίζει να σκεφτείς.</p>
    <MomentCards />
    <h2 className="section">Πώς να τις χρησιμοποιήσεις</h2>
    <p className="lead">Κάθε στιγμή ζωής έχει δικές της ανάγκες: τι συμβαίνει με την υγεία, τους δικούς σου, το σπίτι ή το μέλλον. Άνοιξε αυτή που σου μοιάζει, δες τι αξίζει να σκεφτείς και, αν θες, μιλάμε μαζί για το πώς σου ταιριάζει.</p>
  </>
}

function MomentPage({ id }: { id: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const m = MOMENTS.find(x => x.id === id)
  if (!m) return <Moments />
  const i = MOMENTS.indexOf(m), next = MOMENTS[(i + 1) % MOMENTS.length]
  const toggle = (j: number) => {
    setOpen(o => (o === j ? null : j))
    requestAnimationFrame(() => document.getElementById('need-' + j)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }
  return <>
    <a className="more" href={href('stigmes')}>← Όλες οι στιγμές</a>
    <div className="mhead"><Ico n={m.icon} /><div><span className="tag">Στιγμή ζωής</span><h1>{m.title}</h1></div></div>
    <blockquote className="worry">{m.worry}</blockquote>
    <h2 className="section">Τι αξίζει να σκεφτείς</h2>
    <div className={'stack' + (open != null ? ' has-open' : '')}>{m.needs.map((n, j) => <article id={'need-' + j} className={'card step' + (open === j ? ' open' : '')} key={n.t} style={{ ['--i' as string]: j }}>
      <span className="step-n">{j + 1}</span>
      <div className="step-body"><h3>{n.t}</h3><p>{n.d}</p>
        {n.deck && <button type="button" className="step-toggle" aria-expanded={open === j} aria-controls={'deck-' + j} onClick={() => toggle(j)}>{open === j ? <><Topic k={n.deck} sm /><span className="learn">Κλείσε ▴</span></> : <><Topic k={n.deck} sm /><span className="learn">Μάθε για αυτήν ▾</span></>}</button>}
        {n.deck && open === j && <div id={'deck-' + j} className="step-deck"><Deck k={n.deck} bare /></div>}
      </div></article>)}</div>
    <p className="small disclaimer">Γενική ενημέρωση. Τι ακριβώς σου ταιριάζει εξαρτάται από την ηλικία, το εισόδημα και όσα ήδη έχεις.</p>
    <a className="card band" href={href('erotimatologio')}><span className="tag">5 λεπτά</span><h2>Δεν ξέρεις από πού να ξεκινήσεις;</h2><p>Απάντησε σε λίγες απλές ερωτήσεις και δες ποια ανάγκη σου έρχεται πρώτη.</p><span className="more">Ξεκίνα το ερωτηματολόγιο →</span></a>
    <Callback topic={m.title} />
    <a className="card band" href={href('stigmi-' + next.id)}><span className="tag">Επόμενη στιγμή</span><h2>{next.title}</h2><p>{next.lead}</p><span className="more">Συνέχισε →</span></a>
  </>
}

const LEAD_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co/functions/v1/site-lead'
const WAYS = ['Τηλεφωνικά', 'Βιντεοκλήση']
// Short day codes keep pref_day within the 20 characters the lead function stores
const DAYS: [string, string][] = [['Δευτέρα', 'Δε'], ['Τρίτη', 'Τρ'], ['Τετάρτη', 'Τε'], ['Πέμπτη', 'Πε'], ['Παρασκευή', 'Πα'], ['Σάββατο', 'Σα']]
const TIMES = Array.from({ length: 25 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

const VIBER = 'viber://chat?number=%2B30' + PHONE + '&draft=' + encodeURIComponent('Γεια σου Χρήστο, θέλω να μιλήσουμε.')
const Viber = () => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C6.9 2 3 5.4 3 10c0 2.6 1.2 4.8 3.2 6.2V21l3.7-2.2c.7.1 1.4.2 2.1.2 5.1 0 9-3.4 9-8s-3.9-9-9-9Zm4.4 11.6c-.3.7-1.4 1.3-2 1.3-.5 0-1.1.1-3.4-.9-2.9-1.2-4.6-4.2-4.8-4.4-.1-.2-1.1-1.5-1.1-2.9 0-1.4.7-2 1-2.3.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 1c.3.1.4.2.5.3.1.2.1.7-.2 1.4Z"/></svg>

// Same rules as firstName() in supabase/functions/site-lead/email.ts: Νίκος → Νίκο, Αθανάσιος → Αθανάσιε
const vocative = (full: string) => {
  const w = full.trim().split(/\s+/)[0] || ''
  if (w.length < 3 || !/^[Ά-ώ]+$/.test(w)) return w
  const t = w.charAt(0).toLocaleUpperCase('el') + w.slice(1).toLocaleLowerCase('el')
  return /ιος$/.test(t) ? t.slice(0, -2) + 'ε' : /[αά]ος$/.test(t) ? t.slice(0, -2) : t.endsWith('ς') ? t.slice(0, -1) : t
}

// Name, phone and email are enough; how, which days and which hours sit in an optional fold. One send, one message.
function Callback({ topic = '' }: { topic?: string }) {
  const [f, setF] = useState({ name: '', phone: '', email: '', meet: WAYS[0], consent: false, website: '' })
  const [days, setDays] = useState<string[]>([])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [msg, setMsg] = useState('')
  const [t0] = useState(() => Date.now())
  const id = 'cb' + topic.replace(/\W/g, '').slice(0, 12)
  const set = (k: string, v: string | boolean) => setF(o => ({ ...o, [k]: v }))
  const toggle = (list: string[], put: (x: string[]) => void, v: string) => put(list.includes(v) ? list.filter(x => x !== v) : [...list, v])
  const badRange = !!from !== !!to || (!!from && to <= from)
  const pickFrom = (v: string) => { setFrom(v); if (v && (!to || to <= v)) setTo(TIMES[Math.min(TIMES.indexOf(v) + 4, TIMES.length - 1)]) }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())
  const valid = f.name.trim().length > 1 && f.phone.replace(/\D/g, '').length >= 10 && emailOk && f.consent && !badRange
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (!valid || state === 'sending') return
    setState('sending'); setMsg('')
    const pref_day = DAYS.filter(([d]) => days.includes(d)).map(([, s]) => s).join(',')
    const pref_slot = from ? `${from}–${to}` : 'Οποιαδήποτε ώρα'
    try {
      const r = await fetch(LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, email: f.email.trim(), topic, pref_day, pref_slot, elapsed_ms: Date.now() - t0, source: 'site' }) })
      const j = await r.json().catch(() => ({}))
      if (r.ok && j.ok) { setState('ok'); return }
      setState('err'); setMsg(r.status === 429 ? 'Έστειλες ήδη αίτημα. Θα σε καλέσω σύντομα!' : 'Κάτι δεν πήγε καλά. Δοκίμασε ξανά ή κάλεσέ με στο ' + PHONE + '.')
    } catch { setState('err'); setMsg('Δεν ήταν δυνατή η αποστολή από εδώ. Κάλεσέ με στο ' + PHONE + '.') }
  }
  if (state === 'ok') return <section className="card callback done"><span className="ok-badge">✓ Το αίτημά σου έφτασε</span><h2>Ευχαριστώ, {vocative(f.name)}!</h2>
    <p>{f.meet === 'Βιντεοκλήση' ? 'Θα σε καλέσω σύντομα για να κανονίσουμε τη βιντεοκλήση' : 'Θα σε καλέσω σύντομα'}{from ? `, ανάμεσα σε ${from} και ${to}` : ''}. Σου έστειλα και email επιβεβαίωσης.</p></section>
  return <section className="card callback">
    <div className="cbtext"><h2>Κλείσε ραντεβού, <em>σε καλώ εγώ</em></h2>
      <p>Άφησε όνομα, τηλέφωνο και email. Σε καλώ σύντομα, χωρίς καμία δέσμευση.</p>
      <div className="quick"><a className="btn ghost" href={'tel:' + PHONE}>Πάρε με τώρα: {PHONE}</a><a className="btn viber" href={VIBER}><Viber />Στείλε μου στο Viber</a></div></div>
    <form onSubmit={send}>
      <label>Όνομα<input id={id + 'n'} autoComplete="name" required value={f.name} onChange={e => set('name', e.target.value)} /></label>
      <label>Τηλέφωνο<input id={id + 'p'} type="tel" autoComplete="tel" inputMode="tel" required value={f.phone} onChange={e => set('phone', e.target.value)} /></label>
      <label>Email<input id={id + 'e'} type="email" autoComplete="email" inputMode="email" required value={f.email} onChange={e => set('email', e.target.value)} /></label>
      {f.email.trim().length > 3 && !emailOk && <p className="small" role="alert">Έλεγξε το email, π.χ. onoma@gmail.com</p>}
      <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => set('website', e.target.value)} /></label>
      <details className="when"><summary>Θες να διαλέξεις μέρα και ώρα; <small>(προαιρετικό)</small></summary>
        <fieldset><legend>Πώς να μιλήσουμε;</legend><div className="chips">{WAYS.map(t => <label className="pick" key={t}><input type="radio" name={id + 'way'} checked={f.meet === t} onChange={() => set('meet', t)} /><span>{t}</span></label>)}</div></fieldset>
        <fieldset><legend>Ποιες μέρες σε βολεύουν;</legend><div className="chips">{DAYS.map(([d]) => <label className="pick" key={d}><input type="checkbox" checked={days.includes(d)} onChange={() => toggle(days, setDays, d)} /><span>{d}</span></label>)}</div></fieldset>
        <fieldset><legend>Ποια ώρα να σε καλέσω;</legend><div className="range">
          <label>Από<select id={id + 'f'} value={from} onChange={e => pickFrom(e.target.value)}><option value="">Οποιαδήποτε</option>{TIMES.slice(0, -1).map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Έως<select id={id + 't'} value={to} onChange={e => setTo(e.target.value)}><option value="">Οποιαδήποτε</option>{TIMES.slice(1).map(t => <option key={t} disabled={!!from && t <= from}>{t}</option>)}</select></label>
        </div>{badRange && <p className="small" role="alert">Διάλεξε μια ώρα «έως» μετά την ώρα «από».</p>}</fieldset>
      </details>
      <label className="check"><input type="checkbox" checked={f.consent} onChange={e => set('consent', e.target.checked)} /><span>Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου μόνο για να επικοινωνήσεις μαζί μου. <a href={href('aporrito')}>Απόρρητο</a></span></label>
      <button className="btn" disabled={!valid || state === 'sending'}>{state === 'sending' ? 'Αποστολή…' : 'Πάρε με τηλέφωνο'}</button>
      {msg && <p className="small" role="alert">{msg}</p>}
    </form>
  </section>
}

// Always within reach on phones: book, call, Viber. Hidden while a booking form is on screen.
function StickyBar({ route }: { route: string }) {
  const [hide, setHide] = useState(false)
  useEffect(() => {
    // Looks up the forms on every check, since a form swaps its content between steps
    const check = () => setHide([...document.querySelectorAll('.callback')].some(el => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 }))
    check(); addEventListener('scroll', check, { passive: true }); addEventListener('resize', check)
    const t = setInterval(check, 800)
    return () => { removeEventListener('scroll', check); removeEventListener('resize', check); clearInterval(t) }
  }, [route])
  if (route === 'grafo') return null
  const book = (e: { preventDefault(): void }) => { const el = document.querySelector('.callback'); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }) } }
  return <div className={'sticky' + (hide ? ' off' : '')}>
    <a className="btn" href={href('epikoinonia')} onClick={book}>Κλείσε ραντεβού</a>
    <a className="icon" href={'tel:' + PHONE} aria-label={'Κάλεσέ με στο ' + PHONE}><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1z"/></svg></a>
    <a className="icon viber" href={VIBER} aria-label="Στείλε μου στο Viber"><Viber /></a>
  </div>
}

function Crumbs({ k, post }: { k: string; post: boolean }) {
  const c = crumbs(k, post)
  if (!c.length) return null
  return <nav className="crumbs" aria-label="Πού βρίσκεσαι">{c.map(([key, l], i) => <span key={key}>{i > 0 && <i aria-hidden="true">›</i>}<a href={href(key)}>{l}</a></span>)}</nav>
}

function Related({ k, post }: { k: string; post: boolean }) {
  const r = related(k, post)
  if (!r.length) return null
  return <section className="related" aria-labelledby="rel-h"><h2 className="section" id="rel-h">Δες επίσης</h2>
    <div className="rel-grid">{r.map(x => <a key={x} className="card" href={href(x)}><b>{crumbLabel(x)}</b><span>{meta(x).description.replace(/^(.{0,110}\S*).*$/s, (m, a) => a.length < m.length ? a + '…' : m)}</span><span className="more">Δες το →</span></a>)}</div></section>
}

function Article({ id }: { id: string }) {
  const p = POSTS.find(x => x.id === id)
  if (!p) return <Posts />
  return <article className="article"><span className="tag">{p.cat}</span><h1>{p.title}</h1><p className="lead">{p.lead}</p>
    {p.body.map(t => <p key={t}>{t}</p>)}
    <div className="note"><b>Μια συμβουλή:</b> {p.tip}</div>
    <p className="small">Γενική ενημέρωση. Ισχύουν πάντα οι όροι του κάθε συμβολαίου.</p>
    <Share text={p.title} />
    <Callback topic={'Άρθρο: ' + p.title} /></article>
}

function Privacy() {
  return <article className="article privacy"><h1>Πολιτική απορρήτου</h1>
    <p className="lead">Σέβομαι τα στοιχεία σου. Εδώ σου εξηγώ απλά τι κρατάω, γιατί, για πόσο, και πώς μπορείς να τα δεις ή να τα σβήσεις.</p>
    <h2>Ποιος είμαι</h2>
    <ul><li>Χρήστος Κόλτσης, Ασφαλιστικός &amp; Χρηματοοικονομικός Σύμβουλος, Έδεσσα</li><li>Email: <a href={'mailto:' + MAIL}>{MAIL}</a> · Τηλέφωνο: <a href={'tel:' + PHONE}>{PHONE}</a></li></ul>
    <h2>Τι στοιχεία κρατάω, μόνο αν μου τα δώσεις εσύ</h2>
    <ul>
      <li><b>Φόρμα «Κλείσε ραντεβού»:</b> όνομα, τηλέφωνο, email, αν προτιμάς τηλέφωνο ή βιντεοκλήση, ποιες μέρες και ώρες σε βολεύουν, και από ποια σελίδα έστειλες.</li>
      <li><b>Ερωτηματολόγιο αναγκών:</b> όνομα, email, τηλέφωνο (προαιρετικό) και τις απαντήσεις σου, π.χ. ηλικία, οικογενειακή κατάσταση, ηλικίες παιδιών, επάγγελμα, τι σε απασχολεί για υγεία, ζωή και αποταμίευση, και πόσα θα διέθετες τον μήνα.</li>
      <li><b>Εργαλείο «Σπουδές παιδιών»:</b> τα ποσά και οι ηλικίες που γράφεις υπολογίζονται στη συσκευή σου και δεν αποθηκεύονται πουθενά. Αν διαλέξεις «Στείλε μου το αποτέλεσμα», κρατάω το όνομα, το email, το τηλέφωνο (προαιρετικό) και τα στοιχεία του υπολογισμού, για να σου στείλω το αποτέλεσμα και να το δούμε μαζί.</li>
      <li><b>Email επιβεβαίωσης:</b> όταν στέλνεις φόρμα, ερωτηματολόγιο ή το αποτέλεσμα των σπουδών, σου στέλνω αυτόματα ένα email στη διεύθυνση που έδωσες, με τα στοιχεία που μου έδωσες και, στο ερωτηματολόγιο, τις ανάγκες σου. Κρατάω μόνο την ένδειξη ότι στάλθηκε.</li>
      <li><b>Μέτρηση επισκέψεων:</b> ποια σελίδα άνοιξες, από πού ήρθες (π.χ. Google ή Instagram) και αν είναι κινητό ή υπολογιστής. Χωρίς cookies, χωρίς διεύθυνση IP και χωρίς τίποτα που να δείχνει ποιος είσαι. Τα βλέπω μόνο εγώ, συγκεντρωτικά, και διαγράφονται αυτόματα μετά από 13 μήνες.</li>
      <li><b>Google Analytics, μόνο αν το επιτρέψεις:</b> την πρώτη φορά που μπαίνεις σου ζητάω άδεια με ένα μικρό μήνυμα. Αν πατήσεις «Όχι, ευχαριστώ», δεν φορτώνεται τίποτα από το Google και δεν μπαίνει κανένα cookie (μικρό αρχείο που αποθηκεύει ο browser σου, π.χ. για να θυμάται ότι ξαναήρθες). Αν πατήσεις «Ναι, εντάξει», το Google Analytics μετράει ποιες σελίδες βλέπεις, πόση ώρα μένεις, από πού ήρθες, τι συσκευή και πρόγραμμα περιήγησης χρησιμοποιείς και σε ποια περιοχή περίπου βρίσκεσαι. Το ονομάζω «στατιστικά μέτρησης» και το βλέπω μόνο εγώ, συγκεντρωτικά, για να βελτιώνω τις σελίδες. Δεν το χρησιμοποιώ για διαφημίσεις και δεν ενώνω αυτά τα στοιχεία με όσα μου στέλνεις στις φόρμες. Τα cookies που μπαίνουν και πόσο μένουν είναι στον πίνακα παρακάτω, και τα στατιστικά κρατιούνται έως 2 μήνες. Μπορείς να αλλάξεις γνώμη όποτε θέλεις, από το «Ρυθμίσεις cookies» στο κάτω μέρος κάθε σελίδας.</li>
      <li><b>Για προστασία από spam:</b> ένα κρυπτογραφημένο «αποτύπωμα» της σύνδεσής σου, από το οποίο δεν φαίνεται ποιος είσαι. Χρησιμεύει μόνο για να μπλοκάρει μαζικές αποστολές.</li>
    </ul>
    <h2>Τι δεν κάνω</h2>
    <ul><li>Δεν βάζω διαφημιστικά cookies ούτε εργαλεία που σε ακολουθούν σε άλλα σάιτ. Το μοναδικό εργαλείο μέτρησης με cookies είναι το Google Analytics, και μπαίνει μόνο αν το επιτρέψεις.</li><li>Δεν πουλάω και δεν δίνω τα στοιχεία σου σε κανέναν για διαφήμιση.</li></ul>
    <h2>Τα cookies που χρησιμοποιεί το σάιτ</h2>
    <div className="sp-table"><table>
      <thead><tr><th>Όνομα</th><th>Ποιος το βάζει</th><th>Τι κάνει</th><th>Πόσο μένει</th></tr></thead>
      <tbody>
        <tr><td><code>_ga</code></td><td>Google Analytics</td><td>Ξεχωρίζει τους επισκέπτες, ώστε να μετράω σωστά</td><td>2 χρόνια</td></tr>
        <tr><td><code>_ga_G-Z36W7DTCZD</code></td><td>Google Analytics</td><td>Κρατά την κατάσταση της μέτρησης για αυτό το σάιτ</td><td>2 χρόνια</td></tr>
      </tbody>
    </table></div>
    <p>Τα cookies αυτά μπαίνουν <b>μόνο αν πατήσεις «Ναι, εντάξει»</b>. Αν αλλάξεις γνώμη, τα σβήνεις από το «Ρυθμίσεις cookies» στο κάτω μέρος κάθε σελίδας, ή από τις ρυθμίσεις του browser σου.</p>
    <p>Για να μην μετράει καθόλου το Google Analytics, μπορείς να εγκαταστήσεις το επίσημο πρόσθετο της Google: <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener">απενεργοποίηση Google Analytics</a>.</p>
    <h2>Γιατί τα κρατάω</h2>
    <ul><li>Για να επικοινωνήσω μαζί σου, όπως μου ζήτησες, και να ετοιμάσω τη συζήτησή μας.</li><li>Νομική βάση: η συγκατάθεσή σου (το κουτάκι που τσεκάρεις) και τα βήματα που ζητάς εσύ πριν από μια πιθανή συνεργασία (άρθρο 6 παρ. 1 α και β του GDPR). Για το Google Analytics, η συγκατάθεσή σου με το κουμπί «Ναι, εντάξει».</li></ul>
    <h2>Ποιος τα βλέπει</h2>
    <ul><li><b>Μόνο εγώ.</b> Για να λειτουργεί το σάιτ χρησιμοποιώ αξιόπιστους παρόχους:</li>
      <li><b>Supabase:</b> εκεί αποθηκεύονται τα στοιχεία, σε server στη Γερμανία (ΕΕ).</li>
      <li><b>Telegram:</b> μου έρχεται ειδοποίηση με το όνομα και τα στοιχεία επικοινωνίας σου, για να σε καλέσω γρήγορα.</li>
      <li><b>Resend:</b> η υπηρεσία από την οποία στέλνεται το email επιβεβαίωσης. Περνούν από εκεί το email σου, το όνομά σου και το περιεχόμενο του μηνύματος.</li>
      <li><b>GitHub Pages:</b> φιλοξενεί τις σελίδες του σάιτ.</li>
      <li><b>Google (Analytics):</b> μόνο αν πατήσεις «Ναι, εντάξει». Η Google μπορεί να επεξεργάζεται τα στατιστικά και σε servers εκτός ΕΕ, με τις εγγυήσεις που προβλέπει ο GDPR για τέτοιες μεταφορές.</li></ul>
    <h2>Για πόσο τα κρατάω</h2>
    <ul><li>Έως 12 μήνες από την αποστολή τους, αν δεν συνεργαστούμε. Μετά διαγράφονται αυτόματα.</li><li>Αν συνεργαστούμε, ισχύουν όσα προβλέπει ο νόμος για τα ασφαλιστικά συμβόλαια.</li></ul>
    <h2>Τα δικαιώματά σου</h2>
    <ul><li>Να δεις, να διορθώσεις ή να διαγράψεις τα στοιχεία σου.</li><li>Να ζητήσεις να σταματήσει η χρήση τους, ή να τα πάρεις σε αρχείο.</li><li>Να ανακαλέσεις τη συγκατάθεσή σου όποτε θέλεις.</li></ul>
    <p>Στείλε μου στο <a href={'mailto:' + MAIL}>{MAIL}</a> και θα σου απαντήσω μέσα σε έναν μήνα το αργότερο. Αν θεωρείς ότι κάτι δεν πάει καλά, μπορείς να απευθυνθείς στην Αρχή Προστασίας Δεδομένων Προσωπικού Χαρακτήρα (<a href="https://www.dpa.gr" target="_blank" rel="noopener">www.dpa.gr</a>).</p>
    <p className="small">Τελευταία ενημέρωση: 16 Δεκεμβρίου 2026</p></article>
}

export default function App({ initial }: { initial?: string }) {
  const [route, setRoute] = useState(() => initial ?? currentKey())
  const [menu, setMenu] = useState(false)
  const [postId, setPostId] = useState<number | null>(bakedId)
  useEffect(() => {
    setPostId(postParam())
    const go = (key: string) => {
      setRoute(key); setPostId(postParam()); setMenu(false); window.scrollTo(0, 0)
      const m = meta(key); document.title = m.title
      document.querySelector('meta[name=description]')?.setAttribute('content', m.description)
    }
    if (HASH) { const f = () => go(currentKey()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
    const raw = location.hash.slice(1), old = OLD[raw] ?? raw
    if (location.pathname === BASE && ROUTES.includes(old) && old !== 'arxiki') { history.replaceState(null, '', href(old)); go(old) }
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest('a')
      if (!a || a.target || a.hasAttribute('download')) return
      const u = new URL(a.href)
      // In-page links (#rantevou): scroll in script, because the plain browser jump does nothing on some iPhones
      if (u.hash && u.origin === location.origin && u.pathname === location.pathname) {
        const t = document.getElementById(decodeURIComponent(u.hash.slice(1)))
        if (t) { e.preventDefault(); (t.querySelector('.callback') ?? t).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return }
      }
      if (u.origin !== location.origin || !u.pathname.startsWith(BASE) || u.hash) return
      e.preventDefault()
      if (u.pathname + u.search !== location.pathname + location.search) history.pushState(null, '', u.pathname + u.search)
      go(keyFromPath(u.pathname))
    }
    const pop = () => go(keyFromPath(location.pathname))
    document.addEventListener('click', click); addEventListener('popstate', pop)
    return () => { document.removeEventListener('click', click); removeEventListener('popstate', pop) }
  }, [])
  useEffect(() => {
    if (!menu) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [menu])
  useFx(route)
  useEffect(() => { if (route !== 'grafo') countVisit(location.pathname) }, [route, postId])
  const active = route.startsWith('arthro-') ? 'blog' : route.startsWith('stigmi-') ? 'stigmes' : ['xartis', 'syntaxi', 'spoudes', 'kalypsi'].includes(route) ? 'ergaleia' : route
  const page = route === 'stigmes' ? <Moments /> : route.startsWith('stigmi-') ? <MomentPage key={route} id={route.slice(7)} />
    : route === 'erotimatologio' ? <QuizPage /> : route === 'ergaleia' ? <ToolsPage /> : route === 'xartis' ? <CoverMap /> : route === 'syntaxi' ? <><Pension /><div id="rantevou"><Callback topic="Σύνταξη" /></div></> : route === 'spoudes' ? <><Spoudes /><div id="rantevou"><Callback topic="Σπουδές" /></div></> : route === 'kalypsi' ? <><LifeCover /><div id="rantevou"><Callback topic="Ασφάλεια ζωής" /></div></> : route === 'epixeiriseis' ? <><DeckPage k="epixeiriseis" /><div id="rantevou"><Callback topic="Επιχείρηση" /></div></> : DECK_KEYS.includes(route as DeckKey) ? <DeckPage k={route as DeckKey} />
    : route === 'blog' ? <Articles key={postId ?? 0} postId={postId} guides={<Posts />} />
    : route === 'grafo' ? <Grafo />
    : route.startsWith('arthro-') ? <Article id={route.slice(7)} />
    : route === 'careapp' ? <CareAppPage form={<Callback topic="NN CareApp" />} />
    : route === 'epikoinonia' ? <><span className="tag">Επαφή</span><h1>Ας μιλήσουμε</h1><p className="lead">Ένα τηλεφώνημα, ένας καφές στην Έδεσσα ή μια βιντεοκλήση. Όπως σε βολεύει.</p><Banner k="thema" /><Callback /><CareAppCard /><Channels /><GoogleReviews /></>
    : route === 'aporrito' ? <Privacy /> : <Home />
  return <>
    <header className={menu ? 'open' : undefined}><div className="pill">
      <a className="brand" href={href('arxiki')}><img className="mark" src={mark} alt="" width={54} height={34} /><span><b>Χρήστος Κόλτσης</b><small>Insurance &amp; Financial Advisor</small></span></a>
      <nav id="menu" aria-label="Κύριο μενού">{NAV.map(([k, l]) => <a key={k} className="nav-topic" href={href(k)} aria-current={active === k ? 'page' : undefined} onClick={() => setMenu(false)}>{l}</a>)}
        <div className="nav-more">{MORE.map(([k, l]) => <a key={k} href={href(k)} aria-current={active === k ? 'page' : undefined} onClick={() => setMenu(false)}>{l}</a>)}</div></nav>
      <a className="btn book" href={href('epikoinonia')}>Κλείσε ραντεβού</a>
      <button className="burger" aria-expanded={menu} aria-controls="menu" aria-label={menu ? 'Κλείσιμο μενού' : 'Άνοιγμα μενού'} onClick={() => setMenu(m => !m)}><i /><i /><i /></button>
    </div></header>
    <main className="wrap"><Crumbs k={route} post={route === 'blog' && postId != null} />{page}<Related k={route} post={route === 'blog' && postId != null} /></main>
    <StickyBar route={route} />
    <Consent hidden={route === 'grafo'} />
    <footer><div className="wrap"><img className="flogo" src={logo} alt="Χρήστος Κόλτσης · Insurance & Financial Advisor" width={200} height={145} loading="lazy" /><span>Ασφαλιστικός &amp; Χρηματοοικονομικός Σύμβουλος · NN Hellas</span><span>{PHONE} · {MAIL}</span><span>Έδεσσα · Βόρεια Ελλάδα</span><FooterIcons /><nav className="flinks" aria-label="Περισσότερα">{[...NAV, ...MORE].map(([k, l]) => <a key={k} href={href(k)}>{l}</a>)}<a href={href('aporrito')}>Πολιτική απορρήτου</a><button type="button" className="flink-btn" onClick={openConsent}>Ρυθμίσεις cookies</button></nav></div></footer>
  </>
}
