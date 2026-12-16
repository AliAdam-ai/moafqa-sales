-- المرحلة التالتة من الإشعارات: إشعار على الموبايل حتى والبرنامج مقفول (Web Push)
-- مفيش أي مفتاح سري في الملف ده. مفتاح الإشعارات الخاص بيتعمل جوه دالة push على Supabase نفسها،
-- وبيتحفظ في جدول push_keys اللي محدش يقدر يقراه من البرنامج.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- اشتراكات الأجهزة: كل جهاز وافق على الإشعارات
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now(),
  last_ok timestamptz
);
create index if not exists push_subs_user on public.push_subs(user_id);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from anon, authenticated;

-- مفاتيح الإشعارات وآخر يوم اتبعت فيه تنبيه الحجوزات المتأخرة (صف واحد)
create table if not exists public.push_keys (
  id int primary key default 1 check (id = 1),
  public_key text,
  private_key text,
  last_late date
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from anon, authenticated;

alter table public.unit_events add column if not exists pushed_at timestamptz;
-- الحركات القديمة متعلّمة إنها اتبعتت، عشان محدش يقدر يطلب إشعار بيها
update public.unit_events set pushed_at = now() where pushed_at is null;

-- البرنامج بيسجّل الجهاز أو يشيله من خلال الدالتين دول بس
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.my_role() is null then raise exception 'غير مسموح'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'بيانات الجهاز غير صحيحة';
  end if;
  insert into public.push_subs(endpoint, user_id, p256dh, auth, ua)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, left(p_ua, 200))
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, created_at = now();
  return true;
end $$;
create or replace function public.push_unsubscribe(p_endpoint text)
returns boolean language sql security definer set search_path = public as $$
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid() returning true
$$;
create or replace function public.push_mine()
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.push_subs where user_id = auth.uid()
$$;
create or replace function public.push_public_key()
returns text language sql stable security definer set search_path = public as $$
  select public_key from public.push_keys where id = 1 and public.my_role() is not null
$$;
revoke execute on function public.push_subscribe(text,text,text,text), public.push_unsubscribe(text), public.push_mine(), public.push_public_key() from public, anon;
grant execute on function public.push_subscribe(text,text,text,text), public.push_unsubscribe(text), public.push_mine(), public.push_public_key() to authenticated;

-- نص الإشعار لحركة واحدة (للدالة push بس)
create or replace function public.push_event_payload(p_id bigint)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e public.unit_events; k text; pn text; un text; who text; t text; b text;
begin
  select * into e from public.unit_events where id = p_id;
  if not found then return null; end if;
  k := case when e.from_status = 'متاح' and e.to_status = 'محجوز' then 'res'
            when e.to_status = 'مباع' and e.from_status <> 'مباع' then 'sold'
            when e.to_status = 'متاح' and e.from_status <> 'متاح' then 'back' end;
  if k is null then return null; end if;
  if e.tbl = 'units' then
    select coalesce(nullif(p.name, ''), 'مشروع ' || p.no) into pn from public.projects p where p.id = e.project_id;
    select x.kind || ' ' || x.rn into un from (
      select u.id, u.kind, row_number() over (partition by u.kind order by u.sort, u.id collate "C") rn
      from public.units u where u.project_id = e.project_id) x where x.id = e.unit_id;
  else
    select p.name into pn from public.pm_projects p where p.id = e.project_id;
    select u.kind || coalesce(' ' || nullif(u.no, ''), '') into un from public.pm_units u where u.id = e.unit_id;
  end if;
  select coalesce(nullif(full_name, ''), username) into who from public.profiles where id = e.by_id;
  t := case k when 'res' then 'حجز وحدة' when 'sold' then 'بيع وحدة' else 'وحدة رجعت متاحة' end;
  b := coalesce(pn, '') || case when pn is not null then ' · ' else '' end || coalesce(un, 'وحدة');
  if k = 'back' then
    b := b || E'\n' || case when e.from_status = 'مباع' then 'كانت مباعة. ' else '' end || 'السبب: ' || coalesce(e.reason, 'مش مكتوب');
  end if;
  if who is not null then b := b || E'\n' || 'بواسطة ' || who; end if;
  return jsonb_build_object('kind', k, 'title', t, 'body', b, 'by', e.by_id, 'tbl', e.tbl, 'unit', e.unit_id, 'tag', 'ev-' || e.id);
