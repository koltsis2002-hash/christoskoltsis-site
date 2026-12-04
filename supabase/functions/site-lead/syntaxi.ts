// Pension calculator, shared by the page (src/Tools.tsx) and the lead function, so the numbers on screen
// and in the email are the same. No imports on purpose. Both pension amounts are written by the visitor, never assumed.

export type Pen = { age: number; state: number; want: number }
export const RET = 67, END = 85, INF = 0.02, RETURN = 0.064, RR = 0.03

const real = (x: number) => (1 + x) / (1 + INF) - 1
const num = (v: unknown, lo: number, hi: number, def = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def }

export function sanitize(raw: unknown): Pen | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  return { age: num(r.age, 20, 62, 35), state: num(r.state, 0, 99999), want: num(r.want, 0, 99999) }
}

export function calc(p: Pen) {
  const gap = Math.max(0, p.want - p.state)
  const ra = real(RETURN) / 12, rd = real(RR) / 12, nRet = (END - RET) * 12
  const capital = gap * (1 - Math.pow(1 + rd, -nRet)) / rd
  const monthlyFor = (months: number) => capital * ra / (Math.pow(1 + ra, Math.max(1, months)) - 1)
  const nAcc = Math.max(1, (RET - p.age) * 12)
  // "Cost of waiting": the same goal, starting `delayYears` later
  const delayYears = Math.min(5, RET - p.age - 1)
  return {
    gap, capital,
    capitalNominal: capital * Math.pow(1 + INF, RET - p.age),
    monthly: monthlyFor(nAcc),
    delayYears,
    delayMonthly: delayYears > 0 ? monthlyFor(nAcc - delayYears * 12) : null,
  }
}
