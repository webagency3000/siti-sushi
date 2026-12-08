import type { Restaurant } from "./mappers";
import { fullAddress } from "./format";

/**
 * Privacy and cookie policy texts built from the restaurant's data.
 * A starting point written for this site's actual processing: have it reviewed
 * by the restaurant's privacy consultant before publishing.
 */
export interface LegalSection {
  title: string;
  paragraphs: string[];
}

const MISSING = "[da completare nel pannello: Contatti e locale]";

export function privacyPolicy(r: Restaurant): LegalSection[] {
  const owner = r.legalName ?? MISSING;
  const contact = [r.email, r.phone].filter(Boolean).join(" - ") || MISSING;
  return [
    {
      title: "Titolare del trattamento",
      paragraphs: [`${owner}${r.vatNumber ? `, P.IVA ${r.vatNumber}` : ""}, che gestisce il ristorante ${r.name}, ${fullAddress(r)}. Contatti: ${contact}.`],
    },
    {
      title: "Quali dati raccogliamo",
      paragraphs: [
        "Prenotazioni: nome, cognome, telefono, email, data, orario, numero di persone ed eventuali note (anche su allergie o intolleranze, se scegli di indicarle).",
        "Ordini da asporto: nome, cognome, telefono, email, prodotti ordinati, orario di ritiro, note e stato del pagamento.",
        "Pagamenti online: sono gestiti da Stripe. Noi non riceviamo né conserviamo i dati della tua carta.",
        "Dati tecnici: indirizzo IP e informazioni del browser registrati dai server per sicurezza e funzionamento.",
      ],
    },
    {
      title: "Perché li trattiamo e su quale base",
      paragraphs: [
        "Per gestire la prenotazione o l'ordine che ci chiedi, inviarti conferme e contattarti in caso di necessità (esecuzione di un contratto o di misure precontrattuali, art. 6.1.b GDPR).",
        "Le informazioni su allergie o intolleranze che scegli di indicare nelle note sono usate solo per preparare il servizio in sicurezza, sulla base del tuo consenso esplicito (art. 9.2.a GDPR).",
        "Per adempiere agli obblighi fiscali e contabili sugli ordini (obbligo di legge, art. 6.1.c GDPR).",
        "Per la sicurezza del sito e prevenire abusi (legittimo interesse, art. 6.1.f GDPR).",
        "Non usiamo i tuoi dati per marketing senza un consenso separato e specifico.",
      ],
    },
    {
      title: "Per quanto tempo",
      paragraphs: [
        "Prenotazioni: fino a 12 mesi dalla data della prenotazione, poi vengono cancellate o rese anonime.",
        "Ordini: per il tempo richiesto dalla normativa fiscale (fino a 10 anni) per i dati contabili.",
      ],
    },
    {
      title: "A chi li comunichiamo",
      paragraphs: [
        "Solo a fornitori che ci aiutano a far funzionare il servizio, nominati responsabili del trattamento: Supabase (database), Vercel (hosting), Resend (invio email), Stripe (pagamenti). Alcuni hanno sede fuori dall'Unione Europea e trasferiscono i dati con le garanzie previste (clausole contrattuali standard o decisione di adeguatezza UE-USA).",
        "I dati non vengono venduti né diffusi.",
      ],
    },
    {
      title: "I tuoi diritti",
      paragraphs: [
        `Puoi chiedere accesso, rettifica, cancellazione, limitazione, portabilità dei tuoi dati e opporti al trattamento scrivendo a ${r.email ?? MISSING}. Puoi revocare in qualsiasi momento il consenso dato, senza effetti sul trattamento già svolto.`,
        "Hai diritto di proporre reclamo al Garante per la protezione dei dati personali (www.garanteprivacy.it).",
      ],
    },
  ];
}

export function cookiePolicy(r: Restaurant): LegalSection[] {
  return [
    {
      title: "Cosa sono i cookie",
      paragraphs: ["Piccoli file o informazioni salvati dal browser. Questo sito usa anche lo spazio locale del browser (localStorage), che trattiamo allo stesso modo."],
    },
    {
      title: "Strumenti tecnici (sempre attivi)",
      paragraphs: [
        "Carrello dell'asporto: ricorda i prodotti che hai scelto (localStorage, finché non svuoti il carrello).",
        "Preferenze sui cookie: ricorda la tua scelta per 6 mesi.",
        "Accesso al pannello del ristorante: solo per il personale autorizzato.",
        "Questi strumenti sono necessari al funzionamento e non richiedono consenso.",
      ],
    },
    {
      title: "Contenuti di terze parti (solo con il tuo consenso)",
      paragraphs: [
        "Mappa di Google Maps nella pagina Contatti: Google può impostare cookie propri. La mappa viene caricata solo se accetti i contenuti di terze parti; altrimenti trovi un link per aprirla su Google Maps.",
      ],
    },
    {
      title: "Statistiche",
      paragraphs: ["Al momento il sito non usa strumenti di statistica o profilazione. Se verranno aggiunti, saranno attivati solo con il tuo consenso."],
    },
    {
      title: "Come cambiare la scelta",
      paragraphs: [`Puoi modificare le preferenze in ogni momento dal link "Preferenze cookie" in fondo a ogni pagina. Per domande: ${r.email ?? r.phone ?? MISSING}.`],
    },
  ];
}
