-- =====================================================================
-- Siti sushi: schema del database (uno per ristorante, su Supabase)
-- =====================================================================
-- Ogni ristorante ha il proprio progetto Supabase con questo schema.
-- Lettura pubblica solo di ciò che il sito mostra; tutte le scritture dei
-- clienti (prenotazioni, ordini) passano dal server con funzioni che
-- controllano capacità e doppioni dentro una transazione con lock.

create extension if not exists pgcrypto;

-- ---------- Tipi ----------
create type service_t as enum ('lunch', 'dinner');
create type day_type_t as enum ('weekday', 'holiday');
create type staff_role_t as enum ('staff', 'manager', 'owner');
create type booking_status_t as enum ('confirmed', 'cancelled', 'no_show', 'completed');
create type booking_source_t as enum ('web', 'phone', 'admin');
create type order_status_t as enum ('pending_payment', 'new', 'accepted', 'ready', 'completed', 'cancelled');
create type payment_method_t as enum ('online', 'on_pickup');
create type payment_status_t as enum ('unpaid', 'paid', 'refunded', 'failed');
create type promo_scope_t as enum ('order', 'category', 'product');
create type promo_kind_t as enum ('percent', 'fixed');

-- ---------- Utilità ----------
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------- Staff e ruoli ----------
create table staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role staff_role_t not null default 'staff',
  display_name text not null default '',
  created_at timestamptz not null default now()
);

-- true se l'utente collegato ha almeno il ruolo indicato (staff < manager < owner)
create or replace function has_role(min_role staff_role_t) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from staff s where s.user_id = auth.uid() and s.role >= min_role
  );
$$;

-- ---------- Ristorante e impostazioni (una sola riga) ----------
create table restaurant (
  id smallint primary key default 1 check (id = 1),
  name text not null,
  tagline text not null default '',
  about text not null default '',
  cuisine text not null default '',
  address_line text not null default '',
  postal_code text not null default '',
  city text not null default '',
  province text not null default '',
  country text not null default 'Italia',
  latitude double precision,
  longitude double precision,
  phone text,
  whatsapp text,
  instagram text,
  facebook text,
  email text,
  -- dati fiscali per footer e informativa privacy
  legal_name text,
  vat_number text,
  updated_at timestamptz not null default now()
);
create trigger restaurant_updated before update on restaurant for each row execute function set_updated_at();

create table settings (
  id smallint primary key default 1 check (id = 1),
  timezone text not null default 'Europe/Rome',
  ayce_enabled boolean not null default true,
  booking_enabled boolean not null default true,
  takeaway_enabled boolean not null default true,
  pay_online_enabled boolean not null default false,
  pay_at_pickup_enabled boolean not null default true,
  weekend_is_holiday boolean not null default true,
  national_holidays boolean not null default true,
  include_san_francesco boolean not null default true,
  -- dati dimostrativi: visibili solo se attivato (mai in produzione)
  show_demo_data boolean not null default false,
  booking jsonb not null default '{
    "slotIntervalMin": 15, "turnDurationMin": 90, "maxConcurrentCovers": 40,
    "maxPartySize": 10, "minAdvanceMin": 60, "maxAdvanceDays": 60,
    "lastSeatingBeforeCloseMin": 60, "cancelCutoffHours": 2
  }',
  pickup jsonb not null default '{
    "slotIntervalMin": 15, "prepMinutes": 30, "maxOrdersPerSlot": 4,
    "maxAdvanceDays": 2, "firstPickupAfterOpenMin": 15, "lastPickupBeforeCloseMin": 0
  }',
  ordering jsonb not null default '{
    "fees": [], "minOrderCents": 0, "maxQuantityPerLine": 30
  }',
  -- indirizzo che riceve le notifiche di nuovi ordini e prenotazioni
  notify_email text,
  updated_at timestamptz not null default now()
);
create trigger settings_updated before update on settings for each row execute function set_updated_at();

-- ---------- Orari e calendario ----------
create table opening_hours (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 0 and 6), -- 0 = domenica
  service service_t not null,
  opens time not null,
  closes time not null check (closes > opens),
  unique (weekday, service)
);

create table calendar_exceptions (
  id uuid primary key default gen_random_uuid(),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  label text not null default '',
  closed boolean not null default false,
  day_type day_type_t, -- null = regole normali
  hours jsonb,         -- null = orari normali; [] = nessun servizio
  created_at timestamptz not null default now(),
  check (hours is null or jsonb_typeof(hours) = 'array')
);
create index calendar_exceptions_range on calendar_exceptions (start_date, end_date);

