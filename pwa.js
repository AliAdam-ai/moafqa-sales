// تشغيل البرنامج كتطبيق: تسجيل الـ service worker وزرار "تثبيت التطبيق"
(function () {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadSW = !!navigator.serviceWorker.controller;
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(reg => {
      // يدوّر على نسخة جديدة كل ما البرنامج يرجع قدام المستخدم
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}) });
    }).catch(() => {}));
    // لما نسخة جديدة من البرنامج تشتغل: شريط صغير "في تحديث جديد"
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadSW || document.getElementById('pwa-upd')) return;
      const u = document.createElement('div'); u.id = 'pwa-upd'; u.dir = 'rtl'; u.setAttribute('role', 'status');
      u.style.cssText = 'position:fixed;top:12px;inset-inline:12px;max-width:480px;margin-inline:auto;z-index:10001;display:flex;gap:10px;align-items:center;padding:8px 12px;border-radius:12px;background:#0d7680;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.2);font:14px/1.6 \'IBM Plex Sans Arabic\',system-ui,sans-serif';
      u.innerHTML = '<span style="flex:1">في تحديث جديد للبرنامج.</span><button type="button" style="font:inherit;cursor:pointer;border:0;border-radius:8px;padding:4px 12px;background:#fff;color:#0d7680">تحديث الآن</button>';
      u.querySelector('button').onclick = () => location.reload();
      document.body.appendChild(u);
    });
  }
  // تنبيه لو النت فاصل: الواجهة بتفتح، لكن البيانات محتاجة اتصال
  function net() {
    let n = document.getElementById('pwa-off');
    if (navigator.onLine) { if (n) n.remove(); return; }
    if (n || !document.body) return;
    n = document.createElement('div'); n.id = 'pwa-off'; n.dir = 'rtl'; n.setAttribute('role', 'status');
    n.style.cssText = 'position:fixed;top:0;inset-inline:0;z-index:10000;padding:8px 12px;text-align:center;background:#990f3d;color:#fff;font:14px/1.6 \'IBM Plex Sans Arabic\',system-ui,sans-serif';
    n.textContent = 'مفيش اتصال بالإنترنت. البيانات بتتحمّل وبتتحفظ أونلاين، فاتأكد من النت وبعدين حدّث الصفحة.';
    document.body.appendChild(n);
  }
  window.addEventListener('online', net); window.addEventListener('offline', net);
  document.addEventListener('DOMContentLoaded', net);

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) return;
  const KEY = 'moafqa-install-dismissed';
  let dismissed = false;
  try { dismissed = Date.now() - (+localStorage.getItem(KEY) || 0) < 14 * 864e5; } catch (e) {}
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferred = null, bar = null;

  const css = `.pwa-bar{position:fixed;inset-inline:12px;bottom:12px;z-index:9999;max-width:520px;margin-inline:auto;
display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:var(--card,#fff);color:var(--ink,#222);
border:1px solid var(--edge,#ddd);box-shadow:0 8px 28px rgba(0,0,0,.18);font:14px/1.6 'IBM Plex Sans Arabic',system-ui,sans-serif}
.pwa-bar img{width:40px;height:40px;border-radius:10px;flex:none}
.pwa-bar p{margin:0;flex:1}.pwa-bar b{display:block}
.pwa-bar button{font:inherit;cursor:pointer;border-radius:10px;padding:6px 12px;border:1px solid var(--gold,#b0843e)}
.pwa-go{background:var(--gold,#b0843e);color:var(--onacc,#fff)}.pwa-x{background:none;color:inherit;border-color:transparent!important;font-size:18px!important;padding:2px 8px!important}
.pwa-ios{display:inline-block;vertical-align:-3px;width:16px;height:16px}
@media print{.pwa-bar{display:none}}`;

  function show(html, withBtn) {
    if (bar || dismissed) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    bar = document.createElement('div'); bar.className = 'pwa-bar'; bar.setAttribute('role', 'dialog'); bar.dir = 'rtl';
    bar.innerHTML = `<img src="icons/icon-192.png" alt=""><p>${html}</p>` +
      (withBtn ? '<button type="button" class="pwa-go">تثبيت</button>' : '') +
      '<button type="button" class="pwa-x" aria-label="إغلاق">×</button>';
    document.body.appendChild(bar);
    bar.querySelector('.pwa-x').onclick = () => { try { localStorage.setItem(KEY, Date.now()) } catch (e) {} hide(); };
    if (withBtn) bar.querySelector('.pwa-go').onclick = async () => {
      if (!deferred) return; deferred.prompt();
      try { await deferred.userChoice } catch (e) {} deferred = null; hide();
    };
  }
  function hide() { if (bar) { bar.remove(); bar = null; } }

  // أندرويد وكروم وإيدج على الكمبيوتر
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    show('<b>ثبّت البرنامج على جهازك</b>يفتح كتطبيق بأيقونة لوحده من غير المتصفح.', true);
  });
  window.addEventListener('appinstalled', () => { deferred = null; hide(); });

  // آيفون وآيباد: مفيش زرار تثبيت تلقائي، فبنوضح الخطوات
  if (ios && !/crios|fxios|edgios/i.test(ua)) {
    const share = '<svg class="pwa-ios" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12M8 7l4-4 4 4M5 11v9h14v-9"/></svg>';
    window.addEventListener('load', () => setTimeout(() =>
      show(`<b>ثبّت البرنامج على الآيفون</b>اضغط ${share} مشاركة تحت، وبعدين "إضافة إلى الشاشة الرئيسية".`, false), 1500));
  }
})();