end $$;

-- ملخص الحجوزات اللي عدّت مدة التنبيه (للدالة push بس). وحدات "يذبل N" في متابعة المشاريع قرينة لوحدات يذبل فمش بتتحسب مرتين.
create or replace function public.push_late_payload()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare lim int; td date := (now() at time zone 'Asia/Riyadh')::date; n int; names text;
begin
  select coalesce((value->>'days')::int, 20) into lim from public.app_settings where key = 'res_alert';
  lim := coalesce(lim, 20);
  with y as (
    select coalesce(nullif(p.name, ''), 'مشروع ' || p.no) || ' · ' || x.kind || ' ' || x.rn as nm,
           coalesce(x.res_date, (select t.res_date from public.pm_units t where t.id = public.twin_pm_of_unit(x.id))) as rd
    from (select u.*, row_number() over (partition by u.project_id, u.kind order by u.sort, u.id collate "C") rn from public.units u) x
    join public.projects p on p.id = x.project_id
    where x.status = 'محجوز'
  ), l as (
    select nm, td - rd as d from y where rd is not null and td - rd >= lim
    union all
    select coalesce(p.name, '') || ' · ' || u.kind || coalesce(' ' || nullif(u.no, ''), ''), td - u.res_date
    from public.pm_units u join public.pm_projects p on p.id = u.project_id
    where u.status = 'محجوز' and u.res_date is not null and td - u.res_date >= lim and btrim(p.name) !~ '^يذبل\s*\d+$'
  )
  select (select count(*) from l), (select string_agg(nm || ' (' || d || ' يوم)', E'\n' order by d desc) from (select * from l order by d desc limit 4) s)
  into n, names;
  if n = 0 then return jsonb_build_object('count', 0); end if;
  return jsonb_build_object('count', n,
    'title', case when n = 1 then 'حجز عدّى ' || lim || ' يوم من غير بيع' else n || ' حجوزات عدّت ' || lim || ' يوم من غير بيع' end,
    'body', names || case when n > 4 then E'\n' || 'و' || (n - 4) || ' غيرهم' else '' end, 'tag', 'late-' || td);
end $$;
revoke execute on function public.push_event_payload(bigint), public.push_late_payload() from public, anon, authenticated;
grant execute on function public.push_event_payload(bigint), public.push_late_payload() to service_role;

-- كل حركة جديدة (حجز أو بيع أو رجوع لمتاح) بتنادي دالة push. الطلب بيطلع بعد ما الحفظ يخلص، ولو فشل الحفظ مش بيطلع.
create or replace function public.push_on_event()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if (new.from_status = 'متاح' and new.to_status = 'محجوز') or (new.to_status = 'مباع' and new.from_status <> 'مباع')
     or (new.to_status = 'متاح' and new.from_status <> 'متاح') then
    begin
      perform net.http_post(url := 'https://xthbcpedtdwuxklrtfrg.supabase.co/functions/v1/push',
        body := jsonb_build_object('event_id', new.id), headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 8000);
    exception when others then null;
    end;
  end if;
  return null;
end $$;
revoke execute on function public.push_on_event() from public, anon, authenticated;
drop trigger if exists unit_events_push on public.unit_events;
create trigger unit_events_push after insert on public.unit_events for each row execute function public.push_on_event();

-- تنبيه الحجوزات المتأخرة: كل يوم الساعة 9 الصبح بتوقيت الرياض (6 بتوقيت جرينتش)
select cron.unschedule('push-late-daily') where exists (select 1 from cron.job where jobname = 'push-late-daily');
select cron.schedule('push-late-daily', '0 6 * * *',
  $c$select net.http_post(url := 'https://xthbcpedtdwuxklrtfrg.supabase.co/functions/v1/push', body := '{"late":true}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 15000)$c$);
