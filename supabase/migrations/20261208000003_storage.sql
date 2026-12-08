-- Spazio per le fotografie dei prodotti (Supabase Storage, bucket pubblico "media").
-- Lettura pubblica, caricamento e modifica solo per manager e titolare.
do $$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice 'storage non presente (database di test): salto';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
  on conflict (id) do nothing;
  execute $p$create policy media_read on storage.objects for select using (bucket_id = 'media')$p$;
  execute $p$create policy media_write on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.has_role('manager'))$p$;
  execute $p$create policy media_update on storage.objects for update to authenticated using (bucket_id = 'media' and public.has_role('manager'))$p$;
  execute $p$create policy media_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and public.has_role('manager'))$p$;
end $$;
