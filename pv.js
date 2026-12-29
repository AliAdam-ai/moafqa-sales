/* أدوات المبيعات: التحصيل، مراحل التمويل، العمولات، الأسعار الناقصة، الإلغاءات، تقرير الإدارة، إقرار السعي.
   بتقرا وحدات متابعة المشاريع من نفس البيانات، وبياناتها الجديدة (الأقساط والمراحل والنسب) في جداول tools_*.
   الجداول دي مقفولة في قاعدة البيانات: محدش يقراها غير صاحب البرنامج واللي يفتحله صلاحية الأدوات،
   والتعديل للمدير والمحرر بس، والمشاهد بيشوف للعرض. */
(function(){
'use strict';
const db={from:t=>window.__mcCtx.sb.from(T[t]||t)};
const T={pv_pay:'tools_pay',pv_sai:'tools_sai',pv_fin:'tools_fin',pv_comm:'tools_comm',pv_set:'tools_set'};
const CAN=()=>!!(window.MC&&window.MC.canTools()),RO=()=>!window.MC||window.MC.toolsRO();
const LOCAL_SET=new Set(['rep_end','comm_mon','form_br']);
const X=()=>window.__sbx;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n0=v=>{const x=+String(v??'').replace(/[,\s٬]/g,'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));return isFinite(x)?x:0};
const f=v=>Math.round(+v||0).toLocaleString('en-US');
const pad=x=>String(x).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const pd=s=>{if(!s)return null;const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s);return m?new Date(+m[1],+m[2]-1,+m[3]):null};
const days=(a,b)=>Math.round(((pd(b)||new Date())-(pd(a)||new Date()))/864e5);
const ST=s=>(s==null||s==='')?'متاح':s;
const AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const dstr=s=>{const d=pd(s);return d?d.getDate()+' '+AR[d.getMonth()]+' '+d.getFullYear():'—'};
const id6=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- البيانات ---------- */
const L={};let PAY=[],SAI=new Map(),FIN=new Map(),COMM=new Map(),SET=new Map(),mounted=false,root=null,view='pay';
/* الوحدات اللي كانت مباعة قبل تحصيل السعي في البرنامج: سعيها اتحصّل قبل كده (كلام علي 26 ديسمبر)، فبتتقفل مرة واحدة */
async function closeLegacy(){
  if(SET.has('sai_legacy')||RO())return;const ids=units().filter(u=>u.st==='مباع'&&!SAI.has(u.id)).map(u=>u.id);
  if(ids.length)await db.from('pv_sai').upsert(ids.map(id=>({id,closed:true,note:'اتحصّل قبل البرنامج'})));
  await saveSet('sai_legacy',ids.length);await loadMine()}
async function watchAll(){const x=X();if(!x)return;await x.ready;
  for(const t of['pm_units','pm_projects','pm_groups','audit_log']){L[t]=await x.watch(t);L[t].subs.add(()=>{if(visible())draw()})}}
async function loadMine(){
  const [p,fi,c,s,sa]=await Promise.all([db.from('pv_pay').select('*').order('due'),db.from('pv_fin').select('*'),db.from('pv_comm').select('*'),db.from('pv_set').select('*'),db.from('pv_sai').select('*')]);
  PAY=p.data||[];FIN=new Map((fi.data||[]).map(r=>[r.id,r]));COMM=new Map((c.data||[]).map(r=>[r.id,r]));SET=new Map((s.data||[]).map(r=>[r.id,r.value]));SAI=new Map((sa.data||[]).map(r=>[r.id,r]))}
const rows=t=>L[t]?[...L[t].rows.values()]:[];
function units(){
  const P=new Map(rows('pm_projects').map(p=>[p.id,p])),G=new Map(rows('pm_groups').map(g=>[g.id,g]));
  return rows('pm_units').map(u=>{const p=P.get(u.project_id)||{},g=G.get(p.group_id)||{};
    return Object.assign({},u,{st:ST(u.status),pname:p.name||u.project_id,gname:g.name||'',gsort:+g.sort||0,psort:+p.sort||0,
      label:(p.name||'')+' · '+(u.kind||'وحدة')+' '+(u.no||''),val:+u.price||0})})
   .sort((a,b)=>a.gsort-b.gsort||a.psort-b.psort||(+a.sort-+b.sort))}
const dealt=u=>u.st==='محجوز'||u.st==='مباع';
const setv=(k,d)=>SET.has(k)?SET.get(k):d;
async function saveSet(k,v){SET.set(k,v);if(RO())return;await db.from('pv_set').upsert({id:k,value:v})}

/* ---------- التحصيل ---------- */
/* موافقة وسيط في أغلب المشاريع: سعر العقار بيروح للمالك، واللي بنتابعه هو السعي (2.5% من سعر البيع، من غير ضريبة).
   العربون جزء من السعي. المتبقي = السعي − العربون − الخصم − المدفوع بعد كده.
   المشروع اللي نوعه "مالك" بيتابع السعي وكمان أقساط سعر العقار. */
const SAI_PCT=2.5;
const modeOf=pid=>setv('mode:'+pid,'broker')==='owner'?'owner':'broker';
function sai(u){
  const r=SAI.get(u.id)||{},pct=r.pct==null||r.pct===''?SAI_PCT:+r.pct;
  const auto=Math.round((u.val||0)*pct/100),amt=r.amt!=null&&r.amt!==''&&+r.amt>0?+r.amt:auto;
  const dep=+r.deposit||0,disc=+r.discount||0,paid=+r.paid||0,got=dep+paid,bal=amt-disc-got;
  const has=SAI.has(u.id),closed=!!r.closed;if(closed)return {r,has,closed,pct,auto,amt:0,dep:0,disc:0,paid:0,got:0,bal:0,late:false,days:0,noVal:false};
  const late=has&&u.st==='مباع'&&bal>0.5;
  return {r,has,closed,pct,auto,amt,dep,disc,paid,got,bal,late,days:late?days(u.sale_date||u.res_date||today(),today()):0,noVal:!u.val&&!(+r.amt>0)}}
function coll(u){
  const ps=PAY.filter(p=>p.unit_id===u.id).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
  const t=today();let paid=ps.reduce((s,p)=>s+(+p.paid||0),0),due=0,over=0,old=null;
  let left=paid;for(const p of ps){const a=+p.amount||0,cov=Math.min(a,left);left-=cov;
    if(p.due&&p.due<=t){due+=a;if(cov<a){over+=a-cov;if(!old)old=p.due}}}
  const sched=ps.reduce((s,p)=>s+(+p.amount||0),0);
  return {ps,paid,due,over,late:old?days(old,t):0,sched,rest:Math.max(0,(u.val||sched)-paid)}}
const balTxt=s=>s.closed?'0<small>مقفول</small>':s.noVal?'—':s.bal<-0.5?'زيادة '+f(-s.bal):s.bal>0.5?f(s.bal):'0';
function vPay(){
  const us=units().filter(dealt),S=us.map(u=>({u,s:sai(u)})).sort((a,b)=>a.s.closed-b.s.closed),nClosed=S.filter(x=>x.s.closed).length;
  const tot=S.reduce((a,{s})=>{a.amt+=s.amt;a.got+=s.got;a.disc+=s.disc;a.bal+=Math.max(0,s.bal);return a},{amt:0,got:0,disc:0,bal:0});
  const late=S.filter(x=>x.s.late).sort((a,b)=>b.s.days-a.s.days),noV=S.filter(x=>x.s.noVal).length,noRec=S.filter(x=>!x.s.has).length;
  let h=`<h2>متابعة تحصيل السعي</h2><p class="note">السعي ${SAI_PCT}% من سعر البيع من غير ضريبة، والعربون جزء منه. المتبقي = السعي − العربون − الخصم − المدفوع. الوحدة المباعة بتتعلّم متأخرة لما يكون اتسجل لها سعي ولسه عليها باقي. سعر العقار نفسه بيروح للمالك، إلا في المشاريع اللي نوعها «مالك».</p>
<div class="kpis"><div class="kpi"><span>إجمالي السعي</span><b>${f(tot.amt)}</b><small>${us.length-nClosed} وحدة مفتوحة${nClosed?' · '+nClosed+' مقفولة قبل البرنامج':''}</small></div><div class="kpi"><span>المحصّل (عربون + مدفوع)</span><b>${f(tot.got)}</b></div>
<div class="kpi"><span>الخصومات</span><b>${f(tot.disc)}</b><small>${noRec?noRec+' وحدة لسه ما اتسجلش لها سعي':'كل الوحدات متسجلة'}</small></div><div class="kpi"><span>المتبقي</span><b class="${late.length?'dn':''}">${f(tot.bal)}</b><small>${late.length?late.length+' وحدة مباعة لسه عليها سعي':'مفيش سعي متأخر'}</small></div></div>`;
  if(late.length)h+=`<div class="pv-alert"><b>سعي متأخر:</b> ${late.slice(0,5).map(({u,s})=>`${esc(u.label)} متبقي ${f(s.bal)} من ${s.days} يوم من البيع`).join('، ')}${late.length>5?'، وغيرهم':''}.</div>`;
  if(noV)h+=`<p class="small">${noV} وحدة من غير سعر بيع، فالسعي بتاعها مش محسوب. سجّل السعر من «أسعار ناقصة» أو اكتب مبلغ السعي من الزرار اللي قدامها.</p>`;
  if(!us.length)h+='<p class="pv-empty">مفيش وحدات محجوزة أو مباعة.</p>';
  else{h+=`<div class="panel scroll"><table class="pv-t"><thead><tr><th>الوحدة</th><th>الحالة</th><th>المشتري</th><th class="num">قيمة البيع</th><th class="num">السعي</th><th class="num">العربون</th><th class="num">الخصم</th><th class="num">المدفوع بعده</th><th class="num">المتبقي</th><th></th></tr></thead><tbody>`;
    for(const {u,s} of S)h+=`<tr data-u="${esc(u.id)}"><th class="name">${esc(u.label)}<small>${esc(u.gname)}${modeOf(u.project_id)==='owner'?' · مالك':''}</small></th><td><span class="tag">${esc(u.st)}</span></td><td>${esc(u.buyer||'—')}</td><td class="num">${u.val?f(u.val):'—'}</td><td class="num">${s.closed?'<small>'+esc(s.r.note||'اتحصّل قبل البرنامج')+'</small>':s.noVal?'—':f(s.amt)}${s.closed?'':+s.r.amt>0?'<small>مبلغ يدوي</small>':s.pct!==SAI_PCT?'<small>'+s.pct+'%</small>':''}</td><td class="num">${s.dep?f(s.dep):'—'}</td><td class="num">${s.disc?f(s.disc):'—'}</td><td class="num">${s.paid?f(s.paid):'—'}</td><td class="num ${s.late?'dn':''}">${balTxt(s)}</td><td><button type="button" class="x" data-a="sai">${s.got||s.disc?'السعي':'+ عربون'}</button></td></tr>`;
    h+='</tbody></table></div>'}
  // نوع كل مشروع
  const P=rows('pm_projects').slice().sort((a,b)=>(+a.sort||0)-(+b.sort||0)),G=new Map(rows('pm_groups').map(g=>[g.id,g]));
  const own=P.filter(p=>modeOf(p.id)==='owner');
  h+=`<details class="pv-det"${own.length?' open':''}><summary>نوع كل مشروع: وسيط أو مالك (${own.length?own.length+' مالك':'كلهم وسيط'})</summary><p class="note">الوسيط بيتابع السعي بس. المالك بيتابع السعي وأقساط سعر العقار كمان.</p><div class="pv-modes">${P.map(p=>`<label>${esc(p.name||p.id)}<small>${esc((G.get(p.group_id)||{}).name||'')}</small><select data-mode="${esc(p.id)}" aria-label="نوع ${esc(p.name||p.id)}"><option value="broker"${modeOf(p.id)==='broker'?' selected':''}>وسيط</option><option value="owner"${modeOf(p.id)==='owner'?' selected':''}>مالك</option></select></label>`).join('')}</div></details>`;
  // أقساط سعر العقار لمشاريع المالك
  const O=us.filter(u=>modeOf(u.project_id)==='owner').map(u=>({u,c:coll(u)}));
  if(O.length){const ot=O.reduce((a,{c})=>{a.due+=c.due;a.paid+=c.paid;a.over+=c.over;return a},{due:0,paid:0,over:0}),ol=O.filter(x=>x.c.over>0).sort((a,b)=>b.c.late-a.c.late);
    h+=`<h2>أقساط سعر العقار (مشاريع المالك)</h2><div class="kpis"><div class="kpi"><span>المستحق لحد النهارده</span><b>${f(ot.due)}</b></div><div class="kpi"><span>المحصّل</span><b>${f(ot.paid)}</b></div><div class="kpi"><span>المتأخر</span><b class="${ot.over?'dn':''}">${f(ot.over)}</b><small>${ol.length?ol.length+' وحدة':'مفيش تأخير'}</small></div><div class="kpi"><span>وحدات من غير جدول دفعات</span><b>${O.filter(x=>!x.c.ps.length).length}</b><small>من ${O.length}</small></div></div>`;
    if(ol.length)h+=`<div class="pv-alert"><b>تنبيه تأخير:</b> ${ol.slice(0,5).map(({u,c})=>`${esc(u.label)} متأخر ${f(c.over)} من ${c.late} يوم`).join('، ')}${ol.length>5?'، وغيرهم':''}.</div>`;
    h+=`<div class="panel scroll"><table class="pv-t"><thead><tr><th>الوحدة</th><th>الحالة</th><th>المشتري</th><th class="num">قيمة البيع</th><th class="num">المستحق</th><th class="num">المحصّل</th><th class="num">المتأخر</th><th class="num">أيام التأخير</th><th></th></tr></thead><tbody>`;
    for(const {u,c} of O)h+=`<tr data-u="${esc(u.id)}"><th class="name">${esc(u.label)}<small>${esc(u.gname)}</small></th><td><span class="tag">${esc(u.st)}</span></td><td>${esc(u.buyer||'—')}</td><td class="num">${u.val?f(u.val):'—'}</td><td class="num">${f(c.due)}</td><td class="num">${f(c.paid)}</td><td class="num ${c.over?'dn':''}">${c.over?f(c.over):'—'}</td><td class="num">${c.late||'—'}</td><td><button type="button" class="x" data-a="sched">${c.ps.length?'الدفعات ('+c.ps.length+')':'+ جدول دفعات'}</button></td></tr>`;
    h+='</tbody></table></div>'}
  return h}
function saiDlg(uid){
  const u=units().find(x=>x.id===uid);if(!u)return;const s0=sai(u),r=Object.assign({},s0.r);
  const d=modal(`<h3>سعي ${esc(u.label)}</h3><p class="small">قيمة البيع ${u.val?f(u.val)+' ريال':'مش متسجلة'}${u.buyer?' · '+esc(u.buyer):''} · السعي من غير ضريبة</p>
<div class="pv-sai">
<label>نسبة السعي %<input class="ni" data-k="pct" inputmode="decimal" value="${esc(r.pct==null||r.pct===''?SAI_PCT:r.pct)}"></label>
<label>مبلغ السعي لو مختلف<input class="ni" data-k="amt" inputmode="numeric" placeholder="${u.val?f(s0.auto):'اكتب المبلغ'}" value="${+r.amt>0?f(r.amt):''}"></label>
<label>العربون<input class="ni" data-k="deposit" inputmode="numeric" value="${r.deposit?f(r.deposit):''}" placeholder="0"></label>
<label>تاريخ العربون<input type="date" data-k="deposit_on" value="${esc(r.deposit_on||today())}"></label>
<label>الخصم<input class="ni" data-k="discount" inputmode="numeric" value="${r.discount?f(r.discount):''}" placeholder="0"></label>
<label>المدفوع بعد العربون<input class="ni" data-k="paid" inputmode="numeric" value="${r.paid?f(r.paid):''}" placeholder="0"></label>
<label>تاريخ الدفع<input type="date" data-k="paid_on" value="${esc(r.paid_on||'')}"></label>
<label class="wide ck"><input type="checkbox" data-k="closed"${r.closed?' checked':''}> السعي اتحصّل قبل البرنامج، والوحدة مقفولة</label>
<label class="wide">ملاحظة<input data-k="note" value="${esc(r.note||'')}" placeholder="مثلاً: سبب الخصم"></label>
</div>
<div class="pv-calc" role="status"></div>
<div class="tools"><button type="button" class="x" data-a="payall">العميل دفع الباقي</button><button type="button" class="pri" data-a="save">حفظ</button><button type="button" data-a="close">إغلاق</button><span class="small pv-m" role="status"></span></div>`);
  const g=k=>d.querySelector(`[data-k="${k}"]`);
  const cur=()=>{const pct=g('pct').value.trim()===''?SAI_PCT:n0(g('pct').value),auto=Math.round((u.val||0)*pct/100),amt=n0(g('amt').value)>0?n0(g('amt').value):auto;
    const dep=n0(g('deposit').value),disc=n0(g('discount').value),paid=n0(g('paid').value);return {pct,auto,amt,dep,disc,paid,bal:amt-disc-dep-paid}};
  const calc=()=>{const c=cur();g('amt').placeholder=u.val?f(c.auto):'اكتب المبلغ';
    if(g('closed').checked){d.querySelector('.pv-calc').innerHTML='مقفول: السعي اتحصّل قبل البرنامج، والمتبقي <b>0</b>.';return}
    d.querySelector('.pv-calc').innerHTML=`السعي <b>${f(c.amt)}</b> − العربون <b>${f(c.dep)}</b> − الخصم <b>${f(c.disc)}</b> − المدفوع <b>${f(c.paid)}</b> = المتبقي <b class="${c.bal>0.5?'dn':''}">${c.bal<-0.5?'زيادة '+f(-c.bal):f(Math.max(0,c.bal))}</b>`};
  calc();d.addEventListener('input',calc);d.addEventListener('change',calc);
  d.addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='payall'){const c=cur();if(c.bal>0.5){g('paid').value=f(c.paid+c.bal);if(!g('paid_on').value)g('paid_on').value=today();calc()}}
    if(a==='save'){const m=d.querySelector('.pv-m'),c=cur();m.textContent='…';
      const row={id:uid,closed:g('closed').checked,pct:c.pct===SAI_PCT?null:c.pct,amt:n0(g('amt').value)>0?n0(g('amt').value):null,deposit:c.dep,deposit_on:c.dep?(g('deposit_on').value||today()):null,discount:c.disc,paid:c.paid,paid_on:c.paid?(g('paid_on').value||today()):null,note:String(g('note').value||'').slice(0,160)||(g('closed').checked?'اتحصّل قبل البرنامج':'')};
      const {error}=await db.from('pv_sai').upsert(row);if(error){m.textContent='ما اتحفظش.';return}
      await loadMine();m.textContent='اتحفظ.';draw()}
    if(a==='close')d.close()});
}
function schedDlg(uid){
  const u=units().find(x=>x.id===uid);if(!u)return;
  const d=modal(`<h3>دفعات ${esc(u.label)}</h3><p class="small">قيمة البيع ${u.val?f(u.val)+' ريال':'مش متسجلة'}${u.buyer?' · '+esc(u.buyer):''}</p>
<div class="pv-tpl"><b>تجهيز سريع:</b> <label>عربون<input class="ni" data-k="dep" inputmode="numeric" placeholder="0"></label><label>تاريخه<input type="date" data-k="depd" value="${today()}"></label><label>الباقي يستحق<input type="date" data-k="restd"></label><button type="button" class="x" data-a="tpl">اعمل الدفعتين</button></div>
<div class="scroll"><table class="pv-t"><thead><tr><th>تاريخ الاستحقاق</th><th class="num">المبلغ</th><th class="num">المدفوع</th><th>تاريخ الدفع</th><th>ملاحظة</th><th></th></tr></thead><tbody class="pv-rows"></tbody></table></div>
<div class="tools"><button type="button" class="x" data-a="add">+ دفعة</button><span class="small pv-sum"></span></div>
<div class="tools"><button type="button" class="pri" data-a="save">حفظ</button><button type="button" data-a="close">إغلاق</button><span class="small pv-m" role="status"></span></div>`);
  let R=PAY.filter(p=>p.unit_id===uid).map(p=>Object.assign({},p));
  const body=d.querySelector('.pv-rows');
  const paint=()=>{body.innerHTML=R.map((p,i)=>`<tr data-i="${i}"><td><input type="date" data-k="due" value="${esc(p.due||'')}"></td><td><input class="pi" data-k="amount" inputmode="numeric" value="${p.amount?f(p.amount):''}"></td><td><input class="pi" data-k="paid" inputmode="numeric" value="${p.paid?f(p.paid):''}"></td><td><input type="date" data-k="paid_on" value="${esc(p.paid_on||'')}"></td><td><input data-k="note" value="${esc(p.note||'')}" placeholder="مثلاً: دفعة البنك"></td><td><button type="button" class="x" data-a="del" aria-label="حذف الدفعة">حذف</button></td></tr>`).join('')||'<tr><td colspan="6" class="pv-empty">مفيش دفعات لسه.</td></tr>';sum()};
  const sum=()=>{const a=R.reduce((s,p)=>s+n0(p.amount),0),b=R.reduce((s,p)=>s+n0(p.paid),0);d.querySelector('.pv-sum').textContent=`إجمالي الدفعات ${f(a)} · المدفوع ${f(b)}`+(u.val&&a&&a!==u.val?` · الفرق عن قيمة البيع ${f(u.val-a)}`:'')};
  paint();
  d.addEventListener('input',e=>{const tr=e.target.closest('tr[data-i]');if(!tr)return;R[+tr.dataset.i][e.target.dataset.k]=e.target.value;sum()});
  d.addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='add'){R.push({id:id6(),unit_id:uid,due:today(),amount:'',paid:'',paid_on:'',note:''});paint()}
    if(a==='del'){R.splice(+b.closest('tr').dataset.i,1);paint()}
    if(a==='tpl'){const g=k=>d.querySelector(`[data-k="${k}"]`).value,dep=n0(g('dep'));
      if(!u.val){d.querySelector('.pv-m').textContent='سجّل قيمة البيع للوحدة الأول.';return}
      R=[];if(dep)R.push({id:id6(),unit_id:uid,due:g('depd')||today(),amount:dep,paid:dep,paid_on:g('depd')||today(),note:'عربون'});
      R.push({id:id6(),unit_id:uid,due:g('restd')||'',amount:u.val-dep,paid:'',paid_on:'',note:u.pay_type==='تمويل'?'دفعة البنك عند الإفراغ':'باقي الثمن'});paint()}
    if(a==='save'){const m=d.querySelector('.pv-m');m.textContent='…';
      {const {error}=await db.from('pv_pay').delete().eq('unit_id',uid);if(error){m.textContent='ما اتحفظش.';return}}
      const clean=R.filter(p=>n0(p.amount)||n0(p.paid)).map(p=>({id:p.id||id6(),unit_id:uid,due:p.due||null,amount:n0(p.amount),paid:n0(p.paid),paid_on:p.paid_on||null,note:String(p.note||'').slice(0,120)}));
      if(clean.length){const {error}=await db.from('pv_pay').insert(clean);if(error){m.textContent='ما اتحفظش.';await loadMine();return}}await loadMine();m.textContent='اتحفظ.';draw()}
    if(a==='close')d.close()});
}

