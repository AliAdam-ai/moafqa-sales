-- الرجوع عن تعديل 2026-12-17 (بيانات الصفقة للمشاهد)
drop function if exists public.admin_set_see_deal(uuid, boolean);
alter table public.profiles drop column if exists see_deal;
