import { HASH, href } from './routes'

export const SB_URL = 'https://rcvdnisyznxhwdfakhfl.supabase.co'
// Publishable key: safe in the browser, the table's RLS decides who may read or write
export const SB_KEY = 'sb_publishable_3BSJ42oEqi4J6aka-90n1A_keC8IlQJ'
export const EDITOR = 'christos.koltsis@nnadvisors.gr'

export type Post = { id: number; created_at: string; title: string; body: string; image_url: string | null; published?: boolean }

export async function fetchPosts(): Promise<Post[]> {
  const r = await fetch(`${SB_URL}/rest/v1/site_posts?select=id,created_at,title,body,image_url&published=eq.true&order=created_at.desc&limit=100`, { headers: { apikey: SB_KEY } })
  if (!r.ok) throw new Error('posts ' + r.status)
  return r.json()
}

// A single post lives at /blog/<id>/ (#blog?p=<id> in the preview). Old /blog/?p=<id> links keep working.
export const postHref = (id: number) => href('blog') + (HASH ? '?p=' + id : id + '/')
export function postParam() {
  if (typeof location === 'undefined') return null
  const m = !HASH && location.pathname.match(/\/blog\/(\d+)\/?$/)
  if (m) return Number(m[1])
  const q = HASH ? location.hash.split('?')[1] ?? '' : location.search.slice(1)
  const id = Number(new URLSearchParams(q).get('p'))
  return id > 0 ? id : null
}

export const postDate = (s: string) => new Date(s).toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' })
export const excerpt = (s: string, n = 170) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t }

// Posts baked into the page at build time, so search engines see them and the browser shows them at once
let baked: { posts: Post[] | null; id: number | null } = { posts: null, id: null }
export const bake = (posts: Post[] | null, id: number | null) => { baked = { posts, id } }
export function bakedPosts(): Post[] | null {
  if (typeof document === 'undefined') return baked.posts
  try { const el = document.getElementById('posts-data'); return el ? JSON.parse(el.textContent || 'null') : null } catch { return null }
}
export const bakedId = () => (typeof document === 'undefined' ? baked.id : postParam())
