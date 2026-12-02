// Studies cost calculator, shared by the page (src/Spoudes.tsx) and the lead function, so the numbers on screen
// and in the email are the same. No imports on purpose. All amounts are written by the visitor, never assumed.

export type Model = 'home' | 'city' | 'abroad'
export type Kid = {
  age: number; model: Model; years: number; months: number; tuition: number
  housing: number; food: number; transport: number; books: number; other: number
}
export const INF = 0.02, RETURN = 0.064, RR = 0.03

const real = (x: number) => (1 + x) / (1 + INF) - 1
const num = (v: unknown, lo: number, hi: number, def = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def }

export function sanitize(raw: unknown): Kid[] | null {
  const kids = (raw as { kids?: unknown })?.kids
  if (!Array.isArray(kids) || kids.length < 1 || kids.length > 3) return null
  return kids.map((k: Record<string, unknown>) => ({
    age: num(k.age, 0, 17, 10),
    model: (['home', 'city', 'abroad'].includes(String(k.model)) ? k.model : 'city') as Model,
    years: num(k.years, 1, 8, 4), months: num(k.months, 1, 12, 12), tuition: num(k.tuition, 0, 60000),
    housing: num(k.housing, 0, 5000), food: num(k.food, 0, 5000), transport: num(k.transport, 0, 5000),
    books: num(k.books, 0, 5000), other: num(k.other, 0, 5000),
  }))
}

const monthlySum = (k: Kid) => k.housing + k.food + k.transport + k.books + k.other

// Monthly saving from today until the child turns 18, in today's money, to fund `payout` per month for `years` years
function saving(payout: number, years: number, monthsToStart: number, rate = RETURN) {
  const rd = real(RR) / 12, ra = real(rate) / 12
  const capital = payout * (1 - Math.pow(1 + rd, -years * 12)) / rd
  return capital * ra / (Math.pow(1 + ra, Math.max(1, monthsToStart)) - 1)
}

export function calc(kids: Kid[]) {
  // The "cost of waiting" compares starting today with starting `delay` years later (the same for every child)
  const delay = Math.min(5, ...kids.map((k) => 17 - k.age))
  const per = kids.map((k) => {
    const annual = monthlySum(k) * k.months + k.tuition
    return {
      annual, startT: 18 - k.age, years: k.years,
      save: saving(annual / 12, k.years, (18 - k.age) * 12),
      delaySave: delay > 0 ? saving(annual / 12, k.years, (18 - k.age - delay) * 12) : null,
    }
  })
  const t0 = Math.min(...per.map((p) => p.startT)), t1 = Math.max(...per.map((p) => p.startT + p.years - 1))
  const rows = []
  for (let t = t0; t <= t1; t++) {
    const today = per.map((p) => (t >= p.startT && t < p.startT + p.years ? p.annual : 0))
    const f = Math.pow(1 + INF, t)
    rows.push({ t, today, totalToday: today.reduce((a, b) => a + b, 0), nominal: today.map((x) => Math.round(x * f)), totalNominal: Math.round(today.reduce((a, b) => a + b, 0) * f), kids: today.filter((x) => x > 0).length })
  }
  const overlap = rows.filter((r) => r.kids > 1).map((r) => r.t)
  const peak = rows.reduce((a, b) => (b.totalNominal > a.totalNominal ? b : a))
  return {
    per, rows, overlap, peak,
    totalToday: rows.reduce((a, r) => a + r.totalToday, 0),
    totalNominal: rows.reduce((a, r) => a + r.totalNominal, 0),
    saveTotal: per.reduce((a, p) => a + p.save, 0),
    delayTotal: delay > 0 ? per.reduce((a, p) => a + (p.delaySave as number), 0) : null,
    delayYears: delay,
  }
}

export const MODEL_LABEL: Record<Model, string> = { home: 'Μένει στο σπίτι μας', city: 'Σε άλλη πόλη', abroad: 'Στο εξωτερικό' }
