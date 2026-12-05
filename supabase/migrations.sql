-- Ήδη εφαρμοσμένο στο έργο Koltsis (27/11/2026). Μόνο για αναφορά.
create table public.site_leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null, phone text not null, email text, topic text, meet text,
  pref_day text, pref_slot text, message text,
  consent boolean not null default false, source text not null default 'site',
  ip_hash text, telegram_ok boolean, synced_at timestamptz
);
alter table public.site_leads enable row level security;
create index site_leads_unsynced on public.site_leads (id) where synced_at is null;
create index site_leads_ip_recent on public.site_leads (ip_hash, created_at);

-- Για το email επιβεβαίωσης προς τον επισκέπτη (προς εφαρμογή στο λανσάρισμα, πριν την ενημέρωση της συνάρτησης).
alter table public.site_leads add column if not exists emailed_at timestamptz;
create index if not exists site_leads_email_recent on public.site_leads (email, emailed_at);

-- Ανώνυμη μέτρηση επισκέψεων (Δεκέμβριος 2026): χωρίς cookies και IP. Γράφει ο καθένας, διαβάζει μόνο ο Χρήστος (/grafo/ → Επισκέψεις).
create table public.site_visits (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  path text not null check (char_length(path) between 1 and 200),
  ref text check (char_length(ref) <= 100),
  src text check (char_length(src) <= 40),
  device text not null check (device in ('kinito', 'ypologistis'))
);
create index site_visits_at on public.site_visits (at);
alter table public.site_visits enable row level security;
grant insert on public.site_visits to anon, authenticated;
grant select on public.site_visits to authenticated;
create policy "anyone can count a visit" on public.site_visits for insert to anon, authenticated with check (true);
create policy "only Christos reads visits" on public.site_visits for select to authenticated using ((select private.is_site_editor()));
select cron.schedule('site-visits-retention-13-months', '29 3 * * *', $$delete from public.site_visits where at < now() - interval '13 months'$$);

-- Ενδεικτικό κόστος (Δεκέμβριος 2026): ο τιμοκατάλογος και ο υπολογισμός της NN ζουν εδώ, μόνο για τον server.
-- Το περιεχόμενο (data.js, engine.js) ανεβαίνει από το ιδιωτικό repo koltsis2002-hash/--questionnaire, ποτέ από εδώ.
create table public.nn_pricing (
  key text primary key check (key in ('data', 'engine')),
  src text not null,
  version text,
  updated_at timestamptz not null default now()
);
alter table public.nn_pricing enable row level security;
revoke all on public.nn_pricing from anon, authenticated;
