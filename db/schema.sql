-- ── Auto-motivation Rentals — Supabase schema ──
-- Run this once in the Supabase SQL editor (same project as the buying site).
-- All tables are prefixed `rental_` to keep them isolated from buying-side data.

-- ── 1. Vehicles (replaces hardcoded fleet-data.js) ──────────────
create table if not exists rental_vehicles (
  id              text primary key,                  -- url slug, e.g. 'escalade-2023'
  name            text not null,
  model           text not null,
  category        text not null,                     -- Sedan | SUV | Sport | Luxury | Van
  price           int  not null,                     -- daily rate, USD
  seats           int  not null,
  color           text not null,
  blurb           text not null,
  card_specs      jsonb not null default '[]'::jsonb,
  detail_specs    jsonb not null default '{}'::jsonb,
  active          boolean not null default true,
  display_order   int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists rental_vehicles_active_idx on rental_vehicles (active, display_order);

-- ── 2. Bookings ─────────────────────────────────────────────────
create table if not exists rental_bookings (
  id                 uuid primary key default gen_random_uuid(),
  vehicle_id         text not null references rental_vehicles(id),
  customer_name      text not null,
  customer_email     text not null,
  customer_phone     text not null,
  start_date         date not null,
  end_date           date not null,
  days               int  not null,
  daily_rate         int  not null,
  total_estimate     int  not null,
  status             text not null default 'pending'  -- pending | confirmed | declined | completed | cancelled
                       check (status in ('pending','confirmed','declined','completed','cancelled')),
  calendar_event_id  text,
  notes              text,
  created_at         timestamptz not null default now(),
  decided_at         timestamptz
);
create index if not exists rental_bookings_status_idx     on rental_bookings (status, start_date);
create index if not exists rental_bookings_vehicle_idx    on rental_bookings (vehicle_id, start_date, end_date);

-- ── 3. Contact-form submissions ─────────────────────────────────
create table if not exists rental_contacts (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null,
  phone         text,
  message       text not null,
  status        text not null default 'new'           -- new | handled
                  check (status in ('new','handled')),
  handled_note  text,
  created_at    timestamptz not null default now(),
  handled_at    timestamptz
);
create index if not exists rental_contacts_status_idx on rental_contacts (status, created_at desc);

-- ── 4. Manual unavailability blocks ─────────────────────────────
create table if not exists rental_unavailable (
  id           uuid primary key default gen_random_uuid(),
  vehicle_id   text not null references rental_vehicles(id),
  start_date   date not null,
  end_date     date not null,
  reason       text,
  created_at   timestamptz not null default now()
);
create index if not exists rental_unavailable_vehicle_idx on rental_unavailable (vehicle_id, start_date, end_date);

-- ── RLS: deny anon by default ────────────────────────────────────
-- Server code uses the SERVICE_ROLE_KEY which bypasses RLS, so locking
-- down anon access here just blocks anyone who tries to hit the REST
-- API directly with the public anon key.
alter table rental_vehicles    enable row level security;
alter table rental_bookings    enable row level security;
alter table rental_contacts    enable row level security;
alter table rental_unavailable enable row level security;
