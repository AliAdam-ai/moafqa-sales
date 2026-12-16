/* ملخص الإدارة: صفحة واحدة بأهم الأرقام وقائمة دخل مشاريع يذبل. بيقرأ البيانات بس، ومش بيغيّر أي حاجة. */
(function(){
'use strict';
const CSS=".tabw .msumb{color:var(--ink);background:none;border:0;border-bottom:3px solid transparent;border-radius:0;padding:9px 16px;font:inherit;font-weight:700;min-height:44px;width:auto;margin:0;display:inline-flex;align-items:center;cursor:pointer}\n.tabw .msumb:hover{color:var(--gold)}\n.tabw .msumb:focus-visible{outline:2px solid var(--gold);outline-offset:-2px}\ndialog.msum{--ms-card:var(--card);--ms-bg:var(--bg);--ms-ink:var(--ink);--ms-mute:var(--mute);--ms-line:var(--line);--ms-gold:var(--gold);--ms-up:var(--up);--ms-dn:var(--dn);--ms-hov:var(--hov);\n width:100%;max-width:100%;height:100%;max-height:100%;margin:0;padding:0;border:0;background:var(--ms-bg);color:var(--ms-ink);font:16px/1.55 \"IBM Plex Sans Arabic\",Tahoma,\"Segoe UI\",sans-serif}\ndialog.msum::backdrop{background:rgba(0,0,0,.4)}\n.ms-bar{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;background:var(--ms-card);border-bottom:1px solid var(--ms-line);padding:8px max(4vw,16px)}\n.ms-bar strong{font-size:17px}\n.ms-bar div{display:flex;gap:8px}\n.ms-bar button{min-height:40px;padding:0 16px;font:inherit;font-size:15px;border:1px solid var(--ms-ink);background:transparent;color:var(--ms-ink);cursor:pointer;width:auto;margin:0;border-radius:0}\n.ms-bar button.pri{background:var(--ms-gold);border-color:var(--ms-gold);color:var(--ms-card);font-weight:700}\n.ms-bar button:focus-visible{outline:2px solid var(--ms-gold);outline-offset:2px}\n.ms-file{--ms-card:#fff;--ms-bg:#f6f4ef;--ms-ink:#1d1b18;--ms-mute:#66615a;--ms-line:#e6e1d8;--ms-gold:#b0843e;--ms-up:#0d7680;--ms-dn:#990f3d;--ms-hov:#faf7f1;\n margin:0;background:var(--ms-bg);color:var(--ms-ink);font:15px/1.55 \"IBM Plex Sans Arabic\",Tahoma,\"Segoe UI\",sans-serif}\n.ms-doc{max-width:980px;margin:0 auto;padding:24px max(4vw,16px) 48px}\n.ms-doc *{box-sizing:border-box}\n.ms-head{border-bottom:4px solid var(--ms-gold);padding-bottom:14px;margin-bottom:20px}\n.ms-head h1{font-size:clamp(26px,3.6vw,36px);line-height:1.15;margin:0 0 4px}\n.ms-head p{margin:0;color:var(--ms-mute)}\n.ms-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:1px;background:var(--ms-line);border:1px solid var(--ms-line)}\n.ms-kpi{background:var(--ms-card);padding:14px 16px}\n.ms-kpi span{display:block;font-size:13px;color:var(--ms-mute)}\n.ms-kpi b{display:block;font-size:clamp(20px,2.2vw,26px);line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}\n.ms-kpi small{font-size:13px;color:var(--ms-mute)}\n.ms-kpi b.neg{color:var(--ms-dn)}\n.ms-alert{margin:12px 0 0;font-size:14px;color:var(--ms-ink);border-inline-start:4px solid var(--ms-dn);background:var(--ms-card);padding:8px 12px}\n.ms-sec{margin-top:30px;break-inside:avoid}\n.ms-sec h2{font-size:21px;margin:0 0 2px}\n.ms-sec .ms-note{font-size:14px;color:var(--ms-mute);margin:0 0 10px}\n.ms-panel{background:var(--ms-card);border:1px solid var(--ms-line);overflow-x:auto}\n.ms-doc table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}\n.ms-doc th,.ms-doc td{padding:8px 12px;border-bottom:1px solid var(--ms-line);text-align:start;white-space:nowrap}\n.ms-doc th{font-size:13px;color:var(--ms-mute);font-weight:500}\n.ms-doc td.n,.ms-doc th.n{text-align:end}\n.ms-is tr.sub td{font-weight:700;border-top:1px solid var(--ms-ink)}\n.ms-is tr.tot td{font-weight:700;font-size:17px;border-top:2px solid var(--ms-gold);border-bottom:3px double var(--ms-ink);background:var(--ms-hov)}\n.ms-is tr.pct td{color:var(--ms-mute)}\n.ms-is th.ex,.ms-is td.ex{border-inline-start:2px solid var(--ms-line)}\n.ms-is td.df{font-weight:700}\n.ms-is td.lb{white-space:normal;min-width:180px}\n.neg{color:var(--ms-dn)}\n.ms-bars{display:grid;grid-template-columns:minmax(120px,max-content) 1fr minmax(150px,max-content);gap:6px 12px;align-items:center;padding:14px 16px}\n.ms-bars .nm b{display:block;font-weight:700}\n.ms-bars .nm small{display:block;font-size:12px;color:var(--ms-mute);max-width:260px;white-space:normal;line-height:1.35}\n.ms-trk{position:relative;height:18px}\n.ms-trk .z{position:absolute;top:-4px;bottom:-4px;width:1px;background:var(--ms-mute)}\n.ms-trk .b{position:absolute;top:2px;height:14px;background:var(--ms-up);border-radius:0 4px 4px 0}\n.ms-trk .b.neg{background:var(--ms-dn);border-radius:4px 0 0 4px}\n.ms-bars .v{text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}\n.ms-bars .v small{color:var(--ms-mute)}\n.ms-stk{display:flex;gap:2px;height:12px;min-width:120px}\n.ms-stk i{display:block;height:100%}\n.ms-stk i.s{background:var(--ms-gold)}\n.ms-stk i.r{background:repeating-linear-gradient(135deg,var(--ms-gold) 0 3px,transparent 3px 6px);outline:1px solid var(--ms-gold);outline-offset:-1px}\n.ms-stk i.a{background:transparent;outline:1px solid var(--ms-mute);outline-offset:-1px}\n.ms-leg{display:flex;flex-wrap:wrap;gap:12px;font-size:13px;color:var(--ms-mute);padding:10px 16px 0}\n.ms-leg i{display:inline-block;width:12px;height:12px;margin-inline-end:5px;vertical-align:-1px}\n.ms-foot{margin-top:28px;font-size:13px;color:var(--ms-mute);border-top:1px solid var(--ms-line);padding-top:10px}\n.ms-foot p{margin:0 0 4px}\n.ms-pdf{--ms-card:var(--card);--ms-bg:var(--bg);--ms-ink:var(--ink);--ms-mute:var(--mute);--ms-line:var(--line);--ms-gold:var(--gold);--ms-up:var(--up);--ms-dn:var(--dn);--ms-hov:var(--hov);position:absolute;left:-30000px;top:0;width:760px;background:var(--ms-bg);color:var(--ms-ink);font:15px/1.55 \"IBM Plex Sans Arabic\",Tahoma,\"Segoe UI\",sans-serif}\n.ms-pdf .ms-doc{max-width:none;margin:0;padding:0 0 4px;width:760px;background:var(--ms-bg)}\n.ms-pdf .ms-kpis{grid-template-columns:repeat(4,1fr)}\n.ms-pdf .ms-head{display:flex;align-items:center;justify-content:space-between;gap:24px}\n.ms-pdf .ms-logo{display:block;height:92px;width:auto;flex:none}\n.ms-pdf .ms-panel{overflow:visible}\n.ms-pdf .ms-sec{margin-top:0;padding-top:28px}\n.ms-pdf .ms-bars{grid-template-columns:280px 1fr minmax(160px,max-content);gap:6px 14px;padding:16px 18px}\n.ms-pdf .ms-bars .nm b{font-size:17px}\n.ms-pdf .ms-bars .nm small{font-size:13px;white-space:nowrap;max-width:none}\n.ms-pdf .ms-bars .v{font-size:16px}\n.ms-pdf .ms-trk{height:26px}\n.ms-pdf .ms-trk .b{top:2px;height:22px}\n.ms-pdf .ms-leg{padding-bottom:6px}\n.ms-pdf .ms-leg span{white-space:nowrap}\n.ms-bar .ms-msg{font-size:14px;color:var(--ms-mute)}\n.ms-bar button[disabled]{opacity:.6;cursor:progress}\n@media print{@page{size:A4;margin:12mm}.ms-file{background:#fff}.ms-doc{padding:0;max-width:none}.ms-sec{break-inside:avoid}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}\n";
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=n=>Math.round(+n||0).toLocaleString('en-US');
const L=x=>'<bdi dir="ltr">'+x+'</bdi>';
const sg=v=>Math.round(v)<0?'−'+f(-v):f(v);
const acc=v=>Math.round(v)<0?'<span class="neg">'+L('('+f(-v)+')')+'</span>':L(f(v));
const pc=v=>v==null||!isFinite(v)?'—':L((v<0?'−':'')+(Math.abs(v)*100).toFixed(2)+'%');
const cmp=(a,b)=>(a<b?-1:a>b?1:0);
const X=()=>window.__sbx;
const rows=t=>{const c=X()&&X().cache&&X().cache[t];return c?[...c.rows.values()]:[]};
const TB=['projects','units','unit_costs','pm_groups','pm_projects','pm_units','audit_log'];
const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const dstr=d=>d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear();
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const net=(p,c)=>window.__unitNet?window.__unitNet(p,c):(()=>{const comm=p*0.025,pr=p-c-comm,sup=pr*0.2;return {comm,pr,sup,net:pr-sup}})();

/* مشاريع يذبل: قائمة الدخل بنفس حسابات ملف الأسعار المقترحة */
function calcOld(pid){
  const ps=rows('projects').sort((a,b)=>a.no-b.no),pmap={};ps.forEach(p=>pmap[p.id]=p);
  const us=rows('units').filter(u=>pid==null||u.project_id===pid).sort((a,b)=>((pmap[a.project_id]||{}).no-(pmap[b.project_id]||{}).no)||(a.sort||0)-(b.sort||0)||cmp(a.id,b.id));
  const CO={};rows('unit_costs').forEach(c=>{if(c&&c.id!=null&&isFinite(+c.cost))CO[c.id]=+c.cost});
  const Z=()=>({n:0,sale:0,cost:0,comm:0,pr:0,sup:0,net:0});
  const S={sold:Z(),res:Z(),av:Z(),all:Z(),exp:Z()},P={},loss=[],miss=[],cnt={};
  const add=(o,r,price,cost)=>{o.n++;o.sale+=price;o.cost+=cost;o.comm+=r.comm;o.pr+=r.pr;o.sup+=r.sup;o.net+=r.net};
  let soldV=0,resV=0,avV=0,soldN=0,resN=0,avN=0;
  for(const u of us){
    const p=pmap[u.project_id]||{},k=u.project_id+'|'+u.kind;cnt[k]=(cnt[k]||0)+1;
    const pn=((window.__ynm&&window.__ynm(p))||p.name)||('مشروع '+(p.no??'')),un=(u.kind||'')+' '+cnt[k];
    const st=u.status||'متاح',key=st==='مباع'?'sold':st==='محجوز'?'res':'av';
    const price=key!=='av'&&+u.actual?+u.actual:(+u.p5||0);
    if(key==='sold'){soldN++;soldV+=price}else if(key==='res'){resN++;resV+=price}else{avN++;avV+=price}
    const cost=CO[u.id];
    if(cost==null){miss.push(pn+'، '+un);continue}
    const r=net(price,cost);
    add(S[key],r,price,cost);add(S.all,r,price,cost);
    const p5=+u.p5||0;add(S.exp,net(p5,cost),p5,cost);
    const pp=P[u.project_id]=P[u.project_id]||Object.assign(Z(),{no:p.no,name:pn,descr:p.descr||''});add(pp,r,price,cost);
    if(r.net<0)loss.push({proj:pn,unit:un,descr:u.descr||'',plot:u.plot||'',cost,price,net:r.net});
  }
  return {S,P:Object.values(P).sort((a,b)=>a.no-b.no),loss:loss.sort((a,b)=>a.net-b.net),miss,n:us.length,soldN,resN,avN,soldV,resV,avV};
}
/* متابعة المشاريع: أعداد وقيم لكل مجموعة */
function calcPM(){
  const gs=rows('pm_groups').sort((a,b)=>(a.sort||0)-(b.sort||0)),pj={};rows('pm_projects').forEach(p=>pj[p.id]=p);
  const G={};gs.forEach(g=>G[g.id]={name:g.name,s:0,r:0,a:0,sv:0,rv:0,av:0,np:0});
  const other={name:'بدون مجموعة',s:0,r:0,a:0,sv:0,rv:0,av:0,np:0};
  const seen=new Set();
  for(const u of rows('pm_units')){const p=pj[u.project_id]||{},g=G[p.group_id]||other;
    if(!seen.has(u.project_id)){seen.add(u.project_id);g.np++}
    if(u.status==='مباع'){g.s++;g.sv+=+u.price||0}else if(u.status==='محجوز'){g.r++;g.rv+=+u.price||0}else{g.a++;g.av+=+u.min_price||+u.price||0}}
  const list=gs.map(g=>G[g.id]);if(other.s+other.r+other.a)list.push(other);
  const T={name:'الإجمالي',s:0,r:0,a:0,sv:0,rv:0,av:0,np:0};for(const g of list)for(const k of ['s','r','a','sv','rv','av','np'])T[k]+=g[k];
  return {list,T};
}
function oldest(){const r=window.__ral;if(!r)return null;try{const T=X()&&X().twin&&X().twin(),tw=T?T.o2p:{};const l=[...r.listOld().filter(x=>tw[x.id]==null),...r.listPM()].filter(x=>x.days!=null).sort((a,b)=>b.days-a.days);return l[0]?{n:l.length,top:l[0]}:null}catch(e){return null}}

function isTable(S){
  /* بعد الإجمالي: المتوقع (كل الوحدات بسعر الـ 5% زي ملف الأسعار المقترحة) والفرق بينهم */
  const A=S.all,E=S.exp,D={n:A.n-E.n,sale:A.sale-E.sale,cost:A.cost-E.cost,comm:A.comm-E.comm,pr:A.pr-E.pr,sup:A.sup-E.sup,net:A.net-E.net,
    pct:(A.cost&&E.cost)?A.net/A.cost-E.net/E.cost:null};S.dif=D;
  const C=['sold','res','av','all','exp','dif'],H=['المباع','المحجوز','المتاح','الإجمالي','المتوقع','الفرق'];
  const cell=(k,fn)=>'<td class="n'+(k==='exp'?' ex':k==='dif'?' df':'')+'">'+(k==='dif'?(E.n?fn(S[k],1):'—'):S[k].n?fn(S[k]):'—')+'</td>';
  const row=(lb,fn,cls)=>'<tr'+(cls?' class="'+cls+'"':'')+'><td class="lb">'+lb+'</td>'+C.map(k=>cell(k,fn)).join('')+'</tr>';
  return '<table class="ms-is"><thead><tr><th scope="col">البند (ريال)</th>'+H.map((h,i)=>'<th scope="col" class="n'+(i===4?' ex':i===5?' df':'')+'">'+h+'</th>').join('')+'</tr></thead><tbody>'+
    row('عدد الوحدات',o=>L(f(o.n)))+
    row('الإيرادات (قيمة البيع)',o=>acc(o.sale))+
    row('تكلفة الوحدات المعتمدة',o=>acc(-o.cost))+
    row('مجمل الربح',o=>acc(o.sale-o.cost),'sub')+
    row('سعي الوسطاء 2.5%',o=>acc(-o.comm))+
    row('الربح قبل الإشراف',o=>acc(o.pr),'sub')+
    row('الإشراف 20%',o=>acc(-o.sup))+
    row('صافي الربح',o=>acc(o.net),'tot')+
    row('صافي الربح من التكلفة',(o,d)=>d?pc(o.pct):pc(o.cost?o.net/o.cost:null),'pct')+
    '</tbody></table>';
}
function isSec(O,title){
  return '<section class="ms-sec"><h2>'+title+'</h2><p class="ms-note">المباع والمحجوز بسعر البيع الفعلي، ولو مفيش سعر فعلي متسجل بسعر الـ 5%. والمتاح بسعر الـ 5%. المتوقع هو كل الوحدات بسعر الـ 5% زي ملف الأسعار المقترحة، والفرق هو الإجمالي ناقص المتوقع.</p><div class="ms-panel">'+isTable(O.S)+'</div>'+
    (O.miss.length?'<p class="ms-note">'+L(O.miss.length)+' وحدة مش داخلة في القائمة لأن تكلفتها مش متسجلة: '+esc(O.miss.slice(0,6).join('، '))+(O.miss.length>6?' وغيرها':'')+'.</p>':'')+'</section>';
}
function bars(P){
  if(!P.length)return '<p class="ms-note">مفيش مشاريع لها تكاليف.</p>';
  const lo=Math.min(0,...P.map(p=>p.net)),hi=Math.max(0,...P.map(p=>p.net)),span=(hi-lo)||1,z=(-lo)/span*100;
  return '<div class="ms-bars">'+P.map(p=>{const w=Math.abs(p.net)/span*100,neg=p.net<0;
    const pos=neg?'left:'+(z-w).toFixed(2)+'%;width:'+w.toFixed(2)+'%':'left:'+z.toFixed(2)+'%;width:'+w.toFixed(2)+'%';
    const tt=esc(p.name)+': صافي '+sg(p.net)+' ريال، '+(p.cost?((p.net/p.cost)*100).toFixed(2)+'%':'')+' من التكلفة، '+f(p.n)+' وحدة';
    return '<div class="nm"><b>'+esc(p.name)+'</b><small>'+esc(p.descr)+'</small></div><div class="ms-trk" dir="ltr" title="'+tt+'"><span class="z" style="left:'+z.toFixed(2)+'%"></span><span class="b'+(neg?' neg':'')+'" style="'+pos+'"></span></div><div class="v'+(neg?' neg':'')+'">'+L(sg(p.net))+' <small>'+pc(p.cost?p.net/p.cost:null)+'</small></div>'}).join('')+'</div>';
}
function lossTable(loss){
  if(!loss.length)return '<p class="ms-note">مفيش وحدات بتخسر بالأسعار الحالية.</p>';
  const tot=loss.reduce((a,x)=>a+x.net,0);
  return '<div class="ms-panel"><table><thead><tr><th scope="col">المشروع</th><th scope="col">الوحدة</th><th scope="col">القطعة</th><th scope="col" class="n">التكلفة</th><th scope="col" class="n">سعر البيع</th><th scope="col" class="n">صافي الخسارة</th></tr></thead><tbody>'+
    loss.map(x=>'<tr><td>'+esc(x.proj)+'</td><td>'+esc(x.unit)+(x.descr?' <small>('+esc(x.descr)+')</small>':'')+'</td><td>'+L(esc(x.plot))+'</td><td class="n">'+L(f(x.cost))+'</td><td class="n">'+L(f(x.price))+'</td><td class="n">'+acc(x.net)+'</td></tr>').join('')+
    '<tr class="sub"><td colspan="5"><b>الإجمالي ('+L(loss.length)+' وحدات)</b></td><td class="n"><b>'+acc(tot)+'</b></td></tr></tbody></table></div>';
}
function pmTable(M,lab,noNp){
  const stk=g=>{const n=g.s+g.r+g.a;if(!n)return '';const w=x=>(x/n*100).toFixed(2)+'%';
    return '<div class="ms-stk" dir="rtl" title="'+g.s+' مباع، '+g.r+' محجوز، '+g.a+' متاح">'+(g.s?'<i class="s" style="width:'+w(g.s)+'"></i>':'')+(g.r?'<i class="r" style="width:'+w(g.r)+'"></i>':'')+(g.a?'<i class="a" style="width:'+w(g.a)+'"></i>':'')+'</div>'};
  const tr=(g,b)=>'<tr'+(b?' class="sub"':'')+'><td>'+esc(g.name)+'</td>'+(noNp?'':'<td class="n">'+L(g.np)+'</td>')+'<td class="n">'+L(g.s)+'</td><td class="n">'+L(g.r)+'</td><td class="n">'+L(g.a)+'</td><td>'+stk(g)+'</td><td class="n">'+L(f(g.sv))+'</td><td class="n">'+L(f(g.rv))+'</td></tr>';
  return '<div class="ms-panel"><div class="ms-leg"><span><i style="background:var(--ms-gold)"></i>مباع</span><span><i style="background:repeating-linear-gradient(135deg,var(--ms-gold) 0 3px,transparent 3px 6px);outline:1px solid var(--ms-gold);outline-offset:-1px"></i>محجوز</span><span><i style="outline:1px solid var(--ms-mute);outline-offset:-1px"></i>متاح</span></div><table><thead><tr><th scope="col">'+(lab||'المجموعة')+'</th>'+(noNp?'':'<th scope="col" class="n">مشاريع</th>')+'<th scope="col" class="n">مباع</th><th scope="col" class="n">محجوز</th><th scope="col" class="n">متاح</th><th scope="col">التوزيع</th><th scope="col" class="n">قيمة المباع</th><th scope="col" class="n">قيمة المحجوز</th></tr></thead><tbody>'+
    M.list.map(g=>tr(g)).join('')+tr(M.T,true)+'</tbody></table></div>';
}

/* المرحلة التالتة: فلتر الملخص. SC = all | o (يذبل كله) | o:<مشروع يذبل> | g:<مجموعة> | p:<مشروع>.
   لكل اللي بيشوفوا الملخص. */
let SC='all';
const OWN=()=>!!ME;
const TWN=/^يذبل\s*\d+$/;
const oldPs=()=>rows('projects').sort((a,b)=>a.no-b.no);
const pName=p=>((window.__ynm&&window.__ynm(p))||p.name)||('مشروع '+(p.no??''));
function pmGroups(){
  const ps=rows('pm_projects');
  return rows('pm_groups').sort((a,b)=>(a.sort||0)-(b.sort||0)).map(g=>({g,ps:ps.filter(p=>p.group_id===g.id).sort((a,b)=>(a.sort||0)-(b.sort||0)||String(a.name).localeCompare(String(b.name),'ar',{numeric:true}))}))
    .filter(x=>!(x.ps.length&&x.ps.every(p=>TWN.test(String(p.name||'').trim()))));
}
function scope(){
  if(!OWN()||!SC||SC==='all')return {k:'all'};
  const i=SC.indexOf(':'),t=i<0?SC:SC.slice(0,i),id=i<0?'':SC.slice(i+1);
  if(t==='o'){if(!id)return {k:'o',label:'مشاريع يذبل'};const p=oldPs().find(x=>String(x.id)===id);return p?{k:'o',pid:p.id,label:/يذبل/.test(pName(p))?pName(p):'مشاريع يذبل / '+pName(p)}:{k:'all'}}
  const G=pmGroups();
  if(t==='g'){const x=G.find(x=>String(x.g.id)===id);return x?{k:'g',gid:x.g.id,label:x.g.name}:{k:'all'}}
  if(t==='p'){for(const x of G){const p=x.ps.find(p=>String(p.id)===id);if(p)return {k:'g',gid:x.g.id,pid:p.id,label:x.ps.length>1?x.g.name+' / '+p.name:p.name}}}
  return {k:'all'};
}
function scOpts(){
  const o=(v,t)=>'<option value="'+esc(v)+'"'+(v===SC?' selected':'')+'>'+esc(t)+'</option>';
  let h=o('all','كل المشاريع');
  h+='<optgroup label="مشاريع يذبل">'+o('o','مشاريع يذبل كلها')+oldPs().map(p=>o('o:'+p.id,pName(p))).join('')+'</optgroup>';
  for(const x of pmGroups()){
    if(x.ps.length===1)h+='<optgroup label="'+esc(x.g.name)+'">'+o('p:'+x.ps[0].id,x.ps[0].name)+'</optgroup>';
    else h+='<optgroup label="'+esc(x.g.name)+'">'+o('g:'+x.g.id,'المجموعة كلها')+x.ps.map(p=>o('p:'+p.id,p.name)).join('')+'</optgroup>';
  }
  return h;
}
/* أعداد وقيم لكل مشروع في المجموعة، أو لكل نوع وحدة لو اخترت مشروع */
function calcScope(gid,pid){
  const ps=(pmGroups().find(x=>x.g.id===gid)||{ps:[]}).ps.filter(p=>pid==null||p.id===pid),ids=new Set(ps.map(p=>p.id));
  const Z=n=>({name:n,s:0,r:0,a:0,sv:0,rv:0,av:0,np:0}),R={},order=[];
  const us=rows('pm_units').filter(u=>ids.has(u.project_id));
  const key=u=>pid==null?u.project_id:(u.kind||'بدون نوع');
  if(pid==null)ps.forEach(p=>{R[p.id]=Z(p.name);order.push(p.id)});
  for(const u of us){const k=key(u);if(!R[k]){R[k]=Z(String(k));order.push(k)}const g=R[k];
    if(u.status==='مباع'){g.s++;g.sv+=+u.price||0}else if(u.status==='محجوز'){g.r++;g.rv+=+u.price||0}else{g.a++;g.av+=+u.min_price||+u.price||0}}
  const list=order.map(k=>R[k]);list.forEach(g=>g.np=1);
  const T={name:'الإجمالي',s:0,r:0,a:0,sv:0,rv:0,av:0,np:ps.length};for(const g of list)for(const k of ['s','r','a','sv','rv','av'])T[k]+=g[k];
  return {list,T,np:ps.length};
}
function lateIn(l){l=l.filter(x=>x.days!=null).sort((a,b)=>b.days-a.days);return l[0]?{n:l.length,top:l[0]}:null}
const alertP=od=>od?'<p class="ms-alert">'+(od.n===1?'فيه حجز واحد: ':'فيه '+L(od.n)+' حجوزات، وأقدمها ')+esc(od.top.unit)+' في '+esc(od.top.proj)+' من '+L(od.top.days)+' يوم'+(od.top.buyer?'':' ومن غير اسم مشتري')+'.</p>':'';
const kpiH=(t,v,s,neg)=>'<div class="ms-kpi"><span>'+t+'</span><b'+(neg?' class="neg"':'')+'>'+v+'</b><small>'+s+'</small></div>';
const headH=(now,lbl,src)=>'<header class="ms-head"><h1 id="ms_t">ملخص مبيعات موافقة العقارية</h1><p>'+esc(lbl)+'. الأرقام حتى '+dstr(now)+'، '+src+'.</p></header>';
const footH=now=>'<footer class="ms-foot"><p>اتعمل من برنامج متابعة المبيعات يوم '+dstr(now)+'.</p></footer>';
function bodyOld(s){
  const O=calcOld(s.pid),A=O.S.all,now=new Date();
  let od=null;try{const r=window.__ral;if(r){const um={};rows('units').forEach(u=>um[u.id]=u.project_id);od=lateIn(r.listOld().filter(x=>s.pid==null||um[x.id]===s.pid))}}catch(e){}
  let h=headH(now,s.label,'من تبويب مشاريع يذبل');
  h+='<div class="ms-kpis">'+
    kpiH('وحدات مباعة',L(f(O.soldN)),'بقيمة '+L(f(O.soldV))+' ريال')+
    kpiH('وحدات محجوزة',L(f(O.resN)),'بقيمة '+L(f(O.resV))+' ريال')+
    kpiH('وحدات متاحة',L(f(O.avN)),'بسعر الـ 5% '+L(f(O.avV))+' ريال')+
    kpiH('صافي الربح المتوقع',L(sg(A.net)),pc(A.cost?A.net/A.cost:null)+' من التكلفة',A.net<0)+'</div>';
  h+=alertP(od);
  h+=isSec(O,'قائمة الدخل لـ '+esc(s.label));
  if(s.pid==null)h+='<section class="ms-sec"><h2>صافي الربح لكل مشروع</h2><p class="ms-note">الرقم الصغير نسبة صافي الربح من التكلفة.</p><div class="ms-panel">'+bars(O.P)+'</div></section>';
  h+='<section class="ms-sec"><h2>وحدات بتخسر بالأسعار الحالية</h2><p class="ms-note">صافي الخسارة بعد السعي والإشراف.</p>'+lossTable(O.loss)+'</section>';
  return h+footH(now);
}
function bodyPM(s){
  const M=calcScope(s.gid,s.pid),T=M.T,n=T.s+T.r+T.a,now=new Date();
  let od=null;try{const r=window.__ral;if(r){const um={};rows('pm_units').forEach(u=>um[u.id]=u.project_id);od=lateIn(r.listPM().filter(x=>x.gid===s.gid&&(s.pid==null||um[x.id]===s.pid)))}}catch(e){}
  let h=headH(now,s.label,'من متابعة المشاريع');
  h+='<div class="ms-kpis">'+
    kpiH('وحدات مباعة',L(f(T.s)),'بقيمة '+L(f(T.sv))+' ريال')+
    kpiH('وحدات محجوزة',L(f(T.r)),'بقيمة '+L(f(T.rv))+' ريال')+
    kpiH('وحدات متاحة',L(f(T.a)),'بالحد الأدنى '+L(f(T.av))+' ريال')+
    kpiH('نسبة المباع',pc(n?T.s/n:null),L(f(n))+' وحدة'+(s.pid==null?' في '+L(f(M.np))+' مشروع':''))+'</div>';
  h+=alertP(od);
  h+='<section class="ms-sec"><h2>قائمة الدخل</h2><p class="ms-note">تكاليف '+(s.pid==null?'المشاريع دي':'المشروع ده')+' مش متسجلة لسه، فمفيش قائمة دخل. لما التكاليف تتسجل هتتحسب بنفس طريقة يذبل: سعي الوسطاء 2.5% والإشراف 20% من الربح.</p></section>';
  h+='<section class="ms-sec"><h2>'+(s.pid==null?'المشاريع':'الوحدات حسب النوع')+'</h2><p class="ms-note">المباع والمحجوز بسعرهم المتسجل، والمتاح بالحد الأدنى.</p>'+(M.list.length?pmTable(M,s.pid==null?'المشروع':'نوع الوحدة',true):'<p class="ms-note">مفيش وحدات.</p>')+'</section>';
  return h+footH(now);
}

function body(){
  const sc=scope();if(sc.k==='o')return bodyOld(sc);if(sc.k==='g')return bodyPM(sc);
  const O=calcOld(),M=calcPM(),od=oldest(),now=new Date(),A=O.S.all;
  const kpi=(t,v,s,neg)=>'<div class="ms-kpi"><span>'+t+'</span><b'+(neg?' class="neg"':'')+'>'+v+'</b><small>'+s+'</small></div>';
  let h='<header class="ms-head"><h1 id="ms_t">ملخص مبيعات موافقة العقارية</h1><p>الأرقام حتى '+dstr(now)+'. أعداد الوحدات من متابعة المشاريع، وقائمة الدخل من تبويب مشاريع يذبل.</p></header>';
  h+='<div class="ms-kpis">'+
    kpi('وحدات مباعة',L(f(M.T.s)),'بقيمة '+L(f(M.T.sv))+' ريال')+
    kpi('وحدات محجوزة',L(f(M.T.r)),'بقيمة '+L(f(M.T.rv))+' ريال')+
    kpi('وحدات متاحة',L(f(M.T.a)),'بالحد الأدنى '+L(f(M.T.av))+' ريال')+
    kpi('صافي ربح يذبل المتوقع',L(sg(A.net)),pc(A.cost?A.net/A.cost:null)+' من التكلفة',A.net<0)+'</div>';
  if(od)h+='<p class="ms-alert">'+(od.n===1?'فيه حجز واحد: ':'فيه '+L(od.n)+' حجوزات، وأقدمها ')+esc(od.top.unit)+' في '+esc(od.top.proj)+' من '+L(od.top.days)+' يوم'+(od.top.buyer?'':' ومن غير اسم مشتري')+'.</p>';
  h+=isSec(O,'قائمة الدخل لمشاريع يذبل');
  h+='<section class="ms-sec"><h2>صافي الربح لكل مشروع</h2><p class="ms-note">الرقم الصغير نسبة صافي الربح من التكلفة.</p><div class="ms-panel">'+bars(O.P)+'</div></section>';
  h+='<section class="ms-sec"><h2>وحدات بتخسر بالأسعار الحالية</h2><p class="ms-note">صافي الخسارة بعد السعي والإشراف.</p>'+lossTable(O.loss)+'</section>';
  h+='<section class="ms-sec"><h2>متابعة المشاريع</h2><p class="ms-note">المباع والمحجوز بسعرهم المتسجل.</p>'+pmTable(M)+'</section>';
  h+='<footer class="ms-foot"><p>اتعمل من برنامج متابعة المبيعات يوم '+dstr(now)+'.</p></footer>';
  return h;
}

let ME=null,dlg=null;
function file(){return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ملخص الإدارة '+iso(new Date())+'</title><style>'+CSS+'</style></head><body class="ms-file"><div class="ms-doc">'+body()+'</div></body></html>'}
/* تنزيل الملخص PDF: بنرسم الصفحة بنفس التصميم وبنقسمها على صفحات A4 من غير ما نقطع قسم أو صف في النص */
const LIB={shot:['https://cdn.jsdelivr.net/npm/modern-screenshot@4.7.0/dist/index.js','sha384-5Ua3TI0kiMYH8QdNy+vc5IWS3MTa2DzQEm/uKFDQ+/biJctek9hiSP6moIm2PVog'],
  pdf:['https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js','sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3']};
const loaded={};
function lib(k){return loaded[k]||(loaded[k]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB[k][0];s.integrity=LIB[k][1];s.crossOrigin='anonymous';
  s.onload=ok;s.onerror=()=>{delete loaded[k];s.remove();no(new Error('lib '+k))};document.head.appendChild(s)}))}
function printFallback(){const fr=document.createElement('iframe');fr.style.cssText='position:fixed;width:0;height:0;border:0;left:0;bottom:0';fr.setAttribute('aria-hidden','true');
  fr.onload=()=>{try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){}setTimeout(()=>fr.remove(),60000)};fr.srcdoc=file();document.body.appendChild(fr)}
