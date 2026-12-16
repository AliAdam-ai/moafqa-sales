-- يرجّع المرحلة التالتة: يشيل الإشعار على الموبايل كله. الحركات والسبب والتصنيف (المرحلة الأولى) بيفضلوا زي ما هم.
select cron.unschedule('push-late-daily') where exists (select 1 from cron.job where jobname = 'push-late-daily');
drop trigger if exists unit_events_push on public.unit_events;
drop function if exists public.push_on_event();
drop function if exists public.push_event_payload(bigint);
drop function if exists public.push_late_payload();
drop function if exists public.push_subscribe(text,text,text,text);
drop function if exists public.push_unsubscribe(text);
drop function if exists public.push_mine();
drop function if exists public.push_public_key();
drop table if exists public.push_subs;
drop table if exists public.push_keys;
alter table public.unit_events drop column if exists pushed_at;
-- دالة push نفسها بتتشال من لوحة Supabase (Edge Functions).
