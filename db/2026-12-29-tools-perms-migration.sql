-- أدوات المبيعات وحاسبة التمويل ونسب البنوك جوه البرنامج، بصلاحيات من قاعدة البيانات نفسها (29 ديسمبر 2026).
-- صاحب البرنامج (am_owner) عنده التلاتة دايمًا. أي حد تاني لازم صاحب البرنامج يفتحهاله من صفحة المستخدمين.
-- القفل هنا في قاعدة البيانات (RLS)، فمحدش يقدر يقرا بيانات الأدوات أو الحاسبة أو النسب ولو عرف الرابط.
-- الملف ده بيضيف بس: أعمدة جديدة بقيمة افتراضية مقفولة، وجداول ودوال جديدة. مفيش أي تعديل على البيانات أو الصلاحيات الموجودة.

-- 1) الصلاحيات التلاتة على كل مستخدم (مقفولة افتراضيًا)
alter table public.profiles
  add column if not exists see_tools boolean not null default false,
  add column if not exists see_calc boolean not null default false,
  add column if not exists edit_rates boolean not null default false;

create or replace function public.can_tools() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select public.am_owner()
      or coalesce((select see_tools from public.profiles where id = auth.uid() and active), false)
$$;

create or replace function public.can_calc() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select public.am_owner()
      or coalesce((select see_calc from public.profiles where id = auth.uid() and active), false)
$$;

-- تعديل نسب البنوك محتاج الحاسبة نفسها تكون مفتوحة له
create or replace function public.can_rates() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select public.am_owner()
      or coalesce((select see_calc and edit_rates from public.profiles where id = auth.uid() and active), false)
$$;

