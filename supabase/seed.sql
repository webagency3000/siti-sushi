-- =====================================================================
-- Dati iniziali: Ristorante Ponte Rosso, Lavena Ponte Tresa
-- =====================================================================
-- Dati REALI forniti: nome, indirizzo, orari, giorno di chiusura, tipo di cucina.
-- Tutto ciò che è NULL o "da definire" va completato dal pannello.
-- I prodotti con is_demo = true sono SOLO dimostrativi: hanno "DEMO" nel nome,
-- sono visibili solo se settings.show_demo_data = true e vanno eliminati
-- prima della pubblicazione (pannello > Prodotti > "Elimina dati demo").

insert into restaurant (id, name, tagline, about, cuisine, address_line, postal_code, city, province, country, latitude, longitude)
values (1, 'Ponte Rosso', '', '', 'Cucina giapponese e cinese',
        'Via Luino, 38', '21037', 'Lavena Ponte Tresa', 'VA', 'Italia', 45.967377, 8.855073)
on conflict (id) do nothing;

insert into settings (id, show_demo_data) values (1, true) on conflict (id) do nothing;

-- Orari: 11:30-14:30 e 18:30-22:30, chiuso il martedì (2).
insert into opening_hours (weekday, service, opens, closes)
select d, s.service, s.opens, s.closes
from unnest(array[0, 1, 3, 4, 5, 6]) d
cross join (values ('lunch'::service_t, '11:30'::time, '14:30'::time), ('dinner'::service_t, '18:30'::time, '22:30'::time)) s(service, opens, closes)
on conflict do nothing;

-- Le quattro tariffe All You Can Eat: prezzi da definire (NULL), nessun prezzo inventato.
insert into ayce_tariffs (service, day_type, adult_price_cents)
values ('lunch', 'weekday', null), ('dinner', 'weekday', null), ('lunch', 'holiday', null), ('dinner', 'holiday', null)
on conflict do nothing;

-- Categorie di partenza (modificabili dal pannello).
insert into categories (name, slug, position) values
  ('Antipasti', 'antipasti', 10),
  ('Nigiri e sashimi', 'nigiri-sashimi', 20),
  ('Uramaki e hosomaki', 'uramaki-hosomaki', 30),
  ('Sushi box', 'sushi-box', 40),
  ('Cucina cinese', 'cucina-cinese', 50),
  ('Dolci', 'dolci', 60),
  ('Bevande', 'bevande', 70)
on conflict (slug) do nothing;

-- Prodotti DEMO (solo sviluppo).
insert into products (code, category_id, name, description, ingredients, allergens, pieces, price_cents, is_box, vegetarian, is_demo, position)
select v.code, c.id, v.name, 'Prodotto dimostrativo: non è un piatto reale del menu.', v.ingredients, v.allergens, v.pieces, v.price, v.is_box, v.veg, true, v.pos
from (values
  ('DEMO-01', 'antipasti',        'DEMO Antipasto 1',  array['ingrediente demo'], array[1,6]::smallint[],  null::int, 500, false, true,  1),
  ('DEMO-02', 'nigiri-sashimi',   'DEMO Nigiri 1',     array['riso','pesce'],    array[4]::smallint[],    2,    400, false, false, 1),
  ('DEMO-03', 'uramaki-hosomaki', 'DEMO Uramaki 1',    array['riso','pesce','sesamo'], array[4,11]::smallint[], 8, 900, false, false, 1),
  ('DEMO-04', 'uramaki-hosomaki', 'DEMO Uramaki veg',  array['riso','avocado'],  array[11]::smallint[],   8,    800, false, true,  2),
  ('DEMO-05', 'sushi-box',        'DEMO Box 1',        array['riso','pesce'],    array[4,6,11]::smallint[], 24, 2500, true, false, 1),
  ('DEMO-06', 'cucina-cinese',    'DEMO Piatto cinese',array['ingrediente demo'], array[1,3,6]::smallint[], null, 700, false, false, 1),
  ('DEMO-07', 'dolci',            'DEMO Dolce',        array['ingrediente demo'], array[3,7]::smallint[], null, 450, false, true, 1)
) v(code, cat, name, ingredients, allergens, pieces, price, is_box, veg, pos)
join categories c on c.slug = v.cat
on conflict (code) do nothing;

insert into product_variants (product_id, name, price_cents, position)
select p.id, v.name, v.price, v.pos from products p
cross join (values ('DEMO 8 pezzi', 900, 1), ('DEMO 16 pezzi', 1700, 2)) v(name, price, pos)
where p.code = 'DEMO-03' and not exists (select 1 from product_variants pv where pv.product_id = p.id);
