// Savings goal, the same way as the studies and pension calculators: the visitor's own goal and monthly amount,
// grown with the NN Hellas middle scenario (after charges). No imports on purpose. Shown on the questionnaire result page and in the email, with no percentage on screen.

export const RETURN = 0.064, INF = 0.02
// The range is the middle scenario plus or minus a spread, like the JARVIS presentation (± 1%, ± 2%, ± 4%)
export const SPREADS = [0.01, 0.02, 0.04]

const num = (v: unknown, lo: number, hi: number, def: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def }

export type Sav = { target: number | null; years: number; budget: number; mode: 'goal' | 'monthly' | null; freq: number }

// How often the visitor pays: every 1, 3, 6 or 12 months. The amount per payment is the monthly amount times that.
export const FREQS = [1, 3, 6, 12]
const PERIOD: Record<number, string> = { 1: 'κάθε μήνα', 3: 'κάθε τρίμηνο', 6: 'κάθε εξάμηνο', 12: 'κάθε χρόνο' }
export const per = (n: number, freq: number) => `${Math.round(n * freq).toLocaleString('el-GR')} € ${PERIOD[freq] ?? PERIOD[1]}`

export function sanitize(a: Record<string, unknown> | null): Sav | null {
  if (!a) return null
  const t = Number(a.target_amount)
  const target = Number.isFinite(t) && t >= 1000 ? Math.min(1e7, Math.round(t)) : null
  const mode = a.savings_view === 'goal' || a.savings_view === 'monthly' ? a.savings_view : null
  return { target: mode === 'monthly' ? null : target, years: num(a.target_years, 1, 60, 15), budget: num(a.monthly_budget, 10, 10000, 100), mode, freq: FREQS.includes(Number(a.pay_freq)) ? Number(a.pay_freq) : 1 }
}

// Each payment is made at the start of its period; with monthly payments this is the usual end-of-month annuity
const fac = (months: number, freq: number, rate: number) => { const i = rate / 12; let f = 0; for (let j = 0; j < months / freq; j++) f += freq * Math.pow(1 + i, months - 1 - j * freq); return f }
const grow = (monthly: number, months: number, freq: number, rate = RETURN) => monthly * fac(months, freq, rate)
const need = (target: number, months: number, freq: number, rate = RETURN) => target / fac(Math.max(freq, months), freq, rate)

// The same figures in the low, middle and high case, in that order
export function scenarios(s: Sav, spread = SPREADS[1]) {
  const n = s.years * 12
  return [RETURN - spread, RETURN, RETURN + spread].map((rate) => ({ fromBudget: grow(s.budget, n, s.freq, rate), monthly: s.target ? need(s.target, n, s.freq, rate) : null }))
}

export function calc(s: Sav) {
  const n = s.years * 12
  const delayYears = Math.min(5, s.years - 1)
  return {
    // What the visitor's own monthly amount becomes, and how much of it they put in
    fromBudget: grow(s.budget, n, s.freq),
    paidIn: s.budget * n,
    // For a goal: the monthly amount it takes, the goal in today's money, and the cost of starting later
    monthly: s.target ? need(s.target, n, s.freq) : null,
    targetToday: s.target ? s.target / Math.pow(1 + INF, s.years) : null,
    delayYears,
    delayMonthly: s.target && delayYears > 0 ? need(s.target, n - delayYears * 12, s.freq) : null,
  }
}
