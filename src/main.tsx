import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import '@fontsource/arimo/greek-400.css'
import '@fontsource/arimo/latin-400.css'
import '@fontsource/arimo/greek-700.css'
import '@fontsource/arimo/latin-700.css'
import './index.css'
import { currentKey, meta, HASH, BASE } from './routes'
import { postHref } from './posts'
// Personal link pages (/r/<code>) are their own small page: no menu, no visit counting, loaded only here
const personal = !HASH && location.pathname.startsWith(BASE + 'r/') && location.pathname.slice(BASE.length + 2).split('/')[0]
// Old /blog/?p=<id> links go to the post's own page
const old = !HASH && /\/blog\/$/.test(location.pathname) && Number(new URLSearchParams(location.search).get('p'))
if (personal) import('./Referral').then(({ default: Referral }) => {
  const root = document.getElementById('root')!
  root.textContent = ''
  createRoot(root).render(<Referral code={personal} />)
})
else if (old) location.replace(postHref(old))
else {
if (!document.title) document.title = meta(currentKey()).title
const root = document.getElementById('root')!
if (root.hasChildNodes()) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
}
