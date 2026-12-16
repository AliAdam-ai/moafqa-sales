-- الرجوع عن المرحلة التانية لو احتجنا: يرجّع الربط زي ما كان ويشيل الخانات الخمسة (وبياناتها).
create or replace function public.twin_sync()
 returns trigger
 language plpgsql
 set search_path to 'public'
as $function$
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
end $function$;
alter table public.units drop column if exists pay_type, drop column if exists bank, drop column if exists deposit, drop column if exists marketer, drop column if exists delay_reason;
alter table public.pm_units drop column if exists pay_type, drop column if exists bank, drop column if exists deposit, drop column if exists marketer, drop column if exists delay_reason;
delete from public.app_settings where key = 'marketers';
