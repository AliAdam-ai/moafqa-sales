/* صلاحيات أدوات المبيعات وحاسبة التمويل، والجسر بين البرنامج والحاسبة.
   - صاحب البرنامج عنده الأدوات والحاسبة وتعديل نسب البنوك دايمًا.
   - أي حد تاني: صاحب البرنامج يفتحهاله من صفحة المستخدمين (see_tools / see_calc / edit_rates).
   - القفل الحقيقي في قاعدة البيانات (RLS): الحاسبة نفسها في calc.enc متشفرة، ومفتاحها في جدول app_assets،
     ونسب البنوك في mortgage_rates، وبيانات الأدوات في جداول tools_*. محدش يقدر يقرا أي حاجة منهم من غير الصلاحية
     حتى لو فتح الرابط أو الكود. */
(function(){
'use strict';
let C=null,frame=null,RATES=null;
const me=()=>C&&C.ME||{};
const can=()=>!!C&&(!!C.OWN||me().see_calc===true);
const canTools=()=>!!C&&(!!C.OWN||me().see_tools===true);
const canRates=()=>!!C&&(!!C.OWN||(me().see_calc===true&&me().edit_rates===true));
/* المشاهد بيشوف الأدوات للعرض بس، والتعديل للمدير والمحرر (نفس قاعدة البرنامج) */
const toolsRO=()=>!C||(!C.OWN&&me().role==='viewer');

/* التنزيل: جوه Claude بيستخدم التنزيلات بتاعته، وفي البرنامج العادي بينزّل الملف من المتصفح مباشرة */
if(!window.claude){window.claude={use:async n=>n==='downloads'?{save:async({filename,data})=>{
  const blob=data instanceof Blob?data:new Blob([data],{type:'text/plain;charset=utf-8'});
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename||'file';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),4000)}}:null}}

/* فك تشفير الحاسبة: أول 12 بايت iv والباقي AES-GCM، والمفتاح بيجي من القاعدة لو معاك صلاحية الحاسبة */
async function loadCalc(){
  const [k,r]=await Promise.all([C.sb.from('app_assets').select('body').eq('key','calc').maybeSingle(),fetch('calc.enc',{cache:'no-cache'})]);
  if(k.error||!k.data||!k.data.body)throw k.error||new Error('no key');if(!r.ok)throw new Error('no file');
  const meta=JSON.parse(k.data.body),raw=Uint8Array.from(atob(meta.k),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  const buf=new Uint8Array(await r.arrayBuffer());
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12));
  return new TextDecoder().decode(pt);
}
async function loadRates(){
  try{const {data,error}=await C.sb.from('mortgage_rates').select('value,updated_at').eq('key','main').maybeSingle();if(error)throw error;RATES=data&&data.value||null}
  catch(e){RATES=null}
}
window.__mortgage={
  /* "owner" هنا معناها: يقدر يعدّل نسب البنوك (صاحب البرنامج أو اللي معاه الصلاحية) */
  get owner(){return canRates()},
  rates:()=>RATES,
  save:async v=>{
    if(!canRates())throw new Error('تعديل نسب البنوك محتاج صلاحية.');
    const {error}=await C.sb.from('mortgage_rates').upsert({key:'main',value:v});
    if(error)throw error;RATES=v;
  }
};
function tabs(){
  const a=document.querySelector('.tabs a[data-t="mortgage"]');if(a)a.hidden=!can();
  const t=document.querySelector('.tabs a[data-t="tools"]');if(t)t.hidden=!canTools();
}
window.MC={
  can,canTools,canRates,toolsRO,
  mount(c){C=c;tabs()},
  async show(root){
    if(!can()){root.innerHTML='';return}
    if(frame&&root.contains(frame))return;
    root.innerHTML='<section class="band"><div class="wrap mcw"><p class="note mcl">جارٍ تحميل الحاسبة…</p></div></section>';
    try{
      const [,body]=await Promise.all([loadRates(),loadCalc()]);
      frame=document.createElement('iframe');
      frame.title='حاسبة التمويل العقاري';frame.className='mcf';
      frame.addEventListener('load',()=>{const l=root.querySelector('.mcl');if(l)l.remove()});
      /* blob بدل srcdoc عشان روابط التبويبات (#calc, #banks...) تفضل جوه الحاسبة */
      frame.src=URL.createObjectURL(new Blob([body],{type:'text/html;charset=utf-8'}));
      root.querySelector('.mcw').appendChild(frame);
    }catch(e){const l=root.querySelector('.mcl');if(l)l.textContent='ما قدرتش أحمّل الحاسبة. اتأكد من النت وجرّب تاني.'}
  }
};
/* لو البرنامج اشتغل قبل ما الملف ده يتحمّل */
if(window.__mcCtx){window.MC.mount(window.__mcCtx);if(/^#(mortgage|tools)/.test(location.hash))try{dispatchEvent(new HashChangeEvent('hashchange'))}catch(e){}}
})();
