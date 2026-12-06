// Shared by the questionnaire page (src/Quiz.tsx) and the lead function, so the order of needs
// and the personal text are identical on screen and in the email. No imports on purpose.

export type A = Record<string, string | string[] | number>
export type Deck = 'ygeia' | 'zoi' | 'apotamieusi'

export const WORD: Record<Deck, string> = { ygeia: 'ΥΓΕΙΑ', zoi: 'ΖΩΗ', apotamieusi: 'ΑΠΟΤΑΜΙΕΥΣΗ' }

// Scoring ported from the questionnaire engine (DATA.scoring): identical points, so the order of needs is the same
const S = {
  fund: { none: 40, little: 28, enough: 11, fully: 0 } as Record<string, number>,
  mild: { local_pub: 0, city_pub: 7, local_priv: 20, big_priv: 30 } as Record<string, number>,
  severe: { local_pub: 0, city_pub: 7, local_priv: 14, big_priv: 30, abroad: 30 } as Record<string, number>,
  marital: { single: 0, married: 7, divorced: 0, widowed: 9, single_parent: 9 } as Record<string, number>,
  children: { 0: 0, 1: 6, 2: 9, 3: 13 } as Record<string, number>,
  capital: { '50k': 15, '100k': 25, '150k': 30, '200k': 28 } as Record<string, number>,
  pension: { none: 59, small: 41, adequate: 19, big: 4 } as Record<string, number>,
  savings: { no: 30, soon: 30, family: 13, yes: 0 } as Record<string, number>,
}
export const str = (v: A[string] | undefined) => String(v ?? '')
const list = (v: A[string] | undefined) => (Array.isArray(v) ? v : [])

export function scores(a: A) {
  const needs = list(a.uncovered_needs)
  const health = (S.fund[str(a.fund_satisfaction)] ?? 0) + (S.mild[str(a.hospital_mild)] ?? 0) + (S.severe[str(a.hospital_severe)] ?? 0)
  const life = (S.marital[str(a.marital_status)] ?? 0) + (S.children[str(a.children || '0')] ?? 0) + (a.income_concern === 'yes' ? 32 : 0)
    + Math.min(needs.length * 4, 16) + (S.capital[str(a.life_capital)] ?? 0)
  const retirement = (S.pension[str(a.pension_estimate)] ?? 0) + (S.savings[str(a.savings_plan)] ?? 0) + (Number(a.age) > 40 ? 11 : 0)
  return { health, life, retirement }
}

const KEYS: [keyof ReturnType<typeof scores>, Deck][] = [['health', 'ygeia'], ['life', 'zoi'], ['retirement', 'apotamieusi']]
export const THEMES: Deck[] = ['ygeia', 'zoi', 'apotamieusi']
// A questionnaire started from one topic page (?thema=zoi) is about that need only
export const thema = (a: A): Deck | null => (THEMES.includes(a.thema as Deck) ? (a.thema as Deck) : null)
export const rank = (a: A) => { const s = scores(a), t = thema(a); return KEYS.filter(([, d]) => !t || d === t).map(([k, d]) => ({ k, d, score: s[k] })).sort((x, y) => y.score - x.score) }

