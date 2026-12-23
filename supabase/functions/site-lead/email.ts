import { type A, WORD, letter, rank, reasons, thema } from "./needs.ts";
import { TAX as TAX_SHARE, bizSav, calc as calcSavings, per as perPay, planOf, sanitize as sanitizeSavings, scenarios, type Sav, yearly } from "./apotamieusi.ts";
import { type Kid, MODEL_LABEL, calc } from "./spoudes.ts";
import { calc as calcPension, sanitize as sanitizePension } from "./syntaxi.ts";
import { NONE as BIZ_NONE, TAX as BIZ_TAX, findings as bizFindings, sanitize as sanitizeBiz } from "./biz.ts";
import { RATES as CAP_RATES, calc as calcCap, disclaimer as capNote, fmtPct, sanitize as sanitizeCap } from "./kefalaia.ts";
import { COST_NOTE as LIFE_COST_NOTE, COVERED as LIFE_COVERED, FINE as LIFE_FINE, calc as calcLife, meaning as lifeMeaning, sanitize as sanitizeLife } from "./kalypsi.ts";
import type { Cost } from "./cost.ts";
import { CID, PAD, ROW, plot } from "./chart.ts";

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

// Το μικρό όνομα για το «Σε ευχαριστώ, …». Όταν δεν μοιάζει με όνομα, το email γράφει απλώς «Σε ευχαριστώ!».
export function firstName(full: string) {
  const w = String(full || "").trim().split(/\s+/)[0] || "";
  if (w.length < 3 || w.length > 20 || /[\d@._'"]/.test(w) || /(.)\1\1/i.test(w)) return "";
  if (!/^[A-Za-zΆ-ώ]+$/.test(w)) return "";
  let t = w.charAt(0).toLocaleUpperCase("el") + w.slice(1).toLocaleLowerCase("el");
  // Ελληνικά ονόματα σε κλητική: Νίκος → Νίκο, Μιχάλης → Μιχάλη, Ηλίας → Ηλία, Νικόλαος → Νικόλα, Αθανάσιος → Αθανάσιε
  if (/^[Ά-ώ]+$/.test(t) && /ιος$/.test(t)) t = t.slice(0, -2) + "ε";
  else if (/^[Ά-ώ]+$/.test(t) && /[αά]ος$/.test(t)) t = t.slice(0, -2);
  else if (/^[Ά-ώ]+$/.test(t) && t.endsWith("ς")) t = t.slice(0, -1);
  return t;
}

export function prettyPhone(p: string) {
  let d = String(p || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("30")) d = d.slice(2);
  return d.length === 10 ? d.slice(0, 4) + " " + d.slice(4, 7) + " " + d.slice(7) : String(p || "").trim();
}

// One photo under the orange header, matched to the topic. The files live in public/img/email and must be online before this runs.
// The questionnaire shows the photo of the visitor's first need (ΥΓΕΙΑ, ΖΩΗ or ΑΠΟΤΑΜΙΕΥΣΗ).
const PHOTO: Record<string, string> = { spoudes: "spoudes", syntaxi: "syntaxi", kefalaia: "apotamieusi", epixeirisi: "epixeiriseis", kalypsi: "zoi" };
const photoRow = (img: string) =>
  `<tr><td style="padding:0"><img src="${SITE}/img/email/${img}.jpg" width="600" height="240" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>`;

// Christos's profiles, the same as CHANNELS in src/social.tsx
const SOCIAL: [string, string][] = [["Facebook", "https://www.facebook.com/share/1dAr6VsC8o/"], ["Instagram", "https://www.instagram.com/koltsis_advisor/"], ["LinkedIn", "https://www.linkedin.com/in/christos-koltsis"], ["WhatsApp", `https://wa.me/30${PHONE}`]];

const eur = (n: number) => Math.round(n).toLocaleString("el-GR") + " €";

const ordinal = (y: number) => `${y}${y >= 20 && y % 10 === 0 ? "ό" : "ο"} έτος`;
// The rising curve: the lines are the inline picture from chart.ts, the amounts on the left and the years below are text
function curve(s: Sav, business = false) {
  const p = plot(s), tk = s.years <= 30 ? 5 : 10, small = "font-size:12px;line-height:14px;color:#5c5c5c;";
  const ys = Array.from({ length: p.rows + 1 }, (_, i) => `<tr><td height="${i < p.rows ? ROW : PAD * 2}" valign="top" style="height:${i < p.rows ? ROW : PAD * 2}px;padding:0 8px 0 0;text-align:right;white-space:nowrap;${small}">${eur((p.rows - i) * p.step)}</td></tr>`).join("");
  const n = Math.floor(s.years / tk), rest = s.years - n * tk;
  const xs = Array.from({ length: n }, (_, i) => `<td width="${tk * 100 / s.years}%" style="text-align:right;${small}">${(i + 1) * tk}${(i + 1) * tk >= 20 && (i + 1) * tk % 10 === 0 ? "ό" : "ο"}${i === 0 ? " έτος" : ""}</td>`).join("") + (rest ? `<td width="${rest * 100 / s.years}%"></td>` : "");
  const last = p.mid[s.years], alt = `Η καμπύλη της αξίας σε ${s.years} χρόνια: μεσαίο σενάριο ${eur(last.value)}, καταβολές ${eur(last.paid)}`;
  const key = (st: string, t: string) => `<span style="white-space:nowrap"><span style="display:inline-block;width:20px;vertical-align:middle;${st}"></span> ${t}</span>`;
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:8px"><tr><td width="1" valign="top" style="padding:0"><table role="presentation" cellspacing="0" cellpadding="0">${ys}</table></td><td valign="top" style="padding:0"><img src="cid:${CID}" width="100%" height="${p.height}" alt="${esc(alt)}" style="display:block;width:100%;height:${p.height}px;border:0;font-size:13px;color:#5c5c5c"></td></tr><tr><td></td><td style="padding:0"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>${xs}</tr></table></td></tr></table>` +
    `<div style="font-size:12px;line-height:2;color:#5c5c5c;padding-top:4px">${[key("border-top:4px solid #c4530a", "Μεσαίο σενάριο"), key("height:12px;background:#f9dcc8", "Εύρος"), key("border-top:2px dashed #787c86", "Καταβολές"), business ? key("border-top:2px dotted #787c86", "Μετά το όφελος") : ""].filter(Boolean).join(" &nbsp; ")}</div>`;
}

// How the savings may grow, year by year (ΑΠΟΤΑΜΙΕΥΣΗ and ΕΠΙΧΕΙΡΗΣΕΙΣ)
function yearTable(s: Sav, business = false) {
  const th = (t: string, right = true) => `<td style="padding:6px 8px;font-size:12px;color:#5c5c5c;${right ? "text-align:right;" : ""}border-bottom:1px solid #e2e2e2">${t}</td>`;
  const td = (t: string, o = "") => `<td style="padding:7px 8px;font-size:14px;text-align:right;white-space:nowrap;border-bottom:1px solid #eee;${o}">${t}</td>`;
  return `<div style="font-size:14px;color:#111;font-weight:bold;padding-top:10px">Πώς μπορεί να εξελιχθεί η αξία, με ${eur(planOf(s))} τον μήνα και αύξηση ${s.esc}% κάθε χρόνο</div>${curve(s, business)}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="y" style="margin-top:6px"><tr>${th("Έτος", false)}${th("Έχεις βάλει")}${th("Χαμηλό")}${th("Μεσαίο")}${th("Υψηλό")}</tr>${yearly(s).map((x) => `<tr><td style="padding:7px 8px;font-size:14px;border-bottom:1px solid #eee">${ordinal(x.y).replace(" έτος", "")}</td>${td(eur(x.paid))}${td(eur(x.low))}${td(eur(x.mid), "font-weight:bold;background:#fff4ec")}${td(eur(x.high))}</tr>`).join("")}</table>`;
}
const yearText = (s: Sav) => [`Με ${eur(planOf(s))} τον μήνα: έτος · έχεις βάλει · χαμηλό · μεσαίο · υψηλό`, ...yearly(s).map((x) => `${ordinal(x.y)} · ${eur(x.paid)} · ${eur(x.low)} · ${eur(x.mid)} · ${eur(x.high)}`)].join("\n");

// `cost` is passed only when Christos has switched on indicative prices for visitors (secret COST_TO_CLIENT=on)
export function buildEmail(lead: Lead, input: unknown, cost: Cost | null = null) {
  const kids = lead.source === "spoudes" ? (input as { kids?: Kid[] } | null)?.kids ?? null : null;
  const studies = kids !== null;
  const answers = input as A | null;
  const quiz = lead.source === "erotimatologio" && answers !== null;
  const pen = lead.source === "syntaxi" ? sanitizePension(input) : null;
  const pension = pen !== null;
  const cap = lead.source === "kefalaia" ? sanitizeCap(input) : null;
  const capital = cap !== null;
  const bizA = lead.source === "epixeirisi" ? sanitizeBiz(input) : null;
  const biz = bizA !== null;
  const kal = lead.source === "kalypsi" ? sanitizeLife(input) : null;
  const life = kal !== null;
  const calcDone = studies || pension || capital || life;
  // Questionnaire-style wording (thanks for the answers, results, call back), for the ERP questionnaire and the business one
  const qz = (lead.source === "erotimatologio" && answers !== null) || biz;
  const only = quiz && answers ? thema(answers) : null;
  const first = firstName(lead.name);
  const phone = prettyPhone(lead.phone);
  const hasPhone = lead.phone.replace(/\D/g, "").length >= 10;
  const days = lead.pref_day.split(",").map((d) => DAYS[d.trim()]).filter(Boolean).join(", ");
  const withName = (t: string) => (first ? `${t}, ${first}` : t);
  const subject = studies ? withName("Το κόστος των σπουδών") : pension ? withName("Η σύνταξή σου") : capital ? withName("Τα κεφάλαιά σου") : life ? withName("Η ασφάλεια ζωής που χρειάζεσαι") : biz ? withName("Τα αποτελέσματά σου") : quiz ? withName(only ? `${WORD[only]}: τα αποτελέσματά σου` : "Τα αποτελέσματά σου") : withName("Έλαβα το αίτημά σου");

  const intro = calcDone
    ? hasPhone ? "Σε ευχαριστώ που έκανες τον υπολογισμό. Εδώ είναι το αποτέλεσμά σου και θα σε καλέσω σύντομα για να το δούμε μαζί." : "Σε ευχαριστώ που έκανες τον υπολογισμό. Εδώ είναι το αποτέλεσμά σου και θα σου γράψω εγώ για να το δούμε μαζί."
    : qz
    ? hasPhone ? "Σε ευχαριστώ που απάντησες στις ερωτήσεις. Εδώ είναι τα αποτελέσματά σου και θα σε καλέσω σύντομα." : "Σε ευχαριστώ που απάντησες στις ερωτήσεις. Εδώ είναι τα αποτελέσματά σου και θα σου γράψω εγώ."
    : "Σε ευχαριστώ που συμπλήρωσες τη φόρμα. Την έλαβα και θα σε καλέσω τις ώρες που διάλεξες.";

  const rows = [
    !qz && !calcDone && lead.meet && row("Τρόπος", lead.meet),
    !qz && !calcDone && days && row("Μέρες", days),
    !qz && !calcDone && lead.pref_slot && row("Ώρες", lead.pref_slot),
    hasPhone && row("Τηλέφωνο", phone),
    row("Email", lead.email),
    lead.topic && row("Θέμα", lead.topic),
  ].filter(Boolean).join("");

  let needs = "", letterHtml = "", needsText = "", letterText = "";
  if (quiz && answers) {
    const r = rank(answers);
    needs = `<tr><td style="padding:6px 32px 4px">${label(only ? "Η ΑΝΑΓΚΗ ΣΟΥ" : "ΟΙ ΑΝΑΓΚΕΣ ΣΟΥ, ΜΕ ΤΗ ΣΕΙΡΑ ΠΟΥ ΒΓΗΚΑΝ")}` +
      r.map((x, i) => `<div style="background:#f6f6f6;border-radius:12px;padding:12px 16px;margin-bottom:8px">${only ? "" : `<span style="font-size:12px;color:#5c5c5c">${i + 1}η ανάγκη</span><br>`}<span style="font-size:24px;font-weight:bold;color:#e56410">${WORD[x.d]}</span><br><span style="font-size:14px;color:#4a4a4a">${reasons(x.d, answers).slice(0, 2).map(esc).join(" ")}</span></div>`).join("") +
      `<div style="background:#fff4ec;border-left:4px solid #e56410;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:4px">Είναι μια πρώτη εικόνα από τις απαντήσεις σου. Το πρόγραμμα και το κόστος τα βρίσκουμε μαζί, πάνω σε ό,τι σου ταιριάζει.</div></td></tr>`;
    const L = letter(answers);
    letterHtml = `<tr><td style="padding:14px 32px 4px">${label("ΓΙΑ ΣΕΝΑ")}${L.map((t) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6">${esc(t)}</p>`).join("")}</td></tr>`;
    needsText = rank(answers).map((x, i) => only ? `Η ανάγκη σου: ${WORD[x.d]}` : `${i + 1}η ανάγκη: ${WORD[x.d]}`).join("\n");
    letterText = L.join("\n\n");
  }

  // Savings work like the studies and pension calculators: the visitor's own goal and amount, middle scenario.
  // On the ΑΠΟΤΑΜΙΕΥΣΗ questionnaire always; on the full one only when there is a goal (the budget there covers every need).
  let savingsHtml = "", savingsText = "";
  const sav = quiz && answers && (only === "apotamieusi" || (!only && rank(answers).some((x) => x.d === "apotamieusi"))) ? sanitizeSavings(answers as Record<string, unknown>) : null;
  if (sav && (only === "apotamieusi" || sav.target || sav.mode === "monthly")) {
    const bud = only === "apotamieusi" || sav.mode === "monthly";
    const r = calcSavings(sav), yrs = `${sav.years} ${sav.years === 1 ? "χρόνο" : "χρόνια"}`;
    const box = (t: string) => `<div style="background:#fff4ec;border-left:4px solid #e56410;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:10px">${t}</div>`;
    const cell = (k: string, v: string, on = false) => `<td class="n" style="background:${on ? "#e56410" : "#f6f6f6"};border-radius:12px;padding:12px;font-size:12px;color:${on ? "#111" : "#5c5c5c"}">${k}<br><b style="font-size:18px;color:#111;white-space:nowrap">${v}</b></td>`;
    const goal = sav.target && r.monthly !== null ? `Για να μαζέψεις ${eur(sav.target)} σε ${yrs}, χρειάζεται να βάζεις περίπου ${eur(r.monthly)} τον μήνα${sav.freq > 1 ? ` (${perPay(r.monthly, sav.freq)})` : ""}, με αύξηση ${sav.esc}% κάθε χρόνο. Σε σημερινά χρήματα, τα ${eur(sav.target)} τότε αξίζουν περίπου ${eur(r.targetToday!)}.` : "";
    const own = bud ? `Με τα ${eur(sav.budget)} τον μήνα${sav.freq > 1 ? ` (${perPay(sav.budget, sav.freq)})` : ""}, με αύξηση ${sav.esc}% κάθε χρόνο, σε ${yrs} βάζεις ${eur(r.paidIn)} και μαζεύεις περίπου ${eur(r.fromBudget)}.` : "";
    const wait = r.delayMonthly !== null ? `Αν ξεκινήσεις ${r.delayYears} ${r.delayYears === 1 ? "χρόνο" : "χρόνια"} αργότερα, για τον ίδιο στόχο χρειάζεσαι ${eur(r.delayMonthly)} τον μήνα αντί για ${eur(r.monthly!)}.` : "";
    const sc = scenarios(sav), NAMES = ["Χαμηλό σενάριο", "Μεσαίο σενάριο", "Υψηλό σενάριο"];
    const box3 = (title: string, v: (i: number) => string) => `<div style="font-size:14px;color:#111;font-weight:bold;padding-top:10px">${esc(title)}</div><table role="presentation" width="100%" cellspacing="8" cellpadding="0"><tr>${NAMES.map((k, i) => cell(k, v(i), i === 1)).join("")}</tr></table>`;
    const goalV = (i: number) => eur(sc[i].monthly!);
    // The table follows the same monthly amount as the chart on the page: what the goal takes, or the visitor's own amount
    const yTable = yearTable(sav);
    const scTable = (sav.target ? box3("Για τον στόχο σου, τι να βάζεις τον μήνα", goalV) : "") + yTable;
    const range = [sav.target ? `Για τον στόχο σου χρειάζεσαι από ${eur(sc[2].monthly!)} ως ${eur(sc[0].monthly!)} τον μήνα, ανάλογα με το σενάριο.` : "", bud && !sav.target ? `Με ${eur(sav.budget)} τον μήνα, σε ${yrs} μαζεύεις από περίπου ${eur(sc[0].fromBudget)} ως ${eur(sc[2].fromBudget)}.` : ""].filter(Boolean).join(" ");
    const fine = "Ενδεικτικός υπολογισμός με τα ποσά που έδωσες εσύ, το μεσαίο σενάριο απόδοσης και ένα εύρος γύρω από αυτό (χαμηλό και υψηλό), μετά τις χρεώσεις. Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή.";
    const cells = [sav.target && r.monthly !== null ? cell("Ο στόχος σου", eur(sav.target)) + cell("Βάλε στην άκρη", eur(r.monthly) + " /μήνα", true) : "", bud && !sav.target ? cell(`Με ${eur(sav.budget)} /μήνα`, eur(r.fromBudget), true) : ""].join("");
    savingsHtml = `<tr><td style="padding:14px 32px 4px">${label("Η ΑΠΟΤΑΜΙΕΥΣΗ ΣΟΥ")}<div style="font-size:13px;color:#5c5c5c;padding-bottom:8px">Σε ${esc(yrs)}</div><table role="presentation" width="100%" cellspacing="8" cellpadding="0"><tr>${cells}</tr></table>${scTable}` +
      [range, goal, own].filter(Boolean).map((t) => `<p style="margin:10px 0 0;font-size:15px;line-height:1.6">${esc(t)}</p>`).join("") + (wait ? box(esc(wait)) : "") +
      `<div style="font-size:12px;line-height:1.5;color:#777;padding-top:10px">${fine}</div></td></tr>`;
    savingsText = ["Η αποταμίευσή σου", [sav.target ? NAMES.map((k, i) => `${k}: ${goalV(i)} τον μήνα`).join("\n") : "", yearText(sav)].filter(Boolean).join("\n\n"), range, goal, own, wait, fine].filter(Boolean).join("\n\n");
  }

  let costHtml = "", costText = "";
  if (quiz && cost) {
    const eur2 = (n: number) => n.toLocaleString("el-GR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
    const ORDER = (["ygeia", "zoi", "apotamieusi"] as const).filter((d) => cost.byNeed[d]);
    const who = (d: string) => {
      const ls = cost.lines.filter((l) => l.need === d);
      if (d === "apotamieusi") return `Ό,τι περισσεύει από τα ${cost.budget} € που μου είπες, για το αύριο`;
      // The life price only makes sense next to the capital it buys
      if (d === "zoi") { const cap = ls.find((l) => l.capital)?.capital; return cap ? `Κεφάλαιο ${eur(cap)} · ζωή και ανικανότητα` : "Για σένα · ζωή και ανικανότητα"; }
      const people = new Set(ls.map((l) => l.who)).size;
      return people > 1 ? `Για ${people} άτομα, με την έκπτωση οικογένειας` : "Για σένα";
    };
    const line = (d: string) => `<tr><td style="padding:10px 0;border-bottom:1px solid #eee;width:56px;vertical-align:middle"><img src="${SITE}/img/email/${d}-mikri.jpg" width="44" height="44" alt="" style="display:block;border-radius:10px;border:0"></td><td style="padding:10px 8px;border-bottom:1px solid #eee"><span style="font-size:20px;font-weight:bold;color:#e56410">${WORD[d as keyof typeof WORD]}</span><br><span style="font-size:13px;color:#5c5c5c">${esc(who(d))}</span></td><td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;font-size:17px;font-weight:bold;white-space:nowrap">${eur2(cost.byNeed[d as keyof typeof cost.byNeed] ?? 0)}<br><span style="font-size:12px;font-weight:normal;color:#5c5c5c">/μήνα</span></td></tr>`;
    const fits = cost.total <= cost.budget;
    const note = fits ? `Είναι μέσα στα ${cost.budget} € που μου είπες ότι θα διέθετες τον μήνα. Στο τηλέφωνο το προσαρμόζουμε σε ό,τι σου ταιριάζει.` : `Είναι πάνω από τα ${cost.budget} € που μου είπες ότι θα διέθετες τον μήνα. Στο τηλέφωνο βλέπουμε μαζί πώς το προσαρμόζουμε, για παράδειγμα ξεκινώντας από την πρώτη σου ανάγκη.`;
    const fine = `Το κόστος είναι ενδεικτικό και μπορεί να διαφέρει στο τελικό πρόγραμμα, ανάλογα με τα στοιχεία υγείας, την ηλικία κατά την έναρξη και τους όρους του συμβολαίου.${cost.byNeed.apotamieusi ? " Το ποσό της αποταμίευσης το αποφασίζεις εσύ." : ""} Δεν είναι προσφορά.`;
    costHtml = `<tr><td style="padding:14px 32px 4px">${label("ΕΝΔΕΙΚΤΙΚΟ ΚΟΣΤΟΣ · ΜΠΟΡΕΙ ΝΑ ΔΙΑΦΕΡΕΙ ΣΤΟ ΤΕΛΙΚΟ ΠΡΟΓΡΑΜΜΑ")}<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${ORDER.map(line).join("")}</table>` +
      `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:10px"><tr><td style="background:#e56410;border-radius:12px;padding:14px 16px;color:#111"><span style="font-size:13px">Σύνολο, ενδεικτικά</span><br><b style="font-size:24px;white-space:nowrap">${eur2(cost.total)}</b> <span style="font-size:13px">/μήνα · περίπου ${cost.annual.toLocaleString("el-GR")} € τον χρόνο</span></td></tr></table>` +
      `<div style="background:#fff4ec;border-left:4px solid #e56410;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:10px">${esc(note)}</div><div style="font-size:12px;line-height:1.5;color:#777;padding-top:10px">${esc(fine)}</div></td></tr>`;
    costText = ["Ενδεικτικό κόστος (μπορεί να διαφέρει στο τελικό πρόγραμμα):", ...ORDER.map((d) => `${WORD[d as keyof typeof WORD]}: ${eur2(cost.byNeed[d as keyof typeof cost.byNeed] ?? 0)} τον μήνα (${who(d)})`), `Σύνολο: ${eur2(cost.total)} τον μήνα`, note, fine].join("\n");
  }

  let studiesHtml = "", studiesText = "", pensionHtml = "", pensionText = "";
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
      `<table role="presentation" width="100%" cellspacing="8" cellpadding="0"><tr><td class="n" style="background:#f6f6f6;border-radius:12px;padding:12px;font-size:12px;color:#5c5c5c">Σήμερα<br><b style="font-size:18px;color:#111;white-space:nowrap">${eur(r.totalToday)}</b></td><td class="n" style="background:#f6f6f6;border-radius:12px;padding:12px;font-size:12px;color:#5c5c5c">Με πληθωρισμό 2%<br><b style="font-size:18px;color:#111;white-space:nowrap">${eur(r.totalNominal)}</b></td><td class="n" style="background:#e56410;border-radius:12px;padding:12px;font-size:12px;color:#111">Βάλε στην άκρη<br><b style="font-size:18px;white-space:nowrap">${eur(r.saveTotal)}</b><br>/μήνα</td></tr></table>` +
      `${table}${overlap ? box(esc(overlap) + " Γι' αυτό αξίζει να ξεκινήσεις νωρίς.") : ""}${wait ? box(esc(wait)) : ""}` +
      `<div style="font-size:12px;line-height:1.5;color:#777;padding-top:10px">Ενδεικτικός υπολογισμός με τα ποσά που έγραψες εσύ, πληθωρισμό 2% και μεσαίο σενάριο απόδοσης, μετά τις χρεώσεις. Το μηνιαίο ποσό ανεβαίνει 2% κάθε χρόνο, όσο και ο πληθωρισμός. Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή.</div></td></tr>`;
    studiesText = [`Το κόστος των σπουδών (${where})`, `Σήμερα: ${eur(r.totalToday)}\nΜε πληθωρισμό 2%: ${eur(r.totalNominal)}\nΒάλε στην άκρη: ${eur(r.saveTotal)} τον μήνα`, r.rows.map((x) => `${year + x.t}: ${eur(x.totalToday)} σήμερα, ${eur(x.totalNominal)} με 2%`).join("\n"), overlap, wait, "Ενδεικτικός υπολογισμός με τα ποσά που έγραψες εσύ, πληθωρισμό 2% και μεσαίο σενάριο απόδοσης, μετά τις χρεώσεις. Το μηνιαίο ποσό ανεβαίνει 2% κάθε χρόνο, όσο και ο πληθωρισμός. Οι αποδόσεις δεν είναι εγγυημένες. Δεν είναι επενδυτική συμβουλή."].filter(Boolean).join("\n\n");
  }

  if (pen) {
    const r = calcPension(pen);
    const box = (t: string) => `<div style="background:#fff4ec;border-left:4px solid #e56410;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:10px">${t}</div>`;
    const where = `${pen.age} ετών · σύνταξη από τα 67`;
    const assumptions = "Ενδεικτικός υπολογισμός με απλές παραδοχές: μεσαίο σενάριο απόδοσης μετά τις χρεώσεις, πληθωρισμός 2%, κεφάλαιο που φτάνει ως τα 85. Το μηνιαίο ποσό ανεβαίνει 2% κάθε χρόνο, όσο και ο πληθωρισμός. Τα ποσά σύνταξης τα έδωσες εσύ. Ποσά σε σημερινά χρήματα. Δεν είναι επενδυτική συμβουλή και δεν εγγυάται αποδόσεις.";
    const capLine = `Για να καλύψεις τα ${eur(r.gap)} τον μήνα ως τα 85, χρειάζεσαι κεφάλαιο ${eur(r.capital)} σε σημερινά χρήματα (περίπου ${eur(r.capitalNominal)} με πληθωρισμό 2%).`;
    const wait = r.delayMonthly !== null && r.gap > 0 ? `Αν ξεκινήσεις ${r.delayYears} ${r.delayYears === 1 ? "χρόνο" : "χρόνια"} αργότερα, χρειάζεσαι ${eur(r.delayMonthly)} τον μήνα αντί για ${eur(r.monthly)}, δηλαδή ${eur(r.delayMonthly - r.monthly)} παραπάνω κάθε μήνα.` : "";
    const covered = "Με όσα υπολογίζεις, η σύνταξη που θέλεις καλύπτεται. Αξίζει να το ξαναδούμε μαζί κάθε λίγα χρόνια.";
    pensionHtml = `<tr><td style="padding:6px 32px 4px">${label("Η ΣΥΝΤΑΞΗ ΣΟΥ")}<div style="font-size:13px;color:#5c5c5c;padding-bottom:8px">${esc(where)}</div>` +
      `<table role="presentation" width="100%" cellspacing="8" cellpadding="0"><tr><td class="n" style="background:#f6f6f6;border-radius:12px;padding:12px;font-size:12px;color:#5c5c5c">Θέλεις<br><b style="font-size:18px;color:#111;white-space:nowrap">${eur(pen.want)}</b><br>/μήνα</td><td class="n" style="background:#f6f6f6;border-radius:12px;padding:12px;font-size:12px;color:#5c5c5c">Από το κράτος<br><b style="font-size:18px;color:#111;white-space:nowrap">${eur(pen.state)}</b><br>/μήνα</td><td class="n" style="background:#e56410;border-radius:12px;padding:12px;font-size:12px;color:#111">Βάλε στην άκρη<br><b style="font-size:18px;white-space:nowrap">${eur(r.monthly)}</b><br>/μήνα</td></tr></table>` +
      (r.gap > 0 ? `<p style="margin:10px 0 0;font-size:15px;line-height:1.6">${esc(capLine)}</p>${wait ? box(esc(wait)) : ""}` : `<p style="margin:10px 0 0;font-size:15px;line-height:1.6">${esc(covered)}</p>`) +
      `<div style="font-size:12px;line-height:1.5;color:#777;padding-top:10px">${esc(assumptions)}</div></td></tr>`;
    pensionText = ["Η σύνταξή σου (" + where + ")", `Θέλεις: ${eur(pen.want)} τον μήνα\nΑπό το κράτος: ${eur(pen.state)} τον μήνα\nΒάλε στην άκρη: ${eur(r.monthly)} τον μήνα`, r.gap > 0 ? capLine : covered, wait, assumptions].filter(Boolean).join("\n\n");
  }


  let capitalHtml = "", capitalText = "";
  if (cap) {
    const r = calcCap(cap), yrs = `${cap.years} ${cap.years === 1 ? "χρόνο" : "χρόνια"}`;
    const cell = (k: string, v: string, sub: string, on = false) => `<td class="n" style="background:${on ? "#e56410" : "#f6f6f6"};border-radius:12px;padding:12px;font-size:12px;color:${on ? "#111" : "#5c5c5c"}" valign="top">${k}<br><b style="font-size:16px;color:#111">${v}</b><br><span style="font-size:11px">${sub}</span></td>`;
    const view = (title: string, withPayout: boolean) => {
      const rs = withPayout ? r.pay : r.none, last = (k: number) => rs[k].rows[cap.years - 1], range = `${eur(last(0).value)} – ${eur(last(2).value)}`;
      const cells = withPayout
        ? [["Μηνιαία καταβολή", `${eur(rs[1].first)} → ${eur(rs[1].last)}`, "από την 1η μέρα ως το τέλος, μεσαίο σενάριο", false], ["Σύνολο που παίρνεις", eur(last(1).got), `σε ${yrs}, μεσαίο σενάριο`, true], ["Μένει στον λογαριασμό", range, "στα τρία σενάρια", false]] as const
        : [["Σήμερα", eur(cap.amount), "το κεφάλαιό σου", false], ["Μεσαίο σενάριο", eur(last(1).value), `με ${fmtPct(CAP_RATES[1])} τον χρόνο`, true], ["Εύρος", range, `${fmtPct(CAP_RATES[0])} έως ${fmtPct(CAP_RATES[2])}`, false]] as const;
      return {
        html: `<div style="font-size:15px;font-weight:bold;color:#111;padding-top:12px">${title}</div><table role="presentation" width="100%" cellspacing="8" cellpadding="0"><tr>${cells.map(([k, v, sub, on]) => cell(k, v, sub, on)).join("")}</tr></table><div style="font-size:12px;line-height:1.5;color:#777">${esc(capNote(cap.age, withPayout))}</div>`,
        text: `${title}\n${cells.map(([k, v, sub]) => `${k}: ${v} (${sub})`).join("\n")}\n${capNote(cap.age, withPayout)}`,
      };
    };
    const a = view("Χωρίς καταβολές", false), b = view("Με μηνιαίες καταβολές", true), where = `Κεφάλαιο ${eur(cap.amount)} · ${cap.age} ετών · ${yrs}`;
    capitalHtml = `<tr><td style="padding:6px 32px 4px">${label("ΤΑ ΚΕΦΑΛΑΙΑ ΣΟΥ")}<div style="font-size:13px;color:#5c5c5c;padding-bottom:4px">${esc(where)}</div>${a.html}${b.html}</td></tr>`;
    capitalText = ["Τα κεφάλαιά σου (" + where + ")", a.text, b.text].join("\n\n");
  }



  let lifeHtml = "", lifeText = "";
  if (kal) {
    const r = calcLife(kal);
    const cell = (k: string, v: string, sub: string, on = false) => `<td class="n" style="background:${on ? "#e56410" : "#f6f6f6"};border-radius:12px;padding:12px;font-size:12px;color:${on ? "#111" : "#5c5c5c"}" valign="top">${k}<br><b style="font-size:16px;color:#111">${v}</b><br><span style="font-size:11px">${sub}</span></td>`;
    const where = `Εισόδημα ${eur(kal.income)} τον μήνα · ${kal.years} ${kal.years === 1 ? "χρόνο" : "χρόνια"}`;
    const times = r.times >= 1 ? `περίπου ${r.times.toFixed(1).replace(".", ",")} φορές το ετήσιο εισόδημά σου` : "για να είναι ήσυχοι οι δικοί σου";
    const small = (t: string) => `<div style="font-size:12px;line-height:1.5;color:#777;padding-top:10px">${esc(t)}</div>`;
    lifeHtml = `<tr><td style="padding:6px 32px 4px">${label("Η ΑΣΦΑΛΕΙΑ ΖΩΗΣ ΠΟΥ ΧΡΕΙΑΖΕΣΑΙ")}<div style="font-size:13px;color:#5c5c5c;padding-bottom:8px">${esc(where)}</div>` +
      (r.covered
        ? `<p style="margin:10px 0 0;font-size:15px;line-height:1.6">${esc(LIFE_COVERED)}</p>`
        : `<table role="presentation" width="100%" cellspacing="8" cellpadding="0"><tr>${cell("Χρειάζονται συνολικά", eur(r.need), "σε σημερινά χρήματα")}${cell("Υπάρχουν ήδη", eur(kal.have), "αποταμιεύσεις και ασφάλειες")}${cell("Κεφάλαιο που λείπει", eur(r.capital), times, true)}</tr></table>` +
          `<div style="background:#fff4ec;border-left:4px solid #e56410;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:10px"><b>Τι σημαίνει:</b> ${esc(lifeMeaning(kal, r.capital))}</div>${small(LIFE_COST_NOTE)}`) +
      small(LIFE_FINE) + `</td></tr>`;
    lifeText = ["Η ασφάλεια ζωής που χρειάζεσαι (" + where + ")", r.covered ? LIFE_COVERED : `Χρειάζονται συνολικά: ${eur(r.need)} (σε σημερινά χρήματα)\nΥπάρχουν ήδη: ${eur(kal.have)}\nΚεφάλαιο που λείπει: ${eur(r.capital)} (${times})\nΤι σημαίνει: ${lifeMeaning(kal, r.capital)}\n${LIFE_COST_NOTE}`, LIFE_FINE].join("\n\n");
  }

  let bizHtml = "", bizText = "";
  if (bizA) {
    const items = bizFindings(bizA);
    bizHtml = `<tr><td style="padding:6px 32px 4px">${label("ΤΙ ΑΞΙΖΕΙ ΝΑ ΔΟΥΜΕ ΠΡΩΤΑ")}<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${items.map((t) => `<tr><td width="18" valign="top" style="color:#e56410;font-size:18px;line-height:1.5">•</td><td style="padding:2px 0;font-size:15px;line-height:1.6">${esc(t)}</td></tr>`).join("")}</table>` +
      `<div style="background:#fff4ec;border-left:4px solid #e56410;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:10px">${esc(BIZ_TAX)}</div></td></tr>`;
    const bs = bizSav(bizA);
    bizText = ["Τι αξίζει να δούμε πρώτα:", ...items.map((t) => (t === BIZ_NONE ? t : "• " + t)), BIZ_TAX].join("\n");
    if (bs) {
      const r = calcSavings(bs), sc = scenarios(bs), tax = r.paidIn * TAX_SHARE, net = r.paidIn - tax;
      const cell = (k: string, v: string, on = false) => `<td class="n" valign="top" style="background:${on ? "#e56410" : "#f6f6f6"};border-radius:12px;padding:12px;font-size:12px;color:${on ? "#111" : "#5c5c5c"}">${k}<br><b style="font-size:18px;color:#111;white-space:nowrap">${v}</b></td>`;
      const total = `Συνολικό όφελος με το μεσαίο σενάριο: ${eur(r.fromBudget - net)}. Είναι ${eur(r.fromBudget - r.paidIn)} από την αύξηση της αξίας και ${eur(tax)} από τον φόρο που μπορεί να γλιτώσεις. Το πραγματικό κόστος για την επιχείρηση είναι ${eur(net)}.`;
      const span = `Με χαμηλότερη ή υψηλότερη απόδοση, το συνολικό όφελος είναι από ${eur(sc[0].fromBudget - net)} έως ${eur(sc[2].fromBudget - net)}.`;
      const fine = "Ενδεικτικός υπολογισμός με τα ποσά που έδωσες εσύ, μετά τις χρεώσεις. Οι αποδόσεις δεν είναι εγγυημένες. Το φορολογικό όφελος εξαρτάται από την επιχείρησή σου και το συμβόλαιο, και το συζητάμε μαζί με τον λογιστή σου. Δεν είναι επενδυτική συμβουλή.";
      const where = `${eur(bs.budget)} τον μήνα · ${bs.years} χρόνια · ${bs.age} ετών`;
      bizHtml += `<tr><td style="padding:14px 32px 4px">${label("Η ΑΠΟΤΑΜΙΕΥΣΗ ΤΗΣ ΕΠΙΧΕΙΡΗΣΗΣ ΣΟΥ")}<div style="font-size:13px;color:#5c5c5c;padding-bottom:8px">${esc(where)}</div><table role="presentation" width="100%" cellspacing="8" cellpadding="0"><tr>${cell("Καταβολές", eur(r.paidIn))}${cell("Φόρος που μπορεί να γλιτώσεις", eur(tax))}${cell("Συνολική αξία, μεσαίο σενάριο", eur(r.fromBudget), true)}</tr></table>${yearTable(bs, true)}` +
        [total, span].map((t) => `<p style="margin:10px 0 0;font-size:15px;line-height:1.6">${esc(t)}</p>`).join("") + `<div style="font-size:12px;line-height:1.5;color:#777;padding-top:10px">${esc(fine)}</div></td></tr>`;
      bizText += "\n\n" + [`Η αποταμίευση της επιχείρησής σου (${where})`, `Καταβολές: ${eur(r.paidIn)}\nΦόρος που μπορεί να γλιτώσεις: ${eur(tax)}\nΣυνολική αξία, μεσαίο σενάριο: ${eur(r.fromBudget)}`, yearText(bs), total, span, fine].join("\n\n");
    }
  }

  const steps = (calcDone ? [
    step("✓", "Σου έστειλα το αποτέλεσμα", "Το έχεις εδώ, για να το δεις με την ησυχία σου.", true),
    step("2", "Το βλέπουμε μαζί", "Αν θες να το προσαρμόσουμε στα δικά σου νούμερα, κλείσε ραντεβού από το christoskoltsis.gr ή πάρε με."),
    step("3", hasPhone ? "Σε καλώ εγώ" : "Μιλάμε", hasPhone ? "Θα σε καλέσω σύντομα, χωρίς καμία δέσμευση." : "Θα σου γράψω εγώ, ή πάρε με όποτε θέλεις."),
  ] : qz ? [
    step("✓", "Σου έστειλα τα αποτελέσματα", "Τα έχεις εδώ, για να τα δεις με την ησυχία σου.", true),
    step("2", hasPhone ? "Σε καλώ εγώ" : "Μιλάμε", hasPhone ? "Θα σε καλέσω σύντομα, χωρίς καμία δέσμευση." : "Θα σου γράψω εγώ, ή πάρε με όποτε θέλεις."),
    step("3", "Βλέπουμε μαζί τι σου ταιριάζει", "Ξεκινάμε από την πρώτη σου ανάγκη."),
  ] : [
    step("✓", "Έλαβα το αίτημά σου", "Έγινε μόλις τώρα.", true),
    step("2", "Δεύτερο email με την ακριβή ώρα", "Θα σου γράψω με τη συγκεκριμένη μέρα και ώρα. Εκείνο το email επιβεβαιώνει ότι το ραντεβού θα γίνει."),
    step("3", hasPhone ? "Σε καλώ εγώ" : "Μιλάμε", hasPhone ? "Την ώρα που θα έχουμε κλείσει, με τον τρόπο που διάλεξες." : "Θα σου γράψω εγώ, ή πάρε με όποτε θέλεις."),
  ]).join("");

  const html = `<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>@media(max-width:480px){.n{padding:9px!important}.n b{font-size:15px!important}.y td{font-size:12px!important;padding:6px 2px!important}}</style></head><body style="margin:0;padding:0;background:#f0f0f0;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="display:none;max-height:0;overflow:hidden">${calcDone ? "Το αποτέλεσμα του υπολογισμού σου, μαζί με τα επόμενα βήματα." : qz ? "Τα αποτελέσματά σου, μαζί με τα επόμενα βήματα." : "Θα σου γράψω και δεύτερο email με την ακριβή ώρα του ραντεβού."}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f0f0f0;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;border:1px solid #e3e3e3">
<tr><td style="background:#e56410;border-radius:16px 16px 0 0;padding:18px 32px"><table role="presentation" width="100%"><tr><td style="width:44px"><img src="${SITE}/icon-192.png" width="40" height="40" alt="" style="display:block;border-radius:9px"></td><td style="font-size:18px;font-weight:bold;color:#111;padding-left:10px">Χρήστος Κόλτσης</td></tr></table></td></tr>
${photoRow(quiz && answers ? rank(answers)[0].d : PHOTO[lead.source] ?? "thema")}
<tr><td style="padding:28px 32px 6px"><div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:#e56410">${calcDone ? "ΤΟ ΑΠΟΤΕΛΕΣΜΑ ΣΟΥ ΕΙΝΑΙ ΕΔΩ" : qz ? "ΤΑ ΑΠΟΤΕΛΕΣΜΑΤΑ ΣΟΥ ΕΙΝΑΙ ΕΔΩ" : "ΤΟ ΑΙΤΗΜΑ ΣΟΥ ΕΦΤΑΣΕ"}</div><h1 style="margin:8px 0 0;font-size:28px;line-height:1.15;color:#111">Σε ευχαριστώ${first ? ", " + esc(first) : ""}!</h1></td></tr>
<tr><td style="padding:10px 32px 14px;font-size:16px;line-height:1.6">${intro}</td></tr>
${needs}${costHtml}${savingsHtml}${letterHtml}${studiesHtml}${pensionHtml}${capitalHtml}${lifeHtml}${bizHtml}
<tr><td style="padding:10px 32px 4px">${label("ΤΑ ΣΤΟΙΧΕΙΑ ΠΟΥ ΜΟΥ ΕΔΩΣΕΣ")}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #eee">${rows}</table></td></tr>
<tr><td style="padding:18px 32px 4px">${label("ΤΙ ΑΚΟΛΟΥΘΕΙ")}<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${steps}</table></td></tr>
<tr><td style="padding:10px 32px 0;font-size:14px;line-height:1.6;color:#4a4a4a">Αν κάτι από τα παραπάνω δεν σου κάνει, απάντησε σε αυτό το email ή πάρε με κατευθείαν.</td></tr>
<tr><td align="center" style="padding:20px 32px"><a href="tel:${PHONE}" style="display:inline-block;background:#e56410;color:#111;font-weight:bold;font-size:16px;text-decoration:none;padding:14px 26px;border-radius:999px;margin:4px;border:2px solid #111">Πάρε με στο ${PHONE}</a> <a href="mailto:${MAIL}" style="display:inline-block;background:#fff;color:#111;font-weight:bold;font-size:16px;text-decoration:none;padding:12px 24px;border-radius:999px;margin:4px;border:2px solid #111">Στείλε μου email</a></td></tr>
<tr><td style="padding:16px 32px 8px;border-top:1px solid #f0f0f0;font-size:14px;line-height:1.6;color:#5c5c5c"><strong style="color:#111">Χρήστος Κόλτσης</strong><br>Ασφαλιστικός &amp; Χρηματοοικονομικός Σύμβουλος · NN Hellas · Έδεσσα<br>${PHONE} · ${MAIL} · christoskoltsis.gr<br>${SOCIAL.map(([l, u]) => `<a href="${u}" style="color:#a84306;font-weight:bold;text-decoration:none">${l}</a>`).join(" · ")}</td></tr>
<tr><td style="padding:6px 32px 4px;font-size:14px;line-height:1.6;color:#4a4a4a">Ξέρεις κάποιον που θα το χρειαζόταν; Προώθησέ του αυτό το email ή στείλε του το <a href="${SITE}/?apo=email-filos" style="color:#a84306;font-weight:bold">christoskoltsis.gr</a>. Θα χαρώ να τον βοηθήσω.</td></tr>
<tr><td style="padding:8px 32px 26px;font-size:12px;line-height:1.55;color:#777">Έλαβες αυτό το μήνυμα επειδή συμπλήρωσες μια φόρμα στο christoskoltsis.gr. Τα στοιχεία σου τα χρησιμοποιώ μόνο για να επικοινωνήσω μαζί σου και διαγράφονται αυτόματα μετά από 12 μήνες. Για να τα διαγράψω νωρίτερα, απάντησε σε αυτό το email. <a href="${SITE}/aporrito/" style="color:#777">Πολιτική απορρήτου</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    `Σε ευχαριστώ${first ? ", " + first : ""}!`, intro, needsText, costText, savingsText, letterText, studiesText, pensionText, capitalText, lifeText, bizText,
    `Τα στοιχεία που μου έδωσες:\n${[!qz && !calcDone && lead.meet && `Τρόπος: ${lead.meet}`, !qz && !calcDone && days && `Μέρες: ${days}`, !qz && !calcDone && lead.pref_slot && `Ώρες: ${lead.pref_slot}`, hasPhone && `Τηλέφωνο: ${phone}`, `Email: ${lead.email}`, lead.topic && `Θέμα: ${lead.topic}`].filter(Boolean).join("\n")}`,
    calcDone ? "Τι ακολουθεί:\n1. Σου έστειλα το αποτέλεσμα.\n2. Αν θες, το βλέπουμε μαζί σε ραντεβού.\n3. " + (hasPhone ? "Θα σε καλέσω σύντομα, χωρίς καμία δέσμευση." : "Μιλάμε όποτε θέλεις.")
      : qz ? "Τι ακολουθεί:\n1. Σου έστειλα τα αποτελέσματα.\n2. " + (hasPhone ? "Θα σε καλέσω σύντομα, χωρίς καμία δέσμευση." : "Θα σου γράψω εγώ, ή πάρε με όποτε θέλεις.") + "\n3. Βλέπουμε μαζί τι σου ταιριάζει, ξεκινώντας από την πρώτη σου ανάγκη."
      : "Τι ακολουθεί:\n1. Έλαβα το αίτημά σου.\n2. Θα σου γράψω δεύτερο email με την ακριβή μέρα και ώρα, που επιβεβαιώνει ότι το ραντεβού θα γίνει.\n3. " + (hasPhone ? "Σε καλώ εγώ." : "Μιλάμε."),
    `Χρήστος Κόλτσης\nΑσφαλιστικός & Χρηματοοικονομικός Σύμβουλος · NN Hellas · Έδεσσα\n${PHONE} · ${MAIL} · christoskoltsis.gr\n${SOCIAL.map(([l, u]) => `${l}: ${u}`).join("\n")}`,
    `Ξέρεις κάποιον που θα το χρειαζόταν; Προώθησέ του αυτό το email ή στείλε του το ${SITE}/?apo=email-filos`,
    `Έλαβες αυτό το μήνυμα επειδή συμπλήρωσες μια φόρμα στο christoskoltsis.gr. Τα στοιχεία σου διαγράφονται αυτόματα μετά από 12 μήνες. Για νωρίτερη διαγραφή, απάντησε σε αυτό το email. Πολιτική απορρήτου: ${SITE}/aporrito/`,
  ].filter(Boolean).join("\n\n");

  // The plan behind the picture; the caller draws it and attaches it (null when this email has no curve)
  const bs = bizA ? bizSav(bizA) : null;
  return { subject, html, text, chart: savingsHtml && sav ? { plan: sav, business: false } : bs ? { plan: bs, business: true } : null };
}