-- ---------- Menu ----------
create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  position int not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  category_id uuid not null references categories (id) on delete restrict,
  name text not null,
  description text,
  image_url text,
  ingredients text[] not null default '{}',
  allergens smallint[] not null default '{}' check (allergens <@ array[1,2,3,4,5,6,7,8,9,10,11,12,13,14]::smallint[]),
  pieces int check (pieces > 0),
  price_cents int not null check (price_cents >= 0),
  available boolean not null default true,
  visible boolean not null default true,
  takeaway boolean not null default true,
  is_box boolean not null default false,
  vegetarian boolean not null default false,
  spicy boolean not null default false,
  is_demo boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category on products (category_id, position);
create trigger products_updated before update on products for each row execute function set_updated_at();

create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products (id) on delete cascade,
  name text not null,
  price_cents int not null check (price_cents >= 0),
  available boolean not null default true,
  position int not null default 0
);
create index product_variants_product on product_variants (product_id, position);

create table promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  label text, -- badge mostrato sui prodotti
  scope promo_scope_t not null,
  target_id uuid, -- categoria o prodotto
  kind promo_kind_t not null,
  value int not null check (value >= 0),
  min_subtotal_cents int not null default 0,
  code text unique,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((scope = 'order') = (target_id is null)),
  check (kind <> 'percent' or value <= 100),
  check (code is null or scope = 'order')
);

-- ---------- All You Can Eat ----------
create table ayce_tariffs (
  id uuid primary key default gen_random_uuid(),
  service service_t not null,
  day_type day_type_t not null,
  adult_price_cents int check (adult_price_cents >= 0), -- null = da definire
  child_bands jsonb not null default '[]',  -- [{label,minAge,maxAge,priceCents}]
  supplements jsonb not null default '[]',  -- [{name,priceCents,perPerson,optional}]
  cover_charge_cents int not null default 0 check (cover_charge_cents >= 0),
  drinks_included boolean not null default false,
  dessert_included boolean not null default false,
  conditions text not null default '',
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (service, day_type)
);
create trigger ayce_tariffs_updated before update on ayce_tariffs for each row execute function set_updated_at();

-- ---------- Clienti, prenotazioni, ordini ----------
create table customers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  marketing_consent boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index customers_email on customers (lower(email));
create trigger customers_updated before update on customers for each row execute function set_updated_at();

create table bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers (id) on delete set null,
  booking_date date not null,
  booking_time time not null,
  party_size int not null check (party_size between 1 and 200),
  duration_min int not null check (duration_min between 15 and 600),
  status booking_status_t not null default 'confirmed',
  source booking_source_t not null default 'web',
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  notes text not null default '',
  staff_notes text not null default '',
  cancel_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create index bookings_date on bookings (booking_date, booking_time) where status in ('confirmed', 'completed');

create table orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  customer_id uuid references customers (id) on delete set null,
  pickup_date date not null,
  pickup_time time not null,
  status order_status_t not null,
  payment_method payment_method_t not null,
  payment_status payment_status_t not null default 'unpaid',
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  notes text not null default '',
  promo_code text,
  subtotal_cents int not null check (subtotal_cents >= 0),
  discount_cents int not null default 0 check (discount_cents >= 0),
  fees jsonb not null default '[]',
  fees_cents int not null default 0 check (fees_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  stripe_session_id text unique,
  stripe_payment_intent text,
  access_token uuid not null default gen_random_uuid() unique, -- per la pagina di conferma del cliente
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);
create index orders_slot on orders (pickup_date, pickup_time);
create index orders_created on orders (created_at desc);
create trigger orders_updated before update on orders for each row execute function set_updated_at();

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  product_id uuid references products (id) on delete set null,
  variant_id uuid references product_variants (id) on delete set null,
  code text not null,
  name text not null,
  quantity int not null check (quantity > 0),
  unit_cents int not null check (unit_cents >= 0),
  discount_cents int not null default 0 check (discount_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  notes text
);
create index order_items_order on order_items (order_id);

-- Registro delle email inviate (conferme, notifiche), utile per assistenza.
create table email_log (
  id bigint generated always as identity primary key,
  kind text not null,
  recipient text not null,
  ref_id uuid,
  ok boolean not null,
  error text,
  created_at timestamptz not null default now()
);
