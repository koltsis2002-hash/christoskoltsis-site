// Indicative cost from the questionnaire answers. The NN price list and pricing engine are NOT in this public repo:
// they live in the private repo koltsis2002-hash/--questionnaire (data.js, engine.js) and are copied into the
// server-only table public.nn_pricing (RLS on, no policies), which only this function reads with the service role.

type Sb = { from: (t: string) => { select: (c: string) => PromiseLike<{ data: { key: string; src: string; version: string | null }[] | null }> } }
type A = Record<string, unknown>
export type Need = 'ygeia' | 'zoi' | 'apotamieusi'
export type CostLine = { need: Need; who: string; program: string; label: string; monthly: number; capital: number | null }
export type Cost = { lines: CostLine[]; byNeed: Partial<Record<Need, number>>; total: number; annual: number; budget: number; version: string; family: number }

let cached: { engine: { buildProposal: (a: A) => any }; version: string } | null = null

async function load(sb: Sb) {
  if (cached) return cached
  const { data } = await sb.from('nn_pricing').select('key,src,version')
  const m = Object.fromEntries((data ?? []).map((r) => [r.key, r]))
  if (!m.data || !m.engine) throw new Error('pricing missing')
  const root: Record<string, any> = {}
  // Both files are plain browser scripts that attach NN_DATA / NN_ENGINE to `window`
  new Function('window', `${m.data.src}\n;\n${m.engine.src}`)(root)
  if (!root.NN_ENGINE?.buildProposal) throw new Error('engine missing')
  cached = { engine: root.NN_ENGINE, version: m.data.version ?? '' }
  return cached
}

const camel = (s: unknown) => String(s ?? '').replace(/_(\w)/g, (_, c) => c.toUpperCase())
const MARITAL: Record<string, string> = { single: 'single', married: 'married', divorced: 'divorced', widowed: 'widowed', single_parent: 'singleParent' }
const JOB: Record<string, string> = { employee: 'privateEmployee', civil_servant: 'publicEmployee', freelancer: 'freelancer', retired: 'retired', other: 'privateEmployee' }
const NEEDS: Record<string, string> = { mortgage: 'loans', education: 'education', spouse_income: 'expenses', debts: 'loans' }
const SAVE: Record<string, string> = { yes: 'already', soon: 'soon', family: 'family', no: 'no' }
const num = (v: unknown, lo: number, hi: number, d: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d }

// The site's questionnaire answers (snake_case) in the shape the old engine reads
export function toEngine(a: A): A {
  const kids = Array.isArray(a.kids_ages) ? a.kids_ages.map((x) => Number(x)).filter((x) => Number.isFinite(x) && x >= 0 && x <= 30) : []
  const ded = a.deductible_type === 'per_incident' ? 'perIncident' : a.deductible_type === 'annual' ? 'annual' : a.deductible_type === 'none' ? 'none' : ''
  return {
    age: num(a.age, 18, 70, 35),
    maritalStatus: MARITAL[String(a.marital_status)] ?? 'single',
    spouseAge: a.spouse_age ? num(a.spouse_age, 18, 80, 35) : '',
    children: ['0', '1', '2', '3'].includes(String(a.children)) ? String(a.children) : '0',
    childrenAges: kids,
    occupation: JOB[String(a.occupation)] ?? 'privateEmployee',
    fundSatisfaction: String(a.fund_satisfaction ?? ''),
    hospitalMild: camel(a.hospital_mild),
    hospitalSevere: camel(a.hospital_severe),
    deductibleType: ded,
    deductibleAmount: ded === 'none' ? '0' : String(a.deductible_amount ?? ''),
    coverageScope: a.coverage_scope === 'self' ? 'self' : 'family',
    criticalIllnessPref: ['em31', 'em7'].includes(String(a.ci_pref)) ? String(a.ci_pref) : 'none',
    hospitalAllowancePref: a.hospital_allowance === 'yes' ? 'yes' : 'no',
    incomeConcern: a.income_concern === 'yes' ? 'yes' : 'no',
    uncoveredNeeds: [...new Set((Array.isArray(a.uncovered_needs) ? a.uncovered_needs : []).map((x) => NEEDS[String(x)]).filter(Boolean))],
    lifeCapital: ['50k', '100k', '150k', '200k'].includes(String(a.life_capital)) ? String(a.life_capital) : '',
    pensionEstimate: String(a.pension_estimate ?? ''),
    savingsPlan: SAVE[String(a.savings_plan)] ?? 'no',
    monthlyBudget: num(a.monthly_budget, 30, 1000, 100),
  }
}

