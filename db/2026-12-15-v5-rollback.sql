-- الرجوع عن تحديث قاعدة البيانات لو احتجنا (بيشيل الربط والجداول الجديدة وخانة تاريخ الحجز من تبويب يذبل)
drop trigger if exists units_twin on public.units;
drop trigger if exists pm_units_twin on public.pm_units;
drop function if exists public.twin_sync();
drop function if exists public.twin_unit_of_pm(text);
drop function if exists public.twin_pm_of_unit(text);
drop table if exists public.unit_costs;
drop function if exists public.feat_on(text);
drop table if exists public.user_features;
drop table if exists public.app_settings;
alter table public.units drop column if exists res_date;
