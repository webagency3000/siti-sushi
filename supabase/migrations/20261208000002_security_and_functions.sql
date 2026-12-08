-- =====================================================================
-- Sicurezza (RLS) e funzioni transazionali
-- =====================================================================

-- ---------- Row Level Security ----------
alter table staff enable row level security;
alter table restaurant enable row level security;
alter table settings enable row level security;
alter table opening_hours enable row level security;
alter table calendar_exceptions enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table product_variants enable row level security;
alter table promotions enable row level security;
alter table ayce_tariffs enable row level security;
alter table customers enable row level security;
alter table bookings enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table email_log enable row level security;

-- Staff: ognuno vede il proprio ruolo; solo il titolare gestisce lo staff.
create policy staff_self_read on staff for select to authenticated using (user_id = auth.uid() or has_role('owner'));
create policy staff_owner_write on staff for all to authenticated using (has_role('owner')) with check (has_role('owner'));

-- Contenuti pubblici: lettura per tutti, modifica per manager e titolare.
create policy restaurant_read on restaurant for select using (true);
create policy restaurant_write on restaurant for update to authenticated using (has_role('manager')) with check (has_role('manager'));

create policy settings_read on settings for select using (true);
create policy settings_write on settings for update to authenticated using (has_role('manager')) with check (has_role('manager'));

create policy hours_read on opening_hours for select using (true);
create policy hours_write on opening_hours for all to authenticated using (has_role('manager')) with check (has_role('manager'));

create policy calendar_read on calendar_exceptions for select using (true);
create policy calendar_write on calendar_exceptions for all to authenticated using (has_role('manager')) with check (has_role('manager'));

create policy categories_read on categories for select using (visible or has_role('staff'));
create policy categories_write on categories for all to authenticated using (has_role('manager')) with check (has_role('manager'));

create or replace function demo_visible() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select show_demo_data from settings where id = 1), false);
$$;

create policy products_read on products for select using (
  has_role('staff')
  or (visible and (not is_demo or demo_visible())
      and exists (select 1 from categories c where c.id = category_id and c.visible))
);
create policy products_write on products for all to authenticated using (has_role('manager')) with check (has_role('manager'));

create policy variants_read on product_variants for select using (
  exists (select 1 from products p where p.id = product_id) -- segue la visibilità del prodotto
);
create policy variants_write on product_variants for all to authenticated using (has_role('manager')) with check (has_role('manager'));

-- I codici sconto non sono mai leggibili dal pubblico.
create policy promotions_read on promotions for select using (
  has_role('staff') or (code is null and active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()))
);
create policy promotions_write on promotions for all to authenticated using (has_role('manager')) with check (has_role('manager'));

create policy ayce_read on ayce_tariffs for select using (active or has_role('staff'));
create policy ayce_write on ayce_tariffs for all to authenticated using (has_role('manager')) with check (has_role('manager'));

-- Dati personali: solo staff. I clienti scrivono solo tramite le funzioni sotto, chiamate dal server.
create policy customers_staff on customers for select to authenticated using (has_role('staff'));
create policy customers_manager on customers for update to authenticated using (has_role('manager')) with check (has_role('manager'));
create policy customers_owner_delete on customers for delete to authenticated using (has_role('owner'));

create policy bookings_staff_read on bookings for select to authenticated using (has_role('staff'));
create policy bookings_staff_update on bookings for update to authenticated using (has_role('staff')) with check (has_role('staff'));

create policy orders_staff_read on orders for select to authenticated using (has_role('staff'));
create policy orders_staff_update on orders for update to authenticated using (has_role('staff')) with check (has_role('staff'));

create policy order_items_staff_read on order_items for select to authenticated using (has_role('staff'));

create policy email_log_staff on email_log for select to authenticated using (has_role('manager'));

-- ---------- Funzioni di supporto ----------
create or replace function minutes_of(t time) returns int language sql immutable as $$
  select (extract(epoch from t) / 60)::int;
$$;

