/* تنبيه الحجوزات القديمة: أي وحدة محجوزة عدّى على حجزها المدة المحددة من غير بيع. بيقرأ البيانات بس، والمدة بس هي اللي بتتحفظ. */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=n=>Math.round(+n||0).toLocaleString('en-US');
const L=x=>'<bdi dir="ltr">'+x+'</bdi>';
const DEF=14,SOON=3,DAY=86400000;
const cmp=(a,b)=>(a<b?-1:a>b?1:0);
const X=()=>window.__sbx;
const rows=t=>{const c=X()&&X().cache&&X().cache[t];return c?[...c.rows.values()]:[]};
const pad=n=>String(n).padStart(2,'0');
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const daysSince=ds=>{if(!ds)return null;const a=Date.parse(String(ds).slice(0,10)+'T00:00:00Z'),b=Date.parse(todayStr()+'T00:00:00Z');return isFinite(a)?Math.floor((b-a)/DAY):null};
const lbl=s=>s==null?'':String(s).slice(0,10);

let days=DEF,canWrite=false,S=null;
/* عمود سبب التأخير (المرحلة التانية) */
const WHY=()=>!!(S&&S.me);
function setDays(v){const n=Math.round(+v);if(n>=1&&n<=365)days=n}

/* آخر مرة الوحدة اتحولت لمحجوز من سجل التعديلات، لمشاريع يذبل اللي مفيهاش خانة تاريخ حجز */
function resFromLog(tbl,id){
  let best=null;
  for(const a of rows('audit_log')){if(a.tbl!==tbl||String(a.row_id)!==String(id)||!a.new_row)continue;
    const n=a.new_row.status,o=a.old_row&&a.old_row.status;
    if(n==='محجوز'&&o!=='محجوز'&&(!best||a.at>best))best=a.at}
  return best?String(best).slice(0,10):null;
}

/* تاريخ حجز وحدة في تبويب يذبل: من نفس الوحدة في متابعة المشاريع (نفس رقم المشروع ونفس القطعة)، ولو مش موجود من سجل التعديلات */
function pmResDate(u){
  const T=window.__sbx&&window.__sbx.twin&&window.__sbx.twin(),pid=T&&T.o2p[u.id];if(pid==null)return null;
  const m=rows('pm_units').find(x=>x.id===pid);return m&&m.res_date?String(m.res_date).slice(0,10):null;
}

function listPM(){
  const pm={};rows('pm_projects').forEach(p=>pm[p.id]=p);
  return rows('pm_units').filter(u=>u.status==='محجوز').map(u=>{
    const p=pm[u.project_id]||{},d=u.res_date||resFromLog('pm_units',u.id);
    return {id:u.id,gid:p.group_id||'',unit:(u.kind||'')+(u.no?' '+u.no:''),proj:p.name||'',buyer:u.buyer||'',date:d,days:daysSince(d),price:+u.price||0,why:u.delay_reason||''}});
}
function listOld(){
  const ps={};rows('projects').forEach(p=>ps[p.id]=p);
  const us=rows('units').sort((a,b)=>(a.project_id<b.project_id?-1:a.project_id>b.project_id?1:0)||(a.sort||0)-(b.sort||0)||cmp(a.id,b.id));
  const cnt={},out=[];
  for(const u of us){const k=u.project_id+'|'+u.kind;cnt[k]=(cnt[k]||0)+1;
    if(u.status!=='محجوز')continue;
    const p=ps[u.project_id]||{},d=(u.res_date?String(u.res_date).slice(0,10):null)||pmResDate(u)||resFromLog('units',u.id);
    out.push({id:u.id,unit:(u.kind||'')+' '+cnt[k],proj:((window.__ynm&&window.__ynm(p))||p.name)||('مشروع '+(p.no??'')),buyer:u.buyer||'',date:d,days:daysSince(d),price:+u.actual||+u.p5||0,why:u.delay_reason||''})}
  return out;
}
const V={old:{list:listOld,t:['projects','units','audit_log','pm_projects','pm_units'],sec:null},pm:{list:listPM,t:['pm_projects','pm_units','audit_log'],sec:null}};

function classify(r){if(r.days==null)return 'unk';if(r.days>=days)return 'late';if(r.days>=days-SOON)return 'soon';return 'ok'}

