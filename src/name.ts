// The first name as we would say it to someone. Same rules as firstName() in supabase/functions/site-lead/email.ts: Νίκος → Νίκο, Αθανάσιος → Αθανάσιε
export const vocative = (full: string) => {
  const w = full.trim().split(/\s+/)[0] || ''
  if (w.length < 3 || !/^[Ά-ώ]+$/.test(w)) return w
  const t = w.charAt(0).toLocaleUpperCase('el') + w.slice(1).toLocaleLowerCase('el')
  return /ιος$/.test(t) ? t.slice(0, -2) + 'ε' : /[αά]ος$/.test(t) ? t.slice(0, -2) : t.endsWith('ς') ? t.slice(0, -1) : t
}
