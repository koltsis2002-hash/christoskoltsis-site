import { useEffect, useState } from 'react'

// "Send it to someone": the phone's own share sheet where there is one, otherwise Viber, WhatsApp, Facebook or copy.
// Each link carries ?apo=… so the visit counter shows which app brought the visitor.
export function Share({ text }: { text: string }) {
  const [base, setBase] = useState('')
  const [native, setNative] = useState(false)
  const [copied, setCopied] = useState(false)
  useEffect(() => { setBase(location.origin + location.pathname); setNative(typeof navigator.share === 'function' && matchMedia('(max-width: 899px)').matches) }, [])
  const url = (apo: string) => `${base}?apo=${apo}`
  const enc = encodeURIComponent
  const copy = async () => { try { await navigator.clipboard.writeText(url('link')); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch { /* nothing to copy into */ } }
  return <div className="share" aria-label="Στείλ' το σε κάποιον">
    <b>Ξέρεις κάποιον που θα το χρειαζόταν; Στείλ' του το:</b>
    <div className="share-row">
      {native && <button type="button" className="btn" onClick={() => navigator.share({ text, url: url('share') }).catch(() => {})}>Στείλ' το</button>}
      <a className="btn ghost s-viber" href={base ? `viber://forward?text=${enc(text + ' ' + url('viber'))}` : undefined}>Viber</a>
      <a className="btn ghost" href={base ? `https://wa.me/?text=${enc(text + ' ' + url('whatsapp'))}` : undefined} target="_blank" rel="noopener">WhatsApp</a>
      <a className="btn ghost" href={base ? `https://www.facebook.com/sharer/sharer.php?u=${enc(url('facebook'))}` : undefined} target="_blank" rel="noopener">Facebook</a>
      <button type="button" className="btn ghost" onClick={copy}>{copied ? 'Αντιγράφηκε ✓' : 'Αντιγραφή συνδέσμου'}</button>
    </div>
  </div>
}