function mount(k){
  const root=document.getElementById('v_'+k);if(!root)return null;
  const hd=root.querySelector(':scope > header');if(!hd)return null;
  const v=V[k];
  if(!v.sec||!root.contains(v.sec)){
    const sec=document.createElement('section');sec.className='band ral no-print';sec.setAttribute('aria-live','polite');
    sec.innerHTML='<div class="wrap"><div class="ralh"><h2>حجوزات محتاجة متابعة</h2><label class="ralset">التنبيه لما الحجز يعدّي <input type="number" min="1" max="365" inputmode="numeric" aria-label="عدد الأيام"> يوم<span class="ralmsg"></span></label></div><div class="ralb"></div></div>';
    v.sec=sec;
    const inp=sec.querySelector('input');
    inp.addEventListener('change',()=>save(inp.value,sec));
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')inp.blur()});
    sec.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(k,b.dataset.go)});
  }
  if(v.sec.previousElementSibling!==hd)hd.after(v.sec);
  return v.sec;
}

async function save(val,sec){
  const msg=sec.querySelector('.ralmsg');const n=Math.round(+val);
  if(!(n>=1&&n<=365)){msg.textContent='اكتب رقم من 1 لـ 365.';return}
  setDays(n);paint();
  if(!canWrite){msg.textContent='المدة اتغيرت عندك بس، لأن صلاحيتك عرض.';return}
  try{await S.db.doc('app_settings/res_alert').set({days:n});msg.textContent='اتحفظت لكل المستخدمين.'}
  catch(e){msg.textContent='ما اتحفظتش، جرّب تاني.'}
  setTimeout(()=>{msg.textContent=''},3000);
}

function go(k,id){
  const root=document.getElementById('v_'+k);if(!root)return;
  const el=root.querySelector('tr[data-id="'+CSS.escape(id)+'"],[data-u="'+CSS.escape(id)+'"]');
  if(!el){return}
  el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
  el.classList.remove('ralfl');void el.offsetWidth;el.classList.add('ralfl');
}

function body(k){
  const sc=k==='pm'&&window.PM&&window.PM.scope?window.PM.scope():'';
  const all=V[k].list().filter(r=>!sc||r.gid===sc),late=[],soon=[],unk=[];let ok=0;
  for(const r of all){const c=classify(r);if(c==='late')late.push(r);else if(c==='soon')soon.push(r);else if(c==='unk')unk.push(r);else ok++}
  late.sort((a,b)=>b.days-a.days);soon.sort((a,b)=>b.days-a.days);
  const row=(r,c)=>'<tr class="r'+c+'"><td><button type="button" class="lnk" data-go="'+esc(r.id)+'">'+esc(r.unit)+'</button></td><td>'+esc(r.proj)+'</td><td>'+(esc(r.buyer)||'—')+'</td><td class="num">'+(r.date?L(lbl(r.date)):'غير معروف')+'</td><td class="num">'+(r.days==null?'—':'<b>'+L(r.days)+'</b> يوم')+'</td><td class="num">'+(r.price?L(f(r.price)):'—')+'</td>'+(WHY()?'<td class="ralw">'+(esc(r.why)||'—')+'</td>':'')+'</tr>';
  const tbl=(rs,c)=>'<div class="panel scroll"><table class="ralt"><thead><tr><th>الوحدة</th><th>المشروع</th><th>المشتري</th><th>تاريخ الحجز</th><th>من</th><th>السعر</th>'+(WHY()?'<th>سبب التأخير</th>':'')+'</tr></thead><tbody>'+rs.map(r=>row(r,c)).join('')+'</tbody></table></div>';
  let h='';
  if(!all.length)h='<p class="ralok">مفيش وحدات محجوزة دلوقتي.</p>';
  else{
    const lateV=late.reduce((s,r)=>s+r.price,0);
    h+='<p class="ralsum">'+(late.length?'<b class="ralc">'+L(late.length)+'</b> '+(late.length===1?'حجز عدّى':'حجوزات عدّت')+' '+L(days)+' يوم من غير بيع'+(lateV?'، بقيمة '+L(f(lateV)):'')+'.':'مفيش حجز عدّى '+L(days)+' يوم.')
      +(soon.length?' '+L(soon.length)+' قربت توصل للمدة.':'')+(ok?' '+L(ok)+' لسه في المدة.':'')+'</p>';
    if(late.length)h+=tbl(late,'late');
    if(soon.length)h+='<h3>قربت توصل للمدة</h3>'+tbl(soon,'soon');
    if(unk.length)h+='<h3>محجوزة من غير تاريخ حجز</h3><p class="note">مفيش تاريخ حجز ولا تعديل في السجل يبيّن إمتى اتحجزت. اكتب تاريخ الحجز عشان تدخل في التنبيه.</p>'+tbl(unk,'unk');
  }
  return {h,late,soon};
}

