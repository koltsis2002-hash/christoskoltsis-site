import { type FormEvent, useEffect, useRef, useState } from 'react'
import { href } from './routes'
import { Topic } from './Decks'
import { ReviewLink } from './Reviews'
import { type A, type Deck, THEMES, WORD, letter, rank, reasons, scores, str } from '../supabase/functions/site-lead/needs'
import { SPREADS, calc as calcSavings, per, sanitize as sanitizeSavings, scenarios } from '../supabase/functions/site-lead/apotamieusi'
import type { CostView } from '../supabase/functions/site-lead/cost'

const eur = (n: number) => Math.round(n).toLocaleString('el-GR') + ' €'
const eur2 = (n: number) => n.toLocaleString('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'

const LEAD_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co/functions/v1/site-lead'
const PHONE = '6989118348'

type Opt = [string, string]
type Q = {
  id: string; part: string; q: string; hint?: string
  kind: 'one' | 'many' | 'range' | 'kids' | 'num'
  opts?: Opt[]; min?: number; max?: number; step?: number; unit?: string; def?: number
  show?: (a: A) => boolean
}

const HOSP: Opt[] = [['local_pub', 'Σε ένα κοντινό δημόσιο νοσοκομείο'], ['city_pub', 'Σε ένα μεγάλο δημόσιο νοσοκομείο της πόλης'], ['local_priv', 'Σε μια ιδιωτική κλινική κοντά μου'], ['big_priv', 'Σε ένα μεγάλο ιδιωτικό νοσοκομείο στη Θεσσαλονίκη ή στην Αθήνα']]
const hasFamily = (a: A) => a.marital_status === 'married' || Number(a.children || 0) > 0

// Same questions and stored values as the existing questionnaire, so its scoring and Christos's records stay comparable
const QS: Q[] = [
  { id: 'age', part: 'Εσύ', q: 'Πόσων χρονών είσαι;', kind: 'range', min: 18, max: 70, def: 35, unit: 'χρονών' },
  { id: 'marital_status', part: 'Εσύ', q: 'Ποια είναι η οικογενειακή σου κατάσταση;', kind: 'one', opts: [['single', 'Ελεύθερος/η'], ['married', 'Παντρεμένος/η ή σε συμβίωση'], ['divorced', 'Χωρισμένος/η'], ['widowed', 'Έχω χάσει τον/τη σύντροφό μου'], ['single_parent', 'Μεγαλώνω μόνος/η τα παιδιά μου']] },
  { id: 'spouse_age', part: 'Εσύ', q: 'Πόσων χρονών είναι ο/η σύντροφός σου;', kind: 'range', min: 18, max: 80, def: 35, unit: 'χρονών', show: a => a.marital_status === 'married' },
  { id: 'children', part: 'Εσύ', q: 'Έχεις παιδιά;', kind: 'one', opts: [['0', 'Όχι ακόμα'], ['1', '1 παιδί'], ['2', '2 παιδιά'], ['3', '3 ή περισσότερα']] },
  { id: 'kids_ages', part: 'Εσύ', q: 'Πόσων χρονών είναι τα παιδιά σου;', kind: 'kids', show: a => Number(a.children || 0) > 0 },
  { id: 'occupation', part: 'Εσύ', q: 'Με τι ασχολείσαι;', kind: 'one', opts: [['employee', 'Δουλεύω σε ιδιωτική εταιρεία'], ['civil_servant', 'Δουλεύω στο Δημόσιο'], ['freelancer', 'Έχω δική μου δουλειά ή είμαι ελεύθερος επαγγελματίας'], ['retired', 'Είμαι συνταξιούχος'], ['other', 'Κάτι άλλο']] },

  { id: 'fund_satisfaction', part: 'ygeia', q: 'Πόσο σίγουρος/η νιώθεις σήμερα για τα έξοδα ενός θέματος υγείας;', kind: 'one', opts: [['none', 'Καθόλου, με ανησυχεί αρκετά'], ['little', 'Λίγο, νομίζω ότι υπάρχουν κενά'], ['enough', 'Αρκετά, θα ήθελα μόνο κάποιες βελτιώσεις'], ['fully', 'Πολύ, νιώθω ότι είμαι καλυμμένος/η']] },
  { id: 'hospital_mild', part: 'ygeia', q: 'Για ένα απλό θέμα υγείας, πού θα ένιωθες πιο σίγουρος/η;', kind: 'one', opts: HOSP },
  { id: 'hospital_severe', part: 'ygeia', q: 'Για κάτι σοβαρό, πού θα ήθελες να βρίσκεσαι;', kind: 'one', opts: [...HOSP, ['abroad', 'Σε ένα εξειδικευμένο κέντρο στο εξωτερικό']] },
  { id: 'deductible_type', part: 'ygeia', q: 'Θα ήθελες να πληρώνεις ένα μέρος των εξόδων μόνος/η σου, για να είναι πιο χαμηλή η μηνιαία δόση;', hint: 'Αυτό λέγεται απαλλαγή: ένα ποσό που συμφωνούμε από πριν ότι το πληρώνεις εσύ, και τα υπόλοιπα τα καλύπτει το πρόγραμμα.', kind: 'one', opts: [['none', 'Όχι, θέλω να καλύπτονται όλα από την αρχή'], ['annual', 'Ναι, ένα ποσό μία φορά τον χρόνο'], ['per_incident', 'Ναι, ένα ποσό σε κάθε νοσηλεία, για την πιο χαμηλή δόση']] },
  { id: 'deductible_amount', part: 'ygeia', q: 'Πόσο μεγάλο να είναι αυτό το ποσό;', hint: 'Όσο μεγαλύτερο, τόσο πιο χαμηλή η μηνιαία δόση. Το ακριβές ποσό το βρίσκουμε μαζί.', kind: 'one', opts: [['300', 'Μικρό'], ['1500', 'Μεσαίο'], ['3000', 'Μεγάλο'], ['10000', 'Πολύ μεγάλο']], show: a => a.deductible_type === 'annual' },
  { id: 'deductible_amount', part: 'ygeia', q: 'Πόσο μεγάλο να είναι το ποσό σε κάθε νοσηλεία;', hint: 'Το ακριβές ποσό το βρίσκουμε μαζί.', kind: 'one', opts: [['500', 'Μικρό'], ['1500', 'Μεγαλύτερο']], show: a => a.deductible_type === 'per_incident' },
  { id: 'coverage_scope', part: 'ygeia', q: 'Ποιους θέλεις να καλύψουμε;', kind: 'one', opts: [['self', 'Μόνο εμένα'], ['family', 'Όλη την οικογένεια']], show: hasFamily },
  { id: 'ci_pref', part: 'ygeia', q: 'Αν εμφανιστεί μια σοβαρή ασθένεια, θα ήθελες να πάρεις κι ένα ποσό στο χέρι, για να σταθείς οικονομικά;', kind: 'one', opts: [['em31', 'Ναι, για όσο περισσότερες ασθένειες γίνεται'], ['em7', 'Ναι, για τις πιο βασικές (πιο οικονομικό)'], ['none', 'Όχι, δεν με απασχολεί τώρα']] },
  { id: 'hospital_allowance', part: 'ygeia', q: 'Θα σε βοηθούσε ένα ποσό για κάθε μέρα που μένεις στο νοσοκομείο, για τα μικροέξοδα;', kind: 'one', opts: [['yes', 'Ναι, με ενδιαφέρει'], ['no', 'Όχι, δεν το χρειάζομαι']] },

  { id: 'income_concern', part: 'zoi', q: 'Αν δεν μπορούσες να δουλέψεις για καιρό, ή αν έλειπες, θα δυσκολευόταν το σπίτι οικονομικά;', kind: 'one', opts: [['yes', 'Ναι, εγώ φέρνω το βασικό εισόδημα'], ['no', 'Όχι ιδιαίτερα, θα τα κατάφερναν']] },
  { id: 'uncovered_needs', part: 'zoi', q: 'Τι θα σε ανησυχούσε περισσότερο να μείνει ακάλυπτο;', hint: 'Διάλεξε όσα ισχύουν.', kind: 'many', opts: [['mortgage', 'Το δάνειο του σπιτιού ή το ενοίκιο'], ['education', 'Οι σπουδές των παιδιών'], ['spouse_income', 'Τα έξοδα της καθημερινότητας'], ['debts', 'Άλλες υποχρεώσεις']] },
  { id: 'life_capital', part: 'zoi', q: 'Πόσο δυνατό «δίχτυ» θα ήθελες να έχουν οι δικοί σου;', hint: 'Είναι ένα ποσό που παίρνουν οι δικοί σου αν συμβεί το χειρότερο, για να συνεχίσουν χωρίς οικονομικό άγχος. Το ακριβές ποσό το υπολογίζουμε μαζί.', kind: 'one', opts: [['50k', 'Μια βασική στήριξη'], ['100k', 'Μια ισορροπημένη προστασία'], ['150k', 'Μια δυνατή κάλυψη'], ['200k', 'Όσο πιο πλήρη γίνεται']] },

  { id: 'pension_estimate', part: 'apotamieusi', q: 'Όταν βγεις στη σύνταξη, πώς πιστεύεις ότι θα είσαι οικονομικά;', kind: 'one', opts: [['none', 'Δύσκολα, δεν υπολογίζω σε σύνταξη'], ['small', 'Όχι καλά, δεν θα μου φτάνει'], ['adequate', 'Εντάξει, θα καλύπτω τα βασικά'], ['big', 'Πολύ καλά, θα ζω άνετα']] },
  { id: 'savings_plan', part: 'apotamieusi', q: 'Βάζεις ήδη χρήματα στην άκρη για το μέλλον;', kind: 'one', opts: [['yes', 'Ναι, έχω ήδη ένα πρόγραμμα αποταμίευσης'], ['soon', 'Όχι ακόμα, αλλά θέλω να ξεκινήσω'], ['family', 'Στηρίζομαι στην οικογένεια ή σε άλλα έσοδα (π.χ. ενοίκια)'], ['no', 'Όχι, δεν το έχω σκεφτεί ακόμα']] },
  { id: 'savings_view', part: 'apotamieusi', q: 'Πώς θα θέλεις να το δούμε;', kind: 'one', opts: [['goal', 'Έχω στόχο: ένα ποσό σε κάποια χρόνια'], ['monthly', 'Ξέρω πόσα μπορώ να βάζω κάθε μήνα']] },
  { id: 'target_amount', part: 'apotamieusi', show: a => a.savings_view === 'goal', q: 'Πόσα θα ήθελες να έχεις μαζέψει;', hint: 'Είναι ο δικός σου στόχος. Θα δούμε μαζί πώς φτάνεις εκεί.', kind: 'one', opts: [['20000', '20.000 €'], ['50000', '50.000 €'], ['100000', '100.000 €'], ['200000', '200.000 € ή περισσότερα'], ['none', 'Δεν με απασχολεί τώρα']] },
  { id: 'target_years', part: 'apotamieusi', q: 'Σε πόσα χρόνια;', hint: 'Γράψε έναν αριθμό από 10 έως 60. Ο χρόνος είναι ο μεγαλύτερος σύμμαχός σου.', kind: 'num', min: 10, max: 60, unit: 'χρόνια', show: a => a.savings_view === 'monthly' || (a.savings_view === 'goal' && !!a.target_amount && a.target_amount !== 'none') },
  { id: 'monthly_budget', part: 'Τέλος', q: 'Πόσα θα μπορούσες να διαθέτεις άνετα κάθε μήνα;', hint: 'Ένα ποσό που δεν σε πιέζει. Από αυτό ξεκινάμε, και μπορεί να αλλάξει όποτε θέλεις.', kind: 'range', min: 100, max: 2000, step: 10, def: 200, unit: '€ τον μήνα' },
  { id: 'pay_freq', part: 'Τέλος', q: 'Πώς θα προτιμούσες να πληρώνεις την αποταμίευση;', hint: 'Το ποσό κάθε πληρωμής προσαρμόζεται ανάλογα.', kind: 'one', opts: [['1', 'Κάθε μήνα'], ['3', 'Κάθε τρίμηνο'], ['6', 'Κάθε εξάμηνο'], ['12', 'Κάθε χρόνο']], show: a => !!a.savings_view },
]

const label = (id: string, v: A[string] | undefined) => {
  const q = QS.find(x => x.id === id && x.opts?.some(([k]) => k === v))
  return q?.opts?.find(([k]) => k === v)?.[1] ?? str(v)
}
// The questions for one topic: the profile questions that set the price, that topic's questions and the monthly amount.
// Savings only need the age from the profile.
const forTopic = (q: Q, t: Deck | null) => !t || q.part === t || q.part === 'Τέλος' || (q.part === 'Εσύ' && (t !== 'apotamieusi' || q.id === 'age'))
const INTRO: Record<Deck, string> = {
  ygeia: 'Λίγες ερωτήσεις μόνο για την υγεία, μία τη φορά. Στο τέλος σου στέλνω τα αποτελέσματα στο email. Χωρίς υποχρέωση.',
  zoi: 'Λίγες ερωτήσεις μόνο για την ασφάλεια ζωής, μία τη φορά. Στο τέλος σου στέλνω τα αποτελέσματα στο email. Χωρίς υποχρέωση.',
  apotamieusi: 'Λίγες ερωτήσεις μόνο για την αποταμίευση, μία τη φορά. Στο τέλος βλέπεις πόσα μαζεύεις και πόσα χρειάζεσαι τον μήνα για τον στόχο σου, και σου τα στέλνω και στο email. Χωρίς υποχρέωση.',
}

// Plain-text summary for Christos (Telegram / JARVIS); the visitor never sees it
function summary(a: A, t: Deck | null) {
  const s = scores(a), r = rank(a)
  const kids = Array.isArray(a.kids_ages) && a.kids_ages.length ? ` (${a.kids_ages.join(', ')})` : ''
  const ded = a.deductible_type === 'none' ? 'χωρίς απαλλαγή' : `${label('deductible_type', a.deductible_type)} · ${str(a.deductible_amount)}€`
  const lines = [
    `Ανάγκες: ${r.map((x, i) => `${i + 1}) ${x.d === 'ygeia' ? 'ΥΓΕΙΑ' : x.d === 'zoi' ? 'ΖΩΗ' : 'ΑΠΟΤΑΜΙΕΥΣΗ'}`).join(' ')} · scores Υ${s.health}/Ζ${s.life}/Σ${s.retirement}`,
    `Προφίλ: ${a.age} χρονών · ${label('marital_status', a.marital_status)}${a.spouse_age ? ` (σύντροφος ${a.spouse_age})` : ''} · παιδιά ${a.children ?? 0}${kids} · ${label('occupation', a.occupation)}`,
    `Υγεία: ${label('fund_satisfaction', a.fund_satisfaction)} · απλό: ${label('hospital_mild', a.hospital_mild)} · σοβαρό: ${label('hospital_severe', a.hospital_severe)} · ${ded}${a.coverage_scope ? ' · ' + label('coverage_scope', a.coverage_scope) : ''} · σοβαρή ασθένεια: ${label('ci_pref', a.ci_pref)} · ημερήσιο: ${label('hospital_allowance', a.hospital_allowance)}`,
    `Ζωή: ${label('income_concern', a.income_concern)} · ${(Array.isArray(a.uncovered_needs) ? a.uncovered_needs : []).map(v => label('uncovered_needs', v)).join(', ') || '—'} · κεφάλαιο ${str(a.life_capital)}`,
    `Αποταμίευση: ${label('pension_estimate', a.pension_estimate)} · ${label('savings_plan', a.savings_plan)} · στόχος ${a.target_amount === 'none' ? '—' : `${str(a.target_amount)}€ σε ${a.target_years ?? 15} χρόνια`}`,
    `Μηνιαίο ποσό: ${a.monthly_budget}€${a.pay_freq && a.pay_freq !== '1' ? ` · πληρωμή ανά ${a.pay_freq} μήνες` : ''}`,
  ]
  return (t ? [`Μόνο ${WORD[t]}`, lines[1], lines[{ ygeia: 2, zoi: 3, apotamieusi: 4 }[t]], lines[5]] : lines).join('\n')
}