-- Picco di coperti seduti nello stesso momento in [p_time, p_time + durata).
-- Stesso algoritmo di peakCovers() in packages/core/src/booking.ts.
create or replace function booking_peak(p_date date, p_time time, p_duration int, p_exclude uuid default null)
returns int language sql stable set search_path = public as $$
  with active as (
    select minutes_of(booking_time) as s, minutes_of(booking_time) + duration_min as e, party_size as n
    from bookings
    where booking_date = p_date and status in ('confirmed', 'completed')
      and (p_exclude is null or id <> p_exclude)
  ),
  points as (
    select minutes_of(p_time) as p
    union
    select s from active where s > minutes_of(p_time) and s < minutes_of(p_time) + p_duration
  )
  select coalesce(max((select coalesce(sum(n), 0) from active a where a.s <= pt.p and pt.p < a.e)), 0)::int
  from points pt;
$$;

-- Occupazione (senza dati personali) per calcolare la disponibilità.
create or replace function booking_load(p_from date, p_to date)
returns table (booking_date date, booking_time time, party_size int, duration_min int, status booking_status_t)
language sql stable security definer set search_path = public as $$
  select b.booking_date, b.booking_time, b.party_size, b.duration_min, b.status
  from bookings b
  where b.booking_date between p_from and p_to and b.status in ('confirmed', 'completed');
$$;

