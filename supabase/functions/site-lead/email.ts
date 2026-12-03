import { type A, WORD, letter, rank, reasons } from "./needs.ts";
import { type Kid, MODEL_LABEL, calc } from "./spoudes.ts";

// The confirmation email the visitor receives after any form on the site.
// Built only from fields the function has already validated, never from free HTML sent by the browser.
export type Lead = {
  name: string; phone: string; email: string; topic: string; meet: string;
  pref_day: string; pref_slot: string; source: string;
};

const PHONE = "6989118348", MAIL = "christos.koltsis@nnadvisors.gr", SITE = "https://christoskoltsis.gr";
const DAYS: Record<string, string> = { "Δε": "Δευτέρα", "Τρ": "Τρίτη", "Τε": "Τετάρτη", "Πε": "Πέμπτη", "Πα": "Παρασκευή", "Σα": "Σάββατο" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const row = (k: string, v: string) =>
  `<tr><td style="padding:7px 12px 7px 0;color:#5c5c5c;font-size:14px;width:34%;min-width:96px;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:7px 0;font-size:15px;font-weight:bold;color:#111">${esc(v)}</td></tr>`;
const step = (n: string, t: string, d: string, on = false) =>
  `<tr><td style="vertical-align:top;padding:8px 14px 8px 0;width:36px"><div style="width:30px;height:30px;border-radius:15px;background:${on ? "#e56410" : "#ffffff"};border:2px solid #e56410;color:#111;font-weight:bold;font-size:14px;line-height:26px;text-align:center">${n}</div></td><td style="padding:8px 0;font-size:15px;line-height:1.5"><b>${t}</b><br><span style="color:#4a4a4a">${d}</span></td></tr>`;
const label = (t: string) => `<div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:#e56410;padding-bottom:6px">${t}</div>`;

const eur = (n: number) => Math.round(n).toLocaleString("el-GR") + " €";

export function buildEmail(lead: Lead, input: unknown) {
  const kids = lead.source === "spoudes" ? (input as { kids?: Kid[] } | null)?.kids ?? null : null;
  const studies = kids !== null;
  const answers = input as A | null;
  const quiz = lead.source === "erotimatologio" && answers !== null;
  const first = lead.name.trim().split(/\s+/)[0] || "";
  const hasPhone = lead.phone.replace(/\D/g, "").length >= 10;
  const days = lead.pref_day.split(",").map((d) => DAYS[d.trim()]).filter(Boolean).join(", ");
  const subject = studies ? `Το κόστος των σπουδών, ${first}` : quiz ? `Τα αποτελέσματά σου, ${first}` : `Έλαβα το αίτημά σου, ${first}`;

  const intro = studies
    ? hasPhone ? "Σε ευχαριστώ που έκανες τον υπολογισμό. Εδώ είναι το αποτέλεσμά σου και θα σε καλέσω σύντομα για να το δούμε μαζί." : "Σε ευχαριστώ που έκανες τον υπολογισμό. Εδώ είναι το αποτέλεσμά σου και θα σου γράψω εγώ για να το δούμε μαζί."
    : quiz
    ? hasPhone ? "Σε ευχαριστώ που απάντησες στις ερωτήσεις. Εδώ είναι τα αποτελέσματά σου και θα σε καλέσω σύντομα." : "Σε ευχαριστώ που απάντησες στις ερωτήσεις. Εδώ είναι τα αποτελέσματά σου και θα σου γράψω εγώ."
    : "Σε ευχαριστώ που συμπλήρωσες τη φόρμα. Την έλαβα και θα σε καλέσω τις ώρες που διάλεξες.";

  const rows = [
    !quiz && !studies && lead.meet && row("Τρόπος", lead.meet),
    !quiz && !studies && days && row("Μέρες", days),
    !quiz && !studies && lead.pref_slot && row("Ώρες", lead.pref_slot),
    hasPhone && row("Τηλέφωνο", lead.phone),
    row("Email", lead.email),
    lead.topic && row("Θέμα", lead.topic),
  ].filter(Boolean).join("");

  let needs = "", letterHtml = "", needsText = "", letterText = "";
  if (quiz && answers) {
    const r = rank(answers);
    needs = `<tr><td style="padding:6px 32px 4px">${label("ΟΙ ΑΝΑΓΚΕΣ ΣΟΥ, ΜΕ ΤΗ ΣΕΙΡΑ ΠΟΥ ΒΓΗΚΑΝ")}` +
      r.map((x, i) => `<div style="background:#f6f6f6;border-radius:12px;padding:12px 16px;margin-bottom:8px"><span style="font-size:12px;color:#5c5c5c">${i + 1}η ανάγκη</span><br><span style="font-size:24px;font-weight:bold;color:#e56410">${WORD[x.d]}</span><br><span style="font-size:14px;color:#4a4a4a">${reasons(x.d, answers).slice(0, 2).map(esc).join(" ")}</span></div>`).join("") +
      `<div style="background:#fff4ec;border-left:4px solid #e56410;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:4px">Είναι μια πρώτη εικόνα από τις απαντήσεις σου. Το πρόγραμμα και το κόστος τα βρίσκουμε μαζί, πάνω σε ό,τι σου ταιριάζει.</div></td></tr>`;
    const L = letter(answers);
    letterHtml = `<tr><td style="padding:14px 32px 4px">${label("ΓΙΑ ΣΕΝΑ")}${L.map((t) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6">${esc(t)}</p>`).join("")}</td></tr>`;
    needsText = rank(answers).map((x, i) => `${i + 1}η ανάγκη: ${WORD[x.d]}`).join("\n");
    letterText = L.join("\n\n");
  }

  let studiesHtml = "", studiesText = "";
  if (studies && kids) {
    const r = calc(kids), year = new Date().getFullYear();
    const th = (t: string, left = false) => `<th style="padding:7px 8px;font-size:12px;color:#5c5c5c;text-align:${left ? "left" : "right"};border-bottom:1px solid #ddd">${t}</th>`;
    const td = (t: string, left = false, b = false) => `<td style="padding:7px 8px;font-size:14px;text-align:${left ? "left" : "right"};border-bottom:1px solid #eee;${b ? "font-weight:bold;" : ""}">${t}</td>`;
    const table = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr>${th("Έτος", true)}${th("Σήμερα")}${th("Με 2%")}</tr>${r.rows.map((x) => `<tr style="${x.kids > 1 ? "background:#fff4ec" : ""}">${td(String(year + x.t), true)}${td(eur(x.totalToday))}${td(eur(x.totalNominal), false, true)}</tr>`).join("")}</table>`;
    const box = (t: string) => `<div style="background:#fff4ec;border-left:4px solid #e56410;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:10px">${t}</div>`;
    const overlap = r.overlap.length ? `Στα έτη ${year + r.overlap[0]}–${year + r.overlap[r.overlap.length - 1]} σπουδάζουν ταυτόχρονα περισσότερα από ένα παιδιά. Η πιο βαριά χρονιά είναι το ${year + r.peak.t}, με ${eur(r.peak.totalNominal)}.` : "";
    const wait = r.delayTotal !== null ? `Αν ξεκινήσεις ${r.delayYears} ${r.delayYears === 1 ? "χρόνο" : "χρόνια"} αργότερα, χρειάζεσαι ${eur(r.delayTotal)} τον μήνα αντί για ${eur(r.saveTotal)}.` : "";
    const where = kids.map((k, i) => `${kids.length > 1 ? `Παιδί ${i + 1}: ` : ""}${k.age} ετών, ${MODEL_LABEL[k.model]}, ${k.years} χρόνια σπουδών`).join(" · ");
    studiesHtml = `<tr><td style="padding:6px 32px 4px">${label("ΤΟ ΚΟΣΤΟΣ ΤΩΝ ΣΠΟΥΔΩΝ")}<div style="font-size:13px;color:#5c5c5c;padding-bottom:8px">${esc(where)}</div>` +
      `<table role="presentation" width="100%" cellspacing="8" cellpadding="0"><tr><td style="background:#f6f6f6;border-radius:12px;padding:12px;font-size:12px;color:#5c5c5c">Σήμερα<br><b style="font-size:20px;color:#111">${eur(r.totalToday)}</b></td><td style="background:#f6f6f6;border-radius:12px;padding:12px;font-size:12px;color:#5c5c5c">Με πληθωρισμό 2%<br><b style="font-size:20px;color:#111">${eur(r.totalNominal)}</b></td><td style="background:#e56410;border-radius:12px;padding:12px;font-size:12px;color:#111">Βάλε στην άκρη<br><b style="font-size:20px">${eur(r.saveTotal)}/μήνα</b></td></tr></table>` +
      `${table}${overlap ? box(esc(overlap) + " Γι' αυτό αξίζει να ξεκινήσεις νωρίς.") : ""}${wait ? box(esc(wait)) : ""}` +
      `<div style="font-size:12px;line-height:1.5;color:#777;padding-top:10px">Ενδεικτικός υπολογισμός με τα ποσά που έγραψες εσύ, πληθωρισμό 2% και μεσαίο σενάριο απόδοσης, μετά τις χρεώσεις. Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή.</div></td></tr>`;
    studiesText = [`Το κόστος των σπουδών (${where})`, `Σήμερα: ${eur(r.totalToday)}\nΜε πληθωρισμό 2%: ${eur(r.totalNominal)}\nΒάλε στην άκρη: ${eur(r.saveTotal)} τον μήνα`, r.rows.map((x) => `${year + x.t}: ${eur(x.totalToday)} σήμερα, ${eur(x.totalNominal)} με 2%`).join("\n"), overlap, wait, "Ενδεικτικός υπολογισμός με τα ποσά που έγραψες εσύ, πληθωρισμό 2% και μεσαίο σενάριο απόδοσης, μετά τις χρεώσεις. Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή."].filter(Boolean).join("\n\n");
  }

  const steps = (studies ? [
    step("✓", "Σου έστειλα το αποτέλεσμα", "Το έχεις εδώ, για να το δεις με την ησυχία σου.", true),
    step("2", "Το βλέπουμε μαζί", "Αν θες να το προσαρμόσουμε στα δικά σου νούμερα, κλείσε ραντεβού από το christoskoltsis.gr ή πάρε με."),
    step("3", hasPhone ? "Σε καλώ εγώ" : "Μιλάμε", hasPhone ? "Θα σε καλέσω σύντομα, χωρίς καμία δέσμευση." : "Θα σου γράψω εγώ, ή πάρε με όποτε θέλεις."),
  ] : [
    step("✓", "Έλαβα το αίτημά σου", "Έγινε μόλις τώρα.", true),
    step("2", "Δεύτερο email με την ακριβή ώρα", "Θα σου γράψω με τη συγκεκριμένη μέρα και ώρα. Εκείνο το email επιβεβαιώνει ότι το ραντεβού θα γίνει."),
    step("3", hasPhone ? "Σε καλώ εγώ" : "Μιλάμε", hasPhone ? "Την ώρα που θα έχουμε κλείσει, με τον τρόπο που διάλεξες." : "Θα σου γράψω εγώ, ή πάρε με όποτε θέλεις."),
  ]).join("");

  const html = `<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#f0f0f0;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="display:none;max-height:0;overflow:hidden">${studies ? "Το αποτέλεσμα του υπολογισμού σου, μαζί με τα επόμενα βήματα." : "Θα σου γράψω και δεύτερο email με την ακριβή ώρα του ραντεβού."}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f0f0f0;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;border:1px solid #e3e3e3">
<tr><td style="background:#e56410;border-radius:16px 16px 0 0;padding:18px 32px"><table role="presentation" width="100%"><tr><td style="width:44px"><img src="${SITE}/icon-192.png" width="40" height="40" alt="" style="display:block;border-radius:9px"></td><td style="font-size:18px;font-weight:bold;color:#111;padding-left:10px">Χρήστος Κόλτσης</td></tr></table></td></tr>
<tr><td style="padding:28px 32px 6px"><div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:#e56410">${studies ? "ΤΟ ΑΠΟΤΕΛΕΣΜΑ ΣΟΥ ΕΙΝΑΙ ΕΔΩ" : quiz ? "ΤΑ ΑΠΟΤΕΛΕΣΜΑΤΑ ΣΟΥ ΕΙΝΑΙ ΕΔΩ" : "ΤΟ ΑΙΤΗΜΑ ΣΟΥ ΕΦΤΑΣΕ"}</div><h1 style="margin:8px 0 0;font-size:28px;line-height:1.15;color:#111">Σε ευχαριστώ${first ? ", " + esc(first) : ""}!</h1></td></tr>
<tr><td style="padding:10px 32px 14px;font-size:16px;line-height:1.6">${intro}</td></tr>
${needs}${letterHtml}${studiesHtml}
<tr><td style="padding:10px 32px 4px">${label("ΤΑ ΣΤΟΙΧΕΙΑ ΠΟΥ ΜΟΥ ΕΔΩΣΕΣ")}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #eee">${rows}</table></td></tr>
<tr><td style="padding:18px 32px 4px">${label("ΤΙ ΑΚΟΛΟΥΘΕΙ")}<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${steps}</table></td></tr>
<tr><td style="padding:10px 32px 0;font-size:14px;line-height:1.6;color:#4a4a4a">Αν κάτι από τα παραπάνω δεν σου κάνει, απάντησε σε αυτό το email ή πάρε με κατευθείαν.</td></tr>
<tr><td align="center" style="padding:20px 32px"><a href="tel:${PHONE}" style="display:inline-block;background:#e56410;color:#111;font-weight:bold;font-size:16px;text-decoration:none;padding:14px 26px;border-radius:999px;margin:4px;border:2px solid #111">Πάρε με στο ${PHONE}</a> <a href="mailto:${MAIL}" style="display:inline-block;background:#fff;color:#111;font-weight:bold;font-size:16px;text-decoration:none;padding:12px 24px;border-radius:999px;margin:4px;border:2px solid #111">Στείλε μου email</a></td></tr>
<tr><td style="padding:16px 32px 8px;border-top:1px solid #f0f0f0;font-size:14px;line-height:1.6;color:#5c5c5c"><strong style="color:#111">Χρήστος Κόλτσης</strong><br>Ασφαλιστικός &amp; Χρηματοοικονομικός Σύμβουλος · NN Hellas · Έδεσσα<br>${PHONE} · ${MAIL} · christoskoltsis.gr</td></tr>
<tr><td style="padding:8px 32px 26px;font-size:12px;line-height:1.55;color:#777">Έλαβες αυτό το μήνυμα επειδή συμπλήρωσες μια φόρμα στο christoskoltsis.gr. Τα στοιχεία σου τα χρησιμοποιώ μόνο για να επικοινωνήσω μαζί σου και διαγράφονται αυτόματα μετά από 12 μήνες. Για να τα διαγράψω νωρίτερα, απάντησε σε αυτό το email. <a href="${SITE}/aporrito/" style="color:#777">Πολιτική απορρήτου</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    `Σε ευχαριστώ${first ? ", " + first : ""}!`, intro, needsText, letterText, studiesText,
    `Τα στοιχεία που μου έδωσες:\n${[!quiz && !studies && lead.meet && `Τρόπος: ${lead.meet}`, !quiz && !studies && days && `Μέρες: ${days}`, !quiz && !studies && lead.pref_slot && `Ώρες: ${lead.pref_slot}`, hasPhone && `Τηλέφωνο: ${lead.phone}`, `Email: ${lead.email}`, lead.topic && `Θέμα: ${lead.topic}`].filter(Boolean).join("\n")}`,
    studies ? "Τι ακολουθεί:\n1. Σου έστειλα το αποτέλεσμα.\n2. Αν θες, το βλέπουμε μαζί σε ραντεβού.\n3. " + (hasPhone ? "Θα σε καλέσω σύντομα, χωρίς καμία δέσμευση." : "Μιλάμε όποτε θέλεις.")
      : "Τι ακολουθεί:\n1. Έλαβα το αίτημά σου.\n2. Θα σου γράψω δεύτερο email με την ακριβή μέρα και ώρα, που επιβεβαιώνει ότι το ραντεβού θα γίνει.\n3. " + (hasPhone ? "Σε καλώ εγώ." : "Μιλάμε."),
    `Χρήστος Κόλτσης\nΑσφαλιστικός & Χρηματοοικονομικός Σύμβουλος · NN Hellas · Έδεσσα\n${PHONE} · ${MAIL} · christoskoltsis.gr`,
    `Έλαβες αυτό το μήνυμα επειδή συμπλήρωσες μια φόρμα στο christoskoltsis.gr. Τα στοιχεία σου διαγράφονται αυτόματα μετά από 12 μήνες. Για νωρίτερη διαγραφή, απάντησε σε αυτό το email. Πολιτική απορρήτου: ${SITE}/aporrito/`,
  ].filter(Boolean).join("\n\n");

  return { subject, html, text };
}
