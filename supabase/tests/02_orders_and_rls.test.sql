begin;
update settings set pickup = pickup || '{"maxOrdersPerSlot": 2}';

create temp table t_items as select jsonb_build_array(jsonb_build_object(
  'product_id', (select id from products where code = 'DEMO-01'), 'code', 'DEMO-01', 'name', 'DEMO Antipasto 1',
  'quantity', 2, 'unit_cents', 500, 'total_cents', 1000)) as items;

create temp table t_ord as select jsonb_build_object(
  'pickup_date', '2027-01-14', 'pickup_time', '19:30', 'payment_method', 'on_pickup',
  'first_name', 'Anna', 'last_name', 'Test', 'email', 'Anna@Example.com', 'phone', '+39 333 000 0001',
  'subtotal_cents', 1000, 'fees_cents', 0, 'total_cents', 1000) as o;

select * from create_order((select o from t_ord), (select items from t_items));
select * from create_order((select o || '{"payment_method":"online"}' from t_ord), (select items from t_items));

do $$ begin
  assert (select count(*) from orders) = 2;
  assert (select status from orders where payment_method = 'online') = 'pending_payment';
  assert (select status from orders where payment_method = 'on_pickup') = 'new';
  assert (select count(*) from order_items) = 2;
  assert (select email from orders limit 1) = 'anna@example.com';
end $$;

-- fascia piena
do $$ begin
  perform create_order((select o from t_ord), (select items from t_items));
  raise exception 'avrebbe dovuto rifiutare (slot_full)';
exception when sqlstate 'P0001' then
  assert sqlerrm = 'slot_full', sqlerrm;
end $$;

-- un pagamento online abbandonato da oltre 30 minuti libera la fascia
update orders set created_at = now() - interval '31 minutes' where payment_method = 'online';
select * from create_order((select o from t_ord), (select items from t_items));

-- ordine senza righe
do $$ begin
  perform create_order((select o from t_ord), '[]'::jsonb);
  raise exception 'avrebbe dovuto rifiutare (empty)';
exception when sqlstate 'P0001' then
  assert sqlerrm = 'empty';
end $$;

-- pagamento confermato (idempotente)
update orders set stripe_session_id = 'cs_test_1', created_at = now() where payment_method = 'online';
do $$ begin
  assert mark_order_paid('cs_test_1', 'pi_1') is not null;
  assert mark_order_paid('cs_test_1', 'pi_1') is not null;
  assert (select status from orders where stripe_session_id = 'cs_test_1') = 'new';
  assert (select payment_status from orders where stripe_session_id = 'cs_test_1') = 'paid';
  assert mark_order_paid('cs_unknown', null) is null;
end $$;

-- ---------- RLS: visitatore anonimo ----------
insert into promotions (name, scope, kind, value, code) values ('Codice segreto', 'order', 'percent', 10, 'SEGRETO');
insert into promotions (name, scope, kind, value) values ('Promo pubblica', 'order', 'percent', 5);
set local role anon;
do $$ begin
  assert (select count(*) from products) = 7, 'demo visibili con show_demo_data';
  assert (select count(*) from promotions) = 1, 'anon non vede i codici sconto';
  assert (select count(*) from restaurant) = 1;
end $$;
-- anon non ha alcun privilegio sulle tabelle private (ordini, prenotazioni, clienti, staff, email).
do $$ declare t text; begin
  foreach t in array array['orders','order_items','bookings','customers','staff','email_log'] loop
    begin
      execute format('select count(*) from %I', t);
      raise exception 'anon non deve leggere %', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
do $$ begin
  perform create_booking('2027-01-20', '20:00', 2, 'X', 'Y', 'x@example.com', '123456');
  raise exception 'anon non deve poter chiamare create_booking';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update products set price_cents = 1;
  raise exception 'anon non deve modificare i prezzi';
exception when insufficient_privilege then null;
end $$;
reset role;

-- senza dati demo il pubblico non vede nulla di inventato
update settings set show_demo_data = false;
set local role anon;
do $$ begin
  assert (select count(*) from products) = 0, 'demo nascosti';
end $$;
reset role;

-- ---------- RLS: staff e manager ----------
insert into auth.users values ('11111111-1111-4111-8111-111111111111', 'staff@example.com'), ('22222222-2222-4222-8222-222222222222', 'manager@example.com');
insert into staff values ('11111111-1111-4111-8111-111111111111', 'staff'), ('22222222-2222-4222-8222-222222222222', 'manager');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$ begin
  assert (select count(*) from orders) = 3, 'staff vede gli ordini';
  assert (select count(*) from products) = 7, 'staff vede anche i demo';
  update products set price_cents = 1;
  assert (select count(*) from products where price_cents = 1) = 0, 'staff non modifica i prezzi';
  update orders set status = 'accepted' where status = 'new';
  assert (select count(*) from orders where status = 'accepted') = 3, 'staff aggiorna gli ordini';
  assert (select count(*) from staff) = 1, 'staff vede solo se stesso';
end $$;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
do $$ begin
  update ayce_tariffs set adult_price_cents = 2000 where service = 'lunch' and day_type = 'weekday';
  assert (select adult_price_cents from ayce_tariffs where service = 'lunch' and day_type = 'weekday') = 2000, 'manager modifica i prezzi';
  insert into staff values ('11111111-1111-4111-8111-111111111111', 'owner');
  raise exception 'manager non deve gestire lo staff';
exception when insufficient_privilege or unique_violation then null;
end $$;
reset role;

rollback;
\echo 'ordini e sicurezza: OK'
