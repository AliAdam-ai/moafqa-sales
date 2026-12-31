-- تبويب «النماذج» (31 ديسمبر 2026): السداد المبكر لالتزامات العميل، وسداد الدفعة الأولى، وطلب تحويل مبلغ مالي.
-- كل نموذج له تسلسل لوحده على مستوى المؤسسة كلها (كل الفروع)، وبيبدأ من 0001 أول كل سنة: MQ-ES-2027-0001 و MQ-DP-2027-0001 و MQ-TR-2027-0001.
-- الترقيم بيبدأ من سنة 2027 (أي نموذج يطلع قبل 1 يناير 2027 بياخد رقم 2027 برضه).
-- الرقم بيتحجز من قاعدة البيانات نفسها (form_issue) فمستحيل يتكرر حتى لو اتنين طلّعوا في نفس اللحظة، والنموذج الملغي بيفضل في السجل برقمه.
-- الصلاحية: صاحب البرنامج دايمًا، وأي حد تاني صاحب البرنامج يفتحهاله من صفحة المستخدمين (see_forms).
-- فصل الصلاحيات: صاحب الصلاحية بيصدر ويرفع النسخة الموقعة لنموذجه بس. الإلغاء (بسبب مكتوب)، وتسجيل الاسترداد، والإعدادات والآيبان لصاحب البرنامج لوحده.
-- مفيش أي إشعارات: الجداول دي مالهاش triggers، ومش بتلمس units ولا unit_events اللي عليها إشعارات الحجز والبيع.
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
  due_date date, recovered_on date, recovered_note text, recovered_at timestamptz, recovered_by_name text,
  signed_path text, signed_at timestamptz, signed_by_name text,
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
drop function if exists public.form_issue(text, text, date, text, numeric, jsonb);
create or replace function public.form_issue(p_kind text, p_branch text, p_date date, p_party text, p_amount numeric, p_data jsonb, p_due date default null)
returns public.forms language plpgsql security definer set search_path to 'public' as $$
declare y int := greatest(2027, extract(year from (now() at time zone 'Asia/Riyadh'))::int); n int; r public.forms; nm text;
begin
  if not public.can_forms() then raise exception 'غير مسموح'; end if;
  if p_kind not in ('ES','DP','TR') then raise exception 'نوع نموذج غير صحيح'; end if;
  insert into public.form_seq(kind, year, last) values (p_kind, y, 1)
    on conflict (kind, year) do update set last = public.form_seq.last + 1
    returning last into n;
  select coalesce(nullif(full_name,''), username, '') into nm from public.profiles where id = auth.uid();
  insert into public.forms(kind, year, seq, no, branch, form_date, party, amount, data, created_by, created_by_name, due_date)
    values (p_kind, y, n, 'MQ-'||p_kind||'-'||y||'-'||lpad(n::text, 4, '0'), coalesce(p_branch,''), p_date,
            left(coalesce(p_party,''), 200), coalesce(p_amount, 0), coalesce(p_data, '{}'::jsonb), auth.uid(), coalesce(nm,''),
            case when p_kind in ('ES','DP') then p_due end)
    returning * into r;
  return r;
end $$;

-- إلغاء نموذج: لصاحب البرنامج بس، وبسبب مكتوب. الرقم بيفضل في السجل بحالة «ملغي» ومش بيتمسح
create or replace function public.form_cancel(p_id uuid, p_reason text)
returns public.forms language plpgsql security definer set search_path to 'public' as $$
declare r public.forms; nm text;
begin
  if not public.am_owner() then raise exception 'الإلغاء لصاحب البرنامج بس'; end if;
  if length(btrim(coalesce(p_reason,''))) < 3 then raise exception 'اكتب سبب الإلغاء'; end if;
  select coalesce(nullif(full_name,''), username, '') into nm from public.profiles where id = auth.uid();
  update public.forms set status = 'cancelled', cancel_reason = left(btrim(p_reason), 500), cancelled_at = now(),
         cancelled_by = auth.uid(), cancelled_by_name = coalesce(nm,'')
   where id = p_id and status = 'issued'
   returning * into r;
  if r.id is null then raise exception 'ما ينفعش تلغي النموذج ده'; end if;
  return r;