export function reasons(d: Deck, a: A) {
  const out: string[] = [], needs = list(a.uncovered_needs)
  if (d === 'ygeia') {
    if (['none', 'little'].includes(str(a.fund_satisfaction))) out.push('Νιώθεις ότι υπάρχουν κενά στα έξοδα υγείας.')
    if (['big_priv', 'abroad'].includes(str(a.hospital_severe))) out.push('Για κάτι σοβαρό θέλεις να διαλέγεις εσύ πού θα πας.')
    if (a.ci_pref && a.ci_pref !== 'none') out.push('Θέλεις ένα ποσό στο χέρι, αν εμφανιστεί σοβαρή ασθένεια.')
    if (a.coverage_scope === 'family') out.push('Θέλεις να είναι καλυμμένη όλη η οικογένεια.')
    if (a.hospital_allowance === 'yes') out.push('Ένα ποσό για κάθε μέρα στο νοσοκομείο θα σε βοηθούσε.')
    if (!out.length) out.push('Ένα θέμα υγείας δεν το διαλέγει κανείς. Καλό είναι να ξέρεις από πριν τι καλύπτεται.')
  } else if (d === 'zoi') {
    if (a.income_concern === 'yes') out.push('Εσύ φέρνεις το βασικό εισόδημα στο σπίτι.')
    if (Number(a.children || 0) > 0) out.push('Έχεις παιδιά που στηρίζονται σε σένα.')
    if (needs.includes('mortgage')) out.push('Θέλεις να μη μείνει ακάλυπτο το σπίτι.')
    if (needs.includes('education')) out.push('Θέλεις να είναι σίγουρες οι σπουδές των παιδιών.')
    if (needs.includes('spouse_income')) out.push('Θέλεις να συνεχίσει κανονικά η καθημερινότητα των δικών σου.')
    if (!out.length) out.push('Ένα «δίχτυ» για τους δικούς σου, αν συμβεί κάτι απρόοπτο.')
  } else {
    if (['none', 'small'].includes(str(a.pension_estimate))) out.push('Δεν περιμένεις ότι η σύνταξη θα σου φτάνει.')
    if (['soon', 'no'].includes(str(a.savings_plan))) out.push('Θέλεις να ξεκινήσεις να βάζεις χρήματα στην άκρη.')
    if (a.target_amount && a.target_amount !== 'none') out.push(`Έχεις έναν στόχο για τα επόμενα ${a.target_years ?? 15} χρόνια.`)
    if (!out.length) out.push('Λίγα χρήματα κάθε μήνα, με σταθερότητα, κάνουν μεγάλη διαφορά με τα χρόνια.')
  }
  return out
}

// The personal text. Every sentence was approved in advance; the answers only choose which ones appear.
// Only numbers the visitor gave (number of children, years of the goal) are repeated back, never amounts or program names.
const KIDS: Record<string, string> = { '1': 'ένα παιδί', '2': 'δύο παιδιά', '3': 'τρία παιδιά ή περισσότερα' }

function profile(a: A): string | null {
  const kids = Number(a.children || 0)
  if (a.marital_status === 'single_parent') return 'Μεγαλώνεις τα παιδιά σου χωρίς δεύτερο γονιό δίπλα σου. Όλα στηρίζονται σε σένα, γι\' αυτό μετράει διπλά η προστασία σου.'
  if (kids > 0) return `Έχεις ${KIDS[String(Math.min(kids, 3))]}. Για πολλά χρόνια θα χρειάζονται εσένα και το εισόδημά σου κάθε μήνα.`
  if (a.marital_status === 'married') return 'Μοιράζεσαι τη ζωή σου με κάποιον. Ό,τι αποφασίζεις τον αφορά κι εκείνον.'
  if (a.occupation === 'freelancer') return 'Η δουλειά σου στηρίζεται σε σένα. Αν σταματήσεις εσύ, σταματά και το εισόδημα.'
  if (a.occupation === 'retired') return 'Μετά από χρόνια δουλειάς, αξίζει να ξέρεις ότι έχεις προστασία.'
  if (a.marital_status === 'single' || a.marital_status === 'divorced') return 'Αυτή τη στιγμή αποφασίζεις μόνο για σένα. Έχεις την άνεση να ξεκινήσεις απλά και από νωρίς.'
  return null
}

