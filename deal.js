/* بيانات الصفقة للوحدة المحجوزة أو المباعة: طريقة الدفع، البنك، دفع العربون، المسوّق، سبب التأخير.
   نفس الخانات في تبويب يذبل ومتابعة المشاريع، والوحدة وقرينتها بيتربطوا في قاعدة البيانات.
   قائمة المسوّقين محفوظة في app_settings، وتعديلها لصاحب البرنامج بس. */
(function(){
'use strict';
const KEYS=['pay_type','bank','deposit','marketer','delay_reason'];
const PAY=['كاش','تمويل'],DEP=['تم','لا'];
const BANKS=['البنك الأهلي السعودي','مصرف الراجحي','بنك الرياض','البنك السعودي الأول (ساب)','البنك السعودي الفرنسي','البنك العربي الوطني','بنك البلاد','مصرف الإنماء','بنك الجزيرة','البنك السعودي للاستثمار','بنك الخليج الدولي'];
const OTHER='أخرى',NEW='__new';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const X=()=>window.__sbx;
const on=st=>st==='محجوز'||st==='مباع';
let OWN=false,ED=false,SEE=false,MK=[],S=null;
const subs=new Set();
function setList(v){const l=v&&Array.isArray(v.list)?v.list.map(x=>String(x).trim()).filter(Boolean):[];MK=[...new Set(l)].slice(0,200);for(const f of[...subs])try{f()}catch(e){}}
(async()=>{const x=X();if(!x)return;try{S=await x.ready;OWN=!!(S.me&&S.me.owner);ED=!!(S.me&&S.me.role&&S.me.role!=='viewer');
  /* المشاهد بيشوف بيانات الصفقة للعرض بس، إلا لو صاحب البرنامج قفلها له من صفحة المستخدمين */
  SEE=ED||!(S.me&&S.me.see_deal===false);
  const st=await x.watch('app_settings');const rd=()=>setList(st.rows.get('marketers'));st.subs.add(rd);rd()}catch(e){}})();

/* القيمة اللي بتتحفظ: نص قصير أو فاضي (null) */
function norm(k,v){v=v==null?'':String(v).trim().slice(0,200);return v||null}
/* لما تتغير خانة: طريقة الدفع لو مش تمويل البنك بيتشال */
function apply(u,k,v){
  if(k==='bank_sel')k='bank';
  if(v===NEW)return false;
  if(!KEYS.includes(k))return false;
  u[k]=norm(k,v);
  if(k==='pay_type'&&u.pay_type!=='تمويل')u.bank=null;
  return true;
}
function clear(u){for(const k of KEYS)u[k]=null}
/* سبب التأخير بيظهر للحجز اللي عدّى مدة التنبيه، أو لو مكتوب قبل كده */
function late(u,days){const a=window.__ral&&window.__ral.alertDays?window.__ral.alertDays():30;return u.status==='محجوز'&&days!=null&&days>=a}

function opt(list,v,blank){const has=v&&list.includes(v);return (blank?'<option value="">—</option>':'')+list.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('')+(v&&!has?`<option selected>${esc(v)}</option>`:'')}
function html(u,o){
  o=o||{};const ro=!!o.ro,v=k=>u[k]||'';
  const rv=x=>`<span class="rv">${x?esc(x):'—'}</span>`;
  const fin=v('pay_type')==='تمويل',showWhy=late(u,o.days)||!!v('delay_reason');
  const bankIn=BANKS.includes(v('bank'))?'':v('bank')===OTHER?'':v('bank');
  const bankSel=!v('bank')?'':BANKS.includes(v('bank'))?v('bank'):OTHER;
  let h='<h4>بيانات الصفقة</h4><div class="dgrid deal">';
  h+=`<label class="fld">طريقة الدفع${ro?rv(v('pay_type')):`<select data-f="pay_type">${opt(PAY,v('pay_type'),true)}</select>`}</label>`;
  if(fin)h+=`<label class="fld">البنك${ro?rv(v('bank')):`<select data-f="bank_sel"><option value="">—</option>${BANKS.map(x=>`<option${x===bankSel?' selected':''}>${esc(x)}</option>`).join('')}<option${bankSel===OTHER?' selected':''}>${OTHER}</option></select>`}</label>`;
  if(fin&&!ro&&bankSel===OTHER)h+=`<label class="fld">اسم البنك<input data-f="bank" value="${esc(bankIn)}" placeholder="اكتب اسم البنك"></label>`;
  h+=`<label class="fld">دفع العربون${ro?rv(v('deposit')):`<select data-f="deposit">${opt(DEP,v('deposit'),true)}</select>`}</label>`;
  h+=`<label class="fld">المسوّق${ro?rv(v('marketer')):`<select data-f="marketer">${opt(MK,v('marketer'),true)}${OWN?`<option value="${NEW}">+ مسوّق جديد…</option>`:''}</select>`}</label>`;
  if(showWhy)h+=`<label class="fld dwide">سبب التأخير${late(u,o.days)?` <small class="dlate">محجوزة من ${o.days} يوم</small>`:''}${ro?rv(v('delay_reason')):`<input data-f="delay_reason" value="${esc(v('delay_reason'))}" placeholder="ليه الحجز ما اتحولش لبيع لسه؟">`}</label>`;
  h+='</div>';
  if(!ro&&OWN)h+=`<div class="tools mknew" hidden><input data-mkn placeholder="اسم المسوّق الجديد" aria-label="اسم المسوّق الجديد"><button type="button" class="pri" data-mka>إضافة</button><button type="button" data-mkc>إلغاء</button><span class="small" data-mkm></span></div>`;
  if(!ro&&!MK.length)h+='<p class="note">قائمة المسوّقين فاضية'+(OWN?'، ضيف الأسماء من تعديل القائمة.':'.')+'</p>';
  if(!ro&&OWN)h+=`<details class="mkl"><summary>تعديل قائمة المسوّقين</summary><p class="note">اسم في كل سطر. القائمة بتظهر لكل اللي بيسجّلوا الصفقات.</p><textarea data-ml rows="5">${esc(MK.join('\n'))}</textarea><div class="tools"><button type="button" class="pri" data-mls>حفظ القائمة</button><span class="small" data-mlm></span></div></details>`;
  return h;
}
async function saveList(list){list=[...new Set(list.map(x=>String(x).trim()).filter(Boolean))].slice(0,200);
  await S.db.doc('app_settings/marketers').set({list});setList({list})}
/* اختيار "مسوّق جديد" من الخانة نفسها: بيضيف الاسم للقائمة ويختاره للوحدة */
function wireNew(root){
  if(root.__dealNew)return;root.__dealNew=true;
  root.addEventListener('change',e=>{const t=e.target;if(t.dataset.f!=='marketer'||t.value!==NEW)return;
    e.stopPropagation();const box=root.querySelector('.mknew');if(!box)return;
    t.value=t.dataset.was||'';box.hidden=false;const i=box.querySelector('[data-mkn]');i.value='';i.focus()},true);
  root.addEventListener('focusin',e=>{const t=e.target;if(t.dataset&&t.dataset.f==='marketer'&&t.value!==NEW)t.dataset.was=t.value});
  root.addEventListener('click',async e=>{const box=e.target.closest('.mknew');if(!box)return;
    if(e.target.closest('[data-mkc]')){box.hidden=true;return}
    if(!e.target.closest('[data-mka]'))return;
    const i=box.querySelector('[data-mkn]'),m=box.querySelector('[data-mkm]'),name=i.value.trim().slice(0,200);
    if(!name){m.textContent='اكتب الاسم الأول.';i.focus();return}
    if(!OWN||!S)return;const b=e.target.closest('[data-mka]');b.disabled=true;m.textContent='بيتحفظ…';
    try{if(!MK.includes(name))await saveList(MK.concat(name))}catch(err){m.textContent='تعذّر الحفظ.';b.disabled=false;return}
    const sel=root.querySelector('select[data-f="marketer"]');if(!sel)return;
    if(![...sel.options].some(o=>o.value===name)){const o=document.createElement('option');o.textContent=name;sel.insertBefore(o,sel.querySelector(`option[value="${NEW}"]`))}
    sel.value=name;box.hidden=true;sel.dispatchEvent(new Event('change',{bubbles:true}))});
  root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('[data-mkn]')){e.preventDefault();const b=e.target.parentElement.querySelector('[data-mka]');if(b)b.click()}});
}
/* زرار حفظ القائمة جوه أي شاشة فيها الخانات */
function wire(root,refresh){
  wireNew(root);
  const b=root.querySelector('[data-mls]');if(!b)return;
  b.onclick=async()=>{const m=root.querySelector('[data-mlm]'),t=root.querySelector('[data-ml]');if(!OWN||!S)return;
    b.disabled=true;m.textContent='بيتحفظ…';
    try{await saveList(t.value.split(/\r?\n/));m.textContent='اتحفظت.';if(refresh)setTimeout(refresh,300)}
    catch(e){m.textContent='تعذّر الحفظ.';b.disabled=false}};
}