end $$;

-- تسجيل إن المبلغ اتسدد (السداد المبكر والدفعة الأولى): لصاحب البرنامج بس، وينفع يرجّعه
create or replace function public.form_recover(p_id uuid, p_on date, p_note text)
returns public.forms language plpgsql security definer set search_path to 'public' as $$
declare r public.forms; nm text;
begin
  if not public.am_owner() then raise exception 'تسجيل الاسترداد لصاحب البرنامج بس'; end if;
  select coalesce(nullif(full_name,''), username, '') into nm from public.profiles where id = auth.uid();
  if p_on is null then
    update public.forms set recovered_on = null, recovered_note = null, recovered_at = null, recovered_by_name = null
     where id = p_id and kind in ('ES','DP') returning * into r;
  else
    update public.forms set recovered_on = p_on, recovered_note = left(coalesce(p_note,''), 300), recovered_at = now(), recovered_by_name = coalesce(nm,'')
     where id = p_id and kind in ('ES','DP') and status = 'issued' returning * into r;
  end if;
  if r.id is null then raise exception 'ما ينفعش على النموذج ده'; end if;
  return r;
end $$;

-- النسخة الموقعة: بتترفع على نفس الرقم وبتخلي النموذج «معتمد». يرفعها اللي طلّع النموذج أو صاحب البرنامج، والاستبدال لصاحب البرنامج بس
create or replace function public.form_sign(p_id uuid, p_path text)
returns public.forms language plpgsql security definer set search_path to 'public' as $$
declare r public.forms; nm text;
begin
  if not public.can_forms() then raise exception 'غير مسموح'; end if;
  if p_path is null or split_part(p_path, '/', 1) <> p_id::text then raise exception 'مسار الملف غلط'; end if;
  select coalesce(nullif(full_name,''), username, '') into nm from public.profiles where id = auth.uid();
  update public.forms set signed_path = p_path, signed_at = now(), signed_by_name = coalesce(nm,'')
   where id = p_id and status = 'issued'
     and (public.am_owner() or (created_by = auth.uid() and signed_path is null))
   returning * into r;
  if r.id is null then raise exception 'ما ينفعش ترفع نسخة للنموذج ده'; end if;
  return r;
end $$;

revoke all on function public.form_issue(text, text, date, text, numeric, jsonb, date) from public, anon;
revoke all on function public.form_cancel(uuid, text) from public, anon;
revoke all on function public.form_recover(uuid, date, text) from public, anon;
revoke all on function public.form_sign(uuid, text) from public, anon;
grant execute on function public.form_issue(text, text, date, text, numeric, jsonb, date) to authenticated;
grant execute on function public.form_cancel(uuid, text) to authenticated;
grant execute on function public.form_recover(uuid, date, text) to authenticated;
grant execute on function public.form_sign(uuid, text) to authenticated;

-- مكان النسخ الموقعة: مقفول (مش عام)، PDF أو صورة لحد 10 ميجا. الرفع لصاحب الصلاحية في فولدر باسم رقم النموذج، والقراية لأصحاب الصلاحية بس، ومفيش تعديل ولا مسح
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('forms-signed', 'forms-signed', false, 10485760, array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists forms_signed_read on storage.objects;
drop policy if exists forms_signed_ins on storage.objects;
create policy forms_signed_read on storage.objects for select to authenticated
  using (bucket_id = 'forms-signed' and public.can_forms());
create policy forms_signed_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'forms-signed' and public.can_forms()
    and exists (select 1 from public.forms f where f.id::text = (storage.foldername(name))[1] and f.status = 'issued'
                and (public.am_owner() or f.created_by = auth.uid())));

-- التحديث اللحظي للسجل
do $$ begin
  begin alter publication supabase_realtime add table public.forms; exception when duplicate_object then null; end;
end $$;
