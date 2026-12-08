"use client";

import { useEffect, useState } from "react";
import type { PickupSlot, Slot } from "@sushi/core";

/** Browser helpers for the shared API routes. Each site builds its own UI on top. */

type Result<T> = ({ ok: true } & T) | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function call<T>(url: string, init?: RequestInit): Promise<Result<T>> {
  try {
    const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
    return (await res.json()) as Result<T>;
  } catch {
    return { ok: false, error: "Connessione non riuscita. Controlla la rete e riprova." };
  }
}

export function useAvailability(date: string | null, party: number) {
  const [state, setState] = useState<{ loading: boolean; slots: Slot[]; error: string | null }>({ loading: false, slots: [], error: null });
  useEffect(() => {
    if (!date) return;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    call<{ slots: Slot[] }>(`/api/availability?date=${date}&party=${party}`).then((r) => {
      if (!alive) return;
      setState(r.ok ? { loading: false, slots: r.slots, error: null } : { loading: false, slots: [], error: r.error });
    });
    return () => {
      alive = false;
    };
  }, [date, party]);
  return state;
}

export function usePickupSlots(date: string | null) {
  const [state, setState] = useState<{ loading: boolean; slots: PickupSlot[]; error: string | null }>({ loading: false, slots: [], error: null });
  useEffect(() => {
    if (!date) return;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    call<{ slots: PickupSlot[] }>(`/api/pickup-slots?date=${date}`).then((r) => {
      if (!alive) return;
      setState(r.ok ? { loading: false, slots: r.slots, error: null } : { loading: false, slots: [], error: r.error });
    });
    return () => {
      alive = false;
    };
  }, [date]);
  return state;
}

export const postBooking = (data: unknown) => call<{ id: string; emailSent: boolean }>("/api/bookings", { method: "POST", body: JSON.stringify(data) });
export const postCancelBooking = (token: string) => call<{ result: string }>("/api/bookings/cancel", { method: "POST", body: JSON.stringify({ token }) });
export const postOrder = (data: unknown) => call<{ orderId: string; token: string; redirectUrl: string }>("/api/orders", { method: "POST", body: JSON.stringify(data) });
