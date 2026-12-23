import { bizSav, calc, forToday, monthlyFor, project, scenarios, SPREADS, yearly, RATE, type Sav } from '../supabase/functions/site-lead/apotamieusi.ts'

const R = Math.round
const sav = (budget: number, years: number, age: number, freq: number, esc: number, target: number | null = null): Sav => ({ target, years, budget, mode: target ? 'goal' : 'monthly', freq, age, esc })
let bad = 0
const eq = (name: string, got: unknown, want: unknown) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`) }
const trio = (s: Sav, sp = SPREADS[1]) => scenarios(s, sp).map((x) => R(x.fromBudget))

for (const [b, y, a, f, e, paid, lo, mid, hi] of [[200, 20, 35, 1, 2, 58314, 70520, 85976, 105636], [200, 20, 35, 12, 2, 58314, 71314, 87728, 108741], [100, 15, 40, 3, 2, 20752, 22959, 26629, 31002], [300, 30, 30, 1, 5, 239180, 327705, 427134, 568472]]) {
  const s = sav(b, y, a, f, e)
  eq(`${b}/${y}/${a}/${f}/${e}`, [R(calc(s).paidIn), ...trio(s)], [paid, lo, mid, hi])
}
eq('±1%', [trio(sav(200, 20, 35, 1, 2), 0.01)[0], trio(sav(200, 20, 35, 1, 2), 0.01)[2]], [77787, 95212])
eq('±4%', [trio(sav(200, 20, 35, 1, 2), 0.04)[0], trio(sav(200, 20, 35, 1, 2), 0.04)[2]], [58330, 130707])
const g = sav(200, 15, 35, 1, 2, 50000)
eq('goal 50.000 σε 15', scenarios(g).map((x) => x.monthly), [215, 190, 165])
eq('goal late 5y', calc(g).delayMonthly, 330)
const g2 = sav(200, 20, 35, 1, 2, 50000)
eq('delay shown with 20 years', calc(g2).delayYears, 5)
eq('delay hidden under 10 left', calc(sav(200, 14, 35, 1, 2, 50000)).delayYears, 0)
eq('50.000 σε 15, 35 ετών, αργότερα 5 χρόνια (monthlyFor 10 χρόνια, 40 ετών)', monthlyFor(50000, 10, 40, 1, 2), 330)
eq('yearly rows', yearly(sav(200, 20, 35, 1, 2)).map((r) => [r.y, R(r.paid), R(r.low), R(r.mid), R(r.high)]),
  [[5, 12490, 12186, 12795, 13431], [10, 26279, 26889, 29629, 32684], [15, 41504, 46383, 53711, 62433], [20, 58314, 70520, 85976, 105636]])
eq('yearly with 12 years', yearly(sav(200, 12, 35, 1, 2)).map((r) => r.y), [5, 10, 12])
eq('goal table follows the goal amount (190)', yearly(g).map((r) => R(r.paid)).at(-1), R(calc(sav(190, 15, 35, 1, 2)).paidIn))
eq('business amounts', bizSav({ apotamieusi_exp: 'nai', sav_age: '45', sav_monthly: '300', sav_years: '20' }), sav(300, 20, 45, 1, 2))
eq('business without amounts', bizSav({ apotamieusi_exp: 'nai' }), null)
eq('business out of range', bizSav({ apotamieusi_exp: 'isos', sav_age: '45', sav_monthly: '20', sav_years: '20' }), null)
eq('business said no', bizSav({ apotamieusi_exp: 'oxi', sav_age: '45', sav_monthly: '300', sav_years: '20' }), null)
const T = 100000 * Math.pow(1.02, 32), f32 = forToday(100000, 32)
eq('today money: first amount that reaches the goal after charges', [project(f32, 32, 35, 1, 2)[32].value >= T, project(f32 - 5, 32, 35, 1, 2)[32].value >= T], [true, false])
eq('today money: nothing needed', forToday(0, 32), 0)
void RATE
if (bad) { console.log(bad, 'αποτυχίες'); process.exit(1) } else console.log('Όλοι οι έλεγχοι πέρασαν')
