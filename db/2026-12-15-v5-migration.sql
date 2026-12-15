-- تحديث قاعدة بيانات برنامج متابعة المبيعات (موافقة العقارية)
-- 1) خانة تاريخ الحجز في تبويب يذبل
-- 2) جدول تكلفة الوحدات لقائمة الدخل في ملخص الإدارة: يقراه اللي ظاهر له الملخص أو صافي الربح، ويعدّله المدير بس
-- 3) جدول إعدادات (مدة تنبيه الحجوزات القديمة)
-- 4) ربط الوحدة في تبويب يذبل بقرينتها في متابعة المشاريع: أي تعديل في الحالة أو السعر أو المشتري أو التواريخ بيتنقل للتاني لوحده
-- 5) اللي يظهر لكل مستخدم من أجزاء البرنامج: صاحب البرنامج بس اللي يحدده
-- كل التعديلات دي بتتسجل في سجل التعديلات زي أي تعديل عادي.

alter table public.units add column if not exists res_date date;

create table if not exists public.unit_costs (
  id text primary key references public.units(id) on delete cascade,
  cost numeric not null,
  src text,
  updated_at timestamptz not null default now()
);
alter table public.unit_costs enable row level security;

-- اللي يظهر لكل مستخدم. مفيش صف = كل حاجة ظاهرة. صاحب البرنامج بيشوف كل حاجة دايمًا.
create table if not exists public.user_features (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  hidden text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.user_features enable row level security;
drop policy if exists user_features_read on public.user_features;
create policy user_features_read on public.user_features for select to authenticated
  using (user_id = auth.uid() or public.am_owner());
drop policy if exists user_features_ins on public.user_features;
create policy user_features_ins on public.user_features for insert to authenticated
  with check (public.am_owner());
drop policy if exists user_features_upd on public.user_features;
create policy user_features_upd on public.user_features for update to authenticated
  using (public.am_owner()) with check (public.am_owner());
drop policy if exists user_features_del on public.user_features;
create policy user_features_del on public.user_features for delete to authenticated
  using (public.am_owner());

create or replace function public.feat_on(k text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.am_owner()
      or not exists (select 1 from public.user_features where user_id = auth.uid() and k = any (hidden))
$$;

drop policy if exists unit_costs_admin on public.unit_costs;
drop policy if exists unit_costs_read on public.unit_costs;
create policy unit_costs_read on public.unit_costs for select to authenticated
  using (public.my_role() is not null and (public.feat_on('summary') or public.feat_on('net')));
drop policy if exists unit_costs_ins on public.unit_costs;
create policy unit_costs_ins on public.unit_costs for insert to authenticated
  with check (public.my_role() = 'admin');
drop policy if exists unit_costs_upd on public.unit_costs;
create policy unit_costs_upd on public.unit_costs for update to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');
drop policy if exists unit_costs_del on public.unit_costs;
create policy unit_costs_del on public.unit_costs for delete to authenticated
  using (public.my_role() = 'admin');

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
drop policy if exists app_settings_read on public.app_settings;
create policy app_settings_read on public.app_settings for select to authenticated
  using (public.my_role() is not null);
drop policy if exists app_settings_write on public.app_settings;
create policy app_settings_write on public.app_settings for all to authenticated
  using (public.my_role() = any (array['admin','editor'])) with check (public.my_role() = any (array['admin','editor']));
insert into public.app_settings(key, value) values ('res_alert', '{"days":14}') on conflict (key) do nothing;

-- القرينة: نفس رقم المشروع (المشروع N = "يذبل N")، نفس النوع، وترتيب الوحدة جوه نوعها في المشروع = رقمها في متابعة المشاريع
create or replace function public.twin_pm_of_unit(uid text) returns text
language sql stable set search_path = public as $$
  with o as (
    select u.id, p.no as pno, u.kind,
           row_number() over (partition by u.project_id, u.kind order by u.sort, u.id collate "C") as ord
    from units u join projects p on p.id = u.project_id
    where u.project_id = (select project_id from units where id = uid)
  )
  select pu.id
  from o join pm_units pu on pu.kind = o.kind and trim(pu.no) = o.ord::text
         join pm_projects pp on pp.id = pu.project_id
  where o.id = uid and trim(pp.name) ~ ('^يذبل\s*' || o.pno::text || '$')
  limit 1
$$;

create or replace function public.twin_unit_of_pm(pid text) returns text
language sql stable set search_path = public as $$
  with x as (
    select pu.kind, trim(pu.no) as no, (regexp_match(trim(pp.name), '^يذبل\s*(\d+)$'))[1]::int as yno
    from pm_units pu join pm_projects pp on pp.id = pu.project_id where pu.id = pid
  ), o as (
    select u.id, p.no as pno, u.kind,
           row_number() over (partition by u.project_id, u.kind order by u.sort, u.id collate "C") as ord
    from units u join projects p on p.id = u.project_id
  )
  select o.id from o join x on o.pno = x.yno and o.kind = x.kind and o.ord::text = x.no
  limit 1
$$;

create or replace function public.twin_sync() returns trigger
language plpgsql set search_path = public as $$
declare tid text;
begin
  if pg_trigger_depth() > 1 then return null; end if;  -- التعديل جاي من القرينة نفسها: ما نرجعش نعدل تاني
  if tg_table_name = 'units' then
    if coalesce(nullif(new.status,''),'متاح') is not distinct from coalesce(nullif(old.status,''),'متاح')
       and nullif(new.actual,0) is not distinct from nullif(old.actual,0)
       and coalesce(new.buyer,'') = coalesce(old.buyer,'')
       and new.res_date is not distinct from old.res_date
       and new.sale_date is not distinct from old.sale_date then return null; end if;
    tid := twin_pm_of_unit(new.id);
    if tid is null then return null; end if;
    update pm_units set
      status = coalesce(nullif(new.status,''),'متاح'),
      price = nullif(new.actual,0),
      buyer = coalesce(new.buyer,''),
      res_date = new.res_date,
      sale_date = new.sale_date
    where id = tid and (
      status is distinct from coalesce(nullif(new.status,''),'متاح')
      or price is distinct from nullif(new.actual,0)
      or coalesce(buyer,'') <> coalesce(new.buyer,'')
      or res_date is distinct from new.res_date
      or sale_date is distinct from new.sale_date);
  else
    if coalesce(new.status,'متاح') is not distinct from coalesce(old.status,'متاح')
       and new.price is not distinct from old.price
       and coalesce(new.buyer,'') = coalesce(old.buyer,'')
       and new.res_date is not distinct from old.res_date
       and new.sale_date is not distinct from old.sale_date then return null; end if;
    tid := twin_unit_of_pm(new.id);
    if tid is null then return null; end if;
    update units set
      status = case when coalesce(new.status,'متاح') = 'متاح' then '' else new.status end,
      actual = coalesce(new.price,0),
      buyer = coalesce(new.buyer,''),
      res_date = new.res_date,
      sale_date = new.sale_date
    where id = tid and (
      coalesce(nullif(status,''),'متاح') is distinct from coalesce(new.status,'متاح')
      or coalesce(actual,0) <> coalesce(new.price,0)
      or coalesce(buyer,'') <> coalesce(new.buyer,'')
      or res_date is distinct from new.res_date
      or sale_date is distinct from new.sale_date);
  end if;
  return null;
end $$;

drop trigger if exists units_twin on public.units;
create trigger units_twin after update on public.units for each row execute function public.twin_sync();
drop trigger if exists pm_units_twin on public.pm_units;
create trigger pm_units_twin after update on public.pm_units for each row execute function public.twin_sync();

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'app_settings') then
    alter publication supabase_realtime add table public.app_settings;
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'user_features') then
    alter publication supabase_realtime add table public.user_features;
  end if;
end $$;
