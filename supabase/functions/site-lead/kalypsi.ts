// Life cover calculator ("Πόση ασφάλεια ζωής χρειάζομαι;"), shared by the page (src/Tools.tsx) and, later, the lead function.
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
