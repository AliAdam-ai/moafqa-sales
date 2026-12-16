/* إشعارات الحجز والبيع (المرحلة التانية من الإشعارات)
   - سبب إجباري لما وحدة محجوزة أو مباعة ترجع متاحة. السبب بيتحفظ مع الوحدة، وقاعدة البيانات بتسجّله في unit_events.
   - جرس فيه الحركات: حجز، بيع، رجوع لمتاح ومعاه السبب، والحجوزات اللي عدّت مدة التنبيه من غير بيع.
   - رسالة صغيرة بتظهر لما حد تاني يحجز أو يبيع أو يلغي والبرنامج مفتوح.
   - المرحلة التالتة: زرار في الجرس يفعّل الإشعار على الموبايل حتى والبرنامج مقفول.
   في المعاينة كل ده لصاحب البرنامج بس (PREVIEW). باقي المستخدمين مش بيشوفوا أي تغيير. */
(function(){
'use strict';
const PREVIEW=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L=x=>'<bdi dir="ltr">'+x+'</bdi>';
const X=()=>window.__sbx;
const free=s=>!s||s==='متاح';
let S=null,ME=null,ON=false,ED=false;

/* مين يشوف: في المعاينة صاحب البرنامج بس، وبعد النشر كل المستخدمين */
const vis=()=>!!(ME&&(PREVIEW?ME.owner:true));
/* مين لازم يكتب سبب: اللي يقدر يعدّل، وفي المعاينة صاحب البرنامج بس */
function need(){return vis()&&ED}

/* ---------- شباك السبب ---------- */
const QUICK=['العميل تراجع','التمويل اترفض','العربون ما اتدفعش'];
let pend=null;
function ask(o){
  o=o||{};
  if(pend)return Promise.resolve(null);
  return new Promise(res=>{
    const d=document.createElement('div');d.className='modal evm';
    const was=o.from==='مباع'?'مباعة':'محجوزة';
    d.innerHTML=`<div class="dbox evq" role="dialog" aria-modal="true" aria-labelledby="evq_t"><div class="dh"><div><small>${esc(o.what||'')}</small><h3 id="evq_t">ليه الوحدة رجعت متاحة؟</h3></div><button type="button" class="dx x" data-no aria-label="إلغاء">✕</button></div>
<p class="note">الوحدة كانت ${was}. السبب مطلوب، وبيتسجل مع الإشعار.</p>
<div class="evc">${QUICK.map(q=>`<button type="button" class="x" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
<label class="fld">السبب<textarea rows="3" maxlength="200" placeholder="مثال: العميل اعتذر عن الشراء"></textarea></label>
<p class="err" aria-live="polite"></p>
<div class="tools dfoot"><button type="button" class="pri" data-ok>رجّعها متاحة</button><button type="button" data-no>إلغاء</button></div></div>`;
    document.body.appendChild(d);
    const ta=d.querySelector('textarea'),er=d.querySelector('.err'),back=document.activeElement;
    pend=true;
    const done=v=>{d.remove();pend=null;try{back&&back.focus&&back.focus()}catch(e){}res(v)};
    d.addEventListener('click',e=>{
      if(e.target===d||e.target.closest('[data-no]'))return done(null);
      const q=e.target.closest('[data-q]');if(q){ta.value=q.dataset.q;ta.focus();er.textContent='';return}
      if(e.target.closest('[data-ok]')){const v=ta.value.replace(/\s+/g,' ').trim().slice(0,200);
        if(v.length<3){er.textContent='اكتب السبب الأول.';ta.focus();return}done(v)}
    });
    d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();done(null)}
      if(e.key==='Tab'){const f=[...d.querySelectorAll('button,textarea')];const a=f[0],z=f[f.length-1];
        if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
    ta.focus();
  });
}

/* ---------- الحركات ---------- */
const T={};
function kind(e){
  const a=e.from_status||'متاح',b=e.to_status||'متاح';
  if(a==='متاح'&&b==='محجوز')return 'res';
  if(b==='مباع'&&a!=='مباع')return 'sold';
  if(b==='متاح'&&a!=='متاح')return 'back';
  return null;
}
const KT={res:'حجز',sold:'بيع',back:'رجعت متاحة',late:'حجز متأخر'};
function names(){
  const o={},nm={},pn={};
  if(T.projects)for(const p of T.projects.rows.values())pn[p.id]=(window.__ynm&&window.__ynm(p))||p.name||('مشروع '+(p.no??''));
  if(T.units){const us=[...T.units.rows.values()].sort((a,b)=>(a.project_id<b.project_id?-1:a.project_id>b.project_id?1:0)||(+a.sort||0)-(+b.sort||0)||(a.id<b.id?-1:a.id>b.id?1:0));
    const c={};for(const u of us){const k=u.project_id+'|'+u.kind;c[k]=(c[k]||0)+1;nm[u.id]={unit:(u.kind||'')+' '+c[k],proj:pn[u.project_id]||''}}}
  o.units=nm;
  const pp={};if(T.pm_projects)for(const p of T.pm_projects.rows.values())pp[p.id]=p.name||'';
  const pu={};if(T.pm_units)for(const u of T.pm_units.rows.values())pu[u.id]={unit:(u.kind||'')+(u.no!=null&&u.no!==''?' '+u.no:''),proj:pp[u.project_id]||''};
  o.pm_units=pu;return o;
}
function who(id){if(!id||!T.profiles)return '';const p=T.profiles.rows.get(String(id));return p?(p.full_name||p.username||''):''}
function evList(){
  if(!T.unit_events)return [];
  const N=names(),out=[];
  for(const e of T.unit_events.rows.values()){const k=kind(e);if(!k)continue;
    const n=(N[e.tbl]||{})[e.unit_id]||{unit:'وحدة',proj:''};
    out.push({key:'e'+e.id,id:+e.id,k,at:e.at,tbl:e.tbl,uid:e.unit_id,unit:n.unit,proj:n.proj,why:k==='back'?(e.reason||''):'',from:e.from_status,by:e.by_id,who:who(e.by_id)})}
  return out.sort((a,b)=>b.id-a.id);
}
function lateList(){
  const R=window.__ral;if(!R||!R.listOld)return [];
  const lim=R.alertDays?R.alertDays():20,tw=X()&&X().twin?X().twin():null,out=[];
  const add=(r,tbl)=>{if(r.days==null||r.days<lim)return;
    out.push({key:'l'+tbl+':'+r.id+':'+(r.date||''),k:'late',tbl,uid:r.id,unit:r.unit,proj:r.proj,days:r.days,why:r.why||'',buyer:r.buyer||''})};
  try{for(const r of R.listOld())add(r,'units')}catch(e){}
  try{for(const r of R.listPM()){if(tw&&tw.p2o&&tw.p2o[r.id]!=null)continue;add(r,'pm_units')}}catch(e){}
  return out.sort((a,b)=>b.days-a.days);
}

/* اللي اتشاف: بيتحفظ لكل مستخدم على الجهاز */
const SK=()=>'moafqa-ev-seen:'+(ME?ME.id:'');
function seen(){try{const v=JSON.parse(localStorage.getItem(SK())||'{}');return {e:+v.e||0,l:new Set(Array.isArray(v.l)?v.l:[])}}catch(e){return {e:0,l:new Set()}}}
function markSeen(ev,late){try{localStorage.setItem(SK(),JSON.stringify({e:Math.max(seen().e,...ev.map(x=>x.id),0),l:late.map(x=>x.key).slice(0,500)}))}catch(e){}}

/* ---------- الجرس ---------- */
let bell=null,panel=null,open=false;
function mountBell(){
  const nav=document.querySelector('nav.tabs');if(!nav)return null;
  if(bell&&nav.contains(bell))return bell;
  const w=document.createElement('div');w.className='evw no-print';
  w.innerHTML='<button type="button" class="x evb" aria-expanded="false" aria-controls="ev_p" aria-label="الإشعارات"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z"/></svg><span>الإشعارات</span><i class="evn" hidden></i></button><div class="evp" id="ev_p" hidden role="region" aria-label="الإشعارات"></div>';
  const sk=nav.querySelector('.skinw');nav.insertBefore(w,sk||nav.querySelector('.who'));
  bell=w;panel=w.querySelector('.evp');
  const b=w.querySelector('.evb');
  b.addEventListener('click',e=>{e.stopPropagation();open=!open;panel.hidden=!open;b.setAttribute('aria-expanded',String(open));if(open){pmsg='';draw();place();pushRefresh();const {ev,late}=cur();markSeen(ev,late);badge()}});
  panel.addEventListener('click',e=>{e.stopPropagation();const pb=e.target.closest('[data-push]');if(pb){pushAct(pb.dataset.push);return}const g=e.target.closest('[data-go]');if(g)go(g.dataset.tbl,g.dataset.go)});
  document.addEventListener('click',()=>{if(open)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){close();b.focus()}});
  return w;
}
function place(){
  if(!panel||!bell||panel.hidden)return;
  const r=bell.querySelector('.evb').getBoundingClientRect(),vw=document.documentElement.clientWidth||innerWidth,vh=innerHeight,m=8;
  const w=Math.min(vw-m*2,420),l=Math.max(m,Math.min(r.right-w,vw-w-m)),t=Math.max(m,r.bottom+6);
  panel.style.left=l+'px';panel.style.top=t+'px';panel.style.width=w+'px';panel.style.maxHeight=Math.max(200,vh-t-m)+'px';
}
addEventListener('resize',place);addEventListener('scroll',place,{passive:true,capture:true});
function close(){open=false;if(panel)panel.hidden=true;if(bell)bell.querySelector('.evb').setAttribute('aria-expanded','false')}
function cur(){return {ev:evList().slice(0,60),late:lateList()}}
function badge(){
  if(!bell)return;const s=seen(),{ev,late}=cur();
  const n=ev.filter(x=>x.id>s.e&&!(ME&&x.by===ME.id)).length+late.filter(x=>!s.l.has(x.key)).length;
  const i=bell.querySelector('.evn');i.hidden=!n;i.textContent=n>99?'99+':String(n);
  bell.querySelector('.evb').setAttribute('aria-label',n?`الإشعارات، ${n} جديد`:'الإشعارات');
}
const when=at=>{const d=new Date(at);return isNaN(d)?'':L(d.toLocaleString('en-GB',{dateStyle:'short',timeStyle:'short'}))};
function item(x){
  const lab=`<b>${esc(x.proj)}${x.proj?' · ':''}${esc(x.unit)}</b>`;
  let t='';
  if(x.k==='late')t=`محجوزة من ${L(x.days)} يوم من غير بيع${x.buyer?'، المشتري '+esc(x.buyer):''}${x.why?`<span class="evwhy">سبب التأخير: ${esc(x.why)}</span>`:''}`;
  else t=(x.who?esc(x.who)+' · ':'')+when(x.at)+(x.k==='back'?`<span class="evwhy">${x.from==='مباع'?'كانت مباعة. ':''}السبب: ${x.why?esc(x.why):'مش مكتوب'}</span>`:'');
  return `<li class="evi k-${x.k}"><button type="button" class="evgo" data-go="${esc(x.uid)}" data-tbl="${esc(x.tbl)}"><span class="evk">${KT[x.k]}</span><span class="evt">${lab}<small>${t}</small></span></button></li>`;
}
function draw(){
  if(!panel)return;const {ev,late}=cur();
  let h='<div class="evh"><b>الإشعارات</b><small>الحجز والبيع والرجوع لمتاح، والحجوزات اللي عدّت '+L(window.__ral&&window.__ral.alertDays?window.__ral.alertDays():20)+' يوم</small></div>';
  h+=pushBox();
  if(late.length)h+=`<h4>حجوزات متأخرة (${L(late.length)})</h4><ul>${late.slice(0,30).map(item).join('')}</ul>`;
  h+=`<h4>آخر الحركات</h4>`+(ev.length?`<ul>${ev.map(item).join('')}</ul>`:'<p class="empty">مفيش حركات لسه. أول حجز أو بيع أو إلغاء هيظهر هنا.</p>');
  panel.innerHTML=h;
}
function go(tbl,id){
  close();
  if(tbl==='pm_units'){if(!location.hash.startsWith('#pm'))location.hash='#pm';setTimeout(()=>{if(window.PM&&window.PM.openUnit)window.PM.openUnit(id)},60);return}
  if(location.hash&&location.hash!=='#')location.hash='#';
  setTimeout(()=>{const tr=document.querySelector(`#ub tr[data-id="${CSS.escape(String(id))}"]`);if(!tr)return;
    tr.scrollIntoView({behavior:'smooth',block:'center'});tr.classList.add('evflash');setTimeout(()=>tr.classList.remove('evflash'),2400)},80);
}

/* ---------- الإشعار على الموبايل (المرحلة التالتة) ----------
   الجهاز بيتسجّل للمستخدم الداخل بس، والإشعار بيوصل حتى والبرنامج مقفول.
   على الآيفون لازم البرنامج يكون متضاف للشاشة الرئيسية ومفتوح من الأيقونة (iOS 16.4 أو أحدث). */
const UA=navigator.userAgent||'';
const IOS=/iphone|ipad|ipod/i.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const STANDALONE=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
const CAN=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&window.isSecureContext!==false;
let pst='',pmsg='',pbusy=false;
const P=()=>X()&&X().push;
async function swReg(){if(!('serviceWorker' in navigator))return null;return navigator.serviceWorker.getRegistration().then(r=>r||null).catch(()=>null)}
async function pushState(){
  if(!CAN())return IOS&&!STANDALONE()?'ios':'nosupport';
  if(Notification.permission==='denied')return 'denied';
  const r=await swReg();if(!r)return 'nosw';
  const sub=await r.pushManager.getSubscription().catch(()=>null);
  return sub&&Notification.permission==='granted'?'on':'off';
}
async function pushRefresh(){try{pst=await pushState()}catch(e){pst='off'}if(open)draw()}
function b64u(k){const p='='.repeat((4-k.length%4)%4),b=atob((k+p).replace(/-/g,'+').replace(/_/g,'/'));const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function pushBox(){
  if(!pst)return '';
  const m=pmsg?`<p class="evpm" role="status">${esc(pmsg)}</p>`:'';
  const dis=pbusy?' disabled':'';
  let body='';
  if(pst==='on')body=`<p>الإشعارات شغالة على الجهاز ده، وهتوصلك حتى والبرنامج مقفول.</p><div class="evpa"><button type="button" class="btn" data-push="test"${dis}>إشعار تجريبي</button><button type="button" class="btn ghost" data-push="off"${dis}>وقّف الإشعارات هنا</button></div>`;
  else if(pst==='off')body=`<p>فعّل الإشعارات عشان يوصلك الحجز والبيع والإلغاء والحجوزات المتأخرة على الجهاز ده، حتى والبرنامج مقفول.</p><div class="evpa"><button type="button" class="btn" data-push="on"${dis}>فعّل الإشعارات على الجهاز ده</button></div>`;
  else if(pst==='ios')body=`<p>على الآيفون: افتح البرنامج من Safari، اضغط زرار المشاركة، واختار "إضافة إلى الشاشة الرئيسية". افتح البرنامج من الأيقونة الجديدة، وارجع هنا وفعّل الإشعارات.</p>`;
  else if(pst==='denied')body=`<p>الإشعارات مقفولة للبرنامج على الجهاز ده. افتحها من إعدادات المتصفح أو الجوال، وبعدين ارجع هنا وفعّلها.</p>`;
  else if(pst==='nosw')body=`<p>البرنامج لسه بيجهّز نفسه على الجهاز ده. حدّث الصفحة وجرّب تاني.</p>`;
  else body=`<p>المتصفح ده مش بيدعم الإشعارات. جرّب Chrome أو Safari بآخر إصدار.</p>`;
  return `<section class="evpush"><h4>الإشعار على الجهاز ده</h4>${body}${m}</section>`;
}
async function pushAct(a){
  if(pbusy||!P())return;
  if(a==='on'){
    // طلب الإذن لازم يبقى أول حاجة بعد الضغطة (الآيفون بيرفضه لو اتأخر)
    let perm='default';
    try{perm=await Notification.requestPermission()}catch(e){}
    if(perm!=='granted'){pmsg=perm==='denied'?'الإذن اترفض. تقدر تفتحه من إعدادات المتصفح أو الجوال.':'لسه ما وافقتش على الإشعارات.';await pushRefresh();return}
    pbusy=true;pmsg='بيتفعّل...';draw();
    try{
      const r=await swReg();if(!r)throw new Error('sw');
      const key=await P().key();
      let sub=await r.pushManager.getSubscription();
      if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)});
      await P().add(sub.toJSON(),UA);
      pmsg='اتفعّلت. جرّب "إشعار تجريبي" عشان تتأكد.';
    }catch(e){pmsg='ما قدرتش أفعّلها دلوقتي. اتأكد من النت وجرّب تاني.'}
    pbusy=false;await pushRefresh();return;
  }
  if(a==='off'){
    pbusy=true;pmsg='';draw();
    try{const r=await swReg();const sub=r&&await r.pushManager.getSubscription();
      if(sub){try{await P().drop(sub.endpoint)}catch(e){}await sub.unsubscribe()}
      pmsg='الإشعارات وقفت على الجهاز ده.'}catch(e){pmsg='ما قدرتش أوقفها دلوقتي. جرّب تاني.'}
    pbusy=false;await pushRefresh();return;
  }
  if(a==='test'){
    pbusy=true;pmsg='بيتبعت...';draw();
    try{const r=await swReg();const sub=r&&await r.pushManager.getSubscription();if(sub)await P().add(sub.toJSON(),UA);
      const o=await P().test();
      pmsg=o&&o.ok>0?'اتبعت. المفروض يظهر لك إشعار خلال ثواني.':o&&o.none?'الجهاز ده مش متسجّل. اضغط "وقّف" وبعدين فعّلها تاني.':'ما وصلش. اضغط "وقّف" وبعدين فعّلها تاني.'}
    catch(e){pmsg='ما قدرتش أبعت دلوقتي. اتأكد من النت وجرّب تاني.'}
    pbusy=false;draw();
  }
}