/* الشباك الصغير في تبويب يذبل: اضغط على اسم الوحدة المحجوزة أو المباعة */
let cur=null;
function close(){const d=document.getElementById('deal_m');if(d){d.hidden=true;d.innerHTML=''}cur=null}
async function rowOf(id){const x=X();const L=await x.watch('units');return L.rows.get(String(id))}
async function openOld(id,tr){
  const x=X();if(!x||!S||!SEE)return;
  const st=(tr&&tr.querySelector('.si')&&tr.querySelector('.si').value)||'';
  const r=await rowOf(id);if(!r)return;
  const u=Object.assign({},r,{status:st||r.status||''});
  if(!on(u.status))return;
  const lr=window.__ral&&window.__ral.listOld?window.__ral.listOld().find(z=>z.id===String(id)):null;
  const days=lr?lr.days:null;
  const name=tr?tr.querySelector('td b')?.textContent||'':'',grp=tr?(function(){let p=tr.previousElementSibling;while(p&&!p.classList.contains('grp'))p=p.previousElementSibling;return p?p.firstElementChild.firstChild.textContent.trim():''})():'';
  let d=document.getElementById('deal_m');
  if(!d){d=document.createElement('div');d.id='deal_m';d.className='modal dealm';document.body.appendChild(d);
    d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.dx'))close()});
    d.addEventListener('keydown',e=>{if(e.key==='Escape')close()})}
  cur={id:String(id),u,days,name,grp,tr};
  render();
  d.hidden=false;const f0=d.querySelector('select,input,.dx');if(f0)f0.focus();
}
function render(){
  const d=document.getElementById('deal_m');if(!d||!cur)return;const {u,days,name,grp}=cur;
  d.innerHTML=`<div class="dbox dsm" data-id="${esc(cur.id)}" role="dialog" aria-modal="true" aria-label="${esc(name)}"><div class="dh"><div><small>${esc(grp)}</small><h3>${esc(name)} <span class="tag">${esc(u.status)}</span></h3></div><button type="button" class="dx x" aria-label="إغلاق">✕</button></div>
${html(u,{days,ro:!ED})}<div class="tools dfoot"><button type="button" class="pri dx">تم</button><span class="small" data-dm>${ED?'التعديلات بتتحفظ تلقائي.':'للعرض بس.'}</span></div></div>`;
  if(!ED)return;
  wire(d,render);
  d.querySelector('.dbox').addEventListener('change',async e=>{const t=e.target;if(!t.dataset.f||!cur)return;
    const c=cur,before=JSON.stringify(KEYS.map(k=>c.u[k]??null));if(!apply(c.u,t.dataset.f,t.value))return;
    const patch={};for(const k of KEYS)patch[k]=c.u[k]??null;
    if(JSON.stringify(KEYS.map(k=>patch[k]))===before)return;
    const m=d.querySelector('[data-dm]');if(m)m.textContent='بيتحفظ…';
    try{await X().setDeal('units',c.id,patch);if(cur===c){const m2=d.querySelector('[data-dm]');if(m2)m2.textContent='اتحفظ.'}}
    catch(err){const m2=d.querySelector('[data-dm]');if(m2)m2.textContent='تعذّر الحفظ، جرّب تاني.';return}
    if(cur===c&&(t.dataset.f==='pay_type'||t.dataset.f==='bank_sel'))render();
  });
}
/* اسم الوحدة في جدول يذبل بيبقى زرار لو الوحدة محجوزة أو مباعة: المدير والمحرر بيعدّلوا، والمشاهد بيشوف البيانات بس. إضافة مسوّق وتعديل القائمة لصاحب البرنامج بس */
document.addEventListener('click',e=>{
  if(!S||!SEE)return;const td=e.target.closest('#ub tr[data-id] > td:first-child');if(!td)return;
  const tr=td.parentElement,si=tr.querySelector('.si');if(!si||!on(si.value))return;
  openOld(tr.dataset.id,tr);
});
function hint(){if(!S||!SEE)return;const ub=document.getElementById('ub');if(!ub)return;
  for(const tr of ub.querySelectorAll('tr[data-id]')){const si=tr.querySelector('.si'),td=tr.firstElementChild;if(!td)continue;
    const w=!!(si&&on(si.value));if(td.classList.contains('dealc')!==w)td.classList.toggle('dealc',w)}}
