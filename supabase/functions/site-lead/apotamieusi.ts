// Savings goal, the same way as the studies and pension calculators: the visitor's own goal and monthly amount,
// grown with the NN Hellas middle scenario (after charges). No imports on purpose. Shown on the questionnaire result page and in the email, with no percentage on screen.

export const RETURN = 0.064, INF = 0.02
// The range is the middle scenario plus or minus a spread, like the JARVIS presentation (± 1%, ± 2%, ± 4%)
export const SPREADS = [0.01, 0.02, 0.04]

const num = (v: unknown, lo: number, hi: number, def: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def }

export type Sav = { target: number | null; years: number; budget: number; mode: 'goal' | 'monthly' | null }

export function sanitize(a: Record<string, unknown> | null): Sav | null {
  if (!a) return null
  const t = Number(a.target_amount)
  const target = Number.isFinite(t) && t >= 1000 ? Math.min(1e7, Math.round(t)) : null
  const mode = a.savings_view === 'goal' || a.savings_view === 'monthly' ? a.savings_view : null
  return { target: mode === 'monthly' ? null : target, years: num(a.target_years, 1, 60, 15), budget: num(a.monthly_budget, 10, 10000, 100), mode }
}

const grow = (monthly: number, months: number, rate = RETURN) => monthly * (Math.pow(1 + rate / 12, months) - 1) / (rate / 12)
const need = (target: number, months: number, rate = RETURN) => target * (rate / 12) / (Math.pow(1 + rate / 12, Math.max(1, months)) - 1)

// The same figures in the low, middle and high case, in that order
export function scenarios(s: Sav, spread = SPREADS[1]) {
  const n = s.years * 12
  return [RETURN - spread, RETURN, RETURN + spread].map((rate) => ({ fromBudget: grow(s.budget, n, rate), monthly: s.target ? need(s.target, n, rate) : null }))
}

export function calc(s: Sav) {
  const n = s.years * 12
  const delayYears = Math.min(5, s.years - 1)
  return {
    // What the visitor's own monthly amount becomes, and how much of it they put in
    fromBudget: grow(s.budget, n),
    paidIn: s.budget * n,
    // For a goal: the monthly amount it takes, the goal in today's money, and the cost of starting later
    monthly: s.target ? need(s.target, n) : null,
    targetToday: s.target ? s.target / Math.pow(1 + INF, s.years) : null,
    delayYears,
    delayMonthly: s.target && delayYears > 0 ? need(s.target, n - delayYears * 12) : null,
  }
}
