// Service worker لبرنامج متابعة بيع المشاريع
// بيخزّن واجهة البرنامج بس (الصفحة والسكربتات والأيقونات) عشان يفتح بسرعة ويشتغل كتطبيق.
// البيانات نفسها مش بتتخزن هنا: أي طلب لقاعدة البيانات (Supabase) بيروح للنت مباشرة.
// زوّد الرقم ده مع أي تحديث مهم عشان المستخدمين يشوفوا شريط "في تحديث جديد"
const VERSION = 'v23';
const SHELL = 'moafqa-shell-' + VERSION;
const LIBS = 'moafqa-libs-' + VERSION;
const CORE = ['./', 'index.html', 'config.js', 'pm.js', 'pwa.js', 'logo.png', 'manifest.webmanifest',
  'live.js', 'extra.css', 'scene.js', 'feat.js', 's3d.js', 'ralert.js', 'deal.js', 'ev.js', 'msum.js', 'mc.js', 'pv.js', 'pv.css', 'calc.enc', 'nm.js', 'nmdoc.js', 'simah.js', 'nm.css', 'nm-mark.png',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
const LIB_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('moafqa-') && k !== SHELL && k !== LIBS).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // ملفات البرنامج نفسه: من النت الأول عشان أي تحديث يظهر فورًا، ولو مفيش نت من النسخة المحفوظة
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined))
      .then(r => r || Response.error())));
    return;
  }

  // مكتبات ثابتة (Supabase JS بإصدار محدد، والخطوط): من المحفوظ الأول
  if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(LIBS).then(c => c.match(req).then(hit => (hit && !(req.mode === 'cors' && hit.type === 'opaque')) ? hit : fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }))));
  }
  // أي حاجة تانية (قاعدة البيانات وتسجيل الدخول) مش بنلمسها
});

// الإشعار على الموبايل: بيوصل حتى والبرنامج مقفول (الحجز، البيع، الرجوع لمتاح، والحجوزات المتأخرة)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const title = String(d.title || 'برنامج المبيعات').slice(0, 120);
  e.waitUntil(self.registration.showNotification(title, {
    body: String(d.body || '').slice(0, 500), tag: d.tag ? String(d.tag).slice(0, 60) : undefined,
    icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', lang: 'ar', dir: 'rtl',
    data: { url: './' }
  }));
});
// الضغط على الإشعار: يفتح البرنامج (أو يرجع للشباك المفتوح)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL('./', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus();
    return self.clients.openWindow(target);
  }));
});
