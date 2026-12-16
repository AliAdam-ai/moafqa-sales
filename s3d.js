/* قسم العرض ثلاثي الأبعاد فوق تبويبي المتابعة. بيقرأ البيانات بس، ومش بيغيّر أي حاجة. */
(function(){
'use strict';
const VK=['فيلا','تاون هاوس','دوبلكس','أرض','عمارة'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=n=>Math.round(+n||0).toLocaleString('en-US');
const L=x=>'<bdi dir="ltr">'+x+'</bdi>';
const dig=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const cmp=(a,b)=>(a<b?-1:a>b?1:0);
const LEG='<span><i style="background:#B0843E"></i>مباع</span><span><i style="background:repeating-linear-gradient(135deg,#D0A35C 0 3px,#3a3127 3px 6px)"></i>محجوز</span><span><i style="border:1px solid #b9b0a3"></i>متاح</span>';
const col=s=>s==='مباع'?'sold':s==='محجوز'?'res':'av';
function floorOf(desc){if(/أرضي/.test(desc))return 0;if(/ثالث/.test(desc))return 3;if(/ثاني/.test(desc))return 2;if(/أول/.test(desc))return 1;return null}
const FLR={'الأرضي':0,'أرضي':0,'الأول':1,'الثاني':2,'الثالث':3,'الرابع':4,'الخامس':5,'السادس':6,'السابع':7,'الثامن':8,'التاسع':9,'العاشر':10,'الملحق العلوي':50,'ملحق':50,'السطح':50};
function floorNo(u){const s=String(u.floor||'').trim();if(!s)return null;if(s in FLR)return FLR[s];const n=parseInt(dig(s),10);return isFinite(n)?n:null}
const rows=t=>{const x=window.__sbx&&window.__sbx.cache&&window.__sbx.cache[t];return x?[...x.rows.values()]:[]};
const DAY=86400000,pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const since=ds=>{if(!ds)return null;const a=Date.parse(String(ds).slice(0,10)+'T00:00:00Z'),b=Date.parse(today()+'T00:00:00Z');return isFinite(a)?Math.max(0,Math.floor((b-a)/DAY)):null};
function resLog(tbl,id){let best=null;for(const a of rows('audit_log')){if(a.tbl!==tbl||String(a.row_id)!==String(id)||!a.new_row)continue;
  const n=a.new_row.status,o=a.old_row&&a.old_row.status;if(n==='محجوز'&&o!=='محجوز'&&(!best||a.at>best))best=a.at}return best?String(best).slice(0,10):null}
/* تاريخ حجز وحدة في تبويب يذبل: من نفس الوحدة في متابعة المشاريع (نفس رقم المشروع ونفس القطعة)، ولو مش موجود من سجل التعديلات */
function pmResDate(u){
  const T=window.__sbx&&window.__sbx.twin&&window.__sbx.twin(),pid=T&&T.o2p[u.id];if(pid==null)return null;
  const m=rows('pm_units').find(x=>x.id===pid);return m&&m.res_date?String(m.res_date).slice(0,10):null;
}
const num=v=>{const n=parseFloat(dig(v));return isFinite(n)?n:0};
/* صافي ربح الوحدة بنفس حسابات ملف الأسعار المقترحة: سعي 2.5% من السعر، وإشراف 20% من الربح بعد السعي */
function unitNet(price,cost){const comm=price*0.025,pr=price-cost-comm,sup=pr*0.2;return {comm,pr,sup,net:pr-sup}}
window.__unitNet=unitNet;
let ME=null;
/* ألوان التلوين حسب مقياس: تدرج لون واحد للكميات، ولونين ورمادي في النص للربح والخسارة */
const RAMP={ppm:['#5a4528','#8a6735','#b0843e','#d6ac69','#f2d9a8'],days:['#5a2433','#86304b','#b33e63','#dc5f85','#f59ab3']};
const DIV={neg:'#c4466e',mid:'#8a8378',pos:'#1fb0bd'};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),toH=a=>'#'+a.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const A=hx(a),B=hx(b);return toH(A.map((x,i)=>x+(B[i]-x)*t))};
function ramp(cs,t){t=Math.min(1,Math.max(0,t));const n=cs.length-1,i=Math.min(n-1,Math.floor(t*n));return mix(cs[i],cs[i+1],t*n-i)}
const MODES={st:'الحالة',ppm:'سعر المتر',net:'صافي الربح',days:'أيام الحجز'};
function paint(lots,mode){
  const all=lots.flatMap(l=>l.units);
  for(const u of all){delete u.hex;u.tip=u.tip0}
  if(mode==='st')return LEG;
  const vals=all.map(u=>u.m&&u.m[mode]).filter(v=>v!=null&&isFinite(v));
  const none='<span><i style="border:1px solid #b9b0a3"></i>من غير قيمة</span>';
  if(!vals.length){return '<span>'+(mode==='net'?'مفيش تكاليف متسجلة للوحدات دي.':mode==='days'?'مفيش وحدات محجوزة دلوقتي.':'مفيش مساحات متسجلة.')+'</span>'}
  const lo=Math.min(...vals),hi=Math.max(...vals);
  for(const u of all){const v=u.m&&u.m[mode];if(v==null||!isFinite(v))continue;
    if(mode==='net'){const t=x=>.4+.6*Math.min(1,x);u.hex=v<0?mix(DIV.mid,DIV.neg,t(lo<0?v/lo:1)):v>0?mix(DIV.mid,DIV.pos,t(hi>0?v/hi:1)):DIV.mid}
    else u.hex=ramp(RAMP[mode],hi>lo?(v-lo)/(hi-lo):1);
    u.tip=u.tip0+'<br><b>'+MODES[mode]+': '+(mode==='days'?L(f(v))+' يوم':mode==='ppm'?L(f(v))+' ريال/م²':L((v<0?'−':'')+f(Math.abs(v)))+' ريال'+(u.m.pct!=null?' ('+L((u.m.pct*100).toFixed(1)+'%')+' من التكلفة)':''))+'</b>'}
  const fmt=v=>mode==='days'?f(v)+' يوم':mode==='ppm'?f(v):(v<0?'−':'')+f(Math.abs(v));
  if(lo===hi)return '<span><i style="background:'+(mode==='net'?(lo<0?DIV.neg:DIV.pos):RAMP[mode][4])+'"></i>'+L(fmt(lo))+(mode==='ppm'?' ريال/م²':'')+'</span>'+none;
  if(mode==='net')return '<span class="rg"><b>خسارة '+L(fmt(lo))+'</b><i class="ramp" style="background:linear-gradient(to left,'+DIV.neg+','+DIV.mid+','+DIV.pos+')"></i><b>ربح '+L(fmt(hi))+'</b></span>'+none;
  return '<span class="rg"><b>'+L(fmt(lo))+'</b><i class="ramp" style="background:linear-gradient(to left,'+RAMP[mode].join(',')+')"></i><b>'+L(fmt(hi))+(mode==='ppm'?' ريال/م²':'')+'</b></span>'+none;
}

/* متابعة بيع مشاريع يذبل */
function lotsOld(){
  const ps=rows('projects').sort((a,b)=>a.no-b.no),us=rows('units').sort((a,b)=>(a.sort||0)-(b.sort||0)||cmp(a.id,b.id));
  const T={sold:0,res:0,av:0},CO={};rows('unit_costs').forEach(c=>{if(c&&c.id!=null&&isFinite(+c.cost))CO[c.id]=+c.cost});
  const lots=ps.map(p=>{const pu=us.filter(u=>u.project_id===p.id),cnt={};let seq=0;
    const hasShop=pu.some(u=>u.kind==='محل'||u.kind==='مكتب'),o={sold:0,res:0,av:0};
    const pn=((window.__ynm&&window.__ynm(p))||p.name)?esc(((window.__ynm&&window.__ynm(p))||p.name)):'مشروع '+p.no;
    const units=pu.map(u=>{cnt[u.kind]=(cnt[u.kind]||0)+1;const nm=u.kind+' '+cnt[u.kind];
      let fl=null;if(!VK.includes(u.kind)){fl=floorOf(u.descr||'');if(fl==null){if(u.kind==='محل'||u.kind==='مكتب')fl=0;else{fl=(hasShop?1:0)+Math.floor(seq/5);seq++}}}
      const s=u.status||'متاح',c=col(s);o[c]++;T[c]++;
      const d=+u.actual?(+u.actual)-(+u.p5):null;
      const tip='<b>'+pn+' · '+esc(nm)+'</b>'+(u.descr?'<br>'+esc(u.descr):'')+'<br>سعر 5%: '+L(f(u.p5))+(+u.actual?'<br>الفعلي: '+L(f(u.actual))+(d>0?'<br>هامش '+L('+'+f(d)):d<0?'<br>عجز '+L('−'+f(-d)):''):'')+'<br>الحالة: '+esc(s)+(u.buyer?'<br>المشتري: '+esc(u.buyer):'');
      const price=(s==='مباع'||s==='محجوز')&&+u.actual?+u.actual:+u.p5||0,cost=CO[u.id],m={ppm:+u.area?price/+u.area:null,net:null,pct:null,days:null};
      if(cost!=null&&price){const r=unitNet(price,cost);m.net=r.net;m.pct=cost?r.net/cost:null}
      if(s==='محجوز')m.days=since((u.res_date?String(u.res_date).slice(0,10):null)||pmResDate(u)||resLog('units',u.id));
      return {kind:u.kind,floor:fl,c,tip,tip0:tip,id:u.id,m}});
    return {key:p.id,label:pn,sub:L(o.sold)+' مباع · '+L(o.res)+' محجوز · '+L(o.av)+' متاح',units}});
  return {lots,T,n:us.length};
}
/* متابعة المشاريع */
function lotsPM(){
  const gs=rows('pm_groups').sort((a,b)=>(a.sort||0)-(b.sort||0)),go={},gm={};gs.forEach((g,i)=>{go[g.id]=i;gm[g.id]=g});
  const sc=window.PM&&window.PM.scope?window.PM.scope():'';
  const ps=rows('pm_projects').filter(p=>!sc||p.group_id===sc).sort((a,b)=>((go[a.group_id]??999)-(go[b.group_id]??999))||(a.sort||0)-(b.sort||0)||String(a.name).localeCompare(String(b.name),'ar',{numeric:true}));
  const pids=new Set(ps.map(p=>p.id)),all=rows('pm_units').filter(u=>pids.has(u.project_id)),T={sold:0,res:0,av:0};
  const lots=ps.map(p=>{const us=all.filter(u=>u.project_id===p.id).sort((a,b)=>(+a.sort||0)-(+b.sort||0)||cmp(a.id,b.id));
    const tower=us.filter(u=>!VK.includes(u.kind)),any=tower.some(u=>floorNo(u)!=null);let seq=0;
    const used=[...new Set(tower.map(floorNo).filter(x=>x!=null))].sort((a,b)=>a-b),rank={};used.forEach((x,i)=>rank[x]=i);
    const o={sold:0,res:0,av:0};
    const pn=/^[\x00-\x7F\s\-\/]+$/.test(p.name)?L(esc(p.name)):esc(p.name);
    const units=us.map(u=>{let fl=null;if(!VK.includes(u.kind)){const n=floorNo(u);if(n!=null)fl=rank[n];else if(any)fl=0;else{fl=Math.floor(seq/5);seq++}}
      const c=col(u.status);o[c]++;T[c]++;
      const pr=u.status!=='متاح'&&u.price?'السعر: '+L(f(u.price)):(u.min_price?'الحد الأدنى: '+L(f(u.min_price))+(u.max_price&&u.max_price!==u.min_price?'<br>الحد الأعلى: '+L(f(u.max_price)):''):'');
      const tip='<b>'+pn+' · '+esc(u.kind)+' '+esc(u.no)+'</b>'+(u.floor?' · '+esc(u.floor):'')+(u.area?'<br>المساحة: '+L(u.area)+' م²':'')+'<br>الحالة: '+esc(u.status)+(pr?'<br>'+pr:'')+(u.buyer?'<br>المشتري: '+esc(u.buyer):'');
      const pp=u.status!=='متاح'&&+u.price?+u.price:(+u.min_price||+u.price||0),ar=num(u.area);
      const m={ppm:ar&&pp?pp/ar:null,days:u.status==='محجوز'?since(u.res_date||resLog('pm_units',u.id)):null};
      return {kind:u.kind,floor:fl,c,tip,tip0:tip,id:u.id,m}});
    return {key:p.id,group:(gm[p.group_id]||{}).name||'بدون مجموعة',label:pn,sub:L(o.sold)+' مباع · '+L(o.res)+' محجوز · '+L(o.av)+' متاح',units}});
  return {lots,T,n:all.length};
}
const V={old:{t:['projects','units','unit_costs','audit_log','pm_projects','pm_units'],build:lotsOld,scene:null,sec:null,dirty:true,modes:['st','ppm','net','days']},pm:{t:['pm_groups','pm_projects','pm_units','audit_log'],build:lotsPM,scene:null,sec:null,dirty:true,modes:['st','ppm','days']}};
const LS='s3d_mode_';
for(const k in V){let m='st';try{m=localStorage.getItem(LS+k)||'st'}catch(e){}V[k].mode=V[k].modes.includes(m)?m:'st'}
const fh=k=>!!(window.__feat&&window.__feat.hid(k));
const allowed=k=>V[k].modes.filter(m=>m!=='net'||!fh('net'));
function ctl(k){const v=V[k],box=v.sec&&v.sec.querySelector('.s3m');if(!box)return;const ms=allowed(k);if(!ms.includes(v.mode))v.mode='st';
  const h='<span class="s3ml" id="s3ml_'+k+'">لون الوحدات حسب</span>'+ms.map(m=>'<button type="button" data-m="'+m+'" aria-pressed="'+(m===v.mode)+'">'+MODES[m]+'</button>').join('');
  if(box.innerHTML!==h)box.innerHTML=h}
/* الضغط على وحدة أو اسم مشروع في الـ 3D بيفتح تفاصيلها */
const canPick=()=>!!ME;
function flash(el){if(!el)return;el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
  el.classList.remove('ralfl');void el.offsetWidth;el.classList.add('ralfl')}
function onPick(k,key,u){
  if(!canPick()||key==null)return;
  if(k==='pm'){if(!window.PM)return;if(u&&u.id!=null)window.PM.openUnit(u.id);else window.PM.openProject(key);return}
  const root=document.getElementById('v_old');if(!root)return;
  const el=(u&&u.id!=null&&root.querySelector('tr[data-id="'+CSS.escape(String(u.id))+'"]'))||root.querySelector('tr[data-p="'+CSS.escape(String(key))+'"]');
  flash(el);
}
function mount(k){
  const root=document.getElementById('v_'+k);if(!root)return;
  const v=V[k];
  if(fh('s3d')){if(v.scene)try{v.scene.destroy()}catch(e){}v.scene=null;if(v.sec)v.sec.remove();v.sec=null;return}
  if(v.sec&&root.contains(v.sec))return;
  const hd=root.querySelector(':scope > header');if(!hd)return;
  const sec=document.createElement('section');sec.className='band s3d no-print';
  sec.innerHTML='<div class="wrap"><h2>العرض ثلاثي الأبعاد</h2><p class="s3sum"></p><div class="s3m" role="group" aria-labelledby="s3ml_'+k+'"></div><div class="s3h"></div><p class="note">كل برج مشروع، وكل مكعب وحدة. حرّك بالماوس أو بإصبعك، وقرّب ببكرة الماوس أو الأزرار، ومرّر على أي وحدة لتفاصيلها.</p></div>';
  hd.after(sec);v.sec=sec;
  sec.querySelector('.s3m').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(!b)return;v.mode=b.dataset.m;try{localStorage.setItem(LS+k,v.mode)}catch(_){}ctl(k);v.dirty=true;draw(k)});
  ctl(k);
  if(v.scene)try{v.scene.destroy()}catch(e){}
  v.scene=window.Scene3D?Scene3D(sec.querySelector('.s3h'),{legend:LEG,onPick:(key,u)=>onPick(k,key,u)}):null;
  v.dirty=true;draw(k);
}
function draw(k){const v=V[k];if(!v.sec||!v.dirty)return;const root=document.getElementById('v_'+k);if(!root||root.hidden)return;
  v.dirty=false;const {lots,T,n}=v.build();
  v.sec.querySelector('.s3sum').innerHTML=n?L(f(n))+' وحدة: '+L(T.sold)+' مباع، '+L(T.res)+' محجوز، '+L(T.av)+' متاح.':'لا توجد وحدات بعد.';
  ctl(k);const lg=paint(lots,v.mode);
  const sk=k==='pm'&&window.PM&&window.PM.scope?window.PM.scope():'',rf=v.sk!==undefined&&v.sk!==sk;v.sk=sk;
  if(v.scene){v.scene.legend(lg);v.scene.set(lots,rf?{refit:true}:undefined)}
}
window.__s3d={lotsOld,lotsPM,paint};
let tm=null;const later=()=>{clearTimeout(tm);tm=setTimeout(()=>{const sk=window.PM&&window.PM.scope?window.PM.scope():'';if(V.pm.sk!==undefined&&V.pm.sk!==sk)V.pm.dirty=true;mount('old');mount('pm');draw('old');draw('pm')},120)};
new MutationObserver(later).observe(document.getElementById('app'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
(async()=>{const X=window.__sbx;if(!X)return;X.cache={};try{ME=(await X.ready).me}catch(e){}
  for(const k in V)for(const t of V[k].t){try{const Lv=X.cache[t]||await X.watch(t);X.cache[t]=Lv;Lv.subs.add(()=>{V[k].dirty=true;later()})}catch(e){}}
  for(const k in V)V[k].dirty=true;later();
})();
if(window.__feat)window.__feat.on(()=>{for(const k in V)V[k].dirty=true;later()});
})();