/* ---------- مراحل التمويل البنكي ---------- */
const STG=['رفع الطلب','التقييم','الموافقة','توقيع العقود','الإفراغ'];
function vFin(){
  const lim=+setv('fin_late',14)||14,all=setv('fin_all',false);
  const us=units().filter(u=>dealt(u)&&(all||u.pay_type==='تمويل'||FIN.has(u.id)));
  const R=us.map(u=>{const r=FIN.get(u.id)||{};const s=r.stage||'';const at=s&&r.dates&&r.dates[s];return {u,s,at,d:at?days(at,today()):null,stop:!!r.stop,note:r.note||''}});
  const lateN=R.filter(x=>x.s&&x.s!=='الإفراغ'&&x.d>lim).length;
  let h=`<h2>مراحل التمويل البنكي</h2><p class="note">مكان كل عميل من رفع الطلب للإفراغ. المرحلة اللي عدّت ${lim} يوم بتتعلّم متأخرة.</p>
<div class="tools"><label>أيام التأخير<input class="ni" data-set="fin_late" inputmode="numeric" value="${lim}"></label><label class="chk"><input type="checkbox" data-set="fin_all"${all?' checked':''}> اعرض كل المحجوز والمباع، مش التمويل بس</label></div>
<div class="pv-stages">${STG.map(s=>{const g=R.filter(x=>x.s===s);return `<div class="pv-stage"><b>${s}</b><span>${g.length}</span>${g.map(x=>`<small class="${x.d>lim&&s!=='الإفراغ'?'dn':''}">${esc(x.u.label)}${x.d!=null?' · '+x.d+' يوم':''}</small>`).join('')}</div>`}).join('')}</div>`;
  if(lateN)h+=`<div class="pv-alert"><b>${lateN} عميل</b> واقفين في مرحلة أكتر من ${lim} يوم.</div>`;
  if(!R.length)return h+`<p class="pv-empty">مفيش وحدات محجوزة أو مباعة بالتمويل. ${all?'':'علّم "اعرض كل المحجوز والمباع" عشان تحط مراحل لأي وحدة.'}</p>`;
  h+=`<div class="panel scroll"><table class="pv-t"><thead><tr><th>الوحدة</th><th>المشتري</th><th>البنك</th><th>المرحلة</th><th>من تاريخ</th><th class="num">أيام فيها</th><th>ملاحظة</th></tr></thead><tbody>`;
  for(const x of R)h+=`<tr data-u="${esc(x.u.id)}"><th class="name">${esc(x.u.label)}<small>${esc(x.u.st)}</small></th><td>${esc(x.u.buyer||'—')}</td><td>${esc(x.u.bank||'—')}</td>
<td><select data-f="stage" aria-label="المرحلة"><option value="">لسه ما بدأش</option>${STG.map(s=>`<option${s===x.s?' selected':''}>${s}</option>`).join('')}</select></td>
<td>${x.s?`<input type="date" data-f="at" value="${esc(x.at||'')}" aria-label="تاريخ دخول المرحلة">`:'—'}</td><td class="num ${x.d>lim&&x.s!=='الإفراغ'?'dn':''}">${x.d!=null?x.d:'—'}</td><td><input data-f="note" value="${esc(x.note)}" placeholder="مثلاً: مستني التقييم" aria-label="ملاحظة"></td></tr>`;
  return h+'</tbody></table></div>'}
