# Siti sushi

Sei siti per ristoranti sushi con le stesse funzioni commerciali e sei identità visive diverse.
Per ora tutti usano i dati del **Ristorante Ponte Rosso** (Lavena Ponte Tresa).

## Struttura

```
packages/core   Logica pura e testata: calendario e festivi, tariffe AYCE, prenotazioni,
                fasce di ritiro, carrello e promozioni, validazione dei dati.
packages/web    Parte server condivisa (Supabase, Stripe, email), API, pannello
                amministratore, carrello e consenso cookie lato browser.
supabase/       Schema del database, sicurezza (RLS), funzioni transazionali, dati iniziali, test SQL.
apps/site-01-brutalism   Primo sito (Japanese Brutalism). Gli altri cinque seguiranno.
```

Ogni sito è un'app Next.js separata, con **proprio database Supabase, proprio Stripe, proprie email e proprio dominio**.
Il pannello amministratore è lo stesso in tutti i siti; cambia solo il sito pubblico.

## Cosa è già vero (non simulato)

- Prenotazioni: disponibilità calcolata sui coperti seduti nello stesso momento; il database ricontrolla
  capienza e doppie prenotazioni dentro una transazione con lock, quindi due richieste simultanee non
  possono superare i coperti. Annullamento con link personale entro il limite di ore impostato.
- Asporto: i prezzi sono sempre ricalcolati sul server dal database; le fasce di ritiro rispettano orari,
  chiusure, tempo di preparazione e numero massimo di ordini per fascia (anch'esso protetto da lock).
- Pagamento online con Stripe Checkout e conferma solo dal webhook firmato; pagamento al ritiro se abilitato.
- Tariffe All You Can Eat: pranzo e cena, feriale e festivo, bambini per fasce d'età, coperto, supplementi.
  Festivo = sabato, domenica, festività nazionali (Pasqua calcolata, San Francesco dal 2026) ed eccezioni.
- Email di conferma e di notifica con Resend. Se l'email non è configurata, il sito non dice che è stata inviata.
- Prodotti DEMO marcati nel database: visibili solo con l'interruttore "Mostra prodotti DEMO", eliminabili con un clic.

## Comandi

```bash
pnpm install
pnpm test            # test della logica (core) e degli strumenti del pannello
pnpm test:db         # applica le migrazioni su un Postgres temporaneo ed esegue i test SQL
pnpm typecheck
pnpm --filter site-01-brutalism dev
```

## Messa online di un sito (una volta per ristorante)

1. **Supabase**: crea un progetto (regione Europa), poi applica `supabase/migrations/*` e `supabase/seed.sql`
   (`npx supabase link` + `npx supabase db push`, oppure dall'editor SQL).
2. **Primo accesso al pannello**: in Supabase > Authentication > Users crea l'utente del titolare, poi
   nell'editor SQL: `insert into staff (user_id, role, display_name) values ('<id utente>', 'owner', 'Titolare');`
3. **Email di invito e reset** (Supabase > Authentication > Email templates): usa il link
   `{{ .SiteURL }}/admin/auth/confirm?token_hash={{ .TokenHash }}&type=invite` (`type=recovery` per il reset).
4. **Vercel**: importa il repository, cartella dell'app `apps/site-0X-...`, e imposta le variabili di
   `apps/site-01-brutalism/.env.example`.
5. **Stripe** (facoltativo): chiave segreta e webhook verso `https://<dominio>/api/stripe/webhook` con gli eventi
   `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`.
6. **Resend**: verifica il dominio del ristorante e imposta `RESEND_API_KEY` ed `EMAIL_FROM`.
7. Nel pannello: completa Contatti (telefono, ragione sociale, P.IVA), importa il menu, imposta i prezzi,
   **elimina i dati demo** e controlla la Dashboard: elenca tutto quello che manca.

## Da completare prima della pubblicazione

- Menu reale, prezzi, telefono, foto, testo "Chi siamo", dati legali.
- Revisione dei testi di privacy e cookie policy da parte del consulente privacy del ristorante.
