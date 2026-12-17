/* متابعة باقي المشاريع | موافقة العقارية
   قسم منفصل: جداوله pm_groups / pm_projects / pm_units، ومش بيقرا ولا بيكتب في جداول متابعة البيع القديمة. */
(function(){
'use strict';
const KINDS=['شقة','فيلا','أرض','محل','دوبلكس','تاون هاوس','مكتب','عمارة'];
const PL={'شقة':'شقق','فيلا':'فلل','أرض':'أراضي','محل':'محلات','دوبلكس':'دوبلكسات','تاون هاوس':'تاون هاوس','مكتب':'مكاتب','عمارة':'عمائر'};
const STAGES=['جاهز','تحت التنفيذ'];
const STL={'جاهز':'المشروعات الجاهزة','تحت التنفيذ':'مشروعات تحت التنفيذ'};
const STS=['متاح','محجوز','مباع'];
const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const COLS={groups:['id','name','sort'],projects:['id','group_id','name','stage','plot','loc','descr','link','notes','sort'],
  units:['id','project_id','sort','kind','no','floor','area','extra','parking','direction','deed','plot','min_price','max_price','status','price','buyer','res_date','sale_date','notes','pay_type','bank','deposit','marketer','delay_reason','cancel_reason']};
const TBL={groups:'pm_groups',projects:'pm_projects',units:'pm_units'};

const f=n=>Math.round(+n||0).toLocaleString('en-US');
const L=x=>'<bdi dir="ltr">'+x+'</bdi>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dig=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.');
const num=s=>{const v=parseFloat(dig(s).replace(/[^\d.]/g,''));return isFinite(v)&&v>0?Math.round(v):null};
const dec=s=>{const v=parseFloat(dig(s).replace(/[^\d.]/g,''));return isFinite(v)&&v>0?Math.round(v*100)/100:null};
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const pct=x=>(Math.round(x*1000)/10).toLocaleString('en-US')+'%';
const ym=d=>d?d.slice(0,7):'';
const mEnd=m=>{const[y,mo]=m.split('-').map(Number);const d=new Date(y,mo,0);return m+'-'+pad(d.getDate())};
const mPrev=m=>{let[y,mo]=m.split('-').map(Number);mo--;if(!mo){mo=12;y--}return y+'-'+pad(mo)};
const mNext=m=>{let[y,mo]=m.split('-').map(Number);mo++;if(mo>12){mo=1;y++}return y+'-'+pad(mo)};
const mName=m=>{const[y,mo]=m.split('-').map(Number);return MON[mo-1]+' '+y};

let C=null,D={groups:[],projects:[],units:[]},base={groups:{},projects:{},units:{}};
let loaded=false,loadErr='',dirty=false,syncing=false,again=false,err='',msg='',chan=null,live=false,needLoad=false;
let printing=false,PV='grid',edit=false,form=null,M={from:'',to:'',by:'group',hide:true},timer=null;
const $=id=>document.getElementById(id);
const R=()=>C.root;

/* ---------- البيانات ---------- */
const GM=()=>Object.fromEntries(D.groups.map(g=>[g.id,g]));
const PMAP=()=>Object.fromEntries(D.projects.map(p=>[p.id,p]));
const GS=()=>[...D.groups].sort((a,b)=>a.sort-b.sort||a.name.localeCompare(b.name,'ar'));
const PS=()=>{const gs=GS().map(g=>g.id);return [...D.projects].sort((a,b)=>gs.indexOf(a.group_id)-gs.indexOf(b.group_id)||a.sort-b.sort||a.name.localeCompare(b.name,'ar',{numeric:true}))};
const US=pid=>D.units.filter(u=>u.project_id===pid).sort((a,b)=>a.sort-b.sort);
const pname=p=>p?(/^[\w\s.\-]+$/.test(p.name)?L(esc(p.name)):esc(p.name||'مشروع')):'';
const pref=p=>p?(/^\d/.test(p.name)?'مشروع '+p.name:p.name):'';
const ulabel=u=>u.kind+(u.no?' '+u.no:'');
const kindsOrder=ks=>[...ks].sort((a,b)=>(KINDS.indexOf(a)+99*(KINDS.indexOf(a)<0))-(KINDS.indexOf(b)+99*(KINDS.indexOf(b)<0)));

/* تابة لكل مجموعة: SC = المجموعة المفتوحة (فاضي = كل المجموعات زي الأول).
   مجموعة مشاريع يذبل (كل مشاريعها "يذبل N") مالهاش تابة هنا، لأن لها تابتها لوحدها، والربط بين الاتنين زي ما هو. */
let SC='',TABS=false,pendingU='';
const TWN=/^يذبل\s*\d+$/;
const twinG=g=>{const ps=D.projects.filter(p=>p.group_id===g.id);return ps.length>0&&ps.every(p=>TWN.test(String(p.name||'').trim()))};
const TG=()=>GS().filter(g=>!twinG(g));
const BG=gid=>TABS&&gid?'#pm-'+encodeURIComponent(gid):'#pm';
const B=()=>BG(SC);
const inS=p=>!SC||!!(p&&p.group_id===SC);
const SGS=()=>SC?GS().filter(g=>g.id===SC):GS();
const SPS=()=>PS().filter(inS);
const SUN=()=>{const pm=PMAP();return SC?D.units.filter(u=>inS(pm[u.project_id])):D.units};

/* حالة الوحدة في تاريخ معيّن. التاريخ الفاضي = قبل بداية المتابعة */
function asOf(u,d){
  if(u.status==='مباع'){
    if(!u.sale_date||u.sale_date<=d)return 'مباع';
    if(!u.res_date||u.res_date<=d)return u.res_date&&u.res_date===u.sale_date?'متاح':'محجوز';
    return 'متاح';
  }
  if(u.status==='محجوز')return !u.res_date||u.res_date<=d?'محجوز':'متاح';
  return 'متاح';
}
const newRes=u=>(u.status==='محجوز'||u.status==='مباع')&&u.res_date&&!(u.status==='مباع'&&u.sale_date===u.res_date)?u.res_date:'';
const newSale=u=>u.status==='مباع'&&u.sale_date?u.sale_date:'';
function stats(units,d){
  const o={n:0,sold:0,res:0,av:0,soldV:0,resV:0,avMin:0,avMax:0,min:0,max:0};
  for(const u of units){const s=d?asOf(u,d):u.status;o.n++;o.min+=+u.min_price||0;o.max+=+u.max_price||0;
    if(s==='مباع'){o.sold++;o.soldV+=+u.price||0}else if(s==='محجوز'){o.res++;o.resV+=+u.price||0}else{o.av++;o.avMin+=+u.min_price||0;o.avMax+=+u.max_price||0}}
  o.pr=o.n?(o.sold+o.res*0.5)/o.n:0;return o;
}
function alerts(){
  const out=[],pm=PMAP(),lab=u=>`${ulabel(u)} · ${pname(pm[u.project_id])}`,UU=SUN();
  for(const u of UU){
    if(u.price&&u.min_price&&u.status!=='متاح'&&+u.price<+u.min_price)out.push({u,t:`${lab(u)}: ${u.status==='مباع'?'مباعة':'محجوزة'} بـ ${f(u.price)} وده أقل من الحد الأدنى ${f(u.min_price)}`});
    if(u.min_price&&u.max_price&&+u.min_price>+u.max_price)out.push({u,t:`${lab(u)}: الحد الأدنى ${f(u.min_price)} أكبر من الحد الأعلى ${f(u.max_price)}`});
  }
  const by={};for(const u of UU)if(u.deed)(by[u.deed]=by[u.deed]||[]).push(u);
  for(const k in by){const a=by[k];if(a.length<2)continue;const pl=new Set(a.map(u=>u.plot));if(pl.size===1&&a[0].plot)continue;
    out.push({u:a[0],t:`رقم الصك ${L(esc(k))} مكرر في: ${a.map(lab).join('، ')}`})}
  const bp={};for(const u of UU)if(u.plot)(bp[u.plot]=bp[u.plot]||[]).push(u);
  const bs={};for(const k in bp){const ps=[...new Set(bp[k].map(u=>u.project_id))];if(ps.length<2)continue;const key=ps.sort().join('|');(bs[key]=bs[key]||{u:bp[k][0],ks:[],ps}).ks.push(k)}
  for(const k in bs){const x=bs[k];out.push({u:x.u,t:`${x.ks.length>1?'أرقام القطع':'رقم القطعة'} ${x.ks.map(v=>L(esc(v))).join(' و ')} ${x.ks.length>1?'مكررة':'مكرر'} في المشاريع: ${x.ps.map(id=>pname(pm[id])).join(' و ')}`})}
  return out;
}

/* ---------- العرض ---------- */
function route(){const h=location.hash.replace(/^#/,'').split('/'),s=h[0]||'';let sc='';if(s.startsWith('pm-'))try{sc=decodeURIComponent(s.slice(3))}catch(e){}return{v:h[1]||'sum',id:decodeURIComponent(h[2]||''),sc}}
function go(h){if(location.hash!==h)location.hash=h;else show()}
/* تابات المجموعات في شريط البرنامج فوق، مكان "متابعة المشاريع" */
function navTabs(){
  if(!TABS)return;
  const a=document.querySelector('nav.tabs a[data-t="pm"]:not([data-g])');if(!a)return;
  const tg=TABS&&loaded?TG():[];
  a.classList.toggle('pmh',tg.length>0);
  const key=tg.map(g=>g.id+'\u0001'+g.name).join('\u0002');
  if(a.dataset.gk!==key){
    for(const x of document.querySelectorAll('nav.tabs a[data-g]'))x.remove();
    let at=a;for(const g of tg){const x=document.createElement('a');x.href=BG(g.id);x.dataset.t='pm';x.dataset.g=g.id;x.textContent=g.name;
      if(window.__feat&&window.__feat.hid('pm'))x.classList.add('fh');at.after(x);at=x}
    a.dataset.gk=key}
  const on=!R().hidden;for(const x of document.querySelectorAll('nav.tabs a[data-g]'))x.classList.toggle('on',on&&x.dataset.g===SC);
}
function shell(){
  R().innerHTML=`<header class="band top"><div class="wrap">
<div class="brand"><img src="${C.LOGO}" alt="موافقة العقارية MOAFQA REALSTATE"><div><h1>متابعة المشاريع</h1><p class="sub">المشاريع الجاهزة وتحت التنفيذ: المباع والمحجوز والمتاح، على مستوى كل المشاريع وشهريًا.</p></div></div>
<nav class="pmnav no-print" id="pm_nav"><a href="#pm">الملخص</a><a href="#pm/month">الحركة الشهرية</a><a href="#pm/list">المشاريع</a></nav>
<div class="kpis" id="pm_k"></div></div></header>
<main id="pm_main"></main>
<div class="bar no-print"><span class="st" id="pm_st"></span><button type="button" id="pm_csv">تنزيل الجدول Excel (CSV)</button><button type="button" id="pm_prn">طباعة / حفظ PDF</button><button id="pm_retry" class="pri" type="button" hidden>إعادة المحاولة</button></div>`;
  $('pm_prn').onclick=()=>window.print();
  $('pm_retry').onclick=()=>{err='';sync()};
  $('pm_csv').onclick=()=>{const t=R().querySelector('table[data-x]');if(!t){msg='مفيش جدول في الصفحة دي.';bar();return}
    const rows=[...t.rows].map(r=>{const o=[];for(const c of r.cells){const x=c.querySelector('select,input');let v=x?(x.value||''):c.innerText.replace(/\s+/g,' ').trim();o.push(v);for(let i=1;i<(c.colSpan||1);i++)o.push('')}return o});
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    a.download=(t.dataset.x||'تقرير')+'-'+today()+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);msg='تم تنزيل الملف.';bar()};
  wireMain();
}
function bar(){const s=$('pm_st');if(!s)return;
  s.textContent=err||(syncing||dirty?'جارٍ الحفظ…':msg||('كل التغييرات محفوظة أونلاين.'+(live?'':' (التحديث اللحظي غير متصل)')));
  $('pm_retry').hidden=!err;}
function kpis(){
  const T=stats(SUN());
  $('pm_k').innerHTML=[
    ['إجمالي الوحدات',T.n,`${SPS().length} مشروع`],
    ['المباع',T.sold,T.soldV?'بقيمة '+f(T.soldV):''],
    ['المحجوز',T.res,T.resV?'بقيمة '+f(T.resV):''],
    ['المتاح',T.av,T.avMin?'بالحد الأدنى '+f(T.avMin):''],
    ['نسبة الإنجاز',pct(T.pr),'المباع كامل والمحجوز بالنص']
  ].map(([a,b,c])=>`<div class="kpi"><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join('');
}
function show(){
  if(!C||!R()||R().hidden)return;
  if(!R().firstChild)shell();
  const r=route();
  if(loaded&&TABS){const tg=TG(),ok=id=>tg.some(g=>g.id===id);let want=r.sc;
    let v=r.v;if(v==='p'){const p=PMAP()[r.id];if(p&&ok(p.group_id))want=p.group_id;else if(p)v='sum'}
    if(!ok(want))want=tg.length?tg[0].id:'';
    if(want!==r.sc||v!==r.v){location.replace(BG(want)+(v==='sum'?'':'/'+v+(r.id?'/'+encodeURIComponent(r.id):'')));return}}
  SC=TABS&&loaded?r.sc:'';
  navTabs();
  {const g=SC&&GM()[SC],h=R().querySelector('.brand h1');if(h)h.textContent=g?g.name:'متابعة المشاريع';if(g)document.title=g.name+' | موافقة العقارية'}
  {const nv=$('pm_nav').querySelectorAll('a'),hs=[B(),B()+'/month',B()+'/list'];nv.forEach((a,i)=>{if(hs[i]&&a.getAttribute('href')!==hs[i])a.setAttribute('href',hs[i])})}
  for(const a of $('pm_nav').querySelectorAll('a'))a.classList.toggle('on',a.getAttribute('href')===B()+(r.v==='sum'?'':'/'+(r.v==='p'?'list':r.v)));
  if(!loaded){$('pm_main').innerHTML=`<div class="loading">${loadErr||'جارٍ تحميل البيانات…'}</div>`;$('pm_k').innerHTML='';bar();return}
  $('pm_k').style.display=r.v==='month'?'':'none';kpis();bar();
  if(r.v==='month')vMonth();else if(r.v==='list')vList();else if(r.v==='p')vProject(r.id);else vSum();
  if(pendingU){const x=pendingU;pendingU='';if(r.v==='p')unitDrawer(x)}
}

/* --- الملخص (زي الجدول اللي على اليمين في الشيت) --- */
function sheetHTML(){
  const gm=GM(),cols=[];
  for(const st of STAGES){const gs=[];
    for(const g of GS()){const ps=D.projects.filter(p=>p.group_id===g.id&&p.stage===st);if(!ps.length)continue;
      const us=D.units.filter(u=>ps.some(p=>p.id===u.project_id));const ks=kindsOrder(new Set(us.map(u=>u.kind)));
      gs.push({g,ks:ks.length?ks:['—'],us,ps})}
    if(gs.length)cols.push({st,gs})}
  let h1='<tr><th rowspan="3" class="rh">البيان</th>',h2='<tr>',h3='<tr>';
  for(const c of cols){h1+=`<th colspan="${c.gs.reduce((s,g)=>s+g.ks.length,0)}" class="stg">${STL[c.st]}</th>`;
    for(const g of c.gs){h2+=`<th colspan="${g.ks.length}" class="gh">${esc(g.g.name)}</th>`;for(const k of g.ks)h3+=`<th class="kh">${esc(PL[k]||k)}</th>`}}
  const cells=fn=>cols.map(c=>c.gs.map(g=>g.ks.map(k=>fn(g.us.filter(u=>u.kind===k),g)).join('')).join('')).join('');
  const span=fn=>cols.map(c=>c.gs.map(g=>`<td colspan="${g.ks.length}" class="num tot">${fn(g.us)}</td>`).join('')).join('');
  const z=v=>v?v:'<span class="z">0</span>';
  const body=[
    ['النوع',null],
    ['العدد',us=>`<td class="num">${z(us.length)}</td>`],
    ['الإجمالي','span',us=>us.length],
    ['المباعة',us=>`<td class="num">${z(stats(us).sold)}</td>`],
    ['المحجوزة',us=>`<td class="num">${z(stats(us).res)}</td>`],
    ['المتبقي',us=>`<td class="num b">${z(stats(us).av)}</td>`],
    ['نسبة الإنجاز',us=>`<td class="num">${us.length?pct(stats(us).pr):'—'}</td>`]
  ].filter(r=>r[1]).map(([l,fn,g])=>`<tr><th class="rh">${l}</th>${fn==='span'?span(g):cells(fn)}</tr>`).join('');
  return `<div class="panel scroll"><table class="sum" data-x="ملخص-المشاريع"><thead>${h1}</tr>${h2}</tr>${h3}</tr></thead><tbody>${body}</tbody></table></div>`;
}

const fM=v=>{v=+v||0;return v>=1e6?(Math.round(v/1e4)/100).toLocaleString('en-US')+' مليون':v>=1e3?Math.round(v/1e3).toLocaleString('en-US')+' ألف':f(v)};
const fR=(a,b)=>!b||a===b?fM(a):a>=1e6&&b>=1e6?L((Math.round(a/1e4)/100).toLocaleString('en-US')+'–'+(Math.round(b/1e4)/100).toLocaleString('en-US'))+' مليون':fM(a)+' – '+fM(b);
const seg=s=>`<div class="seg" role="img" aria-label="${s.sold} مباع، ${s.res} محجوز، ${s.av} متاح"><i class="s" style="width:${s.n?s.sold/s.n*100:0}%"></i><i class="r" style="width:${s.n?s.res/s.n*100:0}%"></i></div>`;
function ring(s,cls){const r=50,c=2*Math.PI*r,a=s.n?s.sold/s.n*c:0,b=s.n?s.res/s.n*c:0;
  return `<svg class="ring ${cls||''}" viewBox="0 0 120 120" role="img" aria-label="نسبة الإنجاز ${pct(s.pr)}"><circle cx="60" cy="60" r="${r}" class="rg0"/>
<circle cx="60" cy="60" r="${r}" class="rgs" stroke-dasharray="${a} ${c}" transform="rotate(-90 60 60)"/>
<circle cx="60" cy="60" r="${r}" class="rgr" stroke-dasharray="${b} ${c}" stroke-dashoffset="${-a}" transform="rotate(-90 60 60)"/>
<text x="60" y="60" class="rgt">${pct(s.pr)}</text><text x="60" y="80" class="rgl">نسبة الإنجاز</text></svg>`}
const legend=()=>'<div class="lgd"><span><i class="s"></i>مباع</span><span><i class="r"></i>محجوز</span><span><i class="a"></i>متاح</span></div>';
const SF={stage:'',group:''};
function vSum(){
  const UU=SUN(),T=stats(UU),pm=PMAP(),gm=GM(),sg=SC&&gm[SC];
  const stg=STAGES.map(st=>{const s=stats(UU.filter(u=>(pm[u.project_id]||{}).stage===st));return s.n?`<div class="stgr"><div class="stgl"><b>${STL[st]}</b><span>${s.n} وحدة · إنجاز ${pct(s.pr)}</span></div>${seg(s)}<div class="small">${s.sold} مباع · ${s.res} محجوز · ${s.av} متاح</div></div>`:''}).join('');
  const gcards=SC?'':GS().map(g=>{const us=D.units.filter(u=>(pm[u.project_id]||{}).group_id===g.id);if(!us.length)return'';const s=stats(us);
    const ks=kindsOrder(new Set(us.map(u=>u.kind))).map(k=>{const x=stats(us.filter(u=>u.kind===k));return `<div class="kr"><span>${esc(PL[k]||k)}</span>${seg(x)}<b>${x.sold+x.res}<small>/${x.n}</small></b></div>`}).join('');
    const nps=D.projects.filter(p=>p.group_id===g.id).length;
    return `<div class="gcard"><div class="gch"><div><b>${esc(g.name)}</b><small>${nps} ${nps>2&&nps<11?'مشاريع':'مشروع'}</small></div>${ring(s,'sm')}</div>
<div class="gnum"><span><b>${s.n}</b>وحدة</span><span><b class="cs">${s.sold}</b>مباع</span><span><b class="cr">${s.res}</b>محجوز</span><span><b>${s.av}</b>متاح</span></div>
<div class="krs">${ks}</div>${s.avMin?`<p class="gv">قيمة المتاح: <b>${fR(s.avMin,s.avMax)}</b></p>`:'<p class="gv">لا توجد أسعار للمتاح بعد</p>'}</div>`}).join('');
  const ps=SPS().filter(p=>(!SF.stage||p.stage===SF.stage)&&(SC||!SF.group||p.group_id===SF.group));
  const chip=(k,v,l)=>`<button type="button" class="chip${SF[k]===v?' on':''}" data-k="${k}" data-v="${esc(v)}">${l}</button>`;
  const board=ps.map(p=>{const s=stats(US(p.id)),g=gm[p.group_id];return `<a class="brow" href="${B()}/p/${encodeURIComponent(p.id)}">
<div class="bn"><b>${pname(p)}</b><small>${esc(g?g.name:'')} <span class="badge ${p.stage==='جاهز'?'ok':'uc'}">${esc(p.stage)}</span></small></div>
<div class="bb">${seg(s)}<small>${s.sold} مباع · ${s.res} محجوز · ${s.av} متاح من ${s.n}</small></div>
<div class="bp"><b>${pct(s.pr)}</b><small>إنجاز</small></div>
<div class="bv"><b>${s.avMin?fM(s.avMin):'—'}</b><small>قيمة المتاح</small></div><span class="go" aria-hidden="true">‹</span></a>`}).join('');
  const al=alerts();
  $('pm_main').innerHTML=`<section class="band"><div class="wrap">
<div class="hero2"><div class="ringw">${ring(T,'lg')}</div><div class="hx">
<p class="eye">${sg?'الوضع الحالي لمشاريع '+esc(sg.name):'الوضع الحالي لكل المشاريع'}</p><h2 class="big">اتباع ${T.sold} واتحجز ${T.res} من ${T.n} وحدة</h2>
<p class="lead">المتاح للبيع ${T.av} وحدة، قيمتها ${fR(T.avMin,T.avMax)} حسب الحد الأدنى والأعلى.</p>${legend()}
<div class="stgs">${stg}</div></div></div>
${gcards?`<h2>المجموعات</h2><div class="gcards">${gcards}</div>`:''}
<div class="bhead"><h2>المشاريع</h2><div class="chips no-print">${chip('stage','','الكل')}${STAGES.map(st=>chip('stage',st,st)).join('')}${SC?'':`<span class="sep"></span>${chip('group','','كل المجموعات')}${GS().map(g=>chip('group',g.id,esc(g.name))).join('')}`}</div></div>
<p class="note">اضغط على أي مشروع لفتح تفاصيله وخريطة وحداته.</p>
<div class="board2">${board||'<p class="empty">مفيش مشاريع بالفلتر ده.</p>'}</div>
${al.length?`<h2>تنبيهات على البيانات <span class="cnt">${al.length}</span></h2><p class="note">حاجات محتاجة مراجعة. اضغط على التنبيه لفتح المشروع.</p><div class="panel alerts">${al.map(a=>`<a href="${B()}/p/${encodeURIComponent(a.u.project_id)}">${a.t}</a>`).join('')}</div>`:''}
</div></section>`;
  for(const b of R().querySelectorAll('.chip'))b.onclick=()=>{SF[b.dataset.k]=b.dataset.v;vSum()};
}
function card(p){const s=stats(US(p.id));
  return `<a class="pcard" href="${B()}/p/${encodeURIComponent(p.id)}"><b>${pname(p)}</b><small>${esc(p.descr||[...new Set(US(p.id).map(u=>u.kind))].map(k=>PL[k]||k).join(' و'))}</small>
<div class="prog"><i style="width:${s.n?s.sold/s.n*100:0}%"></i><i class="r" style="width:${s.n?s.res/s.n*100:0}%"></i></div>
<span class="small">${s.sold} مباع${s.res?'، '+s.res+' محجوز':''}، ${s.av} متاح من ${s.n} · ${pct(s.pr)}</span></a>`}

/* --- الحركة الشهرية (زي الجدول اللي على الشمال في الشيت) --- */
function monthsAvail(){const ds=SUN().flatMap(u=>[u.res_date,u.sale_date]).filter(Boolean).sort();
  let a=ds.length?ym(ds[0]):ym(today());const b=ym(today());let s=mPrev(mPrev(mPrev(a)));if(s>'2025-01')s='2025-01';const out=[];for(let m=s;m<=mNext(b)&&out.length<120;m=mNext(m))out.push(m);return{out,first:a,last:b}}
function vMonth(){
  const {out,first,last}=monthsAvail();if(!M.from)M.from=first<last?first:mPrev(last);if(!M.to)M.to=last;if(M.to<M.from)M.to=M.from;
  const months=[];for(let m=M.from;m<=M.to&&months.length<36;m=mNext(m))months.push(m);
  const start=mPrev(M.from),open=mEnd(start);
  const UU=SUN(),by=SC?'project':M.by;
  const ents=STAGES.map(st=>{let e;
    if(by==='group')e=GS().map(g=>({name:g.name,us:UU.filter(u=>{const p=PMAP()[u.project_id];return p&&p.group_id===g.id&&p.stage===st})})).filter(x=>x.us.length);
    else e=SPS().filter(p=>p.stage===st).map(p=>({name:p.name,us:US(p.id)})).filter(x=>x.us.length&&(!M.hide||stats(x.us,open).av+stats(x.us,open).res>0||x.us.some(u=>months.some(m=>ym(newRes(u))===m||ym(newSale(u))===m))));
    return{st,e}}).filter(x=>x.e.length);
  const pm=PMAP(),lab=u=>`${ulabel(u)} ${pref(pm[u.project_id])}`;
  let h1='<tr><th rowspan="2" class="rh">الشهر</th><th rowspan="2" class="rh">البيان</th>',h2='<tr>';
  for(const s of ents){h1+=`<th colspan="${s.e.length+2}" class="stg">${STL[s.st]}</th>`;h2+=s.e.map(e=>`<th class="kh">${esc(e.name)}</th>`).join('')+'<th class="kh tot">الإجمالي</th><th class="kh">التفاصيل</th>'}
  const row=(lbl,cls,fn,det)=>{let r=`<th class="rh ${cls}">${lbl}</th>`;for(const s of ents){let t=0,dl=[];for(const e of s.e){const v=fn(e.us);t+=v.length;if(det)dl.push(...v);r+=`<td class="num ${cls}">${v.length||'<span class="z">·</span>'}</td>`}
    r+=`<td class="num tot ${cls}">${t}</td><td class="det ${cls}">${det?dl.map(u=>`<a href="${B()}/p/${encodeURIComponent(u.project_id)}">${esc(lab(u))}</a>`).join('<br>'):''}</td>`}return r};
  let body='';
  const blk=(title,rows)=>{body+=`<tr class="mb"><th rowspan="3" class="mh">${title}</th>${rows[0]}</tr><tr>${rows[1]}</tr><tr class="me">${rows[2]}</tr>`};
  blk('رصيد سابق<small>حتى '+L(open)+'</small>',[row('محجوز','r',us=>us.filter(u=>asOf(u,open)==='محجوز')),row('مباع','s',us=>us.filter(u=>asOf(u,open)==='مباع')),row('المتبقي','a',us=>us.filter(u=>asOf(u,open)==='متاح'))]);
  for(const m of months){const e=mEnd(m);
    blk(mName(m),[row('محجوز','r',us=>us.filter(u=>ym(newRes(u))===m),1),row('مباع','s',us=>us.filter(u=>ym(newSale(u))===m),1),row('المتبقي','a',us=>us.filter(u=>asOf(u,e)==='متاح'))])}
  const mv=[];for(const u of UU){const r=newRes(u),s=newSale(u);if(r&&r>=M.from+'-01'&&r<=mEnd(M.to))mv.push({d:r,t:'حجز',u});if(s&&s>=M.from+'-01'&&s<=mEnd(M.to))mv.push({d:s,t:'بيع',u})}
  mv.sort((a,b)=>a.d.localeCompare(b.d));
  const MD=months.map(m=>{const e=mEnd(m);return{m,R:UU.filter(u=>ym(newRes(u))===m),S:UU.filter(u=>ym(newSale(u))===m),rem:UU.filter(u=>asOf(u,e)==='متاح').length}});
  const O=stats(UU,open);
  const uchip=(u,c)=>`<a class="uchip" href="${B()}/p/${encodeURIComponent(u.project_id)}"><i class="${c}"></i>${esc(lab(u))}${u.price?` <small>${fM(u.price)}</small>`:''}</a>`;
  const mcards=[...MD].reverse().map(x=>`<div class="mcard"><div class="mch"><b>${mName(x.m)}</b><span>المتاح آخر الشهر <b>${x.rem}</b></span></div>
<div class="mst"><div><b class="cr">${x.R.length}</b><span>اتحجز</span></div><div><b class="cs">${x.S.length}</b><span>اتباع</span></div></div>
<div class="uchips">${x.R.map(u=>uchip(u,'r')).join('')}${x.S.map(u=>uchip(u,'s')).join('')||''}${!x.R.length&&!x.S.length?'<span class="small">مفيش حركة في الشهر ده.</span>':''}</div></div>`).join('')
   +`<div class="mcard op"><div class="mch"><b>الرصيد قبل ${mName(M.from)}</b><span>حتى <bdi>${open}</bdi></span></div><div class="mst"><div><b class="cr">${O.res}</b><span>محجوز</span></div><div><b class="cs">${O.sold}</b><span>مباع</span></div><div><b>${O.av}</b><span>متاح</span></div></div></div>`;
  const opt=sel=>out.map(m=>`<option value="${m}"${m===sel?' selected':''}>${mName(m)}</option>`).join('');
  $('pm_main').innerHTML=`<section class="band"><div class="wrap">
<h2>تقارير المشاريع المشتركة بالأشهر</h2><p class="note">بيتحسب لوحده من تاريخ الحجز وتاريخ البيع لكل وحدة. "محجوز" و"مباع" في الشهر = اللي اتحجز أو اتباع خلال الشهر ده، و"المتبقي" = المتاح في آخر الشهر.</p>
<div class="tools no-print"><label>من شهر<select id="m_f">${opt(M.from)}</select></label><label>إلى شهر<select id="m_t">${opt(M.to)}</select></label>
</div>
<div class="panel chartp"><div class="chh"><b>الحجز والبيع شهريًا</b><div class="lgd"><span><i class="r"></i>اتحجز</span><span><i class="s"></i>اتباع</span><span><i class="ln"></i>المتاح آخر الشهر</span></div></div><div class="mchart" id="m_ch"></div></div>
<h2>شهر بشهر</h2><div class="mcards">${mcards}</div>
<h2>حركة الفترة بالتفصيل</h2><p class="note">لتعديل أي تاريخ أو سعر افتح المشروع.</p>
<div class="panel scroll"><table class="mv" data-x="حركة-الفترة"><thead><tr><th>التاريخ</th><th>الحركة</th><th>المشروع</th><th>الوحدة</th><th class="num">السعر</th><th>المشتري</th></tr></thead><tbody>${mv.map(x=>`<tr><td class="num">${L(x.d)}</td><td><span class="tag ${x.t==='بيع'?'s':'r'}">${x.t}</span></td><td><a href="${B()}/p/${encodeURIComponent(x.u.project_id)}">${pname(pm[x.u.project_id])}</a></td><td>${esc(ulabel(x.u))}</td><td class="num">${x.u.price?f(x.u.price):'—'}</td><td>${esc(x.u.buyer)}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">مفيش حجز أو بيع في الفترة دي.</td></tr>'}</tbody></table></div>
</div></section>`;
  $('m_f').onchange=e=>{M.from=e.target.value;vMonth()};$('m_t').onchange=e=>{M.to=e.target.value;vMonth()};
  chart($('m_ch'),MD);
}
let MO=false,chRO=null;
function chart(el,MD){
  if(chRO)chRO.disconnect();
  const draw=()=>{const W=el.clientWidth,H=280,pt=26,pb=52,px=14;if(!W)return;
    const n=MD.length,mx=Math.max(1,...MD.flatMap(d=>[d.R.length,d.S.length])),rx=Math.max(1,...MD.map(d=>d.rem));
    const cw=(W-2*px)/n,bw=Math.min(34,cw*0.26),y=v=>H-pb-(H-pt-pb)*0.62*v/mx,yl=v=>pt+6+(H-pt-pb)*0.22*(1-v/rx);
    let g='',pts=[];
    for(let i=0;i<n;i++){const d=MD[i],cx=W-px-cw*(i+.5);
      for(const [v,c,dx] of [[d.R.length,'r',-bw*0.55],[d.S.length,'s',bw*0.55]]){const x=cx+dx-bw/2,yy=y(v);
        g+=`<rect x="${x}" y="${yy}" width="${bw}" height="${Math.max(0,H-pb-yy)}" class="b${c}" rx="2"/><text x="${cx+dx}" y="${yy-6}" class="cv">${v}</text>`}
      pts.push([cx,yl(d.rem)]);
      g+=`<text x="${cx}" y="${H-pb+20}" class="cm">${W<520?MON[+d.m.slice(5)-1]:mName(d.m)}</text><text x="${cx}" y="${H-pb+38}" class="cr2">متاح ${d.rem}</text>`}
    const line=pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');
    el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="الحجز والبيع شهريًا"><line x1="${px}" x2="${W-px}" y1="${H-pb}" y2="${H-pb}" class="ax"/>${g}<path d="${line}" class="ln"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" class="lnp"/>`).join('')}</svg>`};
  chRO=new ResizeObserver(draw);chRO.observe(el);draw();
}

/* --- صفحة المشروع (زي ملف الـ PDF) --- */
const UC=[['floor','الدور','t'],['area','المساحة م²','d'],['extra','مساحات إضافية','t'],['parking','الموقف','t'],['direction','الجهة','t'],['deed','رقم الصك','t'],['plot','رقم القطعة','t'],
  ['min_price','الحد الأدنى','n'],['max_price','الحد الأعلى','n']];
function vProject(id){
  const p=PMAP()[id];if(!p){$('pm_main').innerHTML='<section class="band"><div class="wrap"><p class="empty">المشروع ده مش موجود. <a href="${B()}/list">كل المشاريع</a></p></div></section>';return}
  const g=GM()[p.group_id],us=US(p.id),s=stats(us),ed=edit&&!C.RO&&!printing;
  const show=UC.filter(c=>ed||us.some(u=>u[c[0]]!=null&&u[c[0]]!==''));
  const bad=u=>u.price&&u.min_price&&u.status!=='متاح'&&+u.price<+u.min_price;
  const cell=(u,c)=>{const v=u[c[0]];if(ed)return `<td data-l="${c[1]}"><input class="${c[2]==='n'?'pi':c[2]==='d'?'ni':'ti'}" data-f="${c[0]}" ${c[2]!=='t'?'inputmode="decimal"':''} value="${v==null?'':esc(c[2]==='n'?f(v):v)}" aria-label="${c[1]}"></td>`;
    return `<td data-l="${c[1]}" class="${c[2]!=='t'||c[0]==='deed'?'num':''}">${v==null||v===''?'':c[2]==='n'?f(v):c[0]==='deed'?L(esc(v)):esc(v)}</td>`};
  const ro=C.RO||printing;
  const hv=k=>!ro||us.some(u=>u[k]);const H={b:hv('buyer'),r:hv('res_date'),s:hv('sale_date'),n:hv('notes')};
  const rows=us.map(u=>`<tr data-id="${esc(u.id)}" class="st-${u.status==='مباع'?'s':u.status==='محجوز'?'r':'a'}">
<td data-l="الوحدة">${ed?`<span class="kn"><select class="ki" data-f="kind" aria-label="النوع">${KINDS.concat(KINDS.includes(u.kind)?[]:[u.kind]).map(k=>`<option${k===u.kind?' selected':''}>${esc(k)}</option>`).join('')}</select><input class="ni" data-f="no" value="${esc(u.no)}" aria-label="رقم الوحدة"></span>`:`<b>${esc(ulabel(u))}</b>`}</td>
${show.map(c=>cell(u,c)).join('')}
${ro?`<td data-l="الحالة"><span class="tag ${u.status==='مباع'?'s':u.status==='محجوز'?'r':''}">${u.status}</span></td><td data-l="سعر البيع / الحجز" class="num">${u.price?f(u.price):''}${bad(u)?'<span class="tag dn">أقل من الحد الأدنى</span>':''}</td>${H.b?`<td data-l="المشتري">${esc(u.buyer)}</td>`:''}${H.r?`<td data-l="تاريخ الحجز" class="num">${u.res_date?L(u.res_date):''}</td>`:''}${H.s?`<td data-l="تاريخ البيع" class="num">${u.sale_date?L(u.sale_date):''}</td>`:''}`:`<td data-l="الحالة"><select class="si" data-f="status" aria-label="الحالة"${ro?' disabled':''}>${STS.map(x=>`<option${x===u.status?' selected':''}>${x}</option>`).join('')}</select></td>
<td data-l="سعر البيع / الحجز"><input class="pi" data-f="price" inputmode="numeric" placeholder="—" value="${u.price?f(u.price):''}"${ro?' disabled':''} aria-label="سعر البيع أو الحجز">${bad(u)?'<span class="tag dn">أقل من الحد الأدنى</span>':''}</td>
<td data-l="المشتري"><input class="bi" data-f="buyer" value="${esc(u.buyer)}"${ro?' disabled':''} aria-label="المشتري"></td>
<td data-l="تاريخ الحجز"><input type="date" data-f="res_date" value="${u.res_date||''}"${ro||u.status==='متاح'?' disabled':''} aria-label="تاريخ الحجز"></td>
<td data-l="تاريخ البيع"><input type="date" data-f="sale_date" value="${u.sale_date||''}"${u.status!=='مباع'?' disabled':''} aria-label="تاريخ البيع"></td>`}
${H.n?`<td data-l="ملاحظات">${ed?`<input class="ti" data-f="notes" value="${esc(u.notes)}" aria-label="ملاحظات">`:`<span class="small">${esc(u.notes)}</span>`}</td>`:''}
${ed?'<td><button type="button" class="del x ud">حذف</button></td>':''}</tr>`).join('');
  const grid=PV==='grid'&&!printing;
  const fo=['الملحق العلوي','الملحق','الرابع','الثالث','الثاني','الأول','الأرضي'];
  const byF=us.some(u=>u.floor);const grp={};for(const u of us){const k=byF?(u.floor||'بدون دور'):(PL[u.kind]||u.kind);(grp[k]=grp[k]||[]).push(u)}
  const keys=Object.keys(grp).sort((a,b)=>byF?((fo.indexOf(a)+1||50)-(fo.indexOf(b)+1||50)):(KINDS.indexOf(grp[a][0].kind)-KINDS.indexOf(grp[b][0].kind)));
  const tile=u=>{const st=u.status==='مباع'?'s':u.status==='محجوز'?'r':'a';const pv=u.status==='متاح'?(u.min_price?fM(u.min_price):''):(u.price?fM(u.price):u.status);
    return `<button type="button" class="tile t${st}${bad(u)?' bad':''}" data-u="${esc(u.id)}" title="${esc(ulabel(u)+' · '+u.status)}"><b>${esc(ulabel(u))}</b><span>${u.area?esc(u.area)+' م²':'&nbsp;'}</span><span class="tp">${pv||'&nbsp;'}</span></button>`};
  const gridHTML=`<div class="bld${byF?' fl':''}">${keys.map(k=>`<div class="flr"><div class="fll">${esc(k)}<small>${grp[k].length}</small></div><div class="tiles">${grp[k].map(tile).join('')}</div></div>`).join('')||'<p class="empty">لا توجد وحدات بعد.</p>'}</div>`;
  const tableHTML=`<div class="panel scroll"><table class="units pd stack" data-x="${esc('مشروع-'+p.name)}"><thead><tr><th>الوحدة</th>${show.map(c=>`<th class="${c[2]!=='t'?'num':''}">${c[1]}</th>`).join('')}<th>الحالة</th><th>سعر البيع / الحجز</th>${H.b?'<th>المشتري</th>':''}${H.r?'<th>تاريخ الحجز</th>':''}${H.s?'<th>تاريخ البيع</th>':''}${H.n?'<th>ملاحظات</th>':''}${ed?'<th></th>':''}</tr></thead>
<tbody>${rows||`<tr><td colspan="20" class="empty">لا توجد وحدات بعد.${ro?'':' فعّل "تعديل بيانات الوحدات" وأضف وحدات.'}</td></tr>`}</tbody></table></div>`;
  const tot=s.soldV+s.resV+s.avMin,totX=s.soldV+s.resV+s.avMax;
  const st=(l,v,c,cls)=>`<div class="pst ${cls||''}"><span>${l}</span><b>${v}</b><small>${c||'&nbsp;'}</small></div>`;
  $('pm_main').innerHTML=`<section class="band"><div class="wrap">
<p class="no-print crumbs"><a href="${B()}">الملخص</a> ‹ <a href="${B()}/list">المشاريع</a> ‹ ${pname(p)}</p>
<div class="phero"><div class="ringw">${ring(s,'md')}</div><div class="hx">
<p class="eye">${esc(g?g.name:'')} <span class="badge ${p.stage==='جاهز'?'ok':'uc'}">${esc(p.stage)}</span></p>
<h2 class="big">مشروع ${pname(p)}</h2>
<p class="lead">${[p.descr&&esc(p.descr),p.plot&&'قطعة '+L(esc(p.plot)),p.loc&&esc(p.loc),s.n+' وحدة'].filter(Boolean).join(' · ')}</p>
${p.notes?`<p class="pnote">${esc(p.notes)}</p>`:''}
<div class="psts">${st('مباع',s.sold,s.soldV?fM(s.soldV):'','s')}${st('محجوز',s.res,s.resV?fM(s.resV):'','r')}${st('متاح',s.av,s.avMin?fR(s.avMin,s.avMax):'','a')}${tot?st('القيمة الإجمالية',fR(tot,totX),'الفعلي + المتاح'):''}</div>
</div><div class="pact no-print">${p.link?`<a class="btn" href="${esc(p.link)}" target="_blank" rel="noopener">الملف الأصلي (PDF)</a>`:''}${ro?'':'<button type="button" id="pd_pe">تعديل بيانات المشروع</button>'}</div></div>
<div id="pd_form"></div>
<div class="vbar no-print"><div class="seg2" role="tablist"><button type="button" class="${grid?'on':''}" data-v="grid">خريطة الوحدات</button><button type="button" class="${grid?'':'on'}" data-v="table">الجدول التفصيلي</button></div>${legend()}
${!grid&&!ro?`<label class="chk"><input type="checkbox" id="pd_ed"${edit?' checked':''}> تعديل بيانات الوحدات وإضافة وحدات</label>`:''}</div>
${grid?`<p class="note no-print">${ro?'اضغط على أي وحدة لعرض بياناتها كاملة.':'اضغط على أي وحدة لعرض بياناتها وتعديل حالتها وسعرها وتواريخها.'}</p>`+gridHTML:tableHTML}
${!grid&&!ro?`<p class="note no-print">لما تغيّر الحالة لمحجوز أو مباع، التاريخ بيتكتب النهارده تلقائي وتقدر تغيّره. تاريخ الحجز الفاضي في وحدة مباعة معناه إنها كانت محجوزة قبل بداية المتابعة.</p>`:''}
${ed&&!grid?addForm():''}
</div></section>`;
  if(!C.RO){$('pd_pe').onclick=()=>projForm(p);if($('pd_ed'))$('pd_ed').onchange=e=>{edit=e.target.checked;vProject(id)}}
  for(const b of R().querySelectorAll('.seg2 button'))b.onclick=()=>{PV=b.dataset.v;vProject(id)};
  for(const b of R().querySelectorAll('.tile'))b.onclick=()=>unitDrawer(b.dataset.u);
  if(ed&&!grid)wireAdd(p);
}

function unitDrawer(id){
  const u=D.units.find(x=>x.id===id);if(!u)return;const p=PMAP()[u.project_id],ro=C.RO;
  let d=$('pm_drw');if(!d){d=document.createElement('div');d.id='pm_drw';d.className='modal drw';document.body.appendChild(d);
    d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.dx'))closeDrawer()});
    d.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()})}
  const fld=(k,l,t)=>{const v=u[k];const val=v==null?'':t==='n'?f(v):v;
    return `<label class="fld">${l}${ro?`<span class="rv">${val===''?'—':k==='deed'?L(esc(val)):esc(val)}</span>`:`<input data-f="${k}" ${t==='date'?'type="date"':''} ${t==='n'||t==='d'?'inputmode="decimal"':''} value="${esc(val)}"${(k==='res_date'&&u.status==='متاح')||(k==='sale_date'&&u.status!=='مباع')?' disabled':''}>`}</label>`};
  const bad=u.price&&u.min_price&&u.status!=='متاح'&&+u.price<+u.min_price;
  d.innerHTML=`<div class="dbox" data-id="${esc(u.id)}" role="dialog" aria-modal="true" aria-label="${esc(ulabel(u))}">
<div class="dh"><div><small>${pname(p)}</small><h3>${esc(ulabel(u))}</h3></div><button type="button" class="dx x" aria-label="إغلاق">✕</button></div>
<div class="sseg">${STS.map(x=>`<button type="button" class="${x===u.status?'on ':''}k${x==='مباع'?'s':x==='محجوز'?'r':'a'}" data-s="${x}"${ro?' disabled':''}>${x}</button>`).join('')}</div>
${bad?'<p class="err">سعر البيع/الحجز أقل من الحد الأدنى.</p>':''}
<div class="dgrid">${fld('price','سعر البيع / الحجز','n')}${fld('buyer','المشتري','t')}${fld('res_date','تاريخ الحجز','date')}${fld('sale_date','تاريخ البيع','date')}</div>${dealHtml(u,ro)}
<h4>بيانات الوحدة</h4>
<div class="dgrid">${ro?'':`<label class="fld">النوع<select data-f="kind">${KINDS.concat(KINDS.includes(u.kind)?[]:[u.kind]).map(k=>`<option${k===u.kind?' selected':''}>${esc(k)}</option>`).join('')}</select></label>${fld('no','الرقم','t')}`}
${fld('floor','الدور','t')}${fld('area','المساحة م²','d')}${fld('extra','مساحات إضافية','t')}${fld('parking','الموقف','t')}${fld('direction','الجهة','t')}${fld('deed','رقم الصك','t')}${fld('plot','رقم القطعة','t')}${fld('min_price','الحد الأدنى','n')}${fld('max_price','الحد الأعلى','n')}${fld('notes','ملاحظات','t')}</div>
<div class="tools dfoot"><button type="button" class="pri dx">تم</button>${ro?'':'<button type="button" class="del" id="d_del">حذف الوحدة</button>'}<span class="small">${ro?'':'التعديلات بتتحفظ تلقائي.'}</span></div></div>`;
  if(window.__deal)window.__deal.wire(d,()=>unitDrawer(id));
  for(const b of d.querySelectorAll('.sseg button'))b.onclick=()=>{if(needWhy(u,b.dataset.s)){askWhy(u.id,()=>unitDrawer(id));return}applyU(u,'status',b.dataset.s);unitDrawer(id)};
  d.querySelector('.dbox').addEventListener('change',e=>{const t=e.target;if(!t.dataset.f)return;applyU(u,t.dataset.f,t.value);if(t.dataset.f!=='buyer'&&t.dataset.f!=='notes')unitDrawer(id)});
  if($('d_del'))$('d_del').onclick=e=>{const b=e.target;if(!b.classList.contains('c')){b.classList.add('c');b.textContent='متأكد؟ اضغط تاني';return}
    D.units=D.units.filter(x=>x!==u);touch();closeDrawer()};
  d.hidden=false;const f0=d.querySelector('.sseg button:not([disabled]),.dx');if(f0&&!d.contains(document.activeElement))f0.focus();
}
/* بيانات الصفقة (المرحلة التانية): للوحدة المحجوزة أو المباعة. المشاهد بيشوفها من غير تعديل */
function dealHtml(u,ro){
  const DL=window.__deal;if(!TABS||!DL||!DL.on(u.status))return '';
  if(ro&&C&&C.ME&&C.ME.see_deal===false)return '';
  let days=null;const t=u.res_date?Date.parse(String(u.res_date).slice(0,10)+'T00:00:00Z'):NaN;
  if(isFinite(t))days=Math.floor((Date.parse(today()+'T00:00:00Z')-t)/864e5);
  else{const r=window.__ral&&window.__ral.listPM?window.__ral.listPM().find(x=>x.id===u.id):null;if(r)days=r.days}
  return DL.html(u,{ro,days});
}
function closeDrawer(){const d=$('pm_drw');if(d){d.hidden=true;d.innerHTML=''}show();if(needLoad&&!dirty&&!syncing)refresh()}
function addForm(){return `<div class="panel pform no-print"><h3>إضافة وحدات</h3>
<div class="fgrid"><label class="fld">النوع<select id="a_k">${KINDS.map(k=>`<option>${k}</option>`).join('')}</select></label><label class="fld">العدد<input id="a_n" inputmode="numeric" value="1"></label>
<label class="fld">يبدأ الترقيم من<input id="a_s" inputmode="numeric" placeholder="تلقائي"></label><label class="fld">الدور<input id="a_fl"></label><label class="fld">المساحة م²<input id="a_ar" inputmode="decimal"></label>
<label class="fld">الحد الأدنى<input id="a_mn" inputmode="numeric"></label><label class="fld">الحد الأعلى<input id="a_mx" inputmode="numeric"></label></div>
<div class="tools"><button type="button" class="pri" id="a_go">إضافة</button><span class="small" id="a_m"></span></div>
<details><summary>لصق من Excel</summary><p class="note">الأعمدة بالترتيب: النوع، الرقم، الدور، المساحة، مساحات إضافية، الموقف، الجهة، رقم الصك، رقم القطعة، الحد الأدنى، الحد الأعلى، الحالة، سعر البيع.</p>
<textarea id="a_p" placeholder="الصق الصفوف هنا"></textarea><div class="tools" style="margin-top:8px"><button type="button" id="a_pg">إضافة الصفوف</button><span class="small" id="a_pm"></span></div></details></div>`}
function nextNo(pid,k){return Math.max(0,...US(pid).filter(u=>u.kind===k).map(u=>parseInt(dig(u.no))||0))+1}
const maxSort=()=>Math.max(0,...D.units.map(u=>+u.sort||0));
function blankU(p,k,no){return{id:nid('u'),project_id:p.id,sort:0,kind:k,no:String(no),floor:'',area:null,extra:'',parking:'',direction:'',deed:'',plot:'',min_price:null,max_price:null,status:'متاح',price:null,buyer:'',res_date:null,sale_date:null,notes:''}}
function wireAdd(p){
  $('a_go').onclick=()=>{const k=$('a_k').value,n=Math.min(300,num($('a_n').value)||1);let no=num($('a_s').value)||nextNo(p.id,k);let s=maxSort();
    for(let i=0;i<n;i++){const u=blankU(p,k,no++);u.sort=++s;u.floor=$('a_fl').value.trim();u.area=dec($('a_ar').value);u.min_price=num($('a_mn').value);u.max_price=num($('a_mx').value);D.units.push(u)}
    touch();msg=`تمت إضافة ${n} وحدة.`;show()};
  $('a_pg').onclick=()=>{const lines=$('a_p').value.split(/\r?\n/).map(l=>l.split('\t').map(c=>c.trim())).filter(c=>c.length>=2&&c.some(Boolean));let s=maxSort(),n=0;
    for(const c of lines){const k=KINDS.find(x=>(c[0]||'').includes(x))||'شقة';if(/النوع|نوع/.test(c[0]||''))continue;
      const u=blankU(p,k,c[1]||nextNo(p.id,k));u.sort=++s;u.floor=c[2]||'';u.area=dec(c[3]);u.extra=c[4]||'';u.parking=c[5]||'';u.direction=c[6]||'';u.deed=dig(c[7]||'').replace(/\s/g,'');u.plot=c[8]||'';
      u.min_price=num(c[9]);u.max_price=num(c[10]);const st=STS.find(x=>(c[11]||'').includes(x.slice(0,3)));if(st)u.status=st;u.price=num(c[12]);if(u.status!=='متاح'&&!u.res_date)u.res_date=null;
      D.units.push(u);n++}
    $('a_pm').textContent=n?'':'مفيش صفوف صالحة.';if(n){touch();msg=`تمت إضافة ${n} وحدة من Excel.`;show()}};
}
function onUnit(e){
  const t=e.target,tr=t.closest('tr[data-id]');if(!tr||!t.dataset.f)return;const u=D.units.find(x=>x.id===tr.dataset.id);if(!u)return;
  if(t.dataset.f==='status'&&needWhy(u,t.value)){t.value=u.status;askWhy(u.id,show);return}
  applyU(u,t.dataset.f,t.value);if(t.dataset.f==='status')show();
}
/* الوحدة المحجوزة أو المباعة لما ترجع متاحة: سبب إجباري (ev.js) بيتحفظ مع الحالة في نفس الحفظ */
function needWhy(u,v){return !C.RO&&v==='متاح'&&u.status!=='متاح'&&!!(window.__ev&&window.__ev.need())}
function askWhy(id,after){
  const u0=D.units.find(x=>x.id===id);if(!u0)return;
  window.__ev.ask({what:((PMAP()[u0.project_id]||{}).name||'')+' · '+ulabel(u0),from:u0.status}).then(r=>{
    const u=D.units.find(x=>x.id===id);
    if(r!=null&&u&&u.status!=='متاح'){applyU(u,'status','متاح');u.cancel_reason=r;touch()}
    after()});
}
function applyU(u,k,v){
  if(C.RO)return;
  if(window.__deal&&(k==='bank_sel'||window.__deal.KEYS.includes(k))){window.__deal.apply(u,k,v);touch();return}
  if(k==='status'){const o=u.status;if(o===v)return;u.status=v;u.cancel_reason=null;
    if(v==='متاح'){u.res_date=null;u.sale_date=null;if(window.__deal)window.__deal.clear(u)}
    else if(v==='محجوز'){u.sale_date=null;if(!u.res_date)u.res_date=today()}
    else if(v==='مباع'){if(!u.sale_date)u.sale_date=today();if(o==='متاح'&&!u.res_date)u.res_date=u.sale_date}
    touch();return}
  if(k==='price'||k==='min_price'||k==='max_price')u[k]=num(v);
  else if(k==='area')u[k]=dec(v);
  else if(k==='sale_date'){const o=u.sale_date;u.sale_date=v||null;if(u.res_date&&(u.res_date===o||(u.sale_date&&u.res_date>u.sale_date)))u.res_date=u.sale_date}
  else if(k==='res_date'){u.res_date=v||null;if(u.res_date&&u.sale_date&&u.res_date>u.sale_date)u.sale_date=u.res_date}
  else if(k==='deed')u[k]=dig(v).trim().slice(0,40);
  else u[k]=v.slice(0,200);
  touch();
}
function wireMain(){
  const m=$('pm_main');
  m.addEventListener('change',e=>{if(e.target.closest('table.pd')){onUnit(e);const t=e.target;if(t.dataset.f==='kind'||/price/.test(t.dataset.f||'')||t.type==='date')show()}});
  m.addEventListener('click',e=>{const b=e.target.closest('.ud');if(!b)return;
    if(!b.classList.contains('c')){b.classList.add('c');b.textContent='تأكيد الحذف';setTimeout(()=>{if(b.isConnected){b.classList.remove('c');b.textContent='حذف'}},4000);return}
    const id=b.closest('tr').dataset.id;D.units=D.units.filter(u=>u.id!==id);touch();show()});
}

/* --- قائمة المشاريع والمجموعات --- */
function vList(){
  const ro=C.RO;
  const html=SGS().map(g=>{const ps=PS().filter(p=>p.group_id===g.id);
    return `<div class="pgrp"><div class="ghd"><b class="pgn">${esc(g.name)}</b>${ro?'':`<button type="button" class="x ge" data-g="${esc(g.id)}">تعديل المجموعة</button>`}</div>
${STAGES.map(st=>{const x=ps.filter(p=>p.stage===st);return x.length?`<p class="small">${STL[st]}</p><div class="pcards">${x.map(card).join('')}</div>`:''}).join('')||'<p class="small">مفيش مشاريع في المجموعة دي.</p>'}</div>`}).join('');
  $('pm_main').innerHTML=`<section class="band"><div class="wrap"><h2>المشاريع</h2><p class="note">اضغط على المشروع لعرض تفاصيله.</p>
${ro?'':'<div class="tools no-print"><button type="button" class="pri" id="l_np">+ مشروع جديد</button><button type="button" id="l_ng">+ مجموعة جديدة</button></div>'}
<div id="pd_form"></div>${html||'<p class="empty">لا توجد مجموعات بعد.</p>'}
${C.OWN?'<h2>سجل التعديلات</h2><p class="note">آخر التعديلات على متابعة المشاريع (لصاحب البرنامج فقط).</p><div class="tools no-print"><button type="button" id="l_au">عرض السجل</button></div><div class="panel scroll" id="l_aud"></div>':''}
</div></section>`;
  if(!ro){$('l_np').onclick=()=>projForm(null);$('l_ng').onclick=()=>groupForm(null);
    for(const b of R().querySelectorAll('.ge'))b.onclick=()=>groupForm(GM()[b.dataset.g])}
  if($('l_au'))$('l_au').onclick=loadAudit;
}
function groupForm(g){
  $('pd_form').innerHTML=`<div class="panel pform"><h3>${g?'تعديل المجموعة':'مجموعة جديدة'}</h3><div class="fgrid">
<label class="fld">اسم المجموعة<input id="g_n" value="${esc(g?g.name:'')}" placeholder="مثال: موافقة + خالد"></label><label class="fld">الترتيب<input id="g_s" inputmode="numeric" value="${g?g.sort:D.groups.length+1}"></label></div>
<p class="err" id="g_e"></p><div class="tools"><button type="button" class="pri" id="g_sv">حفظ</button><button type="button" id="g_c">إلغاء</button>${g?'<button type="button" class="del" id="g_d">حذف المجموعة</button>':''}</div></div>`;
  $('pd_form').scrollIntoView({behavior:'smooth',block:'start'});
  $('g_c').onclick=()=>{$('pd_form').innerHTML=''};
  $('g_sv').onclick=()=>{const n=$('g_n').value.trim().slice(0,80);if(!n)return $('g_e').textContent='اكتب اسم المجموعة.';
    if(g){g.name=n;g.sort=num($('g_s').value)||0}else D.groups.push({id:nid('g'),name:n,sort:num($('g_s').value)||0});touch();msg='تم حفظ المجموعة.';show()};
  if(g)$('g_d').onclick=()=>{if(D.projects.some(p=>p.group_id===g.id))return $('g_e').textContent='المجموعة فيها مشاريع. انقل المشاريع لمجموعة تانية أو احذفها الأول.';
    D.groups=D.groups.filter(x=>x!==g);touch();show()};
}
function projForm(p){
  if(!D.groups.length){groupForm(null);return}
  $('pd_form').innerHTML=`<div class="panel pform"><h3>${p?'تعديل بيانات المشروع':'مشروع جديد'}</h3><div class="fgrid">
<label class="fld">اسم المشروع<input id="p_n" value="${esc(p?p.name:'')}" placeholder="مثال: يذبل 11"></label>
<label class="fld">المجموعة<select id="p_g">${GS().map(g=>`<option value="${esc(g.id)}"${(p?p.group_id===g.id:g.id===SC)?' selected':''}>${esc(g.name)}</option>`).join('')}</select></label>
<label class="fld">المرحلة<select id="p_st">${STAGES.map(s=>`<option${p&&p.stage===s?' selected':''}>${s}</option>`).join('')}</select></label>
<label class="fld">رقم القطعة<input id="p_pl" value="${esc(p?p.plot:'')}"></label><label class="fld">الموقع<input id="p_lc" value="${esc(p?p.loc:'')}"></label>
<label class="fld">الوصف<input id="p_ds" value="${esc(p?p.descr:'')}" placeholder="مثال: عمارة 14 شقة"></label>
<label class="fld">رابط الملف الأصلي (اختياري)<input id="p_lk" class="ltr" value="${esc(p?p.link:'')}" placeholder="https://drive.google.com/..."></label>
<label class="fld">الترتيب<input id="p_so" inputmode="numeric" value="${p?p.sort:(Math.max(0,...D.projects.map(x=>x.sort))+1)}"></label>
<label class="fld">ملاحظات<input id="p_nt" value="${esc(p?p.notes:'')}"></label></div>
<p class="err" id="p_e"></p><div class="tools"><button type="button" class="pri" id="p_sv">${p?'حفظ':'إضافة المشروع'}</button><button type="button" id="p_c">إلغاء</button>${p?'<button type="button" class="del" id="p_d">حذف المشروع وكل وحداته</button>':''}</div></div>`;
  $('pd_form').scrollIntoView({behavior:'smooth',block:'start'});
  $('p_c').onclick=()=>{$('pd_form').innerHTML=''};
  $('p_sv').onclick=()=>{const n=$('p_n').value.trim().slice(0,80);if(!n)return $('p_e').textContent='اكتب اسم المشروع.';
    const lk=$('p_lk').value.trim();if(lk&&!/^https?:\/\//i.test(lk))return $('p_e').textContent='الرابط لازم يبدأ بـ https://';
    const isNew=!p;if(!p){p={id:nid('p'),group_id:'',name:'',stage:'جاهز',plot:'',loc:'',descr:'',link:'',notes:'',sort:0};D.projects.push(p)}
    Object.assign(p,{name:n,group_id:$('p_g').value,stage:$('p_st').value,plot:$('p_pl').value.trim(),loc:$('p_lc').value.trim(),descr:$('p_ds').value.trim().slice(0,160),link:lk,notes:$('p_nt').value.trim().slice(0,300),sort:num($('p_so').value)||0});
    touch();msg='تم حفظ المشروع.';if(isNew){edit=true;go(BG(TABS&&!twinG(GM()[p.group_id]||{id:''})?p.group_id:SC)+'/p/'+encodeURIComponent(p.id))}else show()};
  if(p)$('p_d').onclick=e=>{const b=e.target;if(!b.classList.contains('c')){b.classList.add('c');b.textContent='متأكد؟ اضغط تاني للحذف';return}
    D.units=D.units.filter(u=>u.project_id!==p.id);D.projects=D.projects.filter(x=>x!==p);touch();go(B()+'/list')};
}
const FN={name:'الاسم',group_id:'المجموعة',stage:'المرحلة',plot:'القطعة',loc:'الموقع',descr:'الوصف',link:'الرابط',notes:'ملاحظات',sort:'الترتيب',kind:'النوع',no:'الرقم',floor:'الدور',area:'المساحة',extra:'مساحات إضافية',parking:'الموقف',direction:'الجهة',deed:'رقم الصك',min_price:'الحد الأدنى',max_price:'الحد الأعلى',status:'الحالة',price:'السعر',buyer:'المشتري',res_date:'تاريخ الحجز',sale_date:'تاريخ البيع',pay_type:'طريقة الدفع',bank:'البنك',deposit:'دفع العربون',marketer:'المسوّق',delay_reason:'سبب التأخير'};
async function loadAudit(){
  const el=$('l_aud');el.innerHTML='<p class="empty">…</p>';
  try{const rows=C.chk(await C.sb.from('audit_log').select('*').in('tbl',Object.values(TBL)).order('at',{ascending:false}).limit(300));const pm=PMAP();
    const act={INSERT:'إضافة',UPDATE:'تعديل',DELETE:'حذف'};
    el.innerHTML=`<table class="audit"><thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>العنصر</th><th>التفاصيل</th></tr></thead><tbody>${rows.map(r=>{const x=r.new_row||r.old_row||{};
      const what=r.tbl==='pm_units'?`${pname(pm[x.project_id])||''} · ${esc(ulabel(x))}`:r.tbl==='pm_projects'?'مشروع '+esc(x.name):'مجموعة '+esc(x.name);let det='';
      if(r.action==='UPDATE')for(const k in FN){const a=r.old_row&&r.old_row[k],b=r.new_row&&r.new_row[k];if(String(a??'')!==String(b??''))det+=`<span class="ch">${FN[k]}: ${L(esc(a??'—'))} ← ${L(esc(b??'—'))}</span>`}
      return `<tr><td class="num">${L(new Date(r.at).toLocaleString('en-GB',{dateStyle:'short',timeStyle:'short'}))}</td><td>${esc(r.user_name||'النظام')}</td><td>${act[r.action]||r.action}</td><td>${what}</td><td class="det">${det}</td></tr>`}).join('')||'<tr><td colspan="5" class="empty">لا توجد تعديلات بعد.</td></tr>'}</tbody></table>`;
  }catch(e){el.innerHTML=`<p class="empty">${esc(C.ar(e))}</p>`}
}

/* ---------- الحفظ أونلاين ---------- */
const row=(t,o)=>{const r={};for(const c of COLS[t])r[c]=o[c]===undefined?null:o[c];return r};
async function load(){
  const q=t=>C.sb.from(TBL[t]).select(COLS[t].join(',')).range(0,19999);
  const [g,p,u]=await Promise.all([q('groups'),q('projects'),q('units')]);
  D={groups:C.chk(g),projects:C.chk(p),units:C.chk(u)};
  for(const x of D.units){if(x.area!=null)x.area=+x.area;for(const k of['min_price','max_price','price','sort'])if(x[k]!=null)x[k]=+x[k]}
  base={groups:{},projects:{},units:{}};for(const t in D)for(const x of D[t])base[t][x.id]=JSON.stringify(row(t,x));
}
function touch(){dirty=true;msg='';clearTimeout(timer);timer=setTimeout(sync,600);bar()}
async function sync(){
  clearTimeout(timer);if(C.RO){dirty=false;return}
  if(syncing){again=true;return}
  syncing=true;bar();
  try{
    const ch={},del={};
    for(const t of['groups','projects','units']){const rows=D[t].map(x=>row(t,x)),ids=new Set(rows.map(r=>r.id));
      ch[t]=rows.filter(r=>base[t][r.id]!==JSON.stringify(r));del[t]=Object.keys(base[t]).filter(id=>!ids.has(id))}
    for(const t of['groups','projects','units'])for(let i=0;i<ch[t].length;i+=500)C.chk(await C.sb.from(TBL[t]).upsert(ch[t].slice(i,i+500)));
    for(const t of['units','projects','groups'])if(del[t].length)C.chk(await C.sb.from(TBL[t]).delete().in('id',del[t]));
    for(const t in ch){for(const r of ch[t])base[t][r.id]=JSON.stringify(r);for(const id of del[t])delete base[t][id]}
    err='';
  }catch(e){err='تعذّر الحفظ: '+C.ar(e)+' (تغييراتك لسه موجودة، اضغط إعادة المحاولة)'}
  syncing=false;
  if(again){again=false;return sync()}
  if(!err){dirty=false;if(needLoad)refresh()}
  bar();
}
const busy=()=>{const a=document.activeElement;return a&&R().contains(a)&&a.matches('input,select,textarea')};
async function refresh(){
  if(dirty||syncing||($('pm_drw')&&!$('pm_drw').hidden)){needLoad=true;return}
  needLoad=false;try{await load()}catch(e){return}
  navTabs();
  if(!busy()&&!(($('pd_form')||{}).innerHTML))show();
}
let rt=null;const kick=()=>{clearTimeout(rt);rt=setTimeout(refresh,700)};
function subscribe(){
  if(chan)C.sb.removeChannel(chan);
  chan=C.sb.channel('pm');for(const t of Object.values(TBL))chan.on('postgres_changes',{event:'*',schema:'public',table:t},kick);
  chan.subscribe(s=>{live=s==='SUBSCRIBED';bar()});
}
async function init(){
  try{await load();loaded=true;subscribe();navTabs()}
  catch(e){const m=(e&&(e.message||''))+' '+(e&&e.code||'');
    loadErr=/pm_|42P01|PGRST20|schema cache|does not exist/i.test(m)?
      (C.ME.role==='admin'?'قسم "متابعة المشاريع" محتاج تشغيل ملف التحديث (pm_setup.sql) مرة واحدة في Supabase. افتح <a href="https://supabase.com/dashboard/project/xthbcpedtdwuxklrtfrg/sql/new" target="_blank" rel="noopener">محرر SQL</a> والصق الملف واضغط Run، وبعدين اعمل تحديث للصفحة.':'القسم ده لسه بيتجهز. كلّم مدير البرنامج.')
      :esc(C.ar(e))+' <button type="button" onclick="location.reload()">إعادة المحاولة</button>'}
  show();
}
addEventListener('beforeprint',()=>{if(C&&!R().hidden&&route().v==='p'){printing=true;show()}});
addEventListener('afterprint',()=>{if(printing){printing=false;show()}});
addEventListener('beforeunload',e=>{if(dirty||syncing){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&loaded)refresh()});
function openP(pid,uid){const p=PMAP()[pid];if(!p)return;const tg=TABS?TG():[];const gid=tg.some(g=>g.id===p.group_id)?p.group_id:SC;
  if(uid){PV='grid';pendingU=uid}go(BG(gid)+'/p/'+encodeURIComponent(pid))}
window.PM={mount(ctx){C=ctx;TABS=true;init()},show(){if(C)show()},busy:()=>dirty||syncing,sync:()=>sync(),
  scope:()=>SC,tabs:()=>TABS,
  openProject:pid=>{if(C&&loaded)openP(pid)},
  openUnit:uid=>{if(!C||!loaded)return;const u=D.units.find(x=>x.id===uid);if(u)openP(u.project_id,uid)}};
})();