async function finSet(uid,k,v){if(RO())return;const r=Object.assign({id:uid,stage:'',dates:{},note:''},FIN.get(uid)||{});r.dates=Object.assign({},r.dates);
  if(k==='stage'){r.stage=v;if(v&&!r.dates[v])r.dates[v]=today()}else if(k==='at'){if(r.stage)r.dates[r.stage]=v}else r.note=String(v).slice(0,200);
  const {error}=await db.from('pv_fin').upsert(r);if(!error)FIN.set(uid,r);draw()}

/* ---------- العمولات ---------- */
function vComm(){
  const mon=setv('comm_mon',today().slice(0,7)),def=setv('comm_def','');
  const us=units().filter(u=>u.st==='مباع'&&(u.sale_date||'').slice(0,7)===mon);
  const MK=[...new Set([...units().map(u=>u.marketer).filter(Boolean),...COMM.keys()])].sort();
  const by=new Map();for(const u of us){const k=u.marketer||'';if(!by.has(k))by.set(k,[]);by.get(k).push(u)}
  const pct=k=>{const r=COMM.get(k);return r&&r.pct!==''&&r.pct!=null?+r.pct:(def!==''?+def:null)};
  let tot=0,miss=0;const lines=[...by].filter(([k])=>k).map(([k,a])=>{const v=a.reduce((s,u)=>s+u.val,0),p=pct(k),c=p==null?null:v*p/100;if(c!=null)tot+=c;else miss++;return {k,a,v,p,c}}).sort((x,y)=>y.v-x.v);
  const noMk=by.get('')||[];
  let h=`<h2>عمولات المسوقين</h2><p class="note">العمولة = قيمة البيع × نسبة المسوّق، للوحدات اللي اتباعت في الشهر المختار حسب تاريخ البيع.</p>
<div class="tools"><label>الشهر<input type="month" data-set="comm_mon" value="${esc(mon)}"></label><label>النسبة الافتراضية %<input class="ni" data-set="comm_def" inputmode="decimal" value="${esc(def)}" placeholder="—"></label><button type="button" class="x" data-a="ccsv">نسخ التقرير لـ Excel</button><span class="small pv-cm" role="status"></span></div>
<div class="kpis"><div class="kpi"><span>مبيعات الشهر</span><b>${us.length}</b><small>وحدة</small></div><div class="kpi"><span>قيمتها</span><b>${f(us.reduce((s,u)=>s+u.val,0))}</b></div><div class="kpi"><span>العمولات</span><b>${f(tot)}</b>${miss?`<small>${miss} مسوّق من غير نسبة</small>`:''}</div><div class="kpi"><span>مبيعات من غير مسوّق</span><b>${noMk.length}</b></div></div>`;
  h+=lines.length?`<div class="panel scroll"><table class="pv-t"><thead><tr><th>المسوّق</th><th class="num">الوحدات</th><th class="num">قيمة البيع</th><th class="num">النسبة</th><th class="num">العمولة</th></tr></thead><tbody>${lines.map(l=>`<tr><th class="name">${esc(l.k)}<small>${l.a.map(u=>esc(u.label)).join('، ')}</small></th><td class="num">${l.a.length}</td><td class="num">${f(l.v)}</td><td class="num">${l.p==null?'<span class="dn">حدّد النسبة</span>':l.p+'%'}</td><td class="num">${l.c==null?'—':f(l.c)}</td></tr>`).join('')}</tbody><tfoot><tr><th>الإجمالي</th><td></td><td class="num">${f(lines.reduce((s,l)=>s+l.v,0))}</td><td></td><td class="num">${f(tot)}</td></tr></tfoot></table></div>`
    :`<p class="pv-empty">مفيش مبيعات بمسوّق متسجل في ${esc(dstr(mon+'-01').replace(/^1 /,''))}. ${noMk.length?noMk.length+' وحدة اتباعت من غير اسم مسوّق.':''}</p>`;
  h+=`<details class="pv-det"><summary>نسب المسوقين</summary><p class="note">النسبة الفاضية بتاخد الافتراضية.</p><div class="pv-rates">${MK.length?MK.map(k=>`<label>${esc(k)}<input class="ni" data-rate="${esc(k)}" inputmode="decimal" value="${COMM.get(k)&&COMM.get(k).pct!=null?esc(COMM.get(k).pct):''}" placeholder="${esc(def||'—')}"></label>`).join(''):'<span class="small">مفيش مسوقين على الوحدات لسه.</span>'}</div></details>`;
  return h}

