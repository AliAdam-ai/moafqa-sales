drop policy if exists forms_signed_del on storage.objects;
grant truncate on public.forms, public.forms_set to authenticated;
