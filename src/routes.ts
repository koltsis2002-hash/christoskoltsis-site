import { MOMENTS, POSTS } from './data'
import { BUILT_ACTIVE } from './promo'

export const BASE = import.meta.env.BASE_URL
// Preview builds (claude.ai artifact) can't use real paths, so pages switch on #key there
export const HASH = import.meta.env.VITE_HASH_ROUTES === 'true'

export const PAGES = ['arxiki', 'stigmes', 'ygeia', 'zoi', 'apotamieusi', 'diaxeirisi', 'epixeiriseis', 'careapp', 'ergaleia', 'erotimatologio', 'xartis', 'syntaxi', 'spoudes', 'kalypsi', 'blog', 'epikoinonia', 'aporrito', 'grafo'] as const
// Christos's own posting page: no menu link, not in the sitemap, never indexed
// (after the CareApp promotion ends its page stays reachable for old shared links, but leaves the sitemap and search)
export const PRIVATE = ['grafo', ...(BUILT_ACTIVE ? [] : ['careapp'])]
export const ROUTES: string[] = [...PAGES, ...MOMENTS.map(m => 'stigmi-' + m.id), ...POSTS.map(p => 'arthro-' + p.id)]
// Hash links from the earlier version of the site
export const OLD: Record<string, string> = { idiotes: 'stigmes', epixeiriseis: 'epixeiriseis', programmata: 'stigmes', kefalaia: 'apotamieusi', konta: 'arthro-symvevlimeno', checkup: 'xartis', rantevou: 'epikoinonia', nosileia: 'ergaleia', 'arthro-efka': 'blog' }

const SUB: [string, string][] = [['arthro-', 'arthra/'], ['stigmi-', 'stigmes/']]
export const href = (key: string) => {
  if (HASH) return '#' + key
  if (key === 'arxiki') return BASE
  const sub = SUB.find(([p]) => key.startsWith(p))
  return BASE + (sub ? sub[1] + key.slice(sub[0].length) : key) + '/'
}