/* ---------- الأسعار الناقصة ---------- */
function vPrice(){
  const us=units(),av=us.filter(u=>u.st==='متاح'&&!u.price&&!u.min_price&&!u.max_price),sd=us.filter(u=>dealt(u)&&!u.price);
  const grp=a=>{const m=new Map();for(const u of a){if(!m.has(u.pname))m.set(u.pname,[]);m.get(u.pname).push(u)}return [...m]};
  let h=`<h2>وحدات من غير سعر</h2><p class="note">${av.length} وحدة متاحة من غير سعر أدنى ولا أعلى، و${sd.length} وحدة محجوزة أو مباعة من غير سعر بيع. اكتب السعر وهيتحفظ في المعاينة.</p>`;
  const sec=(t,a,kind)=>{if(!a.length)return '';let s=`<h3 class="pv-h3">${t}</h3>`;for(const [p,list] of grp(a))s+=`<details class="pv-det" open><summary>${esc(p)} <span class="small">${list.length} وحدة</span></summary><div class="panel scroll"><table class="pv-t"><thead><tr><th>الوحدة</th><th>المساحة</th>${kind==='av'?'<th class="num">أدنى سعر</th><th class="num">أعلى سعر</th>':'<th class="num">سعر البيع</th>'}<th></th></tr></thead><tbody>${list.map(u=>`<tr data-u="${esc(u.id)}"><th class="name">${esc((u.kind||'')+' '+(u.no||''))}<small>${esc(u.notes||'')}</small></th><td>${u.area?f(u.area)+' م²':'—'}</td>${kind==='av'?`<td class="num"><input class="pi" data-p="min_price" inputmode="numeric" aria-label="أدنى سعر"></td><td class="num"><input class="pi" data-p="max_price" inputmode="numeric" aria-label="أعلى سعر"></td>`:`<td class="num"><input class="pi" data-p="price" inputmode="numeric" aria-label="سعر البيع"></td>`}<td><button type="button" class="x" data-a="psave">حفظ</button></td></tr>`).join('')}</tbody></table></div></details>`;return s};
  h+=sec('متاحة من غير سعر',av,'av')+sec('محجوزة أو مباعة من غير سعر بيع',sd,'sd');
  if(!av.length&&!sd.length)h+='<p class="pv-empty">كل الوحدات متسعّرة.</p>';
  return h}

