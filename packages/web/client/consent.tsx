"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * Cookie consent (GDPR / Garante Privacy guidelines): technical cookies only
 * until the visitor chooses. "Rifiuta" is as easy as "Accetta". Choices are
 * stored for 6 months, then asked again.
 */
export interface Consent {
  necessary: true;
  /** Google Maps embed and other third-party content. */
  thirdParty: boolean;
  analytics: boolean;
  decidedAt: string;
}

interface ConsentApi {
  consent: Consent | null;
  decided: boolean;
  ready: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  save: (c: Omit<Consent, "necessary" | "decidedAt">) => void;
}

const KEY = "sushi-consent-v1";
const MAX_AGE_MS = 182 * 24 * 3600 * 1000;
const Ctx = createContext<ConsentApi | null>(null);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) ?? "null") as Consent | null;
      if (c && Date.now() - Date.parse(c.decidedAt) < MAX_AGE_MS) setConsent(c);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);
  const save: ConsentApi["save"] = (c) => {
    const full: Consent = { necessary: true, ...c, decidedAt: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(full));
    setConsent(full);
    setOpen(false);
  };
  return <Ctx.Provider value={{ consent, decided: !!consent, ready, open, setOpen, save }}>{children}</Ctx.Provider>;
}

export function useConsent(): ConsentApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("useConsent deve stare dentro <ConsentProvider>");
  return c;
}
