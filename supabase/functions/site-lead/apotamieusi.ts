// Savings goal, the same way as the JARVIS presentation: the visitor's own goal and monthly amount, grown month by month with the
// NN Hellas middle scenario after charges (annual charge on the account, a fixed fee and the cover cost), plus a range around it.
// No imports on purpose: the page, the email and the Telegram message all use this file, so they show the same amounts.
// Shown on the questionnaire result page and in the email, with no percentage on screen (the scenarios wait for NN Hellas approval).

export const RATE = 0.064, SPREADS = [0.01, 0.02, 0.04], ESCS = [2, 3, 5], MIN_MONTHLY = 50
// For a business: the share of the payments that may come back as lower tax. Never shown as a percentage; the accountant confirms it.
export const TAX = 0.22
const CHG = [0.025, 0.015], FEE = 25, COVER_LOAD = 1.1575, COVER_END = 85, INF = 0.02
const COVER: [number, number][] = [[600, 42.5], [1000, 65], [1500, 95], [2000, 125]]
export type Row = { y: number; paid: number; value: number }

// monthly: € τον μήνα τον 1ο χρόνο · every: κάθε πόσους μήνες πληρώνει (1, 3, 6, 12) · esc: αύξηση % τον χρόνο
export function project(monthly: number, years: number, age: number, every: number, esc: number, rate = RATE): Row[] {
  const g = Math.pow(1 + rate, 1 / 12) - 1
  const cover = COVER.reduce((c, [from, price]) => (monthly * 12 >= from ? price : c), 0)
  let value = 0, paid = 0, pay = monthly
  const rows: Row[] = [{ y: 0, paid: 0, value: 0 }]
  for (let y = 1; y <= years; y++) {
    const c = y <= 10 ? CHG[0] : CHG[1]
    const fixed = (FEE + (age + y - 1 < COVER_END ? cover * COVER_LOAD : 0)) / 12
    for (let m = 0; m < 12; m++) {
      if (m % every === 0) { value += pay * every; paid += pay * every }
      value = Math.max(value * (1 + g) - value * c / 12 - fixed, 0)
    }
    rows.push({ y, paid, value })
    pay *= 1 + esc / 100
  }
  return rows
}

// Για στόχο: το μικρότερο μηνιαίο ποσό (ανά 5 €) που φτάνει τον στόχο με το δοσμένο σενάριο
export function monthlyFor(target: number, years: number, age: number, every: number, esc: number, rate = RATE) {
  const end = (m: number) => project(m, years, age, every, esc, rate)[years].value
  let lo = MIN_MONTHLY, hi = Math.max(MIN_MONTHLY, target)
  if (end(lo) >= target) return lo
  for (let i = 0; i < 40 && hi - lo > 0.01; i++) { const mid = (lo + hi) / 2; if (end(mid) >= target) hi = mid; else lo = mid }
  return Math.ceil(hi / 5) * 5
}

const num = (v: unknown, lo: number, hi: number, def: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def }

export type Sav = { target: number | null; years: number; budget: number; mode: 'goal' | 'monthly' | null; freq: number; age: number; esc: number }

// How often the visitor pays: every 1, 3, 6 or 12 months. The amount per payment is the monthly amount times that.
export const FREQS = [1, 3, 6, 12]
const PERIOD: Record<number, string> = { 1: 'κάθε μήνα', 3: 'κάθε τρίμηνο', 6: 'κάθε εξάμηνο', 12: 'κάθε χρόνο' }
export const per = (n: number, freq: number) => `${Math.round(n * freq).toLocaleString('el-GR')} € ${PERIOD[freq] ?? PERIOD[1]}`

export function sanitize(a: Record<string, unknown> | null): Sav | null {
  if (!a) return null
  const t = Number(a.target_amount)
  const target = Number.isFinite(t) && t >= 1000 ? Math.min(1e7, Math.round(t)) : null
  const mode = a.savings_view === 'goal' || a.savings_view === 'monthly' ? a.savings_view : null
  return {
    target: mode === 'monthly' ? null : target, years: num(a.target_years, 10, 60, 15), budget: num(a.monthly_budget, 10, 10000, 100), mode,
    freq: FREQS.includes(Number(a.pay_freq)) ? Number(a.pay_freq) : 1, age: num(a.age, 18, 70, 35), esc: ESCS.includes(Number(a.esc)) ? Number(a.esc) : 2,
  }
}

