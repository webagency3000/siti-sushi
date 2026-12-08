-- Fissa il search_path delle funzioni di supporto (avviso di sicurezza Supabase 0011).
alter function public.set_updated_at() set search_path = public;
alter function public.minutes_of(time) set search_path = public;
alter function public.order_counts_in_slot(public.orders) set search_path = public;
