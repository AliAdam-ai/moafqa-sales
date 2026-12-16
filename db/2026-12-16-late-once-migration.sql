-- إشعار التأخير مرة واحدة لكل حجز (بدل ملخص يومي)، 16 ديسمبر 2026.
-- كل حجز متأخر له مفتاح = الجدول + الوحدة + تاريخ الحجز. لو الوحدة اتحجزت تاني بتاريخ جديد، يبقى حجز جديد وإشعار جديد.
create table if not exists public.push_late_sent (
  key text primary key,
  sent_at timestamptz not null default now()
);
alter table public.push_late_sent enable row level security;
revoke all on public.push_late_sent from anon, authenticated;

create or replace function public.push_late_items()
returns table(lkey text, lname text, ldays int)
language plpgsql stable security definer set search_path = public as $$
declare lim int; td date := (now() at time zone 'Asia/Riyadh')::date;
begin
  select coalesce((value->>'days')::int, 20) into lim from public.app_settings where app_settings.key = 'res_alert';
  lim := coalesce(lim, 20);
  return query
  with y as (
    select x.id, coalesce(nullif(p.name, ''), 'مشروع ' || p.no) || ' · ' || x.kind || ' ' || x.rn as nm,
           coalesce(x.res_date, (select t.res_date from public.pm_units t where t.id = public.twin_pm_of_unit(x.id))) as rd
    from (select u.*, row_number() over (partition by u.project_id, u.kind order by u.sort, u.id collate "C") rn from public.units u) x
    join public.projects p on p.id = x.project_id
    where x.status = 'محجوز'
  )
  select 'u:' || y.id || ':' || y.rd, y.nm, (td - y.rd)::int from y where y.rd is not null and td - y.rd >= lim
  union all
  select 'pm:' || u.id || ':' || u.res_date, coalesce(p.name, '') || ' · ' || u.kind || coalesce(' ' || nullif(u.no, ''), ''), (td - u.res_date)::int
  from public.pm_units u join public.pm_projects p on p.id = u.project_id
  where u.status = 'محجوز' and u.res_date is not null and td - u.res_date >= lim and btrim(p.name) !~ '^يذبل\s*\d+$';
end $$;

-- بتسجّل الحجوزات المتأخرة الجديدة بس (اللي ما اتبعتلهاش قبل كده) وبترجع الإشعار بتاعها.
create or replace function public.push_late_claim()
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare lim int; n int; names text;
begin
  select coalesce((value->>'days')::int, 20) into lim from public.app_settings where key = 'res_alert';
  lim := coalesce(lim, 20);
  with i as (select * from public.push_late_items()),
       ins as (insert into public.push_late_sent(key) select i.lkey from i on conflict (key) do nothing returning push_late_sent.key),
       nw as (select i.lname, i.ldays, row_number() over (order by i.ldays desc) rk from i join ins on ins.key = i.lkey)
  select count(*), string_agg(lname || ' (' || ldays || ' يوم)', E'\n' order by ldays desc) filter (where rk <= 4)
    into n, names from nw;
  if n = 0 then return jsonb_build_object('count', 0); end if;
  return jsonb_build_object('count', n,
    'title', case when n = 1 then 'حجز عدّى ' || lim || ' يوم من غير بيع' else n || ' حجوزات عدّت ' || lim || ' يوم من غير بيع' end,
    'body', names || case when n > 4 then E'\n' || 'و' || (n - 4) || ' غيرهم' else '' end,
    'tag', 'late-' || md5(names));
end $$;

revoke all on function public.push_late_items() from public, anon, authenticated;
revoke all on function public.push_late_claim() from public, anon, authenticated;
grant execute on function public.push_late_items() to service_role;
grant execute on function public.push_late_claim() to service_role;

-- الحجوزات المتأخرة الموجودة دلوقتي تتحسب إنها اتبلغت (علي شافها).
insert into public.push_late_sent(key) select lkey from public.push_late_items() on conflict do nothing;