const NEED_OF: Record<string, Need> = { health: 'ygeia', criticalIllness: 'ygeia', hospitalAllowance: 'ygeia', life: 'zoi', savings: 'apotamieusi' }
const r2 = (n: number) => Math.round(n * 100) / 100

// `only` limits the cost to one need, for a questionnaire started from that topic's page
export async function quizCost(sb: Sb, answers: A, only: Need | null = null): Promise<Cost | null> {
  const { engine, version } = await load(sb)
  const input = toEngine(answers)
  const p = engine.buildProposal(input)
  const lines: CostLine[] = (p.lines ?? []).filter((l: any) => NEED_OF[l.category] && (!only || NEED_OF[l.category] === only) && Number(l.price?.monthly) > 0).map((l: any) => ({
    need: NEED_OF[l.category], who: String(l.memberLabel ?? ''), program: String(l.label ?? l.id), label: String(l.id), monthly: r2(Number(l.price.monthly)), capital: Number(l.capital) > 0 ? Number(l.capital) : null,
  }))
  if (!lines.length) return null
  const byNeed: Partial<Record<Need, number>> = {}
  for (const l of lines) byNeed[l.need] = r2((byNeed[l.need] ?? 0) + l.monthly)
  const total = r2(lines.reduce((s, l) => s + l.monthly, 0))
  const family = 1 + (input.maritalStatus === 'married' && input.coverageScope === 'family' && input.spouseAge ? 1 : 0) + (input.coverageScope === 'self' ? 0 : (input.childrenAges as number[]).length)
  return { lines, byNeed, total, annual: Math.round(total * 12), budget: Number(input.monthlyBudget), version, family }
}

export type CostView = { rows: { need: Need; who: string; monthly: number }[]; total: number; annual: number; budget: number; note: string; fine: string }

// What the visitor sees (page and email): no program names, only the need, who it covers and the monthly amount
export function costView(cost: Cost): CostView {
  const eur = (n: number) => Math.round(n).toLocaleString('el-GR') + ' €'
  const ORDER = (['ygeia', 'zoi', 'apotamieusi'] as const).filter((d) => cost.byNeed[d])
  const who = (d: Need) => {
    const ls = cost.lines.filter((l) => l.need === d)
    if (d === 'apotamieusi') return `Ό,τι περισσεύει από τα ${cost.budget} € που μου είπες, για το αύριο`
    // The life price only makes sense next to the capital it buys
    if (d === 'zoi') { const cap = ls.find((l) => l.capital)?.capital; return cap ? `Κεφάλαιο ${eur(cap)} · ζωή και ανικανότητα` : 'Για σένα · ζωή και ανικανότητα' }
    const people = new Set(ls.map((l) => l.who)).size
    return people > 1 ? `Για ${people} άτομα, με την έκπτωση οικογένειας` : 'Για σένα'
  }
  const note = cost.total <= cost.budget
    ? `Είναι μέσα στα ${cost.budget} € που μου είπες ότι θα διέθετες τον μήνα. Στο τηλέφωνο το προσαρμόζουμε σε ό,τι σου ταιριάζει.`
    : `Είναι πάνω από τα ${cost.budget} € που μου είπες ότι θα διέθετες τον μήνα. Στο τηλέφωνο βλέπουμε μαζί πώς το προσαρμόζουμε, για παράδειγμα ξεκινώντας από την πρώτη σου ανάγκη.`
  const fine = `Το κόστος είναι ενδεικτικό και μπορεί να διαφέρει στο τελικό πρόγραμμα, ανάλογα με τα στοιχεία υγείας, την ηλικία κατά την έναρξη και τους όρους του συμβολαίου.${cost.byNeed.apotamieusi ? ' Το ποσό της αποταμίευσης το αποφασίζεις εσύ.' : ''} Δεν είναι προσφορά.`
  return { rows: ORDER.map((d) => ({ need: d, who: who(d), monthly: cost.byNeed[d] ?? 0 })), total: cost.total, annual: cost.annual, budget: cost.budget, note, fine }
}