const mo=new MutationObserver(()=>hint());
/* لو الوحدة رجعت متاحة في تبويب يذبل، بيانات الصفقة القديمة بتتشال (زي تاريخ الحجز) */
async function freed(e){const t=e.target;if(!t.classList||!t.classList.contains('si')||t.value!=='متاح')return;
  const tr=t.closest('tr[data-id]');if(!tr)return;const x=X();if(!x||!x.setDeal)return;
  try{const r=await rowOf(tr.dataset.id);if(!r||!KEYS.some(k=>r[k]!=null&&r[k]!==''))return;
    const p={};for(const k of KEYS)p[k]=null;await x.setDeal('units',tr.dataset.id,p)}catch(err){}}
/* نفس اللي فوق بس برقم الوحدة: لما الوحدة ترجع متاحة بعد شباك السبب */
async function freeId(id){const x=X();if(!x||!x.setDeal)return;
  try{const r=await rowOf(id);if(!r||!KEYS.some(k=>r[k]!=null&&r[k]!==''))return;
    const p={};for(const k of KEYS)p[k]=null;await x.setDeal('units',id,p)}catch(err){}}
function watchUb(){const ub=document.getElementById('ub');if(ub){mo.observe(ub,{childList:true});ub.addEventListener('change',e=>{hint();freed(e)})}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchUb);else watchUb();
subs.add(()=>{if(cur)render()});
(async()=>{const x=X();if(!x)return;try{await x.ready;hint()}catch(e){}})();

window.__deal={KEYS,on,html,apply,clear,wire,late,freeId,owner:()=>OWN,editor:()=>ED,see:()=>SEE,marketers:()=>MK.slice(),sub:f=>subs.add(f)};
})();
