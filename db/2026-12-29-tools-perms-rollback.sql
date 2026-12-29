-- الرجوع عن 2026-12-29-tools-perms-migration.sql
-- تحذير: ده بيمسح بيانات أدوات المبيعات (التحصيل والمراحل والعمولات) ونسب البنوك المحفوظة. خد نسخة منها الأول لو فيها بيانات.
drop view if exists public.mortgage_rate_dates;
drop table if exists public.app_assets;
drop table if exists public.mortgage_rates;
drop function if exists public.mortgage_rates_stamp();
drop table if exists public.tools_pay;
drop table if exists public.tools_sai;
drop table if exists public.tools_fin;
drop table if exists public.tools_comm;
drop table if exists public.tools_set;
drop function if exists public.admin_set_perm(uuid, text, boolean);
drop function if exists public.can_tools();
drop function if exists public.can_calc();
drop function if exists public.can_rates();
alter table public.profiles drop column if exists see_tools, drop column if exists see_calc, drop column if exists edit_rates;
