// Business questionnaire (ΕΠΙΧΕΙΡΗΣΕΙΣ): what is worth looking at first, shared by the page (src/BizQuiz.tsx) and the email,
// so both say the same. No prices and no programmes. Tax questions always go "together with your accountant". No imports on purpose.

export type BizA = Record<string, string | string[]>
const KEYS = ['apotamieusi_exp', 'eidos', 'atoma', 'synetairoi', 'daneio', 'apousia', 'prosopiko', 'endiaferon', 'sav_age', 'sav_monthly', 'sav_years']
const str = (v: unknown) => String(v ?? '').slice(0, 40)

// Only the known answers, short and plain, from whatever the browser sent
export function sanitize(raw: unknown): BizA | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>, out: BizA = {}
  for (const k of KEYS) {
    const v = r[k]
    if (Array.isArray(v)) out[k] = v.slice(0, 8).map(str)
    else if (v !== undefined && v !== null && v !== '') out[k] = str(v)
  }
  return Object.keys(out).length ? out : null
}

export const NONE = 'Μια γενική εικόνα της προστασίας της επιχείρησής σου.'
export const TAX = 'Για το φορολογικό όφελος, το συζητάμε μαζί με τον λογιστή σου.'

export function findings(a: BizA): string[] {
  const want = Array.isArray(a.endiaferon) ? a.endiaferon : []
  const list = [
    (a.apotamieusi_exp === 'nai' || a.apotamieusi_exp === 'isos') && 'Πώς η αποταμίευσή σου μπορεί να αξιοποιείται και ως έξοδο της επιχείρησης, μαζί με τον λογιστή σου.',
    (a.apousia !== 'synexizei' || want.includes('synexeia')) && 'Τι γίνεται με την επιχείρηση αν λείψεις εσύ ή ένας βασικός άνθρωπος.',
    a.synetairoi !== 'oxi' && 'Ένα σχέδιο για τους συνεταίρους, ώστε να ξέρει ο καθένας τι γίνεται.',
    (a.daneio === 'egg' || want.includes('daneia')) && 'Πώς τα επιχειρηματικά δάνεια δεν θα βαρύνουν το σπίτι σου.',
    want.includes('omada') && 'Παροχές για τους ανθρώπους σου, που τους κρατούν κοντά σου.',
    want.includes('ego') && 'Προστασία για σένα και την οικογένειά σου.',
  ].filter(Boolean) as string[]
  return list.length ? list : [NONE]
}