// `theme` fixes the topic (used inside the ΥΓΕΙΑ / ΖΩΗ / ΑΠΟΤΑΜΙΕΥΣΗ pages); without it the topic comes from ?thema= on /erotimatologio/
export function QuizPage({ theme, embedded }: { theme?: Deck; embedded?: boolean } = {}) {
  const [a, setA] = useState<A>({})
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'q' | 'contact' | 'done'>('q')
  const [f, setF] = useState({ name: '', email: '', phone: '', consent: false, website: '' })
  const [sent, setSent] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [price, setPrice] = useState<CostView | null>(null)
  const [dev, setDev] = useState(1)
  const [t0] = useState(() => Date.now())
  const timer = useRef<number>(undefined)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  // ?thema=zoi (also after the # in the single-file preview) keeps only that topic's questions
  const [t, setT] = useState<Deck | null>(null)
  // No dependency list: a link from one topic to the full questionnaire keeps this page mounted, so it re-checks after every render
  useEffect(() => {
    const v = (theme ?? new URLSearchParams(location.search || location.hash.split('?')[1] || '').get('thema')) as Deck
    const nt = THEMES.includes(v) ? v : null
    if (nt !== t) { setT(nt); setA({}); setI(0); setPhase('q'); setSent('idle'); setPrice(null) }
  })

  const list = QS.filter(q => forTopic(q, t) && (!q.show || q.show(a)))
  const q = list[Math.min(i, list.length - 1)]
  const val = a[q.id] ?? q.def
  const kidsN = Math.min(Number(a.children || 0), 3)
  const kidsAges = Array.isArray(a.kids_ages) ? a.kids_ages : []
  const numOk = (v: A[string] | undefined) => /^\d+$/.test(str(v)) && Number(v) >= (q.min ?? 0) && Number(v) <= (q.max ?? 1e9)
  const ok = q.kind === 'num' ? numOk(val) : q.kind === 'many' ? Array.isArray(val) && val.length > 0 : q.kind === 'kids' ? kidsAges.length === kidsN && kidsAges.every(x => x !== '' && Number(x) >= 0 && Number(x) <= 40) : val !== undefined && val !== ''
  const total = list.length + 1, at = phase === 'q' ? i : list.length

  const scroll = () => requestAnimationFrame(() => (document.querySelector('.qz') ?? top.current)?.scrollIntoView({
    block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
  const next = () => {
    clearTimeout(timer.current)
    if (!ok) return
    if (q.kind === 'range' && a[q.id] === undefined) setA(o => ({ ...o, [q.id]: q.def! }))
    if (i + 1 < list.length) setI(i + 1); else setPhase('contact')
    scroll()
  }
  const back = () => { clearTimeout(timer.current); if (phase === 'contact') setPhase('q'); else setI(Math.max(0, i - 1)); scroll() }
  const pick = (v: string) => {
    // Changing an answer that controls follow-up questions clears the stale follow-ups
    const reset: A = a[q.id] === v ? {} : q.id === 'deductible_type' ? { deductible_amount: '' } : q.id === 'children' ? { kids_ages: [] } : {}
    const na = { ...a, ...reset, [q.id]: v }
    setA(na)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      if (i + 1 < QS.filter(x => forTopic(x, t) && (!x.show || x.show(na))).length) setI(i + 1); else setPhase('contact')
      scroll()
    }, 320)
  }
  const toggle = (v: string) => { const cur = Array.isArray(val) ? val : []; setA(o => ({ ...o, [q.id]: cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v] })) }
  const setKid = (j: number, v: string) => { const ages = Array.from({ length: kidsN }, (_, n) => kidsAges[n] ?? ''); ages[j] = v.replace(/\D/g, '').slice(0, 2); setA(o => ({ ...o, kids_ages: ages })) }

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())
  const digits = f.phone.replace(/\D/g, '')
  // ΥΓΕΙΑ and ΖΩΗ (and the full questionnaire) send an indicative price by email, so the phone is required there
  const priced = t !== 'apotamieusi'
  const contactOk = f.name.trim().length > 1 && emailOk && digits.length >= 10 && f.consent
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!contactOk || sent === 'sending') return
    const full: A = { ...Object.fromEntries(Object.entries({ ...Object.fromEntries(list.filter(x => x.kind === 'range').map(x => [x.id, x.def!])), ...a }).filter(([k]) => list.some(x => x.id === k))), ...(t ? { thema: t } : {}) }
    setA(full); setSent('sending')
    try {
      const r = await fetch(LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), consent: f.consent, website: f.website,
        topic: t ? `Ερωτηματολόγιο ${WORD[t]}` : 'Ερωτηματολόγιο αναγκών', source: 'erotimatologio', message: summary(full, t), answers: { ...full, scores: scores(full) }, elapsed_ms: Date.now() - t0 }) })
      const j = await r.json().catch(() => ({}))
      setSent(r.ok && j.ok ? 'ok' : 'err'); setPrice(r.ok && j.ok && j.cost ? j.cost : null)
    } catch { setSent('err') }
    setPhase('done'); scroll()
  }
  const restart = () => { setA({}); setI(0); setPhase('q'); setSent('idle'); setPrice(null); scroll() }

  if (phase === 'done') {
    const r = rank(a), L = letter(a), calm = r[0].score < 45, first = f.name.trim().split(' ')[0]
    // Same figures and sentences as the email: the visitor's own goal and monthly amount (on the full questionnaire only when there is a goal)
    const sv = t === 'apotamieusi' || (!t && r.some(x => x.d === 'apotamieusi')) ? sanitizeSavings(a) : null
    const showBud = !!sv && (t === 'apotamieusi' || sv.mode === 'monthly')
    const sr = sv && (showBud || sv.target) ? calcSavings(sv) : null
    const sc = sv && sr ? scenarios(sv, SPREADS[dev]) : null
    const yrs = sv ? `${sv.years} ${sv.years === 1 ? 'χρόνο' : 'χρόνια'}` : ''
    return <div ref={top} className="quiz" id={embedded ? 'erotiseis-thema' : undefined}>
      <span className="tag">Τα αποτελέσματά σου</span>
      {embedded ? <h2 className="quiz-h">{first}, {calm ? <em>είσαι σε καλό δρόμο</em> : <em>από εδώ ξεκινάμε</em>}</h2> : <h1>{first}, {calm ? <em>είσαι σε καλό δρόμο</em> : <em>από εδώ ξεκινάμε</em>}</h1>}
      <p className="lead">{t ? 'Αυτό βγαίνει από τις απαντήσεις σου:' : calm ? 'Δεν βλέπω κάτι επείγον σήμερα. Οι ανάγκες σου, με τη σειρά που βγήκαν:' : 'Με βάση τις απαντήσεις σου, οι ανάγκες σου μπαίνουν με αυτή τη σειρά:'}</p>
      <div className="need-res">{r.map((x, j) => <div key={x.k} className={'card' + (j === 0 && !calm ? ' first' : '')}>
        {!t && <span className="rank">{j + 1}η ανάγκη</span>}<Topic k={x.d} />
        <ul>{reasons(x.d, a).map(t => <li key={t}>{t}</li>)}</ul>
        <a className="learn" href={href(x.d)}>Μάθε για αυτήν →</a></div>)}</div>
      {price && <section className="card cost-res">
        <span className="tag">ΕΝΔΕΙΚΤΙΚΟ ΚΟΣΤΟΣ · ΜΠΟΡΕΙ ΝΑ ΔΙΑΦΕΡΕΙ ΣΤΟ ΤΕΛΙΚΟ ΠΡΟΓΡΑΜΜΑ</span>
        <ul className="cost-rows">{price.rows.map(x => <li key={x.need}><Topic k={x.need} sm /><span className="small">{x.who}</span><b>{eur2(x.monthly)}<small> /μήνα</small></b></li>)}</ul>
        <div className="cost-total"><span>Σύνολο, ενδεικτικά</span><b>{eur2(price.total)}</b><span>/μήνα · περίπου {price.annual.toLocaleString('el-GR')} € τον χρόνο</span></div>
        <div className="note">{price.note}</div>
        <p className="small">{price.fine}</p>
      </section>}
      {sv && sr && <section className="card sav-res">
        <span className="tag">Η ΑΠΟΤΑΜΙΕΥΣΗ ΣΟΥ</span>
        <p className="small">Σε {yrs}</p>
        <div className="pills3">
          {sv.target && sr.monthly !== null && <><div><small>Ο στόχος σου</small><b>{eur(sv.target)}</b></div><div className="hot"><small>Βάλε στην άκρη</small><b>{eur(sr.monthly)}</b><span>/μήνα</span></div></>}
          {showBud && <div className={sv.target ? '' : 'hot'}><small>Με {eur(sv.budget)} /μήνα</small><b>{eur(sr.fromBudget)}</b></div>}
        </div>
        {sc && <div className="sc-tabs" role="group" aria-label="Πόσο μπορεί να κινηθεί η απόδοση">{['Μικρή διακύμανση', 'Μέτρια διακύμανση', 'Μεγάλη διακύμανση'].map((k, i) => <button type="button" key={k} className={'chip' + (i === dev ? ' on' : '')} aria-pressed={i === dev} onClick={() => setDev(i)}>{k}</button>)}</div>}
        {sc && sv.target && <><p className="small">Για τον στόχο σου, τι να βάζεις τον μήνα:</p><div className="sc3">{['Χαμηλό σενάριο', 'Μεσαίο σενάριο', 'Υψηλό σενάριο'].map((k, i) => <div key={k} className={i === 1 ? 'mid' : ''}><small>{k}</small><b>{eur(sc[i].monthly!)}<span> /μήνα</span></b></div>)}</div>
          <p className="small">Χρειάζεσαι από {eur(sc[2].monthly!)} ως {eur(sc[0].monthly!)} τον μήνα, ανάλογα με το σενάριο.</p></>}
        {sc && showBud && <><p className="small">Με {eur(sv.budget)} τον μήνα, σε {yrs} μαζεύεις:</p><div className="sc3">{['Χαμηλό σενάριο', 'Μεσαίο σενάριο', 'Υψηλό σενάριο'].map((k, i) => <div key={k} className={i === 1 ? 'mid' : ''}><small>{k}</small><b>{eur(sc[i].fromBudget)}</b></div>)}</div>
          <p className="small">Δηλαδή από περίπου {eur(sc[0].fromBudget)} ως {eur(sc[2].fromBudget)}.</p></>}
        {sv.target && sr.monthly !== null && <p>Για να μαζέψεις {eur(sv.target)} σε {yrs}, χρειάζεται να βάζεις περίπου {eur(sr.monthly)} τον μήνα{sv.freq > 1 && <> ({per(sr.monthly, sv.freq)})</>}. Σε σημερινά χρήματα, τα {eur(sv.target)} τότε αξίζουν περίπου {eur(sr.targetToday!)}.</p>}
        {showBud && <p>Με τα {eur(sv.budget)} τον μήνα{sv.freq > 1 && <> ({per(sv.budget, sv.freq)})</>} που μου είπες, σε {yrs} βάζεις {eur(sr.paidIn)} και μαζεύεις περίπου {eur(sr.fromBudget)}.</p>}
        {sr.delayMonthly !== null && <div className="note">Αν ξεκινήσεις {sr.delayYears} {sr.delayYears === 1 ? 'χρόνο' : 'χρόνια'} αργότερα, για τον ίδιο στόχο χρειάζεσαι {eur(sr.delayMonthly)} τον μήνα αντί για {eur(sr.monthly!)}.</div>}
        <p className="small">Ενδεικτικός υπολογισμός με τα ποσά που έδωσες εσύ, το μεσαίο σενάριο απόδοσης και ένα εύρος γύρω από αυτό (χαμηλό και υψηλό), μετά τις χρεώσεις. Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή.</p>
      </section>}
      <div className="note">Είναι μια πρώτη εικόνα από τις απαντήσεις σου. Το πρόγραμμα και το κόστος τα βρίσκουμε μαζί, πάνω σε ό,τι σου ταιριάζει.{t && <> Θες να δεις και τις άλλες ανάγκες σου; <a href={href('erotimatologio')}>Κάνε όλο το ερωτηματολόγιο</a>.</>}</div>
      <section className="card letter">
        <span className="tag">Για σένα, {first}</span>
        {L.map(par => <p key={par}>{par}</p>)}
      </section>
      <div className="card cta"><h2>Ας τα πούμε από κοντά</h2>
        <p>{sent === 'ok' ? (digits ? `Έλαβα τις απαντήσεις σου και θα σε καλέσω σύντομα. Θα σου έρθει και email με τα αποτελέσματα${priced ? ' και το ενδεικτικό κόστος' : ''}. Αν δεν το δεις σε λίγα λεπτά, κοίτα και στα ανεπιθύμητα.` : 'Έλαβα τις απαντήσεις σου. Θα σου έρθει και email με τα αποτελέσματα, και θα σου γράψω εγώ. Αν δεν το δεις σε λίγα λεπτά, κοίτα και στα ανεπιθύμητα.')
          : `Οι απαντήσεις δεν έφτασαν σε μένα από εδώ. Πάρε με στο ${PHONE} και τα λέμε.`}</p>
        <div className="actions"><a className="btn" href={'tel:' + PHONE}>Πάρε με τηλέφωνο</a><a className="btn ghost" href={href('epikoinonia')}>Κλείσε ραντεβού</a><button className="btn ghost" onClick={restart}>Από την αρχή</button></div></div>
      <ReviewLink />
    </div>
  }

  const part = phase === 'contact' ? 'Τέλος' : q.part
  return <div ref={top} className="quiz" id={embedded ? 'erotiseis-thema' : undefined}>
    <span className="tag">{t ? 'Ερωτηματολόγιο · 2 λεπτά' : 'Ερωτηματολόγιο · 5 λεπτά'}</span>
    {embedded ? <h2 className="quiz-h">Οι ερωτήσεις για σένα</h2> : t ? <h1><Topic k={t} /><span className="h1-sub">για σένα</span></h1> : <h1>Τι χρειάζεσαι <em>πραγματικά;</em></h1>}
    <p className="lead">{t ? INTRO[t] : 'Λίγες απλές ερωτήσεις, μία τη φορά. Στο τέλος βλέπεις ποια ανάγκη σου έρχεται πρώτη. Χωρίς υποχρέωση.'}</p>
    <div className="card stepper qz">
      <div className="qz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={at + 1} aria-label="Πρόοδος"><span style={{ width: `${((at + 1) / total) * 100}%` }} /></div>
      <div className="qz-part">{part === 'ygeia' || part === 'zoi' || part === 'apotamieusi' ? <Topic k={part} sm /> : <b>{part}</b>}<small>{at + 1} από {total}</small></div>
      {phase === 'q' ? <>
        <div className="q2"><div className="q2-t"><h2 id="qz-q">{q.q}</h2>
        {q.hint && <p className="qz-hint">{q.hint}</p>}</div>
        <div className="q2-a">
        {q.kind === 'one' && <div className="qz-opts" role="radiogroup" aria-labelledby="qz-q">{q.opts!.map(([v, l]) => <label className="pick" key={v}><input type="radio" name={q.id + i} checked={val === v} onChange={() => pick(v)} /><span>{l}</span></label>)}</div>}
        {q.kind === 'many' && <div className="qz-opts" role="group" aria-labelledby="qz-q">{q.opts!.map(([v, l]) => <label className="pick" key={v}><input type="checkbox" checked={Array.isArray(val) && val.includes(v)} onChange={() => toggle(v)} /><span>{l}</span></label>)}</div>}
        {q.kind === 'range' && <><div className="bigval">{q.unit?.startsWith('€') ? Number(val).toLocaleString('el-GR') + ' €' : val}<small>{q.unit?.startsWith('€') ? 'τον μήνα' : q.unit}</small></div>
          <div className="num-in"><input type="range" aria-labelledby="qz-q" min={q.min} max={q.max} step={q.step ?? 1} value={Number(val)} onChange={e => setA(o => ({ ...o, [q.id]: +e.target.value }))} /></div></>}
        {q.kind === 'num' && <div className="num-in"><input type="number" inputMode="numeric" aria-labelledby="qz-q" min={q.min} max={q.max} step={1} placeholder="π.χ. 15" value={str(val)} onChange={e => setA(o => ({ ...o, [q.id]: e.target.value }))} /><small className="qz-hint">{q.unit}</small></div>}
        {q.kind === 'kids' && <div className="qz-kids">{Array.from({ length: kidsN }, (_, j) => <label key={j}>{`${j + 1}ο παιδί`}<input inputMode="numeric" placeholder="π.χ. 6" value={kidsAges[j] ?? ''} onChange={e => setKid(j, e.target.value)} /></label>)}</div>}
        </div></div>
        <div className="actions">{i > 0 && <button className="btn ghost" onClick={back}>← Πίσω</button>}<button className="btn" disabled={!ok} onClick={next}>Επόμενο →</button></div>
      </> : <form onSubmit={submit} className="qz-form">
        <h2>Πού να σου στείλω τα αποτελέσματα;</h2>
        {priced && <p className="note">🔒 Το ενδεικτικό κόστος για {t ? <Topic k={t} sm /> : 'τις ανάγκες σου'} το βλέπεις αμέσως μαζί με τα αποτελέσματα, και σου έρχεται και στο email.</p>}
        <label>Όνομα<input autoComplete="name" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
        <label>Email<input type="email" inputMode="email" autoComplete="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
        {f.email.trim().length > 3 && !emailOk && <p className="small" role="alert">Έλεγξε το email, π.χ. onoma@gmail.com</p>}
        <label>Τηλέφωνο <small>(για να σε καλέσω και να το δούμε μαζί)</small><input type="tel" autoComplete="tel" required value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
        {digits.length > 0 && digits.length < 10 && <p className="small" role="alert">Το τηλέφωνο θέλει 10 ψηφία.</p>}
        <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => setF({ ...f, website: e.target.value })} /></label>
        <label className="check"><input type="checkbox" checked={f.consent} onChange={e => setF({ ...f, consent: e.target.checked })} /><span>Συμφωνώ να χρησιμοποιηθούν οι απαντήσεις και τα στοιχεία μου μόνο για να επικοινωνήσεις μαζί μου. <a href={href('aporrito')}>Απόρρητο</a></span></label>
        <div className="actions"><button type="button" className="btn ghost" onClick={back}>← Πίσω</button><button className="btn" disabled={!contactOk || sent === 'sending'}>{sent === 'sending' ? 'Αποστολή…' : 'Δες τα αποτελέσματα →'}</button></div>
      </form>}
    </div>
    <p className="small disclaimer">Οι απαντήσεις σου φτάνουν μόνο σε μένα, όταν πατήσεις «Δες τα αποτελέσματα».</p>
  </div>
}
