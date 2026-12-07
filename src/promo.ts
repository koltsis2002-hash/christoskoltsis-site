// The NN CareApp promotion runs until this moment (Greek winter time, UTC+2). After it the home banner, the small cards and
// the page's content disappear on their own: in the visitor's browser at once, and from the built pages at the next rebuild
// (the daily one, plus one scheduled right after midnight, see .github/workflows/deploy.yml).
export const CAREAPP_UNTIL = Date.parse('2026-12-31T23:59:59+02:00')
export const careActive = (t: number) => t <= CAREAPP_UNTIL

// Baked in by vite.config.ts, so the prerendered page and the browser start from the same answer
declare const __BUILD_TIME__: number
export const BUILT_ACTIVE = careActive(__BUILD_TIME__)