create or replace function public.admin_set_perm(p_id uuid, p_key text, p_on boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.am_owner() then raise exception 'غير مسموح'; end if;
  if p_key not in ('see_tools','see_calc','edit_rates') then raise exception 'صلاحية غير صحيحة'; end if;
  update public.profiles set
    see_tools  = case when p_key = 'see_tools'  then coalesce(p_on, false) else see_tools end,
    see_calc   = case when p_key = 'see_calc'   then coalesce(p_on, false) else see_calc end,
    edit_rates = case when p_key = 'edit_rates' then coalesce(p_on, false) else edit_rates end
  where id = p_id;
end $$;

revoke all on function public.can_tools() from public, anon;
revoke all on function public.can_calc() from public, anon;
revoke all on function public.can_rates() from public, anon;
revoke all on function public.admin_set_perm(uuid, text, boolean) from public, anon;
grant execute on function public.can_tools() to authenticated;
grant execute on function public.can_calc() to authenticated;
grant execute on function public.can_rates() to authenticated;
grant execute on function public.admin_set_perm(uuid, text, boolean) to authenticated;

-- 2) بيانات أدوات المبيعات: القراية لأي حد عنده صلاحية الأدوات، والتعديل لنفس الناس لو صلاحيتهم مدير أو محرر (المشاهد للعرض بس)
create table if not exists public.tools_pay (
  id text primary key, unit_id text not null, due date, amount numeric not null default 0, paid numeric not null default 0,
  paid_on date, note text not null default '', updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
create index if not exists tools_pay_unit on public.tools_pay(unit_id);
create table if not exists public.tools_sai (
  id text primary key, closed boolean not null default false, pct numeric, amt numeric, deposit numeric, deposit_on date,
  discount numeric, paid numeric, paid_on date, note text not null default '',
  updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
create table if not exists public.tools_fin (
  id text primary key, stage text not null default '', dates jsonb not null default '{}'::jsonb, note text not null default '',
  stop boolean not null default false, updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
create table if not exists public.tools_comm (
  id text primary key, pct numeric, updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
create table if not exists public.tools_set (
  id text primary key, value jsonb, updated_at timestamptz not null default now(), updated_by uuid default auth.uid());

do $$
declare t text;
begin
  foreach t in array array['tools_pay','tools_sai','tools_fin','tools_comm','tools_set'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_read', t);
    execute format('drop policy if exists %I on public.%I', t||'_write', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.can_tools())', t||'_read', t);
    execute format($p$create policy %I on public.%I for all to authenticated
      using (public.can_tools() and public.my_role() in ('admin','editor'))
      with check (public.can_tools() and public.my_role() in ('admin','editor'))$p$, t||'_write', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- 3) نسب البنوك اللي الحاسبة بتستخدمها: القراية لأي حد عنده الحاسبة، والتعديل لصاحب البرنامج أو اللي معاه صلاحية تعديل النسب
create table if not exists public.mortgage_rates (
  key text primary key default 'main', value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
alter table public.mortgage_rates enable row level security;
drop policy if exists mortgage_rates_read on public.mortgage_rates;
drop policy if exists mortgage_rates_ins on public.mortgage_rates;
drop policy if exists mortgage_rates_upd on public.mortgage_rates;
create policy mortgage_rates_read on public.mortgage_rates for select to authenticated using (public.can_calc());
create policy mortgage_rates_ins on public.mortgage_rates for insert to authenticated with check (public.can_rates());
create policy mortgage_rates_upd on public.mortgage_rates for update to authenticated using (public.can_rates()) with check (public.can_rates());
revoke all on public.mortgage_rates from anon;

create or replace function public.mortgage_rates_stamp() returns trigger
language plpgsql set search_path to 'public' as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
drop trigger if exists mortgage_rates_stamp on public.mortgage_rates;
create trigger mortgage_rates_stamp before insert or update on public.mortgage_rates
  for each row execute function public.mortgage_rates_stamp();

-- كل نسبة لوحدها بتاريخها ومصدرها (للتذكير بالنسب القديمة). بيقرا بنفس صلاحية اللي بيسأل.
create or replace view public.mortgage_rate_dates with (security_invoker = true) as
with b as (
  select mk.key as market, bk.key as bank, bk.value as v
  from public.mortgage_rates r
  cross join lateral jsonb_each(case when jsonb_typeof(r.value->'banks') = 'object' then r.value->'banks' else '{}'::jsonb end) mk
  cross join lateral jsonb_each(case when jsonb_typeof(mk.value) = 'object' then mk.value else '{}'::jsonb end) bk
  where r.key = 'main' and jsonb_typeof(bk.value) = 'object'
), cells as (
  select market, bank, v, 'mortgage'::text as kind, 'm_'||c||'_'||i as rate_key, 'm_'||c as row_key,
         (array[5,10,15,20,25,30])[i+1] as term_years, null::numeric as salary_from,
         case when jsonb_typeof(v->'m'->c) = 'array' then v->'m'->c->>i end as val
  from b, unnest(array['a','b']) c, generate_series(0,5) i
  union all
  select market, bank, v, 'personal', 'p_'||i||'_'||c, 'p_'||i, null,
         nullif(v->'p'->'bands'->i->>'min','')::numeric,
         v->'p'->'bands'->i->>c
  from b, unnest(array['a','b']) c,
       generate_series(0, case when jsonb_typeof(v->'p'->'bands') = 'array' then jsonb_array_length(v->'p'->'bands')-1 else -1 end) i
)
select market, bank, kind, rate_key, term_years, salary_from, val::numeric as rate,
       case when coalesce(nullif(v->'rd'->rate_key->>'d',''), v->>'updated') ~ '^\d{4}-\d{2}-\d{2}$'
            then coalesce(nullif(v->'rd'->rate_key->>'d',''), v->>'updated')::date end as rate_date,
       coalesce(nullif(v->'rs'->>row_key,''), nullif(v->>'source',''), '') as source,
       current_date - (case when coalesce(nullif(v->'rd'->rate_key->>'d',''), v->>'updated') ~ '^\d{4}-\d{2}-\d{2}$'
            then coalesce(nullif(v->'rd'->rate_key->>'d',''), v->>'updated')::date end) as age_days
from cells
where val ~ '^-?[0-9]+(\.[0-9]+)?$';
revoke all on public.mortgage_rate_dates from anon;
grant select on public.mortgage_rate_dates to authenticated;

-- 4) مفتاح فك تشفير الحاسبة (calc.enc اللي على GitHub العام متشفر) متخزن هنا، وبيتقري بس لو معاك صلاحية الحاسبة
create table if not exists public.app_assets (
  key text primary key, body text not null, sha256 text, updated_at timestamptz not null default now());
alter table public.app_assets enable row level security;
drop policy if exists app_assets_calc_read on public.app_assets;
create policy app_assets_calc_read on public.app_assets for select to authenticated using (key = 'calc' and public.can_calc());
revoke all on public.app_assets from anon;
