import { href } from './routes'
import { Banner } from './Banner'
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
  ['Πόσο κοστίζει;', 'Με την προσφορά που ισχύει σήμερα, το NN CareApp είναι χωρίς κόστος για 2 ολόκληρα χρόνια. Η βοήθειά μου στην αίτηση είναι δωρεάν.'],
  ['Από πού το χρησιμοποιώ;', 'Από το κινητό ή τον υπολογιστή σου, όπου κι αν βρίσκεσαι.'],
  ['Γιατί να το κάνουμε μαζί;', 'Για να μπουν σωστά τα στοιχεία, να μη χαθείς στα βήματα και να σου δείξω πώς δουλεύει η εφαρμογή. Σε λίγα λεπτά είσαι έτοιμος.'],
]

export function CareAppPage() {
  return <>
    <span className="tag">Υγεία · NN CareApp</span>
    <h1>NN CareApp<span className="h1-sub">Γιατρός στο κινητό σου, 24/7</span></h1>
    <p className="lead">Πρόσβαση σε ιατρικές συμβουλές και υποστήριξη από ένα επιλεγμένο δίκτυο γιατρών και επαγγελματιών υγείας, όπου κι αν βρίσκεσαι, από το κινητό ή τον υπολογιστή σου.</p>
    <div className="note"><b>Χωρίς κόστος για 2 ολόκληρα χρόνια,</b> με την προσφορά που ισχύει σήμερα. Την αίτηση τη συμπληρώνουμε μαζί, δωρεάν.</div>
    <div className="actions"><a className="btn" href="#rantevou">Κλείσε ραντεβού να το κάνουμε μαζί →</a><a className="btn ghost" href="tel:6989118348">Πάρε με τηλέφωνο</a></div>
    <Banner k="ygeia" />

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
    <p className="small">Ισχύουν οι όροι του προγράμματος και της προσφοράς της NN Hellas.</p>
    <Share text="Γιατρός στο κινητό 24/7, χωρίς κόστος για 2 χρόνια. Δες εδώ:" />
  </>
}

// The loud promo at the top of the home page: solid accent colour, a "2 years free" sticker and a pulsing button
export const CareAppBanner = () => <a className="care-hero" href={href('careapp')} aria-label="NN CareApp: γιατρός στο κινητό σου 24/7, 2 χρόνια χωρίς κόστος. Δες πώς.">
  <span className="care-badge" aria-hidden="true"><b>2</b><span>χρόνια<br />χωρίς κόστος</span></span>
  <span className="care-copy">
    <span className="care-tag">ΝΕΑ ΠΡΟΣΦΟΡΑ · NN CareApp</span>
    <span className="care-title">Γιατρός στο κινητό σου, 24/7</span>
    <span className="care-sub">Video call με γενικό γιατρό, online ραντεβού με παιδίατρο και επείγουσα μεταφορά. Κλείσε ραντεβού και τη συμπληρώνουμε μαζί, δωρεάν.</span>
  </span>
  <span className="care-btn">Δες πώς →</span>
</a>

// A short promo card for the ΥΓΕΙΑ and contact pages
export const CareAppCard = () => <a className="card band" href={href('careapp')}>
  <span className="tag">NN CareApp · 2 χρόνια χωρίς κόστος</span><h2>Γιατρός στο κινητό σου, 24/7</h2>
  <p>Video call με γενικό γιατρό, online ραντεβού με παιδίατρο και επείγουσα μεταφορά. Την αίτηση τη συμπληρώνουμε μαζί, δωρεάν.</p>
  <span className="more">Δες πώς →</span></a>