function need(d: Deck, a: A): string[] {
  const out: string[] = [], n = list(a.uncovered_needs)
  if (d === 'ygeia') {
    if (['none', 'little'].includes(str(a.fund_satisfaction))) out.push('Μου είπες ότι δεν νιώθεις σιγουριά για τα έξοδα ενός θέματος υγείας. Είναι το σημείο που αξίζει να δούμε πρώτο.')
    else if (a.ci_pref && a.ci_pref !== 'none') out.push('Σκέφτεσαι και τι θα γινόταν αν προκύψει κάτι σοβαρό. Είναι σωστή σκέψη.')
    else if (['enough', 'fully'].includes(str(a.fund_satisfaction))) out.push('Έχεις ήδη μια αρκετά καλή κάλυψη. Αξίζει να ελέγξουμε μαζί αν ταιριάζει ακόμα στη ζωή σου.')
    else out.push('Ένα θέμα υγείας δεν το διαλέγει κανείς. Είναι καλό να ξέρεις από πριν τι καλύπτεται.')
  } else if (d === 'zoi') {
    if (a.income_concern === 'yes') out.push('Μου είπες ότι αν δεν μπορούσες να δουλέψεις, το σπίτι θα δυσκολευόταν. Αυτό είναι το κενό που αξίζει να κλείσει πρώτο.')
    else if (n.includes('mortgage')) out.push('Σε απασχολεί το δάνειο ή το ενοίκιο, η υποχρέωση που δεν περιμένει.')
    else if (n.includes('education')) out.push('Θέλεις οι σπουδές των παιδιών σου να μείνουν ασφαλείς.')
    else out.push('Ένα «δίχτυ» για τους δικούς σου, αν συμβεί κάτι απρόοπτο.')
  } else {
    if (['none', 'small'].includes(str(a.pension_estimate))) out.push('Μου είπες ότι ανησυχείς πώς θα είσαι οικονομικά όταν σταματήσεις να δουλεύεις. Όσο νωρίτερα ξεκινήσεις, τόσο πιο ανάλαφρο είναι το ποσό που χρειάζεται κάθε μήνα.')
    else if (['soon', 'no'].includes(str(a.savings_plan))) out.push('Δεν βάζεις ακόμα κάτι στην άκρη. Ένα μικρό ποσό κάθε μήνα, από νωρίς, έχει περισσότερο χρόνο να δουλέψει για σένα.')
    else if (a.savings_plan === 'yes') out.push('Ήδη βάζεις στην άκρη, και αυτό είναι μεγάλο βήμα. Θα δούμε αν ο στόχος σου και ο χρόνος σου ταιριάζουν.')
    else out.push('Λίγα χρήματα κάθε μήνα, με σταθερότητα, κάνουν μεγάλη διαφορά με τα χρόνια.')
    if (a.target_amount && a.target_amount !== 'none' && a.target_years) out.push(`Έβαλες στόχο σε ${Number(a.target_years)} χρόνια. Ο χρόνος είναι ο μεγαλύτερος σύμμαχός σου.`)
  }
  return out
}

const HEART: Record<Deck, string> = {
  ygeia: 'Η υγεία δεν περιμένει να είμαστε έτοιμοι. Αξίζει να ξέρεις ότι, αν χρειαστεί, θα σταθείς εσύ στα πόδια σου και θα μείνεις και δίπλα στους δικούς σου.',
  zoi: 'Όσα κάνεις κάθε μέρα για το σπίτι και τους δικούς σου αξίζει να συνεχιστούν, ό,τι κι αν γίνει.',
  apotamieusi: 'Κάθε μήνα που βάζεις κάτι στην άκρη είναι ένα μικρό δώρο στον εαυτό σου του μέλλοντος.',
}
const CLOSING = 'Δεν χρειάζεται να τα λύσουμε όλα σήμερα. Ξεκινάμε από το πρώτο, μαζί, και εσύ αποφασίζεις.'

// One continuous text: the approved sentences are only joined with small linking words, in three paragraphs
// (what the answers say, what matters beyond the facts, and the closing).
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
function join(parts: string[]) {
  return parts.map((t, i) => {
    if (i === 0) return t
    if (t.startsWith('Μου είπες ότι ')) return i === 1 ? 'Και μου είπες ότι ' + t.slice(14) : 'Λες επίσης ότι ' + t.slice(14)
    return (i % 2 === 1 ? 'Και ' : 'Επιπλέον, ') + lower(t)
  }).join(' ')
}

export function letter(a: A): string[] {
  const r = rank(a), top = r[0], second = r[1]
  const parts: string[] = []
  const p = profile(a)
  if (p) parts.push(p)
  parts.push(...need(top.d, a))
  if (second && second.score >= 45) parts.push(need(second.d, a)[0])
  return [join(parts), 'Και πέρα από τη λογική, ' + lower(HEART[top.d]), CLOSING]
}
