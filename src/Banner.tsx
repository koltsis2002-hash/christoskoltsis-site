import apotamieusi from './pics/apotamieusi.webp'
import epixeiriseis from './pics/epixeiriseis.webp'
import spoudes from './pics/spoudes.webp'
import syntaxi from './pics/syntaxi.webp'
import thema from './pics/thema.webp'
import ygeia from './pics/ygeia.webp'
import zoi from './pics/zoi.webp'

const PICS = { apotamieusi, epixeiriseis, spoudes, syntaxi, thema, ygeia, zoi }
export type PicKey = keyof typeof PICS

// Decorative photo under a page title; the page text already says what it is about
export const Banner = ({ k }: { k: PicKey }) => <img className="banner" src={PICS[k]} alt="" width={1200} height={480} loading="lazy" decoding="async" />
