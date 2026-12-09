// Life cover calculator ("Πόση ασφάλεια ζωής χρειάζομαι;"), shared by the page (src/Tools.tsx) and the lead function, so the numbers and sentences on screen and in the email are the same.
// No imports on purpose. Every amount is written by the visitor; nothing is assumed about programs or prices.

export type Kal = { income: number; years: number; share: number; debts: number; kids: number; have: number }

const num = (v: unknown, lo: number, hi: number, def = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def }

export function sanitize(raw: unknown): Kal | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  return { income: num(r.income, 0, 99999), years: num(r.years, 1, 30, 15), share: [50, 75, 100].includes(Number(r.share)) ? Number(r.share) : 75, debts: num(r.debts, 0, 9999999), kids: num(r.kids, 0, 9999999), have: num(r.have, 0, 9999999) }
}

// Needs approach in today's money: the family's income for the chosen years, plus debts to clear and money set aside
// for the children, minus what already exists. Returns are assumed to roughly offset inflation, so neither is applied.
export function calc(k: Kal) {
  const income = k.income * 12 * k.years * (k.share / 100)
  const need = income + k.debts + k.kids
  const capital = Math.max(0, need - k.have)
  return { income, need, capital, covered: k.have >= need && need > 0, times: k.income > 0 ? capital / (k.income * 12) : 0 }
}

const eur = (n: number) => (isFinite(n) ? Math.round(n) : 0).toLocaleString('el-GR') + ' €'
export const COVERED = 'Με όσα έχεις ήδη, οι δικοί σου είναι καλυμμένοι για όσα υπολόγισες. Αξίζει να το ξαναδούμε μαζί όταν αλλάξει κάτι στη ζωή σου: νέο παιδί, νέο σπίτι, νέα δουλειά.'
export const COST_NOTE = 'Το πόσο κοστίζει μια τέτοια κάλυψη εξαρτάται από την ηλικία, την υγεία και τη διάρκεια. Το βρίσκουμε μαζί, πάνω στα δικά σου νούμερα.'
export const FINE = "Ενδεικτικός υπολογισμός με τα ποσά που έγραψες εσύ, σε σημερινά χρήματα. Υποθέτουμε ότι η απόδοση των χρημάτων καλύπτει περίπου τον πληθωρισμό, γι' αυτό δεν προστίθεται κανένα από τα δύο. Δεν είναι προσφορά ούτε ασφαλιστική συμβουλή."
export const meaning = (k: Kal, capital: number) =>
  `αν λείψεις εσύ, με ένα κεφάλαιο ${eur(capital)} οι δικοί σου θα είχαν ${k.share === 100 ? 'όλο' : k.share === 75 ? 'τα 3/4 από' : 'το μισό από'} το εισόδημά σου για ${k.years} ${k.years === 1 ? 'χρόνο' : 'χρόνια'}${k.debts > 0 ? ', χωρίς δάνεια' : ''}${k.kids > 0 ? ' και με τα χρήματα για τα παιδιά στην άκρη' : ''}.`
