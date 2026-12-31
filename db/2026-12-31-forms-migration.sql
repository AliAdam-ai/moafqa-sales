-- تبويب «النماذج» (31 ديسمبر 2026): السداد المبكر لالتزامات العميل، وسداد الدفعة الأولى، وطلب تحويل مبلغ مالي.
-- كل نموذج له تسلسل لوحده على مستوى المؤسسة كلها (كل الفروع)، وبيبدأ من 0001 أول كل سنة: MQ-ES-2027-0001 و MQ-DP-2027-0001 و MQ-TR-2027-0001.
-- الترقيم بيبدأ من سنة 2027 (أي نموذج يطلع قبل 1 يناير 2027 بياخد رقم 2027 برضه).
-- الرقم بيتحجز من قاعدة البيانات نفسها (form_issue) فمستحيل يتكرر حتى لو اتنين طلّعوا في نفس اللحظة، والنموذج الملغي بيفضل في السجل برقمه.
-- الصلاحية: صاحب البرنامج دايمًا، وأي حد تاني صاحب البرنامج يفتحهاله من صفحة المستخدمين (see_forms).
-- الملف ده بيضيف بس: عمود جديد مقفول افتراضيًا، وجداول ودوال جديدة، وصلاحية see_forms في admin_set_perm.

alter table public.profiles add column if not exists see_forms boolean not null default false;

create or replace function public.can_forms() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select public.am_owner()
      or coalesce((select see_forms from public.profiles where id = auth.uid() and active), false)
$$;
revoke all on function public.can_forms() from public, anon;
grant execute on function public.can_forms() to authenticated;

-- نفس دالة الصلاحيات القديمة + النماذج
create or replace function public.admin_set_perm(p_id uuid, p_key text, p_on boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.am_owner() then raise exception 'غير مسموح'; end if;
  if p_key not in ('see_tools','see_calc','edit_rates','see_forms') then raise exception 'صلاحية غير صحيحة'; end if;
  update public.profiles set
    see_tools  = case when p_key = 'see_tools'  then coalesce(p_on, false) else see_tools end,
    see_calc   = case when p_key = 'see_calc'   then coalesce(p_on, false) else see_calc end,
    edit_rates = case when p_key = 'edit_rates' then coalesce(p_on, false) else edit_rates end,
    see_forms  = case when p_key = 'see_forms'  then coalesce(p_on, false) else see_forms end
  where id = p_id;
end $$;
revoke all on function public.admin_set_perm(uuid, text, boolean) from public, anon;
grant execute on function public.admin_set_perm(uuid, text, boolean) to authenticated;

-- العدّاد: صف لكل نوع نموذج لكل سنة
create table if not exists public.form_seq (
  kind text not null check (kind in ('ES','DP','TR')), year int not null, last int not null default 0,
  primary key (kind, year));
alter table public.form_seq enable row level security;
revoke all on public.form_seq from anon, authenticated;

-- السجل: كل نموذج اتطلّع ببياناته (عشان إعادة الطباعة)، ومحدش يقدر يعدّل أو يمسح من برّه الدوال
create table if not exists public.forms (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('ES','DP','TR')), year int not null, seq int not null,
  no text not null unique, branch text not null default '', form_date date,
  party text not null default '', amount numeric not null default 0, data jsonb not null default '{}'::jsonb,
  status text not null default 'issued' check (status in ('issued','cancelled')), cancel_reason text,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(), created_by_name text not null default '',
  cancelled_at timestamptz, cancelled_by uuid, cancelled_by_name text,
  unique (kind, year, seq));
alter table public.forms enable row level security;
drop policy if exists forms_read on public.forms;
create policy forms_read on public.forms for select to authenticated using (public.can_forms());
revoke all on public.forms from anon;
revoke insert, update, delete on public.forms from authenticated;

-- إعدادات التبويب (الفروع وعناوينها، الأسماء، الحسابات): القراية لأصحاب الصلاحية، والتعديل لصاحب البرنامج بس
create table if not exists public.forms_set (
  key text primary key, value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
alter table public.forms_set enable row level security;
drop policy if exists forms_set_read on public.forms_set;
drop policy if exists forms_set_ins on public.forms_set;
drop policy if exists forms_set_upd on public.forms_set;
create policy forms_set_read on public.forms_set for select to authenticated using (public.can_forms());
create policy forms_set_ins on public.forms_set for insert to authenticated with check (public.am_owner());
create policy forms_set_upd on public.forms_set for update to authenticated using (public.am_owner()) with check (public.am_owner());
revoke all on public.forms_set from anon;

-- إصدار نموذج: بيحجز الرقم الجاي للنوع ده في السنة دي (بتوقيت الرياض) ويسجّل النموذج
create or replace function public.form_issue(p_kind text, p_branch text, p_date date, p_party text, p_amount numeric, p_data jsonb)
returns public.forms language plpgsql security definer set search_path to 'public' as $$
declare y int := greatest(2027, extract(year from (now() at time zone 'Asia/Riyadh'))::int); n int; r public.forms; nm text;
begin
  if not public.can_forms() then raise exception 'غير مسموح'; end if;
  if p_kind not in ('ES','DP','TR') then raise exception 'نوع نموذج غير صحيح'; end if;
  insert into public.form_seq(kind, year, last) values (p_kind, y, 1)
    on conflict (kind, year) do update set last = public.form_seq.last + 1
    returning last into n;
  select coalesce(nullif(full_name,''), username, '') into nm from public.profiles where id = auth.uid();
  insert into public.forms(kind, year, seq, no, branch, form_date, party, amount, data, created_by, created_by_name)
    values (p_kind, y, n, 'MQ-'||p_kind||'-'||y||'-'||lpad(n::text, 4, '0'), coalesce(p_branch,''), p_date,
            left(coalesce(p_party,''), 200), coalesce(p_amount, 0), coalesce(p_data, '{}'::jsonb), auth.uid(), coalesce(nm,''))
    returning * into r;
  return r;
end $$;

-- إلغاء نموذج: الرقم بيفضل في السجل بحالة «ملغي» ومش بيتمسح. يلغيه اللي طلّعه أو صاحب البرنامج
create or replace function public.form_cancel(p_id uuid, p_reason text)
returns public.forms language plpgsql security definer set search_path to 'public' as $$
declare r public.forms; nm text;
begin
  if not public.can_forms() then raise exception 'غير مسموح'; end if;
  select coalesce(nullif(full_name,''), username, '') into nm from public.profiles where id = auth.uid();
  update public.forms set status = 'cancelled', cancel_reason = left(coalesce(p_reason,''), 500), cancelled_at = now(),
         cancelled_by = auth.uid(), cancelled_by_name = coalesce(nm,'')
   where id = p_id and status = 'issued' and (public.am_owner() or created_by = auth.uid())
   returning * into r;
  if r.id is null then raise exception 'ما ينفعش تلغي النموذج ده'; end if;
  return r;
end $$;

revoke all on function public.form_issue(text, text, date, text, numeric, jsonb) from public, anon;
revoke all on function public.form_cancel(uuid, text) from public, anon;
grant execute on function public.form_issue(text, text, date, text, numeric, jsonb) to authenticated;
grant execute on function public.form_cancel(uuid, text) to authenticated;

-- التحديث اللحظي للسجل
do $$ begin
  begin alter publication supabase_realtime add table public.forms; exception when duplicate_object then null; end;
end $$;