/* ---------- رسالة الحركة الجديدة ---------- */
let maxId=null,tw=null;
function toast(list){
  let box=document.getElementById('ev_t');
  if(!box){box=document.createElement('div');box.id='ev_t';box.className='no-print';box.setAttribute('role','status');box.setAttribute('aria-live','polite');document.body.appendChild(box)}
  for(const x of list.slice(0,3)){const el=document.createElement('div');el.className='evtoast k-'+x.k;
    el.innerHTML=`<span class="evk">${KT[x.k]}</span><span>${esc(x.proj)}${x.proj?' · ':''}${esc(x.unit)}${x.who?' · '+esc(x.who):''}${x.k==='back'?`<small>السبب: ${x.why?esc(x.why):'مش مكتوب'}</small>`:''}</span><button type="button" class="x" aria-label="إغلاق">✕</button>`;
    el.querySelector('button').onclick=()=>el.remove();box.appendChild(el);setTimeout(()=>el.remove(),9000)}
}
function paint(){
  if(!vis()){if(bell){bell.remove();bell=null;panel=null}return}
  mountBell();badge();if(open)draw();
  const ev=evList();
  const top=ev.length?ev[0].id:0;
  if(maxId==null){maxId=top;return}
  if(top>maxId){const fresh=ev.filter(x=>x.id>maxId&&!(ME&&x.by===ME.id));maxId=top;if(fresh.length)toast(fresh)}
}
let tm=null;const later=()=>{clearTimeout(tm);tm=setTimeout(paint,250)};

(async()=>{const x=X();if(!x)return;
  try{S=await x.ready;ME=S.me||null;ED=!!(ME&&ME.role&&ME.role!=='viewer')}catch(e){return}
  ON=true;
  if(!vis())return;
  for(const t of['unit_events','profiles','projects','units','pm_projects','pm_units']){try{T[t]=await x.watch(t);T[t].subs.add(later)}catch(e){}}
  const app=document.getElementById('app');if(app)new MutationObserver(()=>{if(bell&&!document.contains(bell))bell=null;if(!bell)later()}).observe(app,{childList:true});
  setInterval(later,10*60*1000);
  later();
})();

window.__ev={need,ask,vis};
})();
