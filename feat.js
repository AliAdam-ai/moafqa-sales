/* إظهار وإخفاء أجزاء البرنامج لكل مستخدم.
   اللي يتحكم فيه صاحب البرنامج بس، من صفحة المستخدمين والصلاحيات. صاحب البرنامج نفسه بيشوف كل حاجة دايمًا.
   صفحة المستخدمين وسجل التعديلات لصاحب البرنامج بس، ومش جزء من الإظهار والإخفاء. */
(function(){
'use strict';
const F=[['old','متابعة بيع مشاريع يذبل'],['pm','متابعة المشاريع'],['s3d','العرض 3D'],['ralert','تنبيه الحجوزات'],['summary','ملخص الإدارة'],['net','صافي الربح في 3D']];
const KEYS=new Set(F.map(x=>x[0]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=null,L=null,pv=null;const subs=new Set();
const X=()=>window.__sbx;
function rowOf(uid){if(!L||uid==null)return null;for(const r of L.rows.values())if(r&&String(r.user_id)===String(uid))return r;return null}
function hiddenOf(uid){const r=rowOf(uid);return new Set(((r&&r.hidden)||[]).filter(k=>KEYS.has(k)))}
function cur(){
  if(pv){const h=hiddenOf(pv.id);h.add('log');h.add('users');return h}
  if(!S||!S.me||S.me.owner)return new Set();
  return hiddenOf(S.me.id);
}
let H=new Set();
function changed(){
  const n=cur(),a=[...n].sort().join(),b=[...H].sort().join();H=n;
  for(const el of document.querySelectorAll('nav.tabs a[data-t]'))el.classList.toggle('fh',H.has(el.dataset.t));
  banner();
  if(a!==b){for(const f of [...subs])try{f()}catch(e){}
    try{dispatchEvent(new HashChangeEvent('hashchange'))}catch(e){}}
}
window.__feat={
  hid:k=>H.has(k),
  first:()=>['old','pm'].find(k=>!H.has(k))||'none',
  on:f=>{subs.add(f);return ()=>subs.delete(f)},
  list:F
};

/* شريط المعاينة: صاحب البرنامج بيشوف البرنامج زي مستخدم تاني */
function banner(){
  let b=document.getElementById('fe_pv');
  if(!pv){if(b)b.remove();document.body.classList.remove('fe-pv');return}
  if(!b){b=document.createElement('div');b.id='fe_pv';b.className='no-print';b.setAttribute('role','status');document.body.prepend(b);
    b.addEventListener('click',e=>{if(e.target.closest('button')){pv=null;changed();location.hash='#users'}})}
  document.body.classList.add('fe-pv');
  const sh=F.filter(x=>!H.has(x[0])).map(x=>x[1]);
  const t='<span>بتشوف البرنامج زي <b>'+esc(pv.name)+'</b>. '+(sh.length?'بيظهر له: '+esc(sh.join('، '))+'.':'مفيش حاجة ظاهرة له.')+'</span><button type="button">رجوع لعرضك</button>';
  if(b.innerHTML!==t)b.innerHTML=t;
}

/* عمود "اللي يظهر له" في جدول المستخدمين */
function cells(){
  if(!S||!S.me||!S.me.owner)return;
  const tb=document.getElementById('usr');if(!tb)return;
  const tbl=tb.closest('table'),hr=tbl&&tbl.querySelector('thead tr');
  if(hr&&!hr.querySelector('.feh')){const th=document.createElement('th');th.className='feh';th.textContent='اللي يظهر له';hr.insertBefore(th,hr.lastElementChild)}
  const trs=[...tb.querySelectorAll('tr[data-u]')];
  trs.forEach((tr,i)=>{
    const uid=tr.dataset.u,own=i===0;
    let td=tr.querySelector('td.fe');
    if(!td){td=document.createElement('td');td.className='fe';tr.insertBefore(td,tr.lastElementChild)}
    const h=hiddenOf(uid);
    const key=own?'own':[...h].sort().join();
    if(td.dataset.k===key&&td.dataset.u===uid)return;
    if(td.contains(document.activeElement)&&td.dataset.u===uid&&!own){
      for(const c of td.querySelectorAll('input[data-f]'))c.checked=!h.has(c.dataset.f);td.dataset.k=key;return}
    td.dataset.k=key;td.dataset.u=uid;
    if(own){td.innerHTML='<span class="small">صاحب البرنامج: بيشوف كل حاجة</span>';return}
    td.innerHTML='<fieldset class="fes"><legend class="sr">اللي يظهر لـ '+esc(tr.querySelector('.ufn')?tr.querySelector('.ufn').value:'')+'</legend>'+
      F.map(([k,l])=>'<label><input type="checkbox" data-f="'+k+'"'+(h.has(k)?'':' checked')+'>'+esc(l)+'</label>').join('')+
      '</fieldset><div class="fea"><button type="button" class="x fepv">شوف البرنامج زيه</button><span class="small fem" aria-live="polite"></span></div>';
  });
}
document.addEventListener('change',async e=>{
  const c=e.target.closest&&e.target.closest('#usr td.fe input[data-f]');if(!c)return;
  const td=c.closest('td.fe'),uid=td.dataset.u,m=td.querySelector('.fem');
  const hid=[...td.querySelectorAll('input[data-f]')].filter(x=>!x.checked).map(x=>x.dataset.f);
  m.textContent='…';
  try{await X().setFeat(uid,hid);td.dataset.k=[...hid].sort().join();m.textContent='اتحفظ.'}
  catch(x){m.textContent='ما اتحفظش: '+((x&&x.message)||x);const h=hiddenOf(uid);c.checked=!h.has(c.dataset.f)}
});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#usr td.fe .fepv');if(!b)return;
  const tr=b.closest('tr'),nm=tr.querySelector('.ufn');
  pv={id:tr.dataset.u,name:(nm&&nm.value)||tr.children[1].textContent||'مستخدم'};
  changed();location.hash='#'+(H.has('old')?(H.has('pm')?'':'pm'):'');
  if(!location.hash||location.hash==='#')dispatchEvent(new HashChangeEvent('hashchange'));
});

let tm=null;const later=()=>{clearTimeout(tm);tm=setTimeout(()=>{changed();cells()},120)};
const app=document.getElementById('app');if(app)new MutationObserver(later).observe(app,{childList:true,subtree:true});
(async()=>{const x=X();if(!x)return;
  try{S=await x.ready}catch(e){}
  try{L=await x.watch('user_features');L.subs.add(later)}catch(e){}
  later();
})();
})();