function footCanvas(txt,wpx,bg,fg){const c=document.createElement('canvas'),k=2;c.width=wpx*k;c.height=22*k;const x=c.getContext('2d');x.scale(k,k);
  x.fillStyle=bg;x.fillRect(0,0,wpx,22);x.fillStyle=fg;x.font='12px "IBM Plex Sans Arabic",Tahoma,sans-serif';x.direction='rtl';x.textBaseline='middle';x.textAlign='right';x.fillText(txt,wpx,11);return c}
function paginate(blocks,maxH){
  const pages=[[]];let y=0;const np=()=>{pages.push([]);y=0};
  for(const bl of blocks){let t=bl.t;
    for(;;){const h=bl.b-t;
      if(y+h<=maxH){pages[pages.length-1].push({t,b:bl.b,y});y+=h;break}
      if(y>0&&(h<=maxH||maxH-y<150)){np();continue}
      /* أطول من المساحة: نقسمه عند آخر صف يكفي */
      let c=bl.cuts.filter(v=>v>t+40&&v<=t+maxH-y).pop();
      if(c==null){if(y>0){np();continue}c=Math.floor(t+maxH)}
      pages[pages.length-1].push({t,b:c,y});t=c;np()}}
  return pages.filter(p=>p.length);
}
function rgb(css){const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1,1);x.fillStyle=css;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2]]}
let fontCss=null;
async function fonts(){ /* الخط بتاع البرنامج (العربي واللاتيني بس) عشان يتحط جوه الملف */
  if(fontCss!=null)return fontCss;fontCss='';
  try{const l=document.querySelector('link[href*="fonts.googleapis.com/css2"]');if(l){const t=await (await fetch(l.href,{mode:'cors'})).text();
    fontCss=t.split(/(?=\/\*\s*[\w-]+\s*\*\/)/).filter(b=>/^\/\*\s*(arabic|latin)\s*\*\//.test(b)).join('\n')}}catch(e){fontCss=''}
  return fontCss}
async function buildPdf(){
  await Promise.all([lib('shot'),lib('pdf')]);
  try{await document.fonts.ready}catch(e){}
  const host=document.createElement('div');host.className='ms-pdf';host.dir='rtl';host.lang='ar';host.setAttribute('aria-hidden','true');
  host.innerHTML='<div class="ms-doc">'+body()+'</div>';document.body.appendChild(host);
  try{
    const doc=host.firstChild,hd=doc.querySelector('.ms-head');
    if(hd){const w=document.createElement('div');while(hd.firstChild)w.appendChild(hd.firstChild);hd.appendChild(w);
      const im=new Image();im.className='ms-logo';im.alt='موافقة العقارية';im.src='logo.png';hd.appendChild(im);
      try{await im.decode()}catch(e){im.remove()}}
    const fcss=await fonts();
    /* لو جدول أعرض من الصفحة نوسّع الرسم وبعدين نصغّره على عرض الصفحة */
    let W=760;doc.querySelectorAll('.ms-panel,table,.ms-kpis').forEach(e=>{W=Math.max(W,Math.ceil(e.scrollWidth))});
    if(W>760){host.style.width=doc.style.width=W+'px'}
    const PW=210,PH=297,M=12,FT=9,CW=PW-2*M,mm=CW/W,maxH=(PH-M-FT-M)/mm;
    /* 3 صفحات: الأولى للمؤشرات وقائمة الدخل، والتانية لصافي الربح لكل مشروع، والتالتة للباقي. بنكبّر الصفوف عشان كل صفحة تتملي */
    const secs=[...doc.children].filter(e=>e.matches('section.ms-sec'));
    if(secs[0]){const is=secs[0].querySelector('table.ms-is');if(is){const rs=[...is.rows],free=maxH-(secs[0].getBoundingClientRect().bottom-doc.getBoundingClientRect().top)-8;
      if(free>0&&rs.length){const add=Math.min(40,free/rs.length);rs.forEach(r=>{r.style.height=(r.getBoundingClientRect().height+add)+'px'})}}}
    if(secs[1]){const g=secs[1].querySelector('.ms-bars');if(g){const n=Math.ceil(g.children.length/3),free=maxH-secs[1].getBoundingClientRect().height-8;
      if(free>0&&n){const add=Math.min(70,free/n);g.style.rowGap=(6+add)+'px';g.style.paddingTop=g.style.paddingBottom=(16+add/2)+'px'}}}
    /* الأجزاء: الرأس والمؤشرات مع بعض، وبعدين كل قسم لوحده، والتذييل مع آخر قسم */
    const blocks=[];for(const el of doc.children){
      if(el.matches('section.ms-sec')||!blocks.length)blocks.push({els:[el]});else blocks[blocks.length-1].els.push(el)}
    const top0=doc.getBoundingClientRect().top,H=Math.ceil(doc.scrollHeight);
    for(const b of blocks){const r0=b.els[0].getBoundingClientRect(),r1=b.els[b.els.length-1].getBoundingClientRect();b.t=r0.top-top0;b.b=r1.bottom-top0;
      const cuts=new Set();b.els.forEach(el=>el.querySelectorAll('tr,.ms-bars>*,h2,p,.ms-kpis,.ms-leg').forEach(x=>cuts.add(Math.round(x.getBoundingClientRect().bottom-top0))));b.cuts=[...cuts].sort((a,c)=>a-c)}
    const k=Math.min(2,Math.sqrt(15e6/(W*H)));
    const cs=getComputedStyle(host),bgc=cs.backgroundColor,mute=cs.getPropertyValue('--ms-mute').trim()||'#888',bgRGB=rgb(bgc);
    const cv=await window.modernScreenshot.domToCanvas(doc,Object.assign({scale:k,width:W,height:H,backgroundColor:bgc},fcss?{font:{cssText:fcss,preferredFormat:'woff2'}}:{}));
    const {jsPDF}=window.jspdf,P=new jsPDF({orientation:'p',unit:'mm',format:'a4',compress:true});
    /* كل مجموعة تبدأ صفحة جديدة، ولو مجموعة أطول من صفحة تتقسم */
    const grp=(scope().k==='g'?[blocks]:[blocks.slice(0,2),blocks.slice(2,3),blocks.slice(3)]).filter(g=>g.length);
    const pages=[].concat(...grp.map(g=>paginate(g,maxH)));
    const n=pages.length;let i=0;
    const ttl='ملخص الإدارة '+(scope().label?scope().label+' ':'')+iso(new Date());
    for(const pg of pages){if(i)P.addPage();i++;
      P.setFillColor(bgRGB[0],bgRGB[1],bgRGB[2]);P.rect(0,0,PW,PH,'F');
      for(const s of pg){const sh=Math.max(1,Math.round((s.b-s.t)*k)),c=document.createElement('canvas');c.width=cv.width;c.height=sh;
        c.getContext('2d').drawImage(cv,0,Math.round(s.t*k),cv.width,sh,0,0,cv.width,sh);
        P.addImage(c,'PNG',M,M+s.y*mm,CW,(s.b-s.t)*mm,undefined,'FAST')}
      const fw=760,fc=footCanvas('موافقة العقارية   •   '+ttl+'   •   صفحة '+i+' من '+n,fw,bgc,mute);P.addImage(fc,'PNG',M,PH-M-5,CW,CW*22/fw)}
    P.setProperties({title:ttl,creator:'برنامج متابعة المبيعات - موافقة العقارية'});
    return P.output('blob');
  }finally{host.remove()}
}
async function pdf(btn){
  const msg=dlg.querySelector('.ms-msg'),lbl=btn.textContent;btn.disabled=true;btn.textContent='بيتجهز الملف…';msg.textContent='';
  try{const blob=await buildPdf();if(blob.size<2000)throw new Error('empty');
    if(window.__save)window.__save('ملخص-الإدارة-'+(scope().label?scope().label.replace(/[\\/:*?"<>|\s]+/g,'-')+'-':'')+iso(new Date())+'.pdf',blob);msg.textContent='اتنزل الملف.'}
  catch(e){console.error('msum pdf',e);msg.textContent='ما قدرتش أجهز الملف، فتحت لك الطباعة: اختار حفظ كـ PDF.';printFallback()}
  finally{btn.disabled=false;btn.textContent=lbl}
}
function render(){if(dlg&&dlg.open)dlg.querySelector('.ms-doc').innerHTML=body()}
function open(){
  if(!dlg){dlg=document.createElement('dialog');dlg.className='msum';dlg.setAttribute('aria-labelledby','ms_t');
    dlg.innerHTML='<div class="ms-bar"><strong>ملخص الإدارة</strong><div><span class="ms-msg" role="status" aria-live="polite"></span>'+(OWN()?'<label class="ms-scl">عرض<select class="ms-sc"></select></label>':'')+'<button type="button" class="pri" data-a="pdf">تنزيل PDF</button>'+'<button type="button" data-a="x">إغلاق</button></div></div><div class="ms-doc"></div>';
    dlg.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;
      if(b.dataset.a==='x')dlg.close();else if(b.dataset.a==='pdf')pdf(b)});
    dlg.addEventListener('change',e=>{const sel=e.target.closest('select.ms-sc');if(!sel)return;SC=sel.value;dlg.querySelector('.ms-doc').innerHTML=body();dlg.scrollTop=0});
    document.body.appendChild(dlg)}
  const sel=dlg.querySelector('select.ms-sc');if(sel){if(scope().k==='all')SC='all';sel.innerHTML=scOpts()}
  dlg.querySelector('.ms-doc').innerHTML=body();
  try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
  dlg.scrollTop=0;
}
function mountBtn(){
  const w=document.querySelector('nav.tabs .tabw');if(!w)return;
  const ex=w.querySelector('.msumb');
  if(!ME||(window.__feat&&window.__feat.hid('summary'))){if(ex)ex.remove();if(dlg&&dlg.open)dlg.close();return}
  if(ex)return;
  const b=document.createElement('button');b.type='button';b.className='msumb';b.textContent='ملخص الإدارة';b.setAttribute('aria-haspopup','dialog');
  b.addEventListener('click',open);const lg=w.querySelector('a[data-t="log"]');if(lg)w.insertBefore(b,lg);else w.appendChild(b);
}
let tm=null;const later=()=>{clearTimeout(tm);tm=setTimeout(mountBtn,150)};
const app=document.getElementById('app');if(app)new MutationObserver(later).observe(app,{childList:true,subtree:true});
(async()=>{const S=X();if(!S)return;try{ME=(await S.ready).me}catch(e){}
  S.cache=S.cache||{};
  for(const t of TB){try{const Lv=S.cache[t]||await S.watch(t);S.cache[t]=Lv;Lv.subs.add(()=>{clearTimeout(render.t);render.t=setTimeout(render,200)})}catch(e){}}
  later();
})();
if(window.__feat)window.__feat.on(later);
window.__msum={body,calcOld,calcPM,file,open,buildPdf,paginate,scope,setScope:v=>{SC=v||'all'},calcScope};
})();
