-- الرجوع عن المرحلة الأولى للإشعارات لو احتجنا: يشيل السجل والخانات الجديدة (وبياناتها).
drop trigger if exists units_events on public.units;
drop trigger if exists pm_units_events on public.pm_units;
drop function if exists public.log_unit_event();
do $$ begin
  if exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'unit_events') then
    alter publication supabase_realtime drop table public.unit_events;
  end if;
end $$;
drop table if exists public.unit_events;
alter table public.units drop constraint if exists units_price_tag_chk;
alter table public.units drop column if exists price_tag, drop column if exists cancel_reason;
alter table public.pm_units drop column if exists cancel_reason;
