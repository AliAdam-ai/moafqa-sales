-- المرحلة التانية: بيانات الصفقة للوحدة المحجوزة أو المباعة (طريقة الدفع، البنك، دفع العربون، المسوّق، سبب التأخير)
-- خانات جديدة فاضية في الجدولين، من غير تغيير أي صلاحية أو بيانات موجودة.
alter table public.units
  add column if not exists pay_type text,
  add column if not exists bank text,
  add column if not exists deposit text,
  add column if not exists marketer text,
  add column if not exists delay_reason text;
alter table public.pm_units
  add column if not exists pay_type text,
  add column if not exists bank text,
  add column if not exists deposit text,
  add column if not exists marketer text,
  add column if not exists delay_reason text;

-- الربط بين وحدة يذبل وقرينتها في متابعة المشاريع: نفس اللي كان، وزيادة الخانات الخمسة.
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
       and new.sale_date is not distinct from old.sale_date
       and new.pay_type is not distinct from old.pay_type
       and new.bank is not distinct from old.bank
       and new.deposit is not distinct from old.deposit
       and new.marketer is not distinct from old.marketer
       and new.delay_reason is not distinct from old.delay_reason then return null; end if;
    tid := twin_pm_of_unit(new.id);
    if tid is null then return null; end if;
    update pm_units set
      status = coalesce(nullif(new.status,''),'متاح'),
      price = nullif(new.actual,0),
      buyer = coalesce(new.buyer,''),
      res_date = new.res_date,
      sale_date = new.sale_date,
      pay_type = new.pay_type,
      bank = new.bank,
      deposit = new.deposit,
      marketer = new.marketer,
      delay_reason = new.delay_reason
    where id = tid and (
      status is distinct from coalesce(nullif(new.status,''),'متاح')
      or price is distinct from nullif(new.actual,0)
      or coalesce(buyer,'') <> coalesce(new.buyer,'')
      or res_date is distinct from new.res_date
      or sale_date is distinct from new.sale_date
      or pay_type is distinct from new.pay_type
      or bank is distinct from new.bank
      or deposit is distinct from new.deposit
      or marketer is distinct from new.marketer
      or delay_reason is distinct from new.delay_reason);
  else
    if coalesce(new.status,'متاح') is not distinct from coalesce(old.status,'متاح')
       and new.price is not distinct from old.price
       and coalesce(new.buyer,'') = coalesce(old.buyer,'')
       and new.res_date is not distinct from old.res_date
       and new.sale_date is not distinct from old.sale_date
       and new.pay_type is not distinct from old.pay_type
       and new.bank is not distinct from old.bank
       and new.deposit is not distinct from old.deposit
       and new.marketer is not distinct from old.marketer
       and new.delay_reason is not distinct from old.delay_reason then return null; end if;
    tid := twin_unit_of_pm(new.id);
    if tid is null then return null; end if;
    update units set
      status = case when coalesce(new.status,'متاح') = 'متاح' then '' else new.status end,
      actual = coalesce(new.price,0),
      buyer = coalesce(new.buyer,''),
      res_date = new.res_date,
      sale_date = new.sale_date,
      pay_type = new.pay_type,
      bank = new.bank,
      deposit = new.deposit,
      marketer = new.marketer,
      delay_reason = new.delay_reason
    where id = tid and (
      coalesce(nullif(status,''),'متاح') is distinct from coalesce(new.status,'متاح')
      or coalesce(actual,0) <> coalesce(new.price,0)
      or coalesce(buyer,'') <> coalesce(new.buyer,'')
      or res_date is distinct from new.res_date
      or sale_date is distinct from new.sale_date
      or pay_type is distinct from new.pay_type
      or bank is distinct from new.bank
      or deposit is distinct from new.deposit
      or marketer is distinct from new.marketer
      or delay_reason is distinct from new.delay_reason);
  end if;
  return null;
end $function$;
