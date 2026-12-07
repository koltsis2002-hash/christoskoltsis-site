import { type ReactNode, useEffect, useState } from 'react'
import { href } from './routes'
import { BUILT_ACTIVE, CAREAPP_UNTIL, careActive } from './promo'
import pic from './pics/careapp.webp'
import { Share } from './Share'

// NN CareApp page. Only what the public NN leaflet says; no activation code on purpose:
// Christos wants visitors to book a call so he fills in the application with them, free of charge.
const PERKS: [string, string, string][] = [
  ['24/7', 'Video call ή chat', 'Με γενικό γιατρό, όποια ώρα και μέρα το χρειαστείς.'],
  ['Ραντεβού', 'Online ραντεβού', 'Με παιδίατρο, δερματολόγο ή διατροφολόγο.'],
  ['Συνταγή', 'Άυλη συνταγογράφηση', 'Όταν χρειάζεται, η συνταγή έρχεται ηλεκτρονικά.'],
  ['Μεταφορά', 'Επείγουσα μεταφορά', 'Σε περίπτωση ατυχήματος ή ασθένειας, μέσα στην Ελλάδα.'],
]
const FAQ: [string, string][] = [
  ['Πόσο κοστίζει;', 'Το NN CareApp είναι χωρίς κόστος για 2 ολόκληρα χρόνια. Η βοήθειά μου στην αίτηση είναι δωρεάν.'],
  ['Από πού το χρησιμοποιώ;', 'Από το κινητό ή τον υπολογιστή σου, όπου κι αν βρίσκεσαι.'],
  ['Γιατί να το κάνουμε μαζί;', 'Για να μπουν σωστά τα στοιχεία, να μη χαθείς στα βήματα και να σου δείξω πώς δουλεύει η εφαρμογή. Σε λίγα λεπτά είσαι έτοιμος.'],
]

// True while the promotion runs; flips to false by itself when the deadline passes, even on a page that stays open
export function useCareActive() {
  const [on, setOn] = useState(BUILT_ACTIVE)
  useEffect(() => {
    setOn(careActive(Date.now()))
    const ms = CAREAPP_UNTIL - Date.now()
    if (ms <= 0 || ms > 2 ** 31 - 1) return
    const t = setTimeout(() => setOn(false), ms + 1000)
    return () => clearTimeout(t)
  }, [])
  return on
}

export function CareAppPage({ form }: { form: ReactNode }) {
  const on = useCareActive()
  if (!on) return <>
    <span className="tag">NN CareApp</span>
    <h1>Αυτή η σελίδα δεν είναι πια ενεργή</h1>
    <p className="lead">Αν θες να δεις τι καλύπτει μια ασφάλεια υγείας, ή απλά να μιλήσουμε, είμαι εδώ.</p>
    <div className="actions"><a className="btn" href={href('ygeia')}>Δες την ασφάλεια υγείας</a><a className="btn ghost" href="tel:6989118348">Πάρε με τηλέφωνο</a></div>
  </>
  return <>
    <span className="tag">Υγεία · NN CareApp</span>
    <h1>NN CareApp<span className="h1-sub">Γιατρός στο κινητό σου, 24/7</span></h1>
    <p className="lead">Πρόσβαση σε ιατρικές συμβουλές και υποστήριξη από ένα επιλεγμένο δίκτυο γιατρών και επαγγελματιών υγείας, όπου κι αν βρίσκεσαι, από το κινητό ή τον υπολογιστή σου.</p>
    <div className="note"><b>Δωρεάν για 2 ολόκληρα χρόνια.</b> Την αίτηση τη συμπληρώνουμε μαζί, δωρεάν.</div>
    <div className="actions"><a className="btn" href="#rantevou">Κλείσε ραντεβού να το κάνουμε μαζί →</a><a className="btn ghost" href="tel:6989118348">Πάρε με τηλέφωνο</a></div>
    <img className="care-pic" src={pic} width={1400} height={788} loading="lazy" decoding="async" alt="NN CareApp: γιατρός στο κινητό σου. Video call ή chat 24/7, online ραντεβού με παιδίατρο, δερματολόγο ή διατροφολόγο, άυλη συνταγογράφηση και υπηρεσία επείγουσας μεταφοράς στην Ελλάδα." />

    <h2 className="section">Τι κάνεις με το NN CareApp</h2>
    <div className="sav-cards">{PERKS.map(([tag, t, d]) => <div className="card" key={t}><span className="tag">{tag}</span><h3>{t}</h3><p>{d}</p></div>)}</div>

    <h2 className="section">Πώς το αποκτάς, μαζί</h2>
    <ol className="sav-steps">
      <li><b>Κλείνεις ραντεβού</b> εδώ από κάτω, τηλεφωνικά ή με βιντεοκλήση.</li>
      <li><b>Συμπληρώνουμε μαζί την αίτηση</b> σε λίγα λεπτά, χωρίς καμία χρέωση για τη βοήθεια.</li>
      <li><b>Κατεβάζεις την εφαρμογή</b> και σου δείχνω πώς δουλεύει.</li>
    </ol>

    <section className="faq" aria-labelledby="faq-careapp">
      <h2 className="section" id="faq-careapp">Συχνές ερωτήσεις</h2>
      {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>
    <p className="small">Ισχύουν οι όροι του προγράμματος της NN Hellas.</p>
    <Share text="Γιατρός στο κινητό 24/7, δωρεάν για 2 χρόνια. Δες εδώ:" />
    <div id="rantevou">{form}</div>
  </>
}

// The loud promo at the top of the home page: solid accent colour, the picture, a "2 years free" sticker and a pulsing button
export function CareAppBanner() {
  if (!useCareActive()) return null
  return <a className="care-hero" href={href('careapp')} aria-label="NN CareApp: γιατρός στο κινητό σου 24/7, 2 χρόνια δωρεάν. Δες πώς.">
    <span className="care-copy">
      <span className="care-tag">ΝΕΟ · ΔΩΡΕΑΝ · NN CareApp</span>
      <span className="care-title">Γιατρός στο κινητό σου, 24/7</span>
      <span className="care-sub">Video call με γενικό γιατρό, online ραντεβού με παιδίατρο και επείγουσα μεταφορά. Κλείσε ραντεβού και τη συμπληρώνουμε μαζί, δωρεάν.</span>
      <span className="care-row">
        <span className="care-btn">Δες πώς →</span>
        <span className="care-badge" aria-hidden="true"><b>2</b><span>χρόνια<br />δωρεάν</span></span>
      </span>
    </span>
    <span className="care-media"><img className="care-img" src={pic} width={1400} height={788} loading="lazy" decoding="async" alt="" /></span>
  </a>
}

// A short promo card for the ΥΓΕΙΑ and contact pages
export function CareAppCard() {
  if (!useCareActive()) return null
  return <a className="card band" href={href('careapp')}>
  <span className="tag">NN CareApp · 2 χρόνια δωρεάν</span><h2>Γιατρός στο κινητό σου, 24/7</h2>
  <p>Video call με γενικό γιατρό, online ραντεβού με παιδίατρο και επείγουσα μεταφορά. Την αίτηση τη συμπληρώνουμε μαζί, δωρεάν.</p>
  <span className="more">Δες πώς →</span></a>
}