/* ---------- الإلغاءات ---------- */
function cancels(){
  const P=new Map(rows('pm_projects').map(p=>[p.id,p.name])),PU=new Map(rows('pm_units').map(u=>[u.id,u]));
  const tw=X()&&X().twin?X().twin():null;
  return rows('audit_log').filter(r=>r.action==='UPDATE'&&(r.tbl==='pm_units'||r.tbl==='units')&&r.old_row&&r.new_row&&['محجوز','مباع'].includes(ST(r.old_row.status))&&ST(r.new_row.status)==='متاح')
    .map(r=>{let pu=r.tbl==='pm_units'?r.new_row:PU.get(tw&&tw.o2p?tw.o2p[r.row_id]:'')||null;
      return {at:r.at,from:ST(r.old_row.status),why:(r.new_row.cancel_reason||'').trim()||'من غير سبب',mk:r.old_row.marketer||'من غير مسوّق',proj:pu?P.get(pu.project_id)||'':'يذبل',label:pu?(pu.kind||'')+' '+(pu.no||''):r.row_id,by:r.user_name||''}})
    .sort((a,b)=>String(b.at).localeCompare(String(a.at)))}
function vCancel(){
  const C=cancels();
  let h=`<h2>تحليل الإلغاءات</h2><p class="note">كل وحدة رجعت من محجوز أو مباع لمتاح، متجمّعة حسب السبب والمشروع والمسوّق.</p>`;
  if(!C.length)return h+`<p class="pv-empty">مفيش إلغاءات متسجلة. النسخة اللي اتاخدت من البرنامج مفيهاش إلغاءات حقيقية (اللي في سجل البرنامج كانت تجارب)، وأي وحدة ترجّعها لمتاح هنا في المعاينة هتظهر في التحليل.</p>`;
  const cnt=k=>{const m=new Map();for(const c of C)m.set(c[k],(m.get(c[k])||0)+1);return [...m].sort((a,b)=>b[1]-a[1])};
  const bars=(t,a)=>`<div class="pv-box"><h3 class="pv-h3">${t}</h3>${a.map(([k,v])=>`<div class="pv-bar"><span>${esc(k)}</span><i style="width:${Math.max(6,v/C.length*100)}%"></i><b>${v}</b></div>`).join('')}</div>`;
  h+=`<div class="kpis"><div class="kpi"><span>الإلغاءات</span><b>${C.length}</b></div><div class="kpi"><span>من محجوز</span><b>${C.filter(c=>c.from==='محجوز').length}</b></div><div class="kpi"><span>من مباع</span><b>${C.filter(c=>c.from==='مباع').length}</b></div><div class="kpi"><span>أكتر سبب</span><b class="pv-s">${esc(cnt('why')[0][0])}</b></div></div>
<div class="pv-grid">${bars('حسب السبب',cnt('why'))}${bars('حسب المشروع',cnt('proj'))}${bars('حسب المسوّق',cnt('mk'))}</div>
<div class="panel scroll"><table class="pv-t"><thead><tr><th>التاريخ</th><th>الوحدة</th><th>كانت</th><th>السبب</th><th>المسوّق</th></tr></thead><tbody>${C.map(c=>`<tr><td>${esc(dstr(String(c.at).slice(0,10)))}</td><th class="name">${esc(c.proj+' · '+c.label)}</th><td>${esc(c.from)}</td><td>${esc(c.why)}</td><td>${esc(c.mk)}</td></tr>`).join('')}</tbody></table></div>`;
  return h}

