import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildEmail } from "./email.ts";
import { CID, chartPng } from "./chart.ts";
import { type A, WORD, thema } from "./needs.ts";
import { calc as calcSavings, sanitize as sanitizeSavings } from "./apotamieusi.ts";
import { sanitize } from "./spoudes.ts";
import { sanitize as sanitizeCapital } from "./kefalaia.ts";
import { sanitize as sanitizeBiz } from "./biz.ts";
import { sanitize as sanitizeLife } from "./kalypsi.ts";
import { sanitize as sanitizePension } from "./syntaxi.ts";
import { type Cost, costView, quizCost } from "./cost.ts";

// Επιτρεπόμενες διευθύνσεις του σάιτ
const ALLOWED = [
  "https://christoskoltsis.gr",
  "https://www.christoskoltsis.gr",
  "https://koltsis2002-hash.github.io",
];
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ALLOWED.includes(origin) ? origin : ALLOWED[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Vary": "Origin",
});
const json = (o: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
const clip = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const eurTg = (n: number) => n.toLocaleString("el-GR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ ok: false }, 405, origin);
  if (!origin || !ALLOWED.includes(origin)) return json({ ok: false, error: "origin" }, 403, origin);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ ok: false, error: "bad_json" }, 400, origin); }

  // Προστασία από spam: κρυφό πεδίο και ελάχιστος χρόνος συμπλήρωσης
  if (clip(b.website, 200)) return json({ ok: true }, 200, origin);
  const elapsed = Number(b.elapsed_ms ?? 0);
  if (!(elapsed >= 3000)) return json({ ok: false, error: "too_fast" }, 400, origin);

  const lead = {
    name: clip(b.name, 120),
    phone: clip(b.phone, 30),
    email: clip(b.email, 160).toLowerCase(),
    topic: clip(b.topic, 80),
    meet: clip(b.meet, 40),
    pref_day: clip(b.pref_day, 20),
    pref_slot: clip(b.pref_slot, 30),
    message: clip(b.message, 1500),
    consent: b.consent === true,
    source: clip(b.source, 40) || "site",
  };
  // Το ερωτηματολόγιο ζητά υποχρεωτικά email· το τηλέφωνο είναι προαιρετικό
  const studies = lead.source === "spoudes";
  const pension = lead.source === "syntaxi";
  const capital = lead.source === "kefalaia";
  const biz = lead.source === "epixeirisi";
  const life = lead.source === "kalypsi";
  const quiz = lead.source === "erotimatologio" || studies || pension || capital || biz || life;
  const digits = lead.phone.replace(/\D/g, "");
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email);
  // The business questionnaire keeps the phone required: Christos calls back
  const phoneOk = quiz && !biz ? digits.length === 0 || digits.length >= 10 : digits.length >= 10;
  if (lead.name.length < 2 || !phoneOk || !lead.consent || (quiz && !emailOk)) return json({ ok: false, error: "invalid" }, 422, origin);
  if (lead.email && !emailOk) return json({ ok: false, error: "invalid_email" }, 422, origin);
  const raw = quiz && b.answers && typeof b.answers === "object" ? JSON.stringify(b.answers) : "";
  const parsed = raw && raw.length <= 4000 ? JSON.parse(raw) : null;
  // The studies figures are recomputed from sanitized inputs, never taken from the browser
  const answers = studies ? (sanitize(parsed) ? { kids: sanitize(parsed) } : null) : pension ? sanitizePension(parsed) : capital ? sanitizeCapital(parsed) : biz ? sanitizeBiz(parsed) : life ? sanitizeLife(parsed) : parsed;
  if ((studies || pension || capital || biz || life) && !answers) return json({ ok: false, error: "invalid" }, 422, origin);
  // A questionnaire from one topic page carries thema = ygeia | zoi | apotamieusi; anything else means the full one
  const only = lead.source === "erotimatologio" && answers && typeof answers === "object" ? thema(answers as A) : null;
  if (lead.source === "erotimatologio" && answers && typeof answers === "object" && !only) delete (answers as Record<string, unknown>).thema;

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  // Indicative cost for the questionnaire, from the private price list. Always shown to Christos (Telegram / JARVIS);
  // in the visitor's email only when the secret COST_TO_CLIENT is "on" (after NN Hellas approves).
  let cost: Cost | null = null;
  // The ΑΠΟΤΑΜΙΕΥΣΗ questionnaire has no price: it works like the pension and studies calculators (savings block below)
  if (lead.source === "erotimatologio" && answers && typeof answers === "object" && only !== "apotamieusi") {
    try { cost = await quizCost(sb as never, answers as Record<string, unknown>, only); } catch { cost = null; }
    if (cost) (answers as Record<string, unknown>).cost = { byNeed: cost.byNeed, total: cost.total, budget: cost.budget, version: cost.version, lines: cost.lines };
  }
  const costToClient = Deno.env.get("COST_TO_CLIENT") === "on";
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const ip_hash = ip ? await sha(ip + "|koltsis") : null;

  // Όριο: έως 5 αιτήματα ανά 10 λεπτά από την ίδια σύνδεση
  if (ip_hash) {
    const since = new Date(Date.now() - 10 * 60e3).toISOString();
    const { count } = await sb.from("site_leads").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gte("created_at", since);
    if ((count ?? 0) >= 5) return json({ ok: false, error: "rate" }, 429, origin);
  }

  const { data, error } = await sb.from("site_leads").insert({ ...lead, answers, ip_hash }).select("id").single();
  if (error) return json({ ok: false, error: "db" }, 500, origin);

  // Ειδοποίηση στο Telegram
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN"), chat = Deno.env.get("TELEGRAM_CHAT_ID");
  let tg = false;
  if (token && chat) {
    const lines = [
      studies ? "🟠 <b>Νέος υπολογισμός σπουδών από το σάιτ</b>" : pension ? "🟠 <b>Νέος υπολογισμός σύνταξης από το σάιτ</b>" : capital ? "🟠 <b>Νέος υπολογισμός κεφαλαίων από το σάιτ</b>" : life ? "🟠 <b>Νέος υπολογισμός ασφάλειας ζωής από το σάιτ</b>" : quiz ? `🟠 <b>Νέο ερωτηματολόγιο${only ? " " + WORD[only] : ""} από το σάιτ</b>` : "🟠 <b>Νέο αίτημα από το σάιτ</b>",
      `👤 ${esc(lead.name)}`,
      lead.phone && `📞 ${esc(lead.phone)}`,
      lead.email && `✉️ ${esc(lead.email)}`,
      lead.topic && `📌 ${esc(lead.topic)}`,
      (lead.meet || lead.pref_day || lead.pref_slot) && `🗓 ${esc([lead.meet, lead.pref_day, lead.pref_slot].filter(Boolean).join(" · "))}`,
      lead.message && `💬 ${esc(lead.message)}`,
      cost && `💶 <b>Ενδεικτικό κόστος: ${eurTg(cost.total)}/μήνα</b> (προϋπ. ${cost.budget} €)${costToClient ? " · στάλθηκε και στον πελάτη" : ""}\n` +
        [["ygeia", "ΥΓΕΙΑ"], ["zoi", "ΖΩΗ"], ["apotamieusi", "ΑΠΟΤΑΜΙΕΥΣΗ"]].filter(([d]) => cost!.byNeed[d as keyof Cost["byNeed"]]).map(([d, w]) => `${w} ${eurTg(cost!.byNeed[d as keyof Cost["byNeed"]]!)}: ` +
          cost!.lines.filter((l) => l.need === d).map((l) => esc(`${l.who ? l.who + " " : ""}${l.program}${l.capital ? ` (κεφάλαιο ${l.capital.toLocaleString("el-GR")} €)` : ""} ${eurTg(l.monthly)}`)).join(" · ")).join("\n"),
      only === "apotamieusi" && (() => {
        const sv = sanitizeSavings(answers as Record<string, unknown>)!, r = calcSavings(sv);
        return `💰 ${sv.budget} €/μήνα (αύξηση ${sv.esc}%) × ${sv.years} χρόνια → ~${Math.round(r.fromBudget).toLocaleString("el-GR")} €` + (r.monthly !== null ? ` · στόχος ${sv.target!.toLocaleString("el-GR")} € → ${Math.round(r.monthly)} €/μήνα` : "");
      })(),
    ].filter(Boolean).join("\n");
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chat, text: lines, parse_mode: "HTML", disable_web_page_preview: true }),
      });
      tg = r.ok;
    } catch { tg = false; }
    await sb.from("site_leads").update({ telegram_ok: tg }).eq("id", data.id);
  }
  // Confirmation email to the visitor. Skipped silently until RESEND_API_KEY is set, and at most 10 per address per 24 hours
  // (so nobody can flood a stranger's inbox, while a real visitor can use every form on the site).
  const rk = Deno.env.get("RESEND_API_KEY");
  if (rk && lead.email && emailOk) {
    try {
      const since = new Date(Date.now() - 24 * 3600e3).toISOString();
      const { count } = await sb.from("site_leads").select("id", { count: "exact", head: true }).eq("email", lead.email).gte("emailed_at", since);
      if ((count ?? 0) < 10) {
        const m = buildEmail(lead, answers as A | null, costToClient ? cost : null);
        const png = m.chart ? await chartPng(m.chart.plan, m.chart.business).catch(() => "") : "";
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 8000);
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST", signal: ctl.signal, headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: Deno.env.get("EMAIL_FROM") ?? "Χρήστος Κόλτσης <onboarding@resend.dev>", to: [lead.email], reply_to: "christos.koltsis@nnadvisors.gr", subject: m.subject, html: m.html, text: m.text, ...(png ? { attachments: [{ filename: "poreia.png", content: png, content_type: "image/png", content_id: CID }] } : {}) }),
        });
        clearTimeout(timer);
        if (r.ok) await sb.from("site_leads").update({ emailed_at: new Date().toISOString() }).eq("id", data.id);
      }
    } catch { /* the request is already saved and Christos already notified */ }
  }
  // Same figures the email shows, so the visitor sees them straight away (only while COST_TO_CLIENT is on)
  return json({ ok: true, ...(costToClient && cost ? { cost: costView(cost) } : {}) }, 200, origin);
});
