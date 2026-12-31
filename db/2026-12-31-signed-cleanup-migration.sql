-- تنظيف ملفات الموقعة اليتيمة (31 ديسمبر 2026): لو الملف الموقّع اترفع والتسجيل (form_sign) فشل بعدها،
-- البرنامج بيمسح الملف ده على طول. المسح مسموح للي رفع الملف بس، وطالما الملف مش مربوط بأي نموذج.
-- النسخ الموقعة المربوطة بنموذج (حتى القديمة اللي اتستبدلت) محدش يقدر يمسحها.
drop policy if exists forms_signed_del on storage.objects;
create policy forms_signed_del on storage.objects for delete to authenticated
  using (bucket_id = 'forms-signed' and owner_id = auth.uid()::text
    and not exists (select 1 from public.forms f where f.signed_path = storage.objects.name));
-- احتياط زيادة: سحب صلاحية TRUNCATE الافتراضية من جدولي النماذج (البرنامج ما بيستخدمهاش، ومش بتعدّي على قواعد RLS)
revoke truncate on public.forms, public.forms_set from authenticated, anon;