export function currentKey() {
  if (!HASH) return keyFromPath(location.pathname)
  const raw = location.hash.slice(1).split(/[#?]/)[0], key = OLD[raw] ?? raw
  return ROUTES.includes(key) ? key : 'arxiki'
}

export function keyFromPath(pathname: string) {
  const rest = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.replace(/^\//, '')
  const [a, b] = rest.split('/').filter(Boolean)
  const sub = b ? SUB.find(([, d]) => d === a + '/') : undefined
  if (a === 'blog' && b && /^\d+$/.test(b)) return 'blog'
  const key = !a ? 'arxiki' : b ? (sub ? sub[0] + b : '') : OLD[a] ?? a
  return ROUTES.includes(key) ? key : 'arxiki'
}

const NAME = 'Χρήστος Κόλτσης'
type Meta = { title: string; description: string }
const META: Record<string, Meta> = {
  arxiki: { title: `${NAME} · Ασφαλιστικός Σύμβουλος Έδεσσα`, description: `${NAME}, ασφαλιστικός και χρηματοοικονομικός σύμβουλος στην Έδεσσα. Υγεία, ζωή, αποταμίευση και σύνταξη με απλά λόγια, για την Πέλλα και τη Βόρεια Ελλάδα.` },
  stigmes: { title: 'Στιγμές ζωής', description: 'Η πρώτη δουλειά, η οικογένεια, το σπίτι, η επιχείρηση, η σύνταξη. Βρες τη στιγμή που σου μοιάζει και δες τι αξίζει να σκεφτείς.' },
  ygeia: { title: 'Ασφάλεια υγείας στην Έδεσσα: πώς δουλεύει', description: 'Νοσηλεία, γιατροί και εξετάσεις, αποζημίωση ή επίδομα, συμβεβλημένο νοσοκομείο και τι να ρωτήσεις πριν διαλέξεις. Μια μικρή παρουσίαση με απλά λόγια.' },
  zoi: { title: 'Ασφάλεια ζωής στην Έδεσσα: πώς δουλεύει', description: 'Τι κάνει μια ασφάλεια ζωής για τους δικούς σου, πώς βρίσκεις πόσο κεφάλαιο χρειάζεσαι και γιατί συμφέρει από νωρίς. Με απλά λόγια.' },
  apotamieusi: { title: 'Αποταμίευση στην Έδεσσα: πώς δουλεύει', description: 'Μια μικρή παρουσίαση με απλά λόγια: πώς ένα σταθερό ποσό κάθε μήνα γίνεται κεφάλαιο για τη σύνταξη ή για τα παιδιά.' },
  diaxeirisi: { title: 'Πώς δουλεύει η διαχείριση κεφαλαίων', description: 'Έχεις ήδη μαζέψει κεφάλαια; Μια μικρή παρουσίαση με απλά λόγια: πώς δουλεύει ένα πρόγραμμα διαχείρισης κεφαλαίων, τι ευελιξία έχεις και τι να ρωτήσεις πριν αποφασίσεις.' },
  epixeiriseis: { title: 'Ασφάλιση επιχειρήσεων στην Έδεσσα: προστασία και παροχές', description: 'Άνθρωπος-κλειδί, συνεταίροι, επιχειρηματικά δάνεια και ομαδικά προγράμματα υγείας και σύνταξης για το προσωπικό. Με απλά λόγια, για επιχειρήσεις της Πέλλας.' },
  careapp: { title: 'NN CareApp: γιατρός στο κινητό 24/7, στην Έδεσσα', description: 'Video call με γενικό γιατρό 24/7, online ραντεβού με παιδίατρο, δερματολόγο ή διατροφολόγο και επείγουσα μεταφορά. Δωρεάν για 2 χρόνια· την αίτηση τη συμπληρώνουμε μαζί, δωρεάν.' },
  ergaleia: { title: 'Δωρεάν εργαλεία', description: 'Ο χάρτης της προστασίας σου, πόσο να βάζεις για τη σύνταξη, το κόστος των σπουδών και πώς δουλεύει η αποταμίευση. Μικρά, δωρεάν εργαλεία, χωρίς εγγραφή.' },
  erotimatologio: { title: 'Τι χρειάζεσαι πραγματικά; Ερωτηματολόγιο αναγκών', description: 'Λίγες απλές ερωτήσεις, μία τη φορά: δες ποια ανάγκη σου έρχεται πρώτη, υγεία, ζωή ή αποταμίευση. Δωρεάν, χωρίς υποχρέωση.' },
  xartis: { title: 'Ο χάρτης της προστασίας σου', description: 'Έξι περιοχές της ζωής σου, ένα πάτημα στην καθεμιά: δες αμέσως πού είσαι καλυμμένος και πού υπάρχουν κενά. Δωρεάν, χωρίς υποχρέωση.' },
  kalypsi: { title: 'Πόση ασφάλεια ζωής χρειάζομαι;', description: 'Έξι απλές ερωτήσεις και βλέπεις πόσο κεφάλαιο θα χρειάζονταν οι δικοί σου, αν λείψεις εσύ: εισόδημα, δάνεια και τα παιδιά. Με τα δικά σου νούμερα.' },
  syntaxi: { title: 'Πόσο να βάζω για τη σύνταξη;', description: 'Τρεις ερωτήσεις, μία τη φορά, και ένα νούμερο για κάθε μήνα από σήμερα, για να ζεις στη σύνταξη όπως θέλεις.' },
  spoudes: { title: 'Πόσο θα κοστίσουν οι σπουδές των παιδιών;', description: 'Γράψε τα έξοδα που υπολογίζεις και δες το κόστος των σπουδών σε σημερινά χρήματα και με πληθωρισμό, και πόσο να βάζεις στην άκρη κάθε μήνα.' },
  blog: { title: 'Άρθρα για ασφάλιση και χρήματα', description: 'Σκέψεις, νέα και μικρές, απλές εξηγήσεις από τον Χρήστο Κόλτση για όσα αξίζει να ξέρεις πριν διαλέξεις ασφάλιση υγείας, ζωής ή σύνταξης.' },
  grafo: { title: 'Νέα δημοσίευση', description: 'Σελίδα δημοσιεύσεων του Χρήστου Κόλτση.' },
  epikoinonia: { title: 'Επικοινωνία · Ασφαλιστικός σύμβουλος στην Έδεσσα', description: `Μίλα με τον ${NAME}: τηλέφωνο 6989118348 ή άφησε το τηλέφωνό σου και σε καλώ εγώ, τηλεφωνικά ή με βιντεοκλήση.` },
  aporrito: { title: 'Πολιτική απορρήτου', description: 'Ποια στοιχεία ζητούνται στη φόρμα, για ποιον λόγο και πώς ζητάς να τα δεις, να τα διορθώσεις ή να τα διαγράψεις.' },
}

// A guide's lead alone is too short for a search result, so the first sentence of the text follows it
const guideDescription = (p: { lead: string; body: string[] }) => {
  const d = `${p.lead} ${p.body[0] ?? ''}`.trim()
  if (d.length <= 158) return d
  const cut = d.slice(0, 157), at = cut.lastIndexOf(' ')
  return cut.slice(0, at > 100 ? at : 157).replace(/[,.;:\s]+$/, '') + '…'
}

export function meta(key: string): Meta {
  const post = key.startsWith('arthro-') && POSTS.find(p => p.id === key.slice(7))
  const moment = key.startsWith('stigmi-') && MOMENTS.find(m => m.id === key.slice(7))
  const m = post ? { title: post.title, description: guideDescription(post) }
    : moment ? { title: moment.title, description: `${moment.lead} ${moment.needs.map(n => n.t).join(', ')}: τι αξίζει να σκεφτείς, με απλά λόγια.` }
    : key === 'careapp' && !BUILT_ACTIVE ? { title: 'NN CareApp', description: 'Η σελίδα δεν είναι πια ενεργή. Δες την ασφάλεια υγείας ή πάρε με τηλέφωνο.' }
    : META[key] ?? META.arxiki
  return key === 'arxiki' ? m : { ...m, title: `${m.title} · ${NAME}` }
}

// Breadcrumbs above the title: the parent pages, from the home page down (the current page itself is not repeated)
const PARENT: Record<string, string> = { spoudes: 'ergaleia', syntaxi: 'ergaleia', xartis: 'ergaleia', kalypsi: 'ergaleia' }
const LABEL: Record<string, string> = { arxiki: 'Αρχική', blog: 'Άρθρα', stigmes: 'Στιγμές ζωής', ergaleia: 'Εργαλεία' }
export function crumbs(key: string, post = false): [string, string][] {
  if (key === 'arxiki' || PRIVATE.includes(key)) return []
  const parent = post || key.startsWith('arthro-') ? 'blog' : key.startsWith('stigmi-') ? 'stigmes' : PARENT[key]
  return [['arxiki', LABEL.arxiki], ...(parent ? [[parent, LABEL[parent]] as [string, string]] : [])]
}
export const crumbLabel = (key: string) => LABEL[key] ?? meta(key).title.replace(/ · Χρήστος Κόλτσης$/, '')

// "Δες επίσης": two or three related pages at the end of each page, so readers (and Google) find the rest of the site
const GUIDES = ['arthro-symvevlimeno', 'arthro-anamoni', 'arthro-epidoma', 'arthro-apallagi']
export function related(key: string, post = false): string[] {
  if (post) return ['erotimatologio', 'ygeia', 'zoi']
  if (key.startsWith('arthro-')) return [...GUIDES.filter(g => g !== key).slice(0, 2), 'erotimatologio']
  if (key === 'stigmi-oikogeneia' || key === 'stigmi-spiti') return ['kalypsi', 'erotimatologio', 'xartis']
  if (key === 'stigmi-epixeirisi') return ['epixeiriseis', 'erotimatologio', 'ergaleia']
  if (key.startsWith('stigmi-')) return ['erotimatologio', 'xartis', 'ergaleia']
  const R: Record<string, string[]> = {
    ygeia: ['arthro-symvevlimeno', 'arthro-apallagi', 'erotimatologio'],
    zoi: ['kalypsi', 'stigmi-oikogeneia', 'stigmi-spiti'],
    kalypsi: ['zoi', 'stigmi-oikogeneia', 'spoudes'],
    apotamieusi: ['spoudes', 'syntaxi', 'diaxeirisi'],
    diaxeirisi: ['apotamieusi', 'syntaxi', 'erotimatologio'],
    epixeiriseis: ['stigmi-epixeirisi', 'zoi', 'ygeia'],
    spoudes: ['apotamieusi', 'stigmi-oikogeneia', 'syntaxi'],
    syntaxi: ['apotamieusi', 'stigmi-syntaxi', 'spoudes'],
    xartis: ['erotimatologio', 'ygeia', 'zoi'],
    erotimatologio: ['xartis', 'ygeia', 'zoi'],
    blog: ['erotimatologio', 'ergaleia', 'ygeia'],
    epikoinonia: ['erotimatologio', 'ergaleia', 'stigmes'],
    careapp: ['ygeia', 'erotimatologio', 'epikoinonia'],
  }
  return R[key] ?? []
}