/* ---------- تقرير الإدارة الأسبوعي ---------- */
function week(end){const e=pd(end)||new Date(),s=new Date(e);s.setDate(e.getDate()-6);return [iso(s),iso(e)]}
function report(end){
  const [a,b]=week(end),inR=d=>d&&d>=a&&d<=b,us=units();
  const res=us.filter(u=>inR(u.res_date)&&u.st!=='متاح'),sold=us.filter(u=>u.st==='مباع'&&inR(u.sale_date)),can=cancels().filter(c=>inR(String(c.at).slice(0,10)));
  const D=us.filter(dealt),OW=D.filter(u=>modeOf(u.project_id)==='owner'),owIds=new Set(OW.map(u=>u.id));
  let got=0;for(const u of D){const r=SAI.get(u.id)||{};if(inR(r.deposit_on))got+=+r.deposit||0;if(inR(r.paid_on))got+=+r.paid||0}
  got+=PAY.filter(p=>owIds.has(p.unit_id)&&inR(p.paid_on)).reduce((s,p)=>s+(+p.paid||0),0);
  const over=D.reduce((s,u)=>{const x=sai(u);return s+(x.late?x.bal:0)},0)+OW.map(u=>coll(u)).reduce((s,c)=>s+c.over,0);
  const stock={a:us.filter(u=>u.st==='متاح').length,r:us.filter(u=>u.st==='محجوز').length,s:us.filter(u=>u.st==='مباع').length};
  const G=new Map();for(const u of us){if(!G.has(u.gname))G.set(u.gname,{a:0,r:0,s:0});G.get(u.gname)[u.st==='متاح'?'a':u.st==='محجوز'?'r':'s']++}
  const li=(t,a)=>a.length?`<ul>${a.slice(0,12).map(u=>`<li>${esc(u.label)}${u.val?' · '+f(u.val)+' ريال':''}${u.buyer?' · '+esc(u.buyer):''}</li>`).join('')}</ul>`:`<p class="rp-none">${t}</p>`;
  return `<div class="rp"><header class="rp-h"><img src="logo.png" alt="موافقة العقارية"><div><h1>تقرير المبيعات الأسبوعي</h1><p>من ${dstr(a)} إلى ${dstr(b)}</p></div></header>
<div class="rp-k"><div><span>حجوزات جديدة</span><b>${res.length}</b></div><div><span>مبيعات</span><b>${sold.length}</b><small>${f(sold.reduce((s,u)=>s+u.val,0))} ريال</small></div><div><span>إلغاءات</span><b>${can.length}</b></div><div><span>المحصّل من السعي${OW.length?' والأقساط':''}</span><b>${f(got)}</b><small>ريال</small></div><div><span>السعي المتأخر${OW.length?' والأقساط':''}</span><b>${f(over)}</b><small>ريال</small></div></div>
<section><h2>المخزون حاليًا</h2><table><thead><tr><th>المجموعة</th><th>متاح</th><th>محجوز</th><th>مباع</th></tr></thead><tbody>${[...G].map(([g,v])=>`<tr><th>${esc(g)}</th><td>${v.a}</td><td>${v.r}</td><td>${v.s}</td></tr>`).join('')}</tbody><tfoot><tr><th>الإجمالي</th><td>${stock.a}</td><td>${stock.r}</td><td>${stock.s}</td></tr></tfoot></table></section>
<section class="rp-2"><div><h2>الحجوزات الجديدة</h2>${li('مفيش حجوزات جديدة الأسبوع ده.',res)}</div><div><h2>المبيعات</h2>${li('مفيش مبيعات الأسبوع ده.',sold)}</div></section>
<section><h2>الإلغاءات</h2>${can.length?`<ul>${can.map(c=>`<li>${esc(c.proj+' · '+c.label)}: ${esc(c.why)}</li>`).join('')}</ul>`:'<p class="rp-none">مفيش إلغاءات الأسبوع ده.</p>'}</section>
<footer class="rp-f">اتعمل من معاينة برنامج متابعة المبيعات يوم ${dstr(today())}. الأرقام من نسخة البيانات اللي في المعاينة.</footer></div>`}
function vRep(){const e=setv('rep_end',today());
  return `<h2>تقرير الإدارة الأسبوعي</h2><p class="note">ملخص صفحة واحدة لآخر 7 أيام: الحجوزات والمبيعات والإلغاءات وتحصيل السعي والمخزون. تقدر تنزله PDF.</p>
<div class="tools"><label>آخر يوم في الأسبوع<input type="date" data-set="rep_end" value="${esc(e)}"></label><button type="button" class="pri" data-a="rpdf">تنزيل PDF</button><span class="small pv-rm" role="status"></span></div>
<div class="pv-paper">${report(e)}</div>`}
const LIB={shot:['https://cdn.jsdelivr.net/npm/modern-screenshot@4.7.0/dist/index.js','sha384-5Ua3TI0kiMYH8QdNy+vc5IWS3MTa2DzQEm/uKFDQ+/biJctek9hiSP6moIm2PVog'],
  pdf:['https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js','sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3']};
const got={};
function lib(k){if(k==='shot'&&window.modernScreenshot)return Promise.resolve();if(k==='pdf'&&window.jspdf)return Promise.resolve();
  return got[k]||(got[k]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB[k][0];s.integrity=LIB[k][1];s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{delete got[k];s.remove();no(new Error('lib'))};document.head.appendChild(s)}))}
let DL=null;const dl=async()=>{if(DL)return DL;try{DL=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){DL=null}return DL};
async function saveFile(name,blob,m){const d=await dl();if(!d){m.textContent='التنزيل مش متاح في العرض ده.';return false}
  try{await d.save({filename:name,data:blob});m.textContent='اتنزل الملف.';return true}catch(e){m.textContent='التنزيل اتلغى.';return false}}