// The same figures in the low, middle and high case, in that order
export function scenarios(s: Sav, spread = SPREADS[1]) {
  return [RATE - spread, RATE, RATE + spread].map((rate) => ({
    fromBudget: project(s.budget, s.years, s.age, s.freq, s.esc, rate)[s.years].value,
    monthly: s.target ? monthlyFor(s.target, s.years, s.age, s.freq, s.esc, rate) : null,
  }))
}

export function calc(s: Sav) {
  const mid = project(s.budget, s.years, s.age, s.freq, s.esc)[s.years]
  // Starting later only makes sense while at least 10 years are left
  const delayYears = s.years - 5 >= 10 ? 5 : 0
  return {
    // What the visitor's own monthly amount becomes, and how much of it they put in (the yearly increase included)
    fromBudget: mid.value,
    paidIn: mid.paid,
    // For a goal: the monthly amount it takes, the goal in today's money, and the cost of starting later
    monthly: s.target ? monthlyFor(s.target, s.years, s.age, s.freq, s.esc) : null,
    targetToday: s.target ? s.target / Math.pow(1 + INF, s.years) : null,
    delayYears,
    delayMonthly: s.target && delayYears > 0 ? monthlyFor(s.target, s.years - delayYears, s.age + delayYears, s.freq, s.esc) : null,
  }
}

// Studies and pension: the first year's monthly amount that reaches `today` (in today's money) in `years`, after the same charges.
// It goes up with inflation every year, so it stays the same in today's money. Nobody is near the end age of the cover, so the age plays no part.
export const forToday = (today: number, years: number) => (today > 0 ? monthlyFor(today * Math.pow(1 + INF, years), Math.max(1, years), 35, 1, INF * 100) : 0)

// The monthly amount the chart (page) and the table (email) follow: what the goal takes, or else the visitor's own amount
export const planOf = (s: Sav) => Math.max(MIN_MONTHLY, s.target ? monthlyFor(s.target, s.years, s.age, s.freq, s.esc) : s.budget)

// ΕΠΙΧΕΙΡΗΣΕΙΣ: the three amounts a business owner types after a "yes" or "maybe" to savings as an expense. Null when any is missing or out of range.
export const BIZ_FIELDS = [
  { id: 'sav_age', label: 'Η ηλικία σου', unit: 'ετών', min: 18, max: 70 },
  { id: 'sav_monthly', label: 'Πόσα κάθε μήνα', unit: '€', min: 50, max: 10000 },
  { id: 'sav_years', label: 'Για πόσα χρόνια', unit: 'χρόνια', min: 10, max: 60 },
]
export const bizFieldOk = (f: typeof BIZ_FIELDS[number], v: unknown) => /^\d+$/.test(String(v ?? '')) && Number(v) >= f.min && Number(v) <= f.max
export function bizSav(a: Record<string, unknown>): Sav | null {
  if ((a.apotamieusi_exp !== 'nai' && a.apotamieusi_exp !== 'isos') || !BIZ_FIELDS.every((f) => bizFieldOk(f, a[f.id]))) return null
  return { target: null, years: Number(a.sav_years), budget: Number(a.sav_monthly), mode: 'monthly', freq: 1, age: Number(a.sav_age), esc: 2 }
}

// Rows for the email table: years 5, 10, 15, 20 (as far as the plan goes) and the last year chosen
export function yearly(s: Sav, spread = SPREADS[1]) {
  const m = planOf(s)
  const [lo, mid, hi] = [RATE - spread, RATE, RATE + spread].map((r) => project(m, s.years, s.age, s.freq, s.esc, r))
  const ys = [5, 10, 15, 20].filter((y) => y < s.years).concat(s.years)
  return ys.map((y) => ({ y, paid: mid[y].paid, low: lo[y].value, mid: mid[y].value, high: hi[y].value }))
}
