-- بيانات الصفقة للمشاهد: تظهر للعرض بس، وصاحب البرنامج يقدر يخفيها لأي مشاهد من صفحة المستخدمين.
alter table public.profiles add column if not exists see_deal boolean not null default true;

create or replace function public.admin_set_see_deal(p_id uuid, p_on boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.am_owner() then raise exception 'غير مسموح'; end if;
  update public.profiles set see_deal = coalesce(p_on, true) where id = p_id;
end $$;

revoke all on function public.admin_set_see_deal(uuid, boolean) from public, anon;
grant execute on function public.admin_set_see_deal(uuid, boolean) to authenticated;