async function repPdf(btn){const m=root.querySelector('.pv-rm');btn.disabled=true;m.textContent='بيتجهز الملف…';
  try{await Promise.all([lib('shot'),lib('pdf')]);try{await document.fonts.ready}catch(e){}
    const host=document.createElement('div');host.className='pv-print';host.dir='rtl';host.innerHTML=report(setv('rep_end',today()));document.body.appendChild(host);
    try{const im=host.querySelector('img');try{await im.decode()}catch(e){}
      const W=794,el=host.firstChild,H=Math.ceil(el.scrollHeight);
      const cv=await window.modernScreenshot.domToCanvas(el,{scale:2,width:W,height:H,backgroundColor:'#ffffff'});
      const {jsPDF}=window.jspdf,P=new jsPDF({unit:'mm',format:'a4',compress:true}),pw=210,ph=297,hmm=H*pw/W;
      if(hmm<=ph)P.addImage(cv,'PNG',0,0,pw,hmm,undefined,'FAST');
      else{const per=Math.floor(cv.height*ph/hmm);for(let y=0,i=0;y<cv.height;y+=per,i++){if(i)P.addPage();const c=document.createElement('canvas');c.width=cv.width;c.height=Math.min(per,cv.height-y);c.getContext('2d').drawImage(cv,0,y,cv.width,c.height,0,0,cv.width,c.height);P.addImage(c,'PNG',0,0,pw,c.height*pw/cv.width,undefined,'FAST')}}
      P.setProperties({title:'تقرير المبيعات الأسبوعي'});
      await saveFile('تقرير-المبيعات-الأسبوعي-'+setv('rep_end',today())+'.pdf',P.output('blob'),m)}finally{host.remove()}}
  catch(e){console.error(e);m.textContent='ما قدرتش أجهز الملف.'}finally{btn.disabled=false}}

/* ---------- إقرار السعي ---------- */
const BR=[['mahdia','المهدية (الرئيسي)'],['suwaidi','السويدي'],['ghosun','الغصون']];
function vForm(){const us=units().filter(dealt);
  return `<h2>إقرار العلم بالسعي</h2><p class="note">اختار الوحدة والفرع، والإقرار بيطلع متعبي باسم العميل وقيمة العقار والسعي 2.5% ورقم الصك والمخطط. رقم الهوية بيفضل فاضي يتكتب باليد.</p>
${us.length?`<div class="panel scroll"><table class="pv-t"><thead><tr><th>الوحدة</th><th>المشتري</th><th class="num">قيمة العقار</th><th class="num">السعي 2.5%</th><th></th></tr></thead><tbody>${us.map(u=>`<tr data-u="${esc(u.id)}"><th class="name">${esc(u.label)}<small>${esc(u.st)}</small></th><td>${esc(u.buyer||'—')}</td><td class="num">${u.val?f(u.val):'—'}</td><td class="num">${u.val?f(u.val*0.025):'—'}</td><td><button type="button" class="x" data-a="form">إقرار السعي</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="pv-empty">مفيش وحدات محجوزة أو مباعة.</p>'}`}
const imgs={};
function img(k){return imgs[k]||(imgs[k]=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='form-'+k+'.jpg'}))}
async function drawForm(cv,v){const im=await img(v.br);cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d');x.drawImage(im,0,0);
  try{await document.fonts.load('700 34px "IBM Plex Sans Arabic"')}catch(e){}
  x.fillStyle='#1d1b18';x.direction='rtl';x.textAlign='right';x.textBaseline='alphabetic';
  const put=(t,r,y,w,s)=>{if(!t)return;let z=s||34;x.font='700 '+z+'px "IBM Plex Sans Arabic",Tahoma,sans-serif';while(x.measureText(t).width>w&&z>18){z-=2;x.font='700 '+z+'px "IBM Plex Sans Arabic",Tahoma,sans-serif'}x.fillText(t,r,y)};
  put(v.name,1110,560,470);put(v.val?f(v.val):'',1110,910,400);put(v.val?f(v.val*0.025):'',580,910,400);put(v.deed,1110,1022,470);put(v.plot,580,1022,470);put(v.name,1110,1462,720)}
function formDlg(uid){const u=units().find(x=>x.id===uid);if(!u)return;
  const v={br:setv('form_br','mahdia'),name:u.buyer||'',val:u.val||n0(u.max_price),deed:u.deed||'',plot:u.plot||''};
  const d=modal(`<h3>إقرار السعي · ${esc(u.label)}</h3>
<div class="pv-fg"><label>الفرع<select data-v="br">${BR.map(([k,t])=>`<option value="${k}"${k===v.br?' selected':''}>${t}</option>`).join('')}</select></label>
<label>اسم العميل<input data-v="name" value="${esc(v.name)}"></label><label>قيمة العقار<input data-v="val" inputmode="numeric" value="${v.val?f(v.val):''}"></label>
<label>رقم الصك<input data-v="deed" value="${esc(v.deed)}"></label><label>رقم المخطط<input data-v="plot" value="${esc(v.plot)}"></label></div>
<p class="small pv-fs"></p><canvas class="pv-cv" aria-label="شكل الإقرار"></canvas>
<div class="tools"><button type="button" class="pri" data-a="fpdf">تنزيل PDF</button><button type="button" data-a="close">إغلاق</button><span class="small pv-m" role="status"></span></div>`);
  const cv=d.querySelector('canvas'),fs=d.querySelector('.pv-fs');
  const re=()=>{fs.textContent=v.val?`السعي ${f(v.val*0.025)} ريال (2.5% من ${f(v.val)}). رقم الهوية فاضي يتكتب باليد.`:'اكتب قيمة العقار عشان السعي يتحسب.';drawForm(cv,v).catch(()=>{fs.textContent='ما قدرتش أفتح شكل الإقرار.'})};
  re();
  d.addEventListener('input',e=>{const k=e.target.dataset.v;if(!k)return;v[k]=k==='val'?n0(e.target.value):e.target.value;if(k==='br')saveSet('form_br',v.br);re()});
  d.addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;
    if(b.dataset.a==='close')d.close();
    if(b.dataset.a==='fpdf'){const m=d.querySelector('.pv-m');m.textContent='بيتجهز الملف…';b.disabled=true;
      try{await lib('pdf');await drawForm(cv,v);const {jsPDF}=window.jspdf,P=new jsPDF({unit:'mm',format:'a4',compress:true});P.addImage(cv.toDataURL('image/jpeg',0.92),'JPEG',0,0,210,297);
        P.setProperties({title:'إقرار العلم بالسعي'});await saveFile('إقرار-السعي-'+(v.name||u.label).replace(/[\\/:*?"<>|\s]+/g,'-')+'.pdf',P.output('blob'),m)}
      catch(x){m.textContent='ما قدرتش أجهز الملف.'}finally{b.disabled=false}}});
}

/* ---------- الشكل ---------- */
function modal(inner){const d=document.createElement('dialog');d.className='pv-dlg'+(RO()?' pv-ro':'');d.innerHTML='<div class="pv-in">'+inner+'</div>';document.body.appendChild(d);
  d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d)d.close()});try{d.showModal()}catch(e){d.setAttribute('open','')}return d}
