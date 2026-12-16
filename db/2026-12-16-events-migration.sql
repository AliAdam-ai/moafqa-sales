-- إشعارات الحجز والبيع، المرحلة الأولى: البيانات بس، ومفيش أي تغيير في الشاشات أو الصلاحيات.
-- 1) تصنيف وحدات مشاريع يذبل: صامل أو فيه تفاوض (فاضي لحد ما يتحدد).
-- 2) سبب الإلغاء لما الوحدة ترجع متاحة (بيتكتب من البرنامج في المرحلة التانية).
-- 3) سجل حركات الوحدات: كل تغيير في الحالة (حجز، بيع، إلغاء) مين عمله وإمتى، وده اللي الإشعارات هتقرا منه.
alter table public.units
  add column if not exists price_tag text,
  add column if not exists cancel_reason text;
alter table public.pm_units
  add column if not exists cancel_reason text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'units_price_tag_chk') then
    alter table public.units add constraint units_price_tag_chk
      check (price_tag is null or price_tag in ('صامل', 'فيه تفاوض'));
  end if;
end $$;

create table if not exists public.unit_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  tbl text not null,
  unit_id text not null,
  project_id text,
  from_status text,
  to_status text,
  reason text,
  by_id uuid
);
create index if not exists unit_events_at_idx on public.unit_events (at desc);
alter table public.unit_events enable row level security;
drop policy if exists unit_events_read on public.unit_events;
create policy unit_events_read on public.unit_events for select using (my_role() is not null);
-- مفيش صلاحية كتابة لحد: السجل بيتكتب من الـ trigger بس.

create or replace function public.log_unit_event()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  o text := coalesce(nullif(old.status, ''), 'متاح');
  n text := coalesce(nullif(new.status, ''), 'متاح');
begin
  -- تعديل جاي من الربط بين وحدة يذبل وقرينتها: اتسجل مرة واحدة من ناحية اللي عدّل
  if pg_trigger_depth() > 1 or o = n then return null; end if;
  begin
    insert into public.unit_events (tbl, unit_id, project_id, from_status, to_status, reason, by_id)
    values (tg_table_name, new.id, new.project_id, o, n,
            case when n = 'متاح' then nullif(btrim(coalesce(new.cancel_reason, '')), '') end,
            auth.uid());
  exception when others then
    null;  -- السجل عمره ما يمنع حفظ الوحدة
  end;
  return null;
end
$function$;
revoke execute on function public.log_unit_event() from public, anon, authenticated;

drop trigger if exists units_events on public.units;
create trigger units_events after update of status on public.units
  for each row execute function public.log_unit_event();
drop trigger if exists pm_units_events on public.pm_units;
create trigger pm_units_events after update of status on public.pm_units
  for each row execute function public.log_unit_event();

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'unit_events') then
    alter publication supabase_realtime add table public.unit_events;
  end if;
end $$;