/* علامة على صف الوحدة في الجدول والمربعات، وعدد على اسم التبويب */
function mark(k,late,soon){
  const root=document.getElementById('v_'+k);if(!root)return;
  const L1=new Map(late.map(r=>[r.id,r])),S1=new Map(soon.map(r=>[r.id,r]));
  root.querySelectorAll('tr[data-id],[data-u]').forEach(el=>{if(el.closest('.ral'))return;
    const id=el.dataset.id||el.dataset.u,r=L1.get(id)||S1.get(id);
    const want=L1.has(id)?'ral-late':S1.has(id)?'ral-soon':'';
    for(const c of ['ral-late','ral-soon'])if(c!==want&&el.classList.contains(c))el.classList.remove(c);
    if(want&&!el.classList.contains(want))el.classList.add(want);
    const t=r?'محجوزة من '+r.days+' يوم':'';
    if(r){if(el.dataset.ralt!==t){el.dataset.ralt=t;el.setAttribute('title',((el.getAttribute('title')||'').split(' · محجوزة من')[0])+' · '+t)}}
    else if(el.dataset.ralt){el.setAttribute('title',(el.getAttribute('title')||'').split(' · محجوزة من')[0]);delete el.dataset.ralt}
  });
  const a=document.querySelector('nav.tabs a[data-t="'+k+'"]:not([data-g])');if(a)badge(a,late.length);
  if(k==='pm'){const gs=document.querySelectorAll('nav.tabs a[data-g]');if(gs.length){const lt=listPM().filter(r=>classify(r)==='late');for(const g of gs)badge(g,lt.filter(r=>r.gid===g.dataset.g).length)}}
}
function badge(a,n){
  let b=a.querySelector('.rbadge');
  if(n){if(!b){b=document.createElement('span');b.className='rbadge';a.appendChild(b)}
    const t=String(n);if(b.textContent!==t)b.textContent=t;const al=n+' حجز قديم';if(b.getAttribute('aria-label')!==al)b.setAttribute('aria-label',al)}
  else if(b)b.remove();
}

let last={};
function paint(){
  if(!X()||!X().cache)return;
  if(window.__feat&&window.__feat.hid('ralert')){for(const k in V){if(V[k].sec)V[k].sec.remove();V[k].sec=null;last[k]='';mark(k,[],[])}return}
  for(const k in V){
    const sec=mount(k);const {h,late,soon}=body(k);
    if(sec){const bx=sec.querySelector('.ralb');const key=h;if(last[k]!==key||!bx.innerHTML){bx.innerHTML=h;last[k]=key}
      const inp=sec.querySelector('input');if(document.activeElement!==inp&&inp.value!==String(days))inp.value=days;
      inp.disabled=false}
    mark(k,late,soon);
  }
}
window.__ral={body,listPM,listOld,setDays,alertDays:()=>days};
let tm=null;const later=()=>{clearTimeout(tm);tm=setTimeout(paint,150)};
new MutationObserver(later).observe(document.getElementById('app'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
setInterval(later,60*60*1000);
if(window.__feat)window.__feat.on(later);

(async()=>{const x=X();if(!x)return;
  try{S=await x.ready;canWrite=!!(S&&S.db&&S.me&&S.me.role!=='viewer')}catch(e){}
  x.cache=x.cache||{};
  const ts=new Set([...V.old.t,...V.pm.t]);
  for(const t of ts){try{if(!x.cache[t])x.cache[t]=await x.watch(t);x.cache[t].subs.add(later)}catch(e){}}
  try{const st=await x.watch('app_settings');const rd=()=>{const d=st.rows.get('res_alert');if(d&&d.days)setDays(d.days);later()};st.subs.add(rd);rd()}catch(e){}
  later();
})();
})();
