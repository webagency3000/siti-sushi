-- Privilegi espliciti sulle tabelle.
-- I nuovi progetti Supabase non concedono più automaticamente i privilegi
-- ad anon/authenticated/service_role: senza queste righe il sito non legge nulla.
-- La sicurezza riga per riga resta affidata alle policy RLS (migrazione 000002).

-- Server (chiave segreta): accesso completo.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Pubblico (chiave pubblicabile): solo lettura delle tabelle del menu e del ristorante.
grant select on restaurant, settings, opening_hours, calendar_exceptions, categories,
  products, product_variants, promotions, ayce_tariffs to anon;

-- Pannello (utenti autenticati): le policy decidono cosa può fare ogni ruolo.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