const VIEWS=[['pay','التحصيل',vPay],['fin','مراحل التمويل البنكي',vFin],['form','إقرار السعي',vForm],['comm','العمولات',vComm],['price','أسعار ناقصة',vPrice],['cancel','الإلغاءات',vCancel],['rep','تقرير الإدارة',vRep]];
const visible=()=>root&&!root.closest('[hidden]');
const HOW={pay:'اضغط «+ عربون» قدام الوحدة المحجوزة واكتب العربون، والمتبقي من السعي بيتحسب لوحده. لو فيه خصم اكتبه، ولما العميل يدفع الباقي اضغط «العميل دفع الباقي» واحفظ.',
 fin:'لكل عميل تمويل بنكي، اختار مرحلته من القائمة اللي قدامه (رفع الطلب، التقييم، الموافقة، توقيع العقود، الإفراغ) وبتتحفظ على طول.',
 form:'اضغط «إقرار السعي» قدام الوحدة، اختار الفرع، راجع البيانات اللي اتعبت لوحدها، واضغط «تنزيل PDF».',
 comm:'اختار الشهر، وحط نسبة كل مسوّق مرة واحدة من «نسب المسوقين»، والعمولة بتتحسب لوحدها للوحدات اللي اتباعت في الشهر ده.',
 price:'اكتب السعر قدام الوحدة واضغط «حفظ» اللي جنبه.',
 cancel:'للقراية بس: كل وحدة رجعت من محجوز أو مباع لمتاح بتظهر هنا لوحدها، متجمّعة حسب السبب.',
 rep:'ملخص آخر 7 أيام بيتجهز لوحده، اضغط «تنزيل PDF» عشان تبعته للإدارة.'};
function draw(){if(!root)return;const v=VIEWS.find(x=>x[0]===view)||VIEWS[0];
  const ae=document.activeElement,keep=ae&&root.contains(ae)&&ae.matches('input,select,textarea');if(keep)return;
  root.querySelector('.pv-nav').innerHTML=VIEWS.map(([k,t])=>`<a href="#tools-${k}" class="${k===v[0]?'on':''}">${t}</a>`).join('');
  try{root.querySelector('.pv-body').innerHTML=(RO()?'<p class="note pv-ronote">للعرض بس: التعديل في أدوات المبيعات للمدير والمحرر.</p>':'')+(HOW[v[0]]?'<p class="howto">'+HOW[v[0]]+'</p>':'')+v[2]()}catch(e){console.error(e);root.querySelector('.pv-body').innerHTML='<p class="pv-empty">حصل خطأ في عرض الصفحة دي.</p>'}
  if(RO())root.querySelectorAll('.pv-body select[data-f],.pv-body input[data-f],.pv-body input[data-rate],.pv-body select[data-mode],.pv-body input[data-p],.pv-body input[data-set="comm_def"],.pv-body button[data-a="psave"]').forEach(x=>x.disabled=true)}
function wire(){
  root.addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const tr=b.closest('tr[data-u]'),uid=tr&&tr.dataset.u;
    if(b.dataset.a==='sched')schedDlg(uid);
    if(b.dataset.a==='sai')saiDlg(uid);
    if(b.dataset.a==='form')formDlg(uid);
    if(b.dataset.a==='rpdf')repPdf(b);
    if(b.dataset.a==='psave'){const p={};tr.querySelectorAll('input[data-p]').forEach(i=>{const x=n0(i.value);if(x)p[i.dataset.p]=x});if(!Object.keys(p).length)return;
      if(p.min_price&&!p.max_price)p.max_price=p.min_price;if(p.max_price&&!p.min_price)p.min_price=p.max_price;b.textContent='…';{const {data,error}=await window.__mcCtx.sb.from('pm_units').update(p).eq('id',uid).select('id');b.textContent=!error&&data&&data.length?'اتحفظ':'ما اتحفظش'}}
    if(b.dataset.a==='ccsv'){const m=root.querySelector('.pv-cm');const t=[...root.querySelectorAll('.pv-t tr')].map(r=>[...r.cells].map(c=>c.innerText.replace(/\s+/g,' ').trim()).join('\t')).join('\n');
      try{await navigator.clipboard.writeText(t);m.textContent='اتنسخ، الصقه في Excel.'}catch(x){m.textContent='النسخ مش متاح هنا.'}}});
  root.addEventListener('change',async e=>{const t=e.target;
    if(t.dataset.mode){if(RO()){t.blur();draw();return}await saveSet('mode:'+t.dataset.mode,t.value==='owner'?'owner':'broker');t.blur();draw();return}
    if(t.dataset.set){const k=t.dataset.set;if(RO()&&!LOCAL_SET.has(k)){t.blur();draw();return}await saveSet(k,t.type==='checkbox'?t.checked:t.value);t.blur();draw();return}
    if(t.dataset.rate!=null){if(RO()){t.blur();draw();return}const k=t.dataset.rate,v=t.value.trim();COMM.set(k,{id:k,pct:v===''?null:n0(v)});await db.from('pv_comm').upsert({id:k,pct:v===''?null:n0(v)});t.blur();draw();return}
    const tr=t.closest('tr[data-u]');if(tr&&t.dataset.f){await finSet(tr.dataset.u,t.dataset.f,t.value);t.blur();draw()}});
  root.addEventListener('focusout',()=>setTimeout(()=>{if(!root.contains(document.activeElement)||!document.activeElement.matches('input,select,textarea'))draw()},60));
}
async function mount(el){if(mounted||!CAN())return;mounted=true;root=el;
  el.innerHTML='<section class="band pv"><div class="wrap"><nav class="pv-nav" aria-label="أدوات المبيعات"></nav><div class="pv-body"><p class="pv-empty">جارٍ التحميل…</p></div></div></section>';
  wire();await watchAll();await loadMine();await closeLegacy();draw()}
window.PV={show(el,h){if(!CAN()){el.innerHTML='';return}const k=(h||'').replace(/^#tools-?/,'');if(VIEWS.some(v=>v[0]===k))view=k;if(!mounted)mount(el);else draw()},form:formDlg};

/* زرار إقرار السعي جوه شباك بيانات الصفقة في متابعة المشاريع */
new MutationObserver(()=>{if(!CAN())return;for(const g of document.querySelectorAll('.dgrid.deal:not([data-pvf])')){g.dataset.pvf='1';
  const box=g.closest('[data-id],[data-u],dialog,.pm-dlg,.modal');const id=box&&(box.dataset.id||box.dataset.u);
  const b=document.createElement('button');b.type='button';b.className='x pv-fbtn';b.textContent='إقرار السعي';
  b.onclick=()=>{const u=units().find(x=>x.id===id)||units().find(x=>X()&&X().twin&&X().twin()&&X().twin().o2p[id]===x.id);if(u)formDlg(u.id);else{window.location.hash='#tools-form'}};
  g.after(b)}}).observe(document.documentElement,{childList:true,subtree:true});

window.__pvToast=t=>{const s=document.createElement('div');s.className='pv-toast';s.textContent=t;document.body.appendChild(s);setTimeout(()=>s.remove(),3500)};
/* لو التبويب اتفتح قبل ما الملف ده يحمّل */
(function late(n){const el=document.getElementById('v_tools');if(el&&!el.hidden&&location.hash.startsWith('#tools')){window.PV.show(el,location.hash);return}if(n<40)setTimeout(()=>late(n+1),250)})(0);
})();
