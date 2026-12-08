-- Test delle funzioni di prenotazione. Fallisce con un errore se un'asserzione non regge.
begin;
update settings set booking = booking || '{"maxConcurrentCovers": 20, "turnDurationMin": 90}';

-- prenotazioni valide
select * from create_booking('2027-01-14', '19:00', 8, 'Anna', 'Test', 'anna@example.com', '+39 333 000 0001');
select * from create_booking('2027-01-14', '19:30', 6, 'Bruno', 'Test', 'bruno@example.com', '+39 333 000 0002');

do $$ begin
  assert booking_peak('2027-01-14', '19:00', 90) = 14, 'picco 19:00 = 14';
  assert booking_peak('2027-01-14', '21:00', 90) = 0, 'picco 21:00 = 0';
end $$;

-- capacità: 14 + 7 > 20 → full
do $$ begin
  perform create_booking('2027-01-14', '20:00', 7, 'Carla', 'Test', 'carla@example.com', '+39 333 000 0003');
  raise exception 'avrebbe dovuto rifiutare (full)';
exception when sqlstate 'P0001' then
  assert sqlerrm = 'full', 'errore atteso full, ottenuto ' || sqlerrm;
end $$;

-- 6 persone ci stanno (14 + 6 = 20)
select * from create_booking('2027-01-14', '20:00', 6, 'Carla', 'Test', 'carla@example.com', '+39 333 000 0003');

-- doppia prenotazione stessa persona (stessa email, diverso maiuscolo) a orario vicino → duplicate
do $$ begin
  perform create_booking('2027-01-14', '19:15', 2, 'Anna', 'Test', 'ANNA@example.com', '+39 333 999 9999');
  raise exception 'avrebbe dovuto rifiutare (duplicate)';
exception when sqlstate 'P0001' then
  assert sqlerrm = 'duplicate', 'errore atteso duplicate, ottenuto ' || sqlerrm;
end $$;
-- stesso telefono scritto diversamente → duplicate
do $$ begin
  perform create_booking('2027-01-14', '19:00', 2, 'Altro', 'Nome', 'altro@example.com', '+393330000002');
  raise exception 'avrebbe dovuto rifiutare (duplicate telefono)';
exception when sqlstate 'P0001' then
  assert sqlerrm = 'duplicate';
end $$;

-- un cliente con più prenotazioni resta un solo cliente
do $$ begin
  assert (select count(*) from customers where lower(email) = 'anna@example.com') = 1;
end $$;

-- annullamento: libera i posti; secondo annullamento non fa nulla
do $$
declare t uuid;
begin
  select cancel_token into t from bookings where email = 'bruno@example.com';
  assert cancel_booking_by_token(t) = 'cancelled';
  assert cancel_booking_by_token(t) = 'not_active';
  assert booking_peak('2027-01-14', '19:00', 90) = 8 + 6, 'dopo annullamento: 8 (19:00) + 6 (20:00)';
  assert cancel_booking_by_token(gen_random_uuid()) = 'not_found';
end $$;

-- annullamento troppo tardi (prenotazione tra 1 ora, limite 2 ore)
do $$
declare r record;
begin
  select * into r from create_booking(
    (now() at time zone 'Europe/Rome' + interval '1 hour')::date,
    date_trunc('minute', (now() at time zone 'Europe/Rome' + interval '1 hour'))::time,
    2, 'Dario', 'Test', 'dario@example.com', '+39 333 000 0004', '', 'web', true);
  assert cancel_booking_by_token(r.cancel_token) = 'too_late';
end $$;

-- turni dopo le 22: nessun errore di "giro" della mezzanotte
do $$ begin
  assert booking_peak('2027-01-14', '23:00', 120) = 0;
end $$;

rollback;
\echo 'prenotazioni: OK'
