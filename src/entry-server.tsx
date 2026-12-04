import { renderToString } from 'react-dom/server'
import App from './App'
import { bake, type Post } from './posts'
export { PRIVATE, ROUTES, href, meta, crumbs, crumbLabel } from './routes'
export { POSTS } from './data'
export { FAQ } from './Decks'
export { SB_URL, SB_KEY, excerpt, postHref } from './posts'
export { default as cutout } from './cutout.webp'
export const render = (key: string, posts: Post[] | null = null, id: number | null = null) => { bake(posts, id); return renderToString(<App initial={key} />) }
