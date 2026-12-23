import { useEffect, useRef, useState } from 'react'
import { SB_URL } from './posts'
import './referral.css'

const API = `${SB_URL}/functions/v1/link-page`
const IMG = (n: string) => `${SB_URL}/storage/v1/object/public/email/email-eikones/${n}.png`
const PHONE = '6989118348'

type Day = { key: string; label: string }
type Info = { ok: true; greeting: string; program: string; occasion: string; phone: string; hasPhone: boolean; response: null | 'soon' | 'slot' | 'stop'; days: Day[]; slots: string[]; daySlots?: Record<string, string[]> }
type State = 'loading' | 'missing' | 'expired' | 'fail' | Info
type Done = { kind: 'soon' } | { kind: 'slot'; label: string; slot: string } | { kind: 'stop' }

const cleanPhone = (v: string) => v.replace(/[\s-]/g, '').replace(/^(\+30|0030)/, '')
const phoneOk = (v: string) => /^69\d{8}$/.test(cleanPhone(v))
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// «10:00–11:00» → «10–11»
const short = (s: string) => s.replace(/:00/g, '')

export default function Referral({ code }: { code: string }) {
  const [st, setSt] = useState<State>('loading')
  const [done, setDone] = useState<Done | null>(null)
  const [day, setDay] = useState('')
  const [slot, setSlot] = useState('')
  const [other, setOther] = useState(false)
  const [phone, setPhone] = useState('')
  const [phoneErr, setPhoneErr] = useState(false)
  const [ask, setAsk] = useState(() => new URLSearchParams(location.search).get('stop') === '1')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  const top = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    document.title = 'Χρήστος Κόλτσης'
    const set = (name: string, content: string) => {
      let m = document.querySelector<HTMLMetaElement>(`meta[name=${name}]`)
      if (!m) { m = document.createElement('meta'); m.name = name; document.head.appendChild(m) }
      m.content = content
    }
    set('robots', 'noindex, nofollow'); set('referrer', 'no-referrer')
    document.querySelector('link[rel=canonical]')?.remove()
    document.getElementById('rf-hide')?.remove()
  }, [])

  const load = () => {
    setSt('loading')
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(code)) { setSt('missing'); return }
    fetch(`${API}?t=${encodeURIComponent(code)}`, { cache: 'no-store', referrerPolicy: 'no-referrer' })
      .then(async r => {
        if (r.status === 404) return setSt('missing')
        if (r.status === 410) return setSt('expired')
        const j = await r.json()
        setSt(r.ok && j.ok && String(j.program).startsWith('hofa') ? j : j.program && !String(j.program).startsWith('hofa') ? 'missing' : 'fail')
      })
      .catch(() => setSt('fail'))
  }
  useEffect(load, [code])

  if (st === 'loading') return <div className="rf"><p className="rf-wait" role="status">…</p></div>
  if (st === 'missing') return <div className="rf"><div className="rf-note"><p>Ο σύνδεσμος δεν είναι διαθέσιμος.</p></div></div>
  if (st === 'expired') return <div className="rf"><div className="rf-note"><p>Ο σύνδεσμος έχει λήξει. Αν θέλετε, καλέστε με στο {PHONE}.</p></div></div>
  if (st === 'fail') return <div className="rf"><div className="rf-note"><p>Δεν φορτώθηκε η σελίδα. Δοκιμάστε ξανά ή καλέστε με στο {PHONE}.</p><button className="rf-btn" onClick={load}>Δοκιμάστε ξανά</button></div></div>
  const info = st
  if (info.response === 'stop' && !done) return <div className="rf"><div className="rf-note"><p>Σας αφαίρεσα από τη λίστα μου. Σας ευχαριστώ.</p></div></div>

  const needPhone = !info.hasPhone || other
  const goTop = () => {
    top.current?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' })
    top.current?.focus({ preventScroll: true })
  }

  const send = async (body: Record<string, string>, d: Done) => {
    if (body.action !== 'stop' && needPhone) {
      if (!phoneOk(phone)) { setPhoneErr(true); return }
      body.phone = cleanPhone(phone)
    }
    setBusy(true); setErr(false); setPhoneErr(false)
    try {
      const r = await fetch(API, { method: 'POST', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: code, ...body }) })
      if (r.status === 404) return setSt('missing')
      if (r.status === 410) return setSt('expired')
      const j = await r.json().catch(() => ({}))
      if (r.ok && j.ok) { setDone(d); setAsk(false); return }
      if (r.status === 422 && j.error === 'phone') setPhoneErr(true); else setErr(true)
    } catch { setErr(true) } finally { setBusy(false) }
  }

  const dayLabel = info.days.find(d => d.key === day)?.label ?? ''

  // Ο σύνδεσμος του αυτόματου email μετά τη φόρμα: μόνο επιλογή ώρας προτίμησης
  if (info.program.startsWith('hofa-form')) {
    const named = info.greeting !== 'Γεια σας'
    const slotsOf = (k: string) => info.daySlots?.[k] ?? info.slots
    const sat = !!day && !!info.daySlots?.[day]
    const pickDay = (k: string) => { setDay(k); if (!slotsOf(k).includes(slot)) setSlot('') }
    const callTo = needPhone ? cleanPhone(phone) : info.phone
    return <div className="rf">
      <header className="rf-top">
        <span className="rf-brand"><img src={IMG('mark')} alt="" width={32} height={32} />Χρήστος Κόλτσης</span>
        <span className="rf-prog">NN Hospital for All</span>
      </header>
      <section className="rf-pick" aria-labelledby="rf-h">
        {done?.kind === 'slot' ? <div className="rf-thanks rf-done" role="status">
          <p className="rf-tick" aria-hidden>✓</p>
          <h1 ref={top} tabIndex={-1} id="rf-h" className="rf-hi">Σας ευχαριστώ{named ? `, ${info.greeting}` : ''}!</h1>
          <p>Καταγράφηκε η ώρα προτίμησής σας: <b>{done.label}, {done.slot}</b>.</p>
          <p>Θα προσπαθήσω να σας καλέσω εκείνη την ώρα{callTo ? ` στο ${callTo}` : ''}.</p>
        </div> : <>
          <h1 ref={top} tabIndex={-1} id="rf-h" className="rf-hi">Επιλέξτε ώρα προτίμησης</h1>
          <p className="rf-free">{named ? `${info.greeting}, σας` : 'Σας'} ευχαριστώ για το ενδιαφέρον σας για το NN Hospital for All. Η κλήση είναι χωρίς καμία δέσμευση.</p>
          {info.response && <p className="rf-have" role="status">Έχω ήδη την ώρα προτίμησής σας. Αν θέλετε, διαλέξτε άλλη.</p>}
          {info.hasPhone && <p className="rf-phone">Θα σας καλέσω στο <b>{info.phone}</b>. <button type="button" className="rf-link" aria-expanded={other} onClick={() => setOther(o => !o)}>Άλλος αριθμός;</button></p>}
          {needPhone && <div className="rf-field">
            <label htmlFor="rf-tel">Τηλέφωνο</label>
            <input id="rf-tel" type="tel" inputMode="numeric" autoComplete="tel" maxLength={14} placeholder="69xxxxxxxx" value={phone} aria-invalid={phoneErr} aria-describedby={phoneErr ? 'rf-te' : undefined} onChange={e => { setPhone(e.target.value); setPhoneErr(false) }} />
            {phoneErr && <p id="rf-te" className="rf-err" role="alert">Γράψτε έναν αριθμό κινητού με 10 ψηφία, που ξεκινά από 69.</p>}
          </div>}
          <p className="rf-lbl" id="rf-dl">Ποια μέρα;</p>
          <div className="rf-chips" role="group" aria-labelledby="rf-dl">
            {info.days.map(d => <button key={d.key} type="button" className="rf-chip" aria-pressed={day === d.key} onClick={() => pickDay(d.key)}>{d.label}</button>)}
          </div>
          <p className="rf-lbl" id="rf-sl">Τι ώρα σας βολεύει;</p>
          {day ? <div className="rf-chips" role="group" aria-labelledby="rf-sl">
            {slotsOf(day).map(s => <button key={s} type="button" className="rf-chip" aria-pressed={slot === s} onClick={() => setSlot(s)}>{short(s)}</button>)}
          </div> : <p className="rf-hint">Διαλέξτε πρώτα μέρα.</p>}
          {sat && <p className="rf-hint">Το Σάββατο καλώ μόνο μέχρι τις 12:00.</p>}
          {day && <p className="rf-pref">Είναι <b>ώρα προτίμησης</b>: θα προσπαθήσω να σας καλέσω εκείνη την ώρα.</p>}
          {err && <p className="rf-err" role="alert">Δεν πέρασε η επιλογή. Δοκιμάστε ξανά ή καλέστε με στο {PHONE}.</p>}
          <button className="rf-btn rf-big" disabled={busy || !day || !slot} onClick={() => send({ action: 'slot', day, slot }, { kind: 'slot', label: dayLabel.replace(/ \(έως 12:00\)$/, ''), slot })}>Επιβεβαίωση</button>
          <p className="rf-skip">Δεν θέλετε να διαλέξετε; Δεν πειράζει, θα σας καλέσω το συντομότερο.</p>
        </>}
      </section>
      <footer className="rf-foot">
        <p>Χρήστος Κόλτσης · Ασφαλιστικός &amp; Χρηματοοικονομικός Σύμβουλος · christoskoltsis.gr</p>
        <p>Τα στοιχεία σας χρησιμοποιούνται μόνο για να επικοινωνήσω μαζί σας.</p>
      </footer>
    </div>
  }

  return <div className="rf">
    <header className="rf-top">
      <span className="rf-brand"><img src={IMG('mark')} alt="" width={32} height={32} />Χρήστος Κόλτσης</span>
      <span className="rf-prog">NN Hospital for All</span>
    </header>

    <section className="rf-pick" aria-labelledby="rf-h">
      <h1 ref={top} tabIndex={-1} className="rf-hi">{info.greeting},</h1>
      {done?.kind === 'stop' ? <div className="rf-thanks"><p>Σας αφαίρεσα από τη λίστα μου. Σας ευχαριστώ και σας εύχομαι υγεία.</p></div>
      : done ? <div className="rf-thanks" role="status"><p>Ευχαριστώ. Θα σας καλέσω {done.kind === 'soon' ? 'σύντομα' : `την ${done.label}, ${done.slot}`}. Χωρίς καμία δέσμευση.</p></div>
      : <>
        {info.response && <p className="rf-have" role="status">Έχω ήδη το αίτημά σας και θα σας καλέσω.</p>}
        {ask && <div className="rf-ask" role="alertdialog" aria-labelledby="rf-aq">
          <p id="rf-aq">Θέλετε να σας αφαιρέσω από τη λίστα μου; Δεν θα σας ξαναγράψω.</p>
          <div><button className="rf-btn" disabled={busy} onClick={() => send({ action: 'stop' }, { kind: 'stop' })}>Ναι, αφαιρέστε με</button><button className="rf-btn rf-ghost" onClick={() => setAsk(false)}>Όχι, επιστροφή</button></div>
        </div>}
        <h2 id="rf-h">Πότε να σας καλέσω;</h2>
        <p className="rf-free">Χωρίς καμία δέσμευση.</p>
        <button className="rf-btn rf-big" disabled={busy} onClick={() => send({ action: 'soon' }, { kind: 'soon' })}>Ναι, καλέστε με σύντομα</button>
        <p className="rf-or">ή διαλέξτε ημέρα και ώρα</p>
        <div className="rf-chips" role="group" aria-label="Ημέρα">
          {info.days.map(d => <button key={d.key} type="button" className="rf-chip" aria-pressed={day === d.key} onClick={() => { setDay(d.key); if (!(info.daySlots?.[d.key] ?? info.slots).includes(slot)) setSlot('') }}>{d.label}</button>)}
        </div>
        <div className="rf-chips" role="group" aria-label="Ώρα">
          {(info.daySlots?.[day] ?? info.slots).map(s => <button key={s} type="button" className="rf-chip" aria-pressed={slot === s} onClick={() => setSlot(s)}>{info.daySlots ? short(s) : s}</button>)}
        </div>
        {day && slot && <button className="rf-btn" disabled={busy} onClick={() => send({ action: 'slot', day, slot }, { kind: 'slot', label: dayLabel, slot })}>Επιβεβαίωση: {dayLabel}, {slot}</button>}
        {info.hasPhone && <p className="rf-phone">Θα σας καλέσω στο <b>{info.phone}</b>. <button type="button" className="rf-link" aria-expanded={other} onClick={() => setOther(o => !o)}>Άλλος αριθμός;</button></p>}
        {needPhone && <div className="rf-field">
          <label htmlFor="rf-tel">Τηλέφωνο</label>
          <input id="rf-tel" type="tel" inputMode="numeric" autoComplete="tel" maxLength={14} placeholder="69xxxxxxxx" value={phone} aria-invalid={phoneErr} aria-describedby={phoneErr ? 'rf-te' : undefined} onChange={e => { setPhone(e.target.value); setPhoneErr(false) }} />
          {phoneErr && <p id="rf-te" className="rf-err" role="alert">Γράψτε έναν αριθμό κινητού με 10 ψηφία, που ξεκινά από 69.</p>}
        </div>}
        {err && <p className="rf-err" role="alert">Δεν πέρασε το αίτημα. Δοκιμάστε ξανά ή καλέστε με στο {PHONE}.</p>}
        {!ask && <button className="rf-btn rf-ghost" onClick={() => setAsk(true)}>Δεν με ενδιαφέρει πια</button>}
      </>}
    </section>

    <p className="rf-read"><button type="button" className="rf-link" onClick={() => document.getElementById('plirofories')?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' })}>Θέλετε πρώτα να δείτε τις πληροφορίες;</button></p>

    <article id="plirofories" className="rf-info">
      <div className="rf-intro"><p>Πριν από λίγο καιρό εκφράσατε ενδιαφέρον για ένα πρόγραμμα υγείας που αφορά τη δική σας ηλικία. Τότε προσπάθησα να επικοινωνήσω μαζί σας, χωρίς όμως να καταφέρουμε να μιλήσουμε. Επειδή θεωρώ χρέος μου να σας ενημερώσω, σας στέλνω ένα σύντομο ενημερωτικό, ώστε να το δείτε με την ησυχία σας.</p></div>

      <h2 className="rf-title">Νοσοκομειακή περίθαλψη και μετά τα 60, <em>ακόμη και με ιατρικό ιστορικό.</em></h2>
      <p className="rf-sub">Γνωρίστε το <b>NN Hospital for All</b>, ένα πρόγραμμα νοσοκομειακής περίθαλψης που απευθύνεται και σε ανθρώπους οι οποίοι δυσκολεύονται να αποκτήσουν ασφάλιση λόγω ηλικίας ή ιατρικού ιστορικού.</p>

      <div className="rf-who">
        <h3>Για ποιους δημιουργήθηκε;</h3>
        <ul>
          <li><img src={IMG('check')} alt="" width={22} height={22} /><span><b>Για όσους έχουν περάσει το όριο ηλικίας</b> των περισσότερων προγραμμάτων υγείας, που συνήθως σταματούν να δέχονται νέους ασφαλισμένους στα 65.</span></li>
          <li><img src={IMG('check')} alt="" width={22} height={22} /><span><b>Για όσους έχουν ή είχαν κάποια πάθηση</b> και γι’ αυτό δυσκολεύτηκαν να βρουν ιδιωτική ασφάλιση νοσοκομείου.</span></li>
          <li><img src={IMG('check')} alt="" width={22} height={22} /><span><b>Για όσους θέλουν να έχουν στήριξη στα μεγάλα έξοδα</b> ενός χειρουργείου ή μιας νοσηλείας.</span></li>
        </ul>
      </div>

      <div className="rf-facts">
        <div><strong>έως 80 ετών</strong><b>Ηλικία εισόδου</b><p>Δυνατότητα νέας ασφάλισης έως την ηλικία των 80 ετών.</p></div>
        <div><strong>€60.000</strong><b>Ετήσιο ανώτατο όριο</b><p>Το μέγιστο ποσό που καλύπτει το πρόγραμμα μέσα σε κάθε ασφαλιστικό έτος.</p></div>
        <div><strong>5</strong><b>Συνεργαζόμενα νοσοκομεία</b><p>Σε Αθήνα και Θεσσαλονίκη, με απευθείας πληρωμή του νοσοκομείου.</p></div>
        <div><img src={IMG('heart')} alt="" width={40} height={40} /><b>Ιατρικό ιστορικό</b><p>Το πρόγραμμα απευθύνεται και σε ανθρώπους με προϋπάρχον ιατρικό ιστορικό, σύμφωνα με τους όρους ασφάλισης.</p></div>
      </div>

      <p className="rf-center"><button className="rf-btn" onClick={goTop}>Συμπληρώστε τα στοιχεία σας</button></p>

      <h2 className="rf-title">Τι σας προσφέρει <em>στην πράξη;</em></h2>
      <ul className="rf-rows">
        <li><img src={IMG('bed')} alt="" width={44} height={44} /><div><b>Νοσηλεία και χειρουργεία</b><p>Δίκλινο δωμάτιο (Β΄ θέση), χειρουργείο, αμοιβές γιατρών, Εντατική και ασθενοφόρο. <b>Η NN Hellas πληρώνει απευθείας το νοσοκομείο.</b></p></div></li>
        <li><img src={IMG('coins')} alt="" width={44} height={44} /><div><b>Η δική σας συμμετοχή: €1.500 ανά νοσηλεία</b><p>Τόσο πληρώνετε εσείς σε κάθε νοσηλεία (εκπιπτόμενο). Μειώνεται όσο πληρώνει ο ΕΟΠΥΥ, εφόσον δώσετε ΑΜΚΑ και υπάρχει σύμβαση.</p></div></li>
        <li><img src={IMG('heart')} alt="" width={44} height={44} /><div><b>Χημειοθεραπείες και ακτινοθεραπείες</b><p>Καλύπτονται στο δίκτυο <b>χωρίς εκπιπτόμενο</b>, δηλαδή χωρίς τα €1.500 της δικής σας συμμετοχής.</p></div></li>
        <li><img src={IMG('steth')} alt="" width={44} height={44} /><div><b>Επισκέψεις σε γιατρούς από €10</b><p>Ευρωκλινική Αθηνών και Γενική Κλινική Θεσσαλονίκης: <b>€10</b> με ραντεβού σε ορισμένες ειδικότητες, <b>€20</b> στα επείγοντα. Ισχύουν προϋποθέσεις.</p></div></li>
      </ul>

      <div className="rf-sum" role="group" aria-label="Ενδεικτικό παράδειγμα">
        <div><strong>€20.000</strong><span>Λογαριασμός</span></div><i aria-hidden>−</i>
        <div><strong>€1.500</strong><span>Πληρώνετε εσείς</span></div><i aria-hidden>=</i>
        <div className="rf-hot"><strong>€18.500</strong><span>Καλύπτει η NN Hellas</span></div>
      </div>
      <p className="rf-cap">Ενδεικτικό παράδειγμα: χειρουργική επέμβαση με νοσηλεία δύο ημερών.</p>

      <h2 className="rf-title">Τα 5 συνεργαζόμενα νοσοκομεία</h2>
      <div className="rf-hosp">
        <div><small>ΑΘΗΝΑ</small><p>Ευρωκλινική Αθηνών · Mediterraneo · Βιοκλινική Αθηνών</p></div>
        <div><small>ΘΕΣΣΑΛΟΝΙΚΗ</small><p>Γενική Κλινική Θεσσαλονίκης · Βιοκλινική Θεσσαλονίκης</p></div>
      </div>

      <div className="rf-warn">
        <h3>Σημαντική ενημέρωση</h3>
        <ul>
          <li>Οι καλύψεις παρέχονται σύμφωνα με τους όρους, τις εξαιρέσεις, τις περιόδους αναμονής και τις προϋποθέσεις του ασφαλιστηρίου συμβολαίου.</li>
          <li>Η κάλυψη νοσηλείας ισχύει στα 5 συνεργαζόμενα νοσοκομεία, έως €60.000 τον χρόνο.</li>
          <li>Το ενημερωτικό δεν αντικαθιστά τους Γενικούς Όρους.</li>
        </ul>
      </div>
    </article>

    <section className="rf-dark">
      <h2>Θέλετε να μάθετε αν το πρόγραμμα μπορεί να καλύψει τις δικές σας ανάγκες;</h2>
      <p>Εφόσον επιθυμείτε να επικοινωνήσω μαζί σας, επιλέξτε την ημέρα και την ώρα που σας εξυπηρετεί, για να συζητήσουμε τις δυνατότητες και τις παροχές του, χωρίς καμία δέσμευση.</p>
      <button className="rf-btn" onClick={goTop}>Συμπληρώστε τα στοιχεία σας</button>
      <button className="rf-btn rf-ghost rf-light" onClick={() => { setAsk(true); goTop() }}>Δεν με ενδιαφέρει πια</button>
      <p className="rf-or2">Ή καλέστε με εσείς: <a href={`tel:${PHONE}`}>{PHONE}</a> · <a href="mailto:christos.koltsis@nnadvisors.gr">christos.koltsis@nnadvisors.gr</a></p>
    </section>

    <footer className="rf-foot">
      <p>Χρήστος Κόλτσης · Ασφαλιστικός &amp; Χρηματοοικονομικός Σύμβουλος · christoskoltsis.gr</p>
      <p>Τα στοιχεία σας χρησιμοποιούνται μόνο για να επικοινωνήσω μαζί σας.</p>
    </footer>
  </div>
}
