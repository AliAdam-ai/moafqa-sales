-- الرجوع عن تبويب النماذج (بيمسح سجل النماذج والعدّاد والإعدادات). خد نسخة من جدول forms الأول لو فيه نماذج اتطلعت.
do $$ begin
  begin alter publication supabase_realtime drop table public.forms; exception when others then null; end;
end $$;
drop function if exists public.form_cancel(uuid, text);
drop function if exists public.form_issue(text, text, date, text, numeric, jsonb);
drop function if exists public.form_issue(text, text, date, text, numeric, jsonb, date);
drop function if exists public.form_recover(uuid, date, text);
drop function if exists public.form_sign(uuid, text);
drop policy if exists forms_signed_read on storage.objects;
drop policy if exists forms_signed_ins on storage.objects;
-- مكان النسخ الموقعة (forms-signed) بيفضل زي ما هو عشان ما تضيعش ملفات موقعة؛ امسحه من لوحة Supabase لو عايز
drop table if exists public.forms;
drop table if exists public.form_seq;
drop table if exists public.forms_set;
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
drop function if exists public.can_forms();
alter table public.profiles drop column if exists see_forms;
