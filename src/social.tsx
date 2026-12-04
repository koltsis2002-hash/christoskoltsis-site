import type { ReactElement } from 'react'

// Every way to reach Christos, in one list: the contact page, the footer and the structured data read from here
const PHONE = '6989118348'
const P = (d: string) => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={d} /></svg>
export type Channel = { k: string; label: string; note: string; href: string; icon: ReactElement; profile?: boolean }
export const CHANNELS: Channel[] = [
  { k: 'tel', label: 'Τηλέφωνο', note: PHONE, href: 'tel:' + PHONE, icon: P('M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1z') },
  { k: 'viber', label: 'Viber', note: 'Γράψε μου', href: 'viber://chat?number=%2B30' + PHONE + '&draft=' + encodeURIComponent('Γεια σου Χρήστο, θέλω να μιλήσουμε.'), icon: P('M12 2C6.9 2 3 5.4 3 10c0 2.6 1.2 4.8 3.2 6.2V21l3.7-2.2c.7.1 1.4.2 2.1.2 5.1 0 9-3.4 9-8s-3.9-9-9-9Zm4.4 11.6c-.3.7-1.4 1.3-2 1.3-.5 0-1.1.1-3.4-.9-2.9-1.2-4.6-4.2-4.8-4.4-.1-.2-1.1-1.5-1.1-2.9 0-1.4.7-2 1-2.3.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 1c.3.1.4.2.5.3.1.2.1.7-.2 1.4Z') },
  { k: 'whatsapp', label: 'WhatsApp', note: 'Γράψε μου', href: 'https://wa.me/30' + PHONE + '?text=' + encodeURIComponent('Γεια σου Χρήστο, θέλω να μιλήσουμε.'), icon: P('M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.4.2.5.3.1.1.1.6-.1 1.2Z') },
  { k: 'facebook', label: 'Facebook', note: 'Η σελίδα μου', href: 'https://www.facebook.com/share/1dAr6VsC8o/', profile: true, icon: P('M14 8V6.5c0-.7.3-1.2 1.3-1.2H17V2.1A22 22 0 0 0 14.5 2C12 2 10.5 3.5 10.5 6.1V8H8v3.4h2.5V22H14V11.4h2.8L17.3 8Z') },
  { k: 'instagram', label: 'Instagram', note: '@koltsis_advisor', href: 'https://www.instagram.com/koltsis_advisor/', profile: true, icon: P('M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4ZM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4ZM12 2c-2.7 0-3.1 0-4.1.1-1.1 0-1.8.2-2.5.5a5 5 0 0 0-2.8 2.8c-.3.7-.5 1.4-.5 2.5C2 8.9 2 9.3 2 12s0 3.1.1 4.1c0 1.1.2 1.8.5 2.5a5 5 0 0 0 2.8 2.8c.7.3 1.4.5 2.5.5 1 .1 1.4.1 4.1.1s3.1 0 4.1-.1c1.1 0 1.8-.2 2.5-.5a5 5 0 0 0 2.8-2.8c.3-.7.5-1.4.5-2.5.1-1 .1-1.4.1-4.1s0-3.1-.1-4.1c0-1.1-.2-1.8-.5-2.5a5 5 0 0 0-2.8-2.8c-.7-.3-1.4-.5-2.5-.5C15.1 2 14.7 2 12 2Zm0 1.8c2.7 0 3 0 4 .1.9 0 1.5.2 1.8.3.5.2.8.4 1.1.8.4.3.6.7.8 1.1.1.3.3.9.3 1.8.1 1 .1 1.3.1 4s0 3-.1 4c0 .9-.2 1.5-.3 1.8-.2.5-.4.8-.8 1.1-.3.4-.7.6-1.1.8-.3.1-.9.3-1.8.3-1 .1-1.3.1-4 .1s-3 0-4-.1c-.9 0-1.5-.2-1.8-.3-.5-.2-.8-.4-1.1-.8-.4-.3-.6-.7-.8-1.1-.1-.3-.3-.9-.3-1.8-.1-1-.1-1.3-.1-4s0-3 .1-4c0-.9.2-1.5.3-1.8.2-.5.4-.8.8-1.1.3-.4.7-.6 1.1-.8.3-.1.9-.3 1.8-.3 1-.1 1.3-.1 4-.1Z') },
  { k: 'linkedin', label: 'LinkedIn', note: 'Το προφίλ μου', href: 'https://www.linkedin.com/in/christos-koltsis', profile: true, icon: P('M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm6.5 0h3.8v1.6h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5Z') },
  { k: 'email', label: 'Email', note: 'christos.koltsis@nnadvisors.gr', href: 'mailto:christos.koltsis@nnadvisors.gr', icon: P('M3 5h18c.6 0 1 .4 1 1v12c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1V6c0-.6.4-1 1-1Zm9 7.2L4 7v10h16V7l-8 5.2ZM5.6 7 12 11l6.4-4H5.6Z') },
]
const ext = (h: string) => h.startsWith('http') ? { target: '_blank', rel: 'noopener me' } : {}

export function Channels() {
  return <section className="channels" aria-labelledby="channels-h">
    <h2 className="section" id="channels-h">Βρες με παντού</h2>
    <p className="lead">Διάλεξε όπως σε βολεύει. Απαντώ ο ίδιος, σε όποιο από αυτά μου γράψεις.</p>
    <div className="ch-grid">{CHANNELS.map(c => <a key={c.k} className={'card ch ch-' + c.k} href={c.href} {...ext(c.href)}>{c.icon}<span><b>{c.label}</b><small>{c.note}</small></span></a>)}</div>
  </section>
}

export const FooterIcons = () => <div className="ficons">{CHANNELS.filter(c => c.k !== 'email').map(c => <a key={c.k} href={c.href} aria-label={c.label} {...ext(c.href)}>{c.icon}</a>)}</div>
