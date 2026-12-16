// Capital programme (ΚΕΦΑΛΑΙΑ) model, shared by the page (src/Capital.tsx) and the lead function, so the numbers on screen
// and in the email are the same. Same model as Christos's JARVIS: charges taken monthly, three scenario returns,
// plus the optional monthly payout as a percentage of the account value that depends on age. No imports on purpose.

export const RATES = [2.6, 6.3, 9.9]
export const FEE = 24.92
const CHG = [0.02, 0.015]
const PAYOUT: number[] = [
  ...Array(8).fill(0.21), ...Array(7).fill(0.22), ...Array(6).fill(0.23), ...Array(5).fill(0.24), ...Array(4).fill(0.25),
  ...Array(3).fill(0.26), ...Array(3).fill(0.27), ...Array(2).fill(0.28), ...Array(3).fill(0.29), 0.3,
  0.3, 0.31, 0.31, 0.32, 0.33, 0.33, 0.34, 0.35, 0.35, 0.36, 0.37, 0.38, 0.39, 0.4, 0.42, 0.43, 0.44, 0.46, 0.47, 0.49, 0.51, 0.54,
  0.56, 0.59, 0.62, 0.66, 0.7, 0.75, 0.81, 0.88, 0.96, 1.06, 1.19, 1.36, 1.59, 1.92, 2.45, 3.4, 5, 5, 5,
]
export const payoutPct = (age: number) => PAYOUT[Math.min(Math.max(age, 18), 100) - 18]

export type Row = { value: number; got: number }
export function project(amount: number, age: number, years: number, rate: number, payout: boolean) {
  const g = Math.pow(1 + rate / 100, 1 / 12) - 1
  let av = amount, got = 0, first = 0, last = 0
  const rows: Row[] = []
  for (let y = 1; y <= years; y++) {
    const c = y <= 10 ? CHG[0] : CHG[1]
    for (let m = 0; m < 12; m++) {
      av = Math.max(av * (1 + g) - (av * c / 12 + FEE / 12), 0)
      if (payout) {
        const p = av * payoutPct(age + y - 1) / 100
        av -= p; got += p
        if (!first) first = p
        last = p
      }
    }
    rows.push({ value: av, got })
  }
  return { rows, first, last }
}

const num = (v: unknown, lo: number, hi: number, def: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def }
export type Cap = { amount: number; age: number; years: number }
export function sanitize(raw: unknown): Cap | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  return { amount: num(r.amount, 20000, 500000, 100000), age: num(r.age, 30, 80, 60), years: num(r.years, 5, 30, 10) }
}

// Both views the visitor sees: without payouts and with monthly payouts, in the three scenarios
export function calc(c: Cap) {
  return { none: RATES.map((r) => project(c.amount, c.age, c.years, r, false)), pay: RATES.map((r) => project(c.amount, c.age, c.years, r, true)) }
}

const pct = (n: number) => n.toLocaleString('el-GR', { minimumFractionDigits: 1 }) + '%'
export const fmtPct = pct
export const disclaimer = (age: number, withPayout: boolean) =>
  `Ενδεικτικός υπολογισμός με τα τρία σενάρια απόδοσης (${pct(RATES[0])}, ${pct(RATES[1])} και ${pct(RATES[2])} τον χρόνο), αφού αφαιρεθούν οι χρεώσεις του προγράμματος. ${withPayout ? `Η μηνιαία καταβολή είναι ένα ποσοστό της αξίας του λογαριασμού που εξαρτάται από την ηλικία (στα ${age} είναι ${pct(payoutPct(age))} τον μήνα) και μειώνει τον λογαριασμό. ` : ''}Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή.`