create or replace function upsert_customer(p_first text, p_last text, p_email text, p_phone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into customers (first_name, last_name, email, phone)
  values (p_first, p_last, lower(p_email), p_phone)
  on conflict ((lower(email))) do update
    set first_name = excluded.first_name, last_name = excluded.last_name, phone = excluded.phone
  returning id into v_id;
  return v_id;
end $$;

-- ---------- Prenotazioni ----------
-- Il server controlla prima calendario e orari (packages/core). Qui, sotto lock
-- per data, si ricontrollano capacità e doppie prenotazioni, così due richieste
-- contemporanee non possono superare i coperti.
create or replace function create_booking(
  p_date date, p_time time, p_party int,
  p_first text, p_last text, p_email text, p_phone text,
  p_notes text default '', p_source booking_source_t default 'web',
  p_ignore_capacity boolean default false
) returns table (id uuid, cancel_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_cfg jsonb;
  v_duration int;
  v_max int;
  v_customer uuid;
  v_phone_digits text := regexp_replace(p_phone, '\D', '', 'g');
begin
  select booking into v_cfg from settings where settings.id = 1;
  v_duration := coalesce((v_cfg ->> 'turnDurationMin')::int, 90);
  v_max := coalesce((v_cfg ->> 'maxConcurrentCovers')::int, 0);

  perform pg_advisory_xact_lock(hashtextextended('booking:' || p_date::text, 0));

  if exists (
    select 1 from bookings b
    where b.booking_date = p_date and b.status = 'confirmed'
      and (lower(b.email) = lower(p_email) or regexp_replace(b.phone, '\D', '', 'g') = v_phone_digits)
      and abs(minutes_of(b.booking_time) - minutes_of(p_time)) < greatest(b.duration_min, v_duration)
  ) then
    raise exception 'duplicate' using errcode = 'P0001';
  end if;

  if not p_ignore_capacity and booking_peak(p_date, p_time, v_duration) + p_party > v_max then
    raise exception 'full' using errcode = 'P0001';
  end if;

  v_customer := upsert_customer(p_first, p_last, p_email, p_phone);

  return query
  insert into bookings (customer_id, booking_date, booking_time, party_size, duration_min, source,
                        first_name, last_name, email, phone, notes)
  values (v_customer, p_date, p_time, p_party, v_duration, p_source,
          p_first, p_last, lower(p_email), p_phone, coalesce(p_notes, ''))
  returning bookings.id, bookings.cancel_token;
end $$;

-- Annullamento dal link nell'email, entro il limite fissato dal ristorante.
create or replace function cancel_booking_by_token(p_token uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  b bookings%rowtype;
  v_tz text;
  v_cutoff int;
begin
  select * into b from bookings where cancel_token = p_token for update;
  if not found then return 'not_found'; end if;
  if b.status <> 'confirmed' then return 'not_active'; end if;
  select timezone, coalesce((booking ->> 'cancelCutoffHours')::int, 0) into v_tz, v_cutoff from settings where id = 1;
  if ((b.booking_date + b.booking_time) at time zone v_tz) - now() < make_interval(hours => v_cutoff) then
    return 'too_late';
  end if;
  update bookings set status = 'cancelled', cancelled_at = now() where id = b.id;
  return 'cancelled';
end $$;

-- ---------- Ordini ----------
-- Gli ordini con pagamento online non completato occupano la fascia per 30 minuti.
create or replace function order_counts_in_slot(o orders) returns boolean language sql stable as $$
  select o.status <> 'cancelled' and not (o.status = 'pending_payment' and o.created_at < now() - interval '30 minutes');
$$;

create or replace function pickup_load(p_date date)
returns table (pickup_time time, orders int)
language sql stable security definer set search_path = public as $$
  select o.pickup_time, count(*)::int from orders o
  where o.pickup_date = p_date and order_counts_in_slot(o)
  group by o.pickup_time;
$$;

-- p_order: dati cliente, ritiro e totali già calcolati dal server con priceCart().
-- p_items: righe [{product_id, variant_id, code, name, quantity, unit_cents, discount_cents, total_cents, notes}]
create or replace function create_order(p_order jsonb, p_items jsonb)
returns table (id uuid, number bigint, access_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_date date := (p_order ->> 'pickup_date')::date;
  v_time time := (p_order ->> 'pickup_time')::time;
  v_method payment_method_t := (p_order ->> 'payment_method')::payment_method_t;
  v_max int;
  v_load int;
  v_customer uuid;
  v_order orders%rowtype;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty' using errcode = 'P0001';
  end if;
  select coalesce((pickup ->> 'maxOrdersPerSlot')::int, 0) into v_max from settings where settings.id = 1;

  perform pg_advisory_xact_lock(hashtextextended('pickup:' || v_date::text || ' ' || v_time::text, 0));
  select count(*) into v_load from orders o where o.pickup_date = v_date and o.pickup_time = v_time and order_counts_in_slot(o);
  if v_load >= v_max then
    raise exception 'slot_full' using errcode = 'P0001';
  end if;

  v_customer := upsert_customer(p_order ->> 'first_name', p_order ->> 'last_name', p_order ->> 'email', p_order ->> 'phone');

  insert into orders (customer_id, pickup_date, pickup_time, status, payment_method,
                      first_name, last_name, email, phone, notes, promo_code,
                      subtotal_cents, discount_cents, fees, fees_cents, total_cents)
  values (v_customer, v_date, v_time,
          case when v_method = 'online' then 'pending_payment'::order_status_t else 'new'::order_status_t end,
          v_method,
          p_order ->> 'first_name', p_order ->> 'last_name', lower(p_order ->> 'email'), p_order ->> 'phone',
          coalesce(p_order ->> 'notes', ''), nullif(p_order ->> 'promo_code', ''),
          (p_order ->> 'subtotal_cents')::int, coalesce((p_order ->> 'discount_cents')::int, 0),
          coalesce(p_order -> 'fees', '[]'), coalesce((p_order ->> 'fees_cents')::int, 0), (p_order ->> 'total_cents')::int)
  returning * into v_order;

  insert into order_items (order_id, product_id, variant_id, code, name, quantity, unit_cents, discount_cents, total_cents, notes)
  select v_order.id, (i ->> 'product_id')::uuid, nullif(i ->> 'variant_id', '')::uuid, i ->> 'code', i ->> 'name',
         (i ->> 'quantity')::int, (i ->> 'unit_cents')::int, coalesce((i ->> 'discount_cents')::int, 0),
         (i ->> 'total_cents')::int, nullif(i ->> 'notes', '')
  from jsonb_array_elements(p_items) i;

  return query select v_order.id, v_order.number, v_order.access_token;
end $$;

-- Chiamata dal webhook Stripe. Idempotente: un secondo avviso non cambia nulla.
create or replace function mark_order_paid(p_session text, p_payment_intent text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  update orders
     set payment_status = 'paid',
         paid_at = coalesce(paid_at, now()),
         stripe_payment_intent = coalesce(p_payment_intent, stripe_payment_intent),
         status = case when status = 'pending_payment' then 'new'::order_status_t else status end
   where stripe_session_id = p_session
  returning id into v_id;
  return v_id;
end $$;

-- ---------- Permessi sulle funzioni ----------
-- Le funzioni che scrivono dati dei clienti si chiamano solo dal server (service_role).
revoke execute on function create_booking, cancel_booking_by_token, create_order, mark_order_paid,
  upsert_customer, booking_load, pickup_load, booking_peak from public, anon, authenticated;
grant execute on function create_booking, cancel_booking_by_token, create_order, mark_order_paid,
  upsert_customer, booking_load, pickup_load, booking_peak to service_role;
