/* تبويب «النماذج»: السداد المبكر لالتزامات العميل، وسداد الدفعة الأولى، وطلب تحويل مبلغ مالي.
   - صاحب البرنامج عنده التبويب دايمًا، وأي حد تاني صاحب البرنامج يفتحهوله من صفحة المستخدمين (see_forms).
   - الرقم بيتحجز من قاعدة البيانات (form_issue): تسلسل لكل نوع على مستوى المؤسسة كلها، وبيبدأ من 0001 كل سنة.
   - الإعدادات (عناوين الفروع، الأسماء، الحسابات والآيبان) في جدول forms_set، مش في الكود، وصاحب البرنامج بس اللي يعدّلها.
   - تقرير سمة بيتقري على الجهاز نفسه (simah.js) وما بيتبعتش لأي مكان. */
(function(){
'use strict';
const N=()=>window.NMDOC;
let C=null,root=null,view='new',CFG=null,FORMS=[],kind='ES',D=null,mounted=false,prevT=null;
const me=()=>C&&C.ME||{};
const can=()=>!!C&&(!!C.OWN||me().see_forms===true);
const own=()=>!!C&&!!C.OWN;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const has=v=>v!=null&&String(v).trim()!=='';
const $=(s,el)=>(el||root).querySelector(s),$$=(s,el)=>[...(el||root).querySelectorAll(s)];
const BR_DEF=[{k:'mahdia',name:'المهدية'},{k:'ghusun',name:'الشرق (الغصون)'},{k:'suwaidi',name:'السويدي'}];
const cfg=()=>{const c=CFG||{};return {people:c.people||{},branches:(c.branches&&c.branches.length?c.branches:BR_DEF),accounts:c.accounts||[]}};

/* ---------- البيانات ---------- */
async function loadCfg(){try{const {data}=await C.sb.from('forms_set').select('value').eq('key','cfg').maybeSingle();CFG=data&&data.value||{}}catch(e){CFG={}}}
async function loadForms(){try{const {data,error}=await C.sb.from('forms').select('*').order('created_at',{ascending:false}).limit(1000);if(error)throw error;FORMS=data||[]}catch(e){FORMS=[]}}
const blank=k=>{const c=cfg(),d={branch:(c.branches[0]||{}).k||'',date:N().isoToday()};
  if(k==='ES')Object.assign(d,{purpose:N().LIB.p_es[0],liab:[],guar:[],gshort:[],decision:'yes'});
  if(k==='DP')Object.assign(d,{purpose:N().LIB.p_dp[0],chk:[{item:'قيمة الشيك',desc:'صادر لأمر المالك',amt:''},{item:'قيمة العقار',desc:'مستحقة للمالك',amt:''},{item:'الدفعة الأولى',desc:'تُسترد من الفائض',amt:''},{item:'الضريبة',desc:'تُسترد من الفائض',amt:''},{item:'السعي',desc:'مستحق لمؤسسة موافقة العقارية',amt:''}],guar:[],gshort:[],decision:'yes'});
  if(k==='TR'){const a=c.accounts;Object.assign(d,{requester:c.people.requester||'',from:(a[0]||{}).k||'',to:(a[1]||{}).k||''})}
  return d};
const DKEY=k=>'moafqa-forms-draft-'+k+'-'+(me().id||'');
function saveDraft(){try{localStorage.setItem(DKEY(kind),JSON.stringify(D))}catch(e){}}
function loadDraft(k){try{const v=JSON.parse(localStorage.getItem(DKEY(k))||'null');if(v&&typeof v==='object')return v}catch(e){}return null}

/* ---------- الشكل ---------- */
function docHtml(k,d,meta){return N().body(k,d,meta&&meta.cfg||cfg(),Object.assign({logo:'logo.png',mark:'nm-mark.png'},meta||{}))}
let cssDone=false;function ensureCss(){if(cssDone)return;const s=document.createElement('style');s.id='nmd-css';s.textContent=N().CSS;document.head.appendChild(s);cssDone=true}
function fitPaper(){$$('.nm-paper').forEach(p=>{const doc=p.firstElementChild;if(!doc)return;try{shrinkCards(doc)}catch(e){}const k=Math.min(1,p.clientWidth/794);doc.style.transform='scale('+k+')';p.style.height=Math.ceil(Math.max(1123,doc.scrollHeight)*k)+'px'})}

/* ---------- الإخراج: طباعة الصفحة نفسها PDF (نص حقيقي وخط البرنامج، زي نماذجك الأصلية) ---------- */
const FONT_HREF='https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap';
const PREVIEW=()=>!!window.__preview; /* المعاينة جوه Claude ما بتسمحش بالطباعة، فزرار الطباعة بيختفي هناك */
const pageDoc=(html,title,auto)=>'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title||'نموذج')+'</title>'
  +'<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="'+FONT_HREF+'">'
  +'<style>@page{size:A4;margin:0}html,body{margin:0;background:#fff}@media screen{body{background:#e9eaec;padding:16px 0}.nmd{margin:0 auto;box-shadow:0 2px 14px rgba(0,0,0,.15)}}@media print{.nmd{margin:0 auto}}'+N().CSS+'</style></head><body>'+html
  +(auto?'<script>addEventListener("load",function(){var go=function(){setTimeout(function(){try{print()}catch(e){}},350)};(document.fonts&&document.fonts.ready?document.fonts.ready.then(go):go())})<\/script>':'')+'</body></html>';
const dataUrl=async u=>{try{const b=await (await fetch(u)).blob();return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=()=>r(u);f.readAsDataURL(b)})}catch(e){return u}};
let IMG=null;async function imgs(){if(!IMG)IMG={logo:await dataUrl('logo.png'),mark:await dataUrl('nm-mark.png')};return IMG}
function printHtml(html,title){return new Promise(ok=>{const fr=document.createElement('iframe');fr.style.cssText='position:fixed;width:0;height:0;border:0;left:0;bottom:0';fr.setAttribute('aria-hidden','true');
  const t0=document.title;fr.onload=async()=>{try{const d=fr.contentDocument;try{await d.fonts.ready}catch(e){}await Promise.all([...d.images].map(imgReady))
      const el=d.querySelector('.nmd');if(el)fit(el,true);
      document.title=title||t0;fr.contentWindow.focus();fr.contentWindow.print()}catch(e){}finally{setTimeout(()=>{document.title=t0},1500);setTimeout(()=>fr.remove(),60000);ok()}};
  fr.srcdoc=pageDoc(html.replace(/src="(logo\.png|nm-mark\.png)"/g,(m,f)=>'src="'+new URL(f,document.baseURI).href+'"'),title,false);document.body.appendChild(fr)})}
let DL=null;const dl=async()=>{if(DL)return DL;try{DL=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){DL=null}return DL};
async function save(name,blob){const d=await dl();if(d)return d.save({filename:name,data:blob});if(window.__save)return window.__save(name,blob);throw new Error('no download')}
const imgReady=im=>im.complete&&im.naturalWidth?Promise.resolve():Promise.race([(im.decode?im.decode():new Promise(()=>{})).catch(()=>{}),new Promise(r=>{im.addEventListener('load',r,{once:true});im.addEventListener('error',r,{once:true})}),new Promise(r=>setTimeout(r,4000))]);
/* ---------- ملف PDF حقيقي: بنرسم النموذج صفحة A4 واحدة وبننزّله ---------- */
const LIBS={pdf:['https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js','sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3',()=>window.jspdf],
  h2c:['https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js','sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H',()=>window.html2canvas]};
const LOADED={};
function lib(k){if(LIBS[k][2]())return Promise.resolve();return LOADED[k]||(LOADED[k]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIBS[k][0];s.integrity=LIBS[k][1];s.crossOrigin='anonymous';
  s.onload=ok;s.onerror=()=>{delete LOADED[k];s.remove();no(new Error('lib '+k))};document.head.appendChild(s)}))}
/* صفحة واحدة: لو المحتوى أطول من A4 بنضغط المسافات، وبعدين الخط شوية، وآخر حل بنصغّر الصفحة كلها. التذييل دايما تحت */
const PH=1122;
/* القيمة الطويلة في الخانة: بنصغّر خطها لحد ما تدخل في سطر واحد (لحد 12 بكسل)، ولو لسه طويلة بتنزل سطرين بخط 13.5 والخانة بتطول وصفها كله بنفس الطول */
function shrinkCards(el){el.querySelectorAll('.nmd-c .v').forEach(v=>{v.style.fontSize='';let fs=parseFloat(getComputedStyle(v).fontSize)||15,n=0;
  const one=()=>v.offsetHeight<=fs*1.45*1.35,f0=fs;while(!one()&&fs>12&&n<10){fs=Math.max(12,fs-0.75);v.style.fontSize=fs+'px';n++}
  if(!one()){fs=Math.min(f0,13.5);v.style.fontSize=fs+'px'}})}
function fit(el,useZoom){el.classList.remove('k1','k2');el.style.zoom='';el.style.minHeight='0';
  const h=()=>{shrinkCards(el);return Math.ceil(el.getBoundingClientRect().height/(parseFloat(el.style.zoom)||1))};
  let z=1;if(h()>PH){el.classList.add('k1');if(h()>PH){el.classList.add('k2');if(h()>PH)z=PH/h()}}
  const nat=h();el.style.minHeight='';
  if(useZoom&&z<1){el.style.zoom=String(z);el.style.minHeight=Math.floor(PH/z)+'px';el.style.height=Math.floor(PH/z)+'px'}
  return {z,h:Math.max(PH,nat)}}
async function pdfBlob(html,title){
  await lib('pdf');
  const host=document.createElement('div'),id='nm-pdf-'+Date.now();host.id=id;host.setAttribute('aria-hidden','true');host.dir='rtl';
  host.style.cssText='position:fixed;left:-12000px;top:0;width:794px;pointer-events:none;background:#fff';
  host.innerHTML='<style>'+N().CSS+'</style>'+html;document.body.appendChild(host);
  try{const el=host.querySelector('.nmd');
    try{await document.fonts.ready}catch(e){}await Promise.all([...host.querySelectorAll('img')].map(imgReady))
    const {h}=fit(el,false);el.style.minHeight=h+'px';
    /* الرسم بخطوط الصفحة نفسها (اللي ظاهرة على الشاشة)، فالنموذج بيطلع زي ما شايفه بالظبط */
    await lib('h2c');const cv=await window.html2canvas(el,{scale:2.2,width:794,height:h,backgroundColor:'#ffffff',logging:false,useCORS:true,windowWidth:Math.max(1024,window.innerWidth||0),
      onclone:d=>{const c=d.getElementById(id);if(c)c.style.left='0'}});
    const {jsPDF}=window.jspdf,P=new jsPDF({orientation:'p',unit:'mm',format:'a4',compress:true});
    let w=210,hh=210*h/794,x=0;if(hh>297){w=297*794/h;hh=297;x=(210-w)/2}
    P.addImage(cv.toDataURL('image/jpeg',0.93),'JPEG',x,0,w,hh);P.setProperties({title:title||'نموذج',creator:'موافقة العقارية'});
    return P.output('blob')}
  finally{host.remove()}}
async function savePdf(html,name){await save(name+'.pdf',await pdfBlob(html,name))}
/* الإصدار والتنزيل: ملف PDF على طول (في البرنامج وفي المعاينة) */
async function output(html,name,msg){await savePdf(html,name);if(msg)msg.textContent+=' اتنزل ملف PDF.'}
const fname=(k,d,no)=>[N().KINDS[k].file,N().summary(k,d).name,no].filter(has).join(' - ').replace(/[\\/:*?"<>|]+/g,'-');

/* ---------- الواجهة ---------- */
function modal(inner){const d=document.createElement('dialog');d.className='pv-dlg nm-dlg';d.innerHTML='<div class="pv-in">'+inner+'</div>';document.body.appendChild(d);
  d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d)d.close()});try{d.showModal()}catch(e){d.setAttribute('open','')}return d}
const opt=(v,l,sel)=>'<option value="'+esc(v)+'"'+(String(sel)===String(v)?' selected':'')+'>'+esc(l)+'</option>';
const fld=(k,label,o)=>{o=o||{};const v=D[k]??'';
  if(o.area)return '<label class="nm-f'+(o.wide?' w':'')+'"><span>'+esc(label)+'</span><textarea data-k="'+k+'" rows="'+(o.rows||3)+'">'+esc(v)+'</textarea></label>';
  return '<label class="nm-f'+(o.wide?' w':'')+'"><span>'+esc(label)+'</span><input data-k="'+k+'" type="'+(o.type||'text')+'"'+(o.num?' inputmode="decimal" dir="ltr"':'')+(o.list?' list="'+o.list+'"':'')+' value="'+esc(v)+'"'+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+'></label>'};
/* مطابقة رقم الهوية: تقرير سمة = تعريف الراتب = خانة رقم الهوية (السداد المبكر والدفعة الأولى بس) */
const dg=v=>String(v??'').replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-0x660).replace(/[\u06F0-\u06F9]/g,d=>d.charCodeAt(0)-0x6F0).replace(/\D/g,'');
function idErr(){if(kind==='TR')return '';const n=dg(D.nid),s=dg(D.sal_id),q=dg(D.simah&&D.simah.id);
  if(q&&n&&q!==n)return 'رقم الهوية ('+n+') مش زي اللي في تقرير سمة ('+q+').';
  if(s&&n&&s!==n)return 'رقم الهوية في تعريف الراتب ('+s+') مش زي رقم الهوية في تقرير سمة'+(q?'':' / خانة رقم الهوية')+' ('+n+'). مينفعش يتصدر النموذج لشخصين مختلفين.';
  if(s&&n&&s===n)return '';return ''}
const idOk=()=>{if(kind==='TR')return '';const n=dg(D.nid),s=dg(D.sal_id);return n&&s&&n===s?'رقم الهوية متطابق في تقرير سمة وتعريف الراتب ✓':''};
const BANDS='<datalist id="nm-bands">'+['ممتاز','جيد','متوسط','منخفض','منخفض جداً'].map(b=>'<option value="'+b+'">').join('')+'</datalist>';

function vNew(){
  const c=cfg(),K=N().KINDS;let h='<div class="nm-kinds" role="radiogroup" aria-label="نوع النموذج">'+Object.values(K).map(x=>'<button type="button" role="radio" aria-checked="'+(x.code===kind)+'" class="nm-kind'+(x.code===kind?' on':'')+'" data-kind="'+x.code+'">'+esc(x.name)+'</button>').join('')+'<button type="button" class="nm-clear" data-a="reset" title="يمسح كل الخانات مرة واحدة"><span aria-hidden="true">⟲</span> تفريغ النموذج</button></div>';
  h+='<div class="nm-wrap"><div class="nm-form">';
  h+='<fieldset><legend>عام</legend><div class="nm-row"><label class="nm-f"><span>الفرع</span><select data-k="branch">'+c.branches.map(b=>opt(b.k,b.name,D.branch)).join('')+'</select></label>'+fld('date','تاريخ النموذج',{type:'date'})+'</div><p class="small nm-hint">الرقم بيتحجز لوحده لما تضغط «إصدار»، وكل نوع ليه تسلسل لوحده.</p></fieldset>';
  if(kind!=='TR'){
    h+='<fieldset><legend>تقرير سمة'+(kind==='DP'?' والصفقة':'')+'</legend><div class="nm-row">'
      +'<label class="nm-up"><input type="file" accept="application/pdf,.pdf" data-a="simah"><span>اقرأ تقرير سمة (PDF)</span></label>'
      +'<label class="nm-up"><input type="file" accept="application/pdf,.pdf" data-a="salary"><span>اقرأ تعريف الراتب (PDF)</span></label>'
      +(kind==='DP'?'<label class="nm-f"><span>اختار من صفقات متابعة المشاريع</span><select data-a="deal"><option value="">—</option>'+deals().map(u=>opt(u.id,u.label,'')).join('')+'</select></label>':'')
      +'</div><p class="small nm-sm" role="status">التقرير وتعريف الراتب بيتقروا على جهازك بس وما بيتبعتوش لأي مكان. لو الملف صورة ممسوحة، اكتب البيانات باليد.</p></fieldset>';
    h+='<fieldset><legend>'+(kind==='DP'?'بيانات العميل والعقار':'بيانات العميل')+'</legend><div class="nm-row">'+fld('client','اسم العميل')+fld('nid','رقم الهوية (من تقرير سمة)',{num:1})+fld('sal_id','رقم الهوية في تعريف الراتب',{num:1,ph:'بيتقري من التعريف، أو اكتبه باليد'})+fld('employer','جهة العمل')
      +fld('salary',kind==='DP'?'صافي الراتب':'إجمالي الراتب',{num:1})+fld('score','التقييم الائتماني',{num:1})+fld('band','درجة التقييم',{list:'nm-bands'})
      +(kind==='ES'?fld('rep_date','تاريخ التقرير الائتماني',{type:'date'}):fld('liab_txt','الالتزامات الائتمانية القائمة',{ph:'لا يوجد'})+fld('ptype','نوع العقار')+fld('deed','رقم الصك',{num:1})+fld('loc','الموقع'))+'</div><p class="small nm-idw'+(idErr()?' nm-warn':'')+'" role="status">'+esc(idErr()||idOk())+'</p>'+BANDS+'</fieldset>';}
  if(kind==='ES'){
    h+='<fieldset><legend>السداد المطلوب اعتماده</legend><div class="nm-row">'+fld('amount','المبلغ (ريال)',{num:1})+fld('back_date','تاريخ استحقاق الاسترداد',{type:'date'})+'<p class="nm-words">'+(has(D.amount)?esc(N().words(D.amount)):'')+'</p></div>'
      +purposeSel('p_es')+fld('purpose','الغرض (السطر اللي تحت المبلغ)',{area:1,rows:2,wide:1})+'</fieldset>';
    h+='<fieldset><legend>التزامات العميل حسب التقرير الائتماني</legend>'+rowsTable('liab',[['lender','الجهة'],['type','نوع الالتزام'],['status','حالة السداد'],['rem','المتبقي',1]])+'</fieldset>';
  }else if(kind==='DP'){
    h+='<fieldset><legend>السداد المطلوب اعتماده</legend><div class="nm-row">'+fld('dp','الدفعة الأولى (ريال)',{num:1})+fld('tax','الضريبة (ريال)',{num:1})+'<p class="nm-words">'+(N().n0(D.dp)+N().n0(D.tax)?'الإجمالي '+esc(N().money(N().n0(D.dp)+N().n0(D.tax)))+' ريال: '+esc(N().words(N().n0(D.dp)+N().n0(D.tax))):'')+'</p></div>'
      +fld('purpose','السطر اللي تحت المبلغ',{area:1,rows:2,wide:1})+'</fieldset>';
    const sur=surplusAuto();
    h+='<fieldset><legend>توزيع قيمة الشيك والمبلغ المسترد</legend>'+rowsTable('chk',[['item','البند'],['desc','البيان'],['amt','المبلغ',1]])
      +'<div class="nm-row">'+fld('surplus','الفائض المسترد',{num:1,ph:sur!=null?N().money(sur):''})+'<p class="small nm-chk">'+chkNote()+'</p></div></fieldset>';
  }else{
    const A=c.accounts;
    h+='<fieldset><legend>بيانات الطلب</legend><div class="nm-row">'+fld('requester','اسم مقدم الطلب')
      +'<label class="nm-f"><span>من حساب</span><select data-k="from">'+(A.length?A.map(a=>opt(a.k,[a.bank,a.label].filter(has).join(' - '),D.from)).join(''):'<option value="">ضيف الحسابات من الإعدادات</option>')+'</select></label>'
      +'<label class="nm-f"><span>إلى حساب</span><select data-k="to">'+(A.length?A.map(a=>opt(a.k,[a.bank,a.label].filter(has).join(' - '),D.to)).join(''):'<option value="">ضيف الحسابات من الإعدادات</option>')+'</select></label></div>'
      +(A.some(a=>!has(a.iban))?'<p class="small nm-warn">'+(own()?'فيه حساب من غير آيبان: اكتبه مرة واحدة من «الإعدادات».':'فيه حساب من غير آيبان، صاحب البرنامج يكتبه من الإعدادات.')+'</p>':'')+'</fieldset>';
    const L=FORMS.filter(f=>f.status==='issued'&&f.kind!=='TR');
    h+='<fieldset><legend>المبلغ والغرض</legend><div class="nm-row"><label class="nm-f w"><span>مرتبط بنموذج (اختياري)</span><select data-a="link"><option value="">—</option>'+L.map(f=>opt(f.no,f.no+' · '+(f.party||'')+' · '+N().money(f.amount),D.link||'')).join('')+'</select></label>'
      +fld('amount','المبلغ رقماً (ريال)',{num:1})+'<p class="nm-words">'+(has(D.amount)?esc(N().words(D.amount,{cur:'ريال سعودي'})):'')+'</p></div>'+purposeSel('p_tr')+fld('purpose','الغرض من التحويل',{area:1,rows:2,wide:1})+'</fieldset>';}
  if(kind!=='TR'){
    const gl=N().LIB[kind==='ES'?'g_es':'g_dp'];
    h+='<fieldset><legend>الضمانات</legend><ol class="nm-gl">'+(D.guar||[]).map((g,i)=>'<li><textarea data-g="'+i+'" rows="2">'+esc(g)+'</textarea><button type="button" class="x" data-a="gdel" data-i="'+i+'" aria-label="شيل الضمان">×</button></li>').join('')+'</ol>'
      +'<div class="nm-row"><label class="nm-f w"><span>ضيف ضمان من المكتبة</span><select data-a="gadd"><option value="">— اختار —</option>'+gl.map((g,i)=>opt(i,g.t.replace(/\*\*/g,'').slice(0,90),'')).join('')+'<option value="new">ضمان جديد بإيدي</option></select></label></div>'
      +'<p class="small">الكلام اللي بين {} خانة تملاها، و**الكلمة** بتطلع عريضة في النموذج.</p></fieldset>';
    h+='<fieldset><legend>توصية المدير المالي</legend><div class="nm-row">'+(kind==='DP'?fld('reg_date','موعد الإفراغ المتوقع',{type:'date'})+fld('back_date','آخر موعد للاسترداد',{type:'date'}):'')
      +'<label class="nm-f"><span>التوصية</span><select data-k="decision">'+opt('yes','نوصي بالموافقة',D.decision)+opt('cond','نوصي بالموافقة بشرط',D.decision)+opt('no','لا نوصي',D.decision)+'</select></label>'
      +(D.decision==='cond'?fld('cond','الشرط'):'')+'<button type="button" data-a="rec">اكتب التوصية من التقييم والضمانات</button></div>'+fld('rec','نص التوصية',{area:1,rows:4,wide:1})+'</fieldset>';}
  h+='<details class="nm-ai"><summary>صياغة خاصة من Claude (نسخ ولزق)</summary><p class="small">لما الحالة محتاجة صياغة مختلفة: اضغط «انسخ طلب الصياغة» والزقه في Claude، وانسخ الرد كله والزقه هنا واضغط «املأ الخانات». الطلب ما فيهوش اسم العميل ولا رقم هويته.</p>'
    +fld('hint','ملاحظات تحب تضيفها للطلب (اختياري)',{wide:1})+'<div class="nm-row"><button type="button" data-a="copy">انسخ طلب الصياغة</button><span class="small nm-cm" role="status"></span></div>'
    +'<label class="nm-f w"><span>الصق الرد هنا</span><textarea data-a="reply" rows="5" placeholder="[الضمانات] ... [التوصية] ..."></textarea></label><div class="nm-row"><button type="button" data-a="fill">املأ الخانات</button></div></details>';
  h+='</div><div class="nm-side"><div class="nm-paper" aria-label="معاينة النموذج">'+docHtml(kind,D,{draft:true})+'</div></div></div>';
  h+='<div class="nm-act"><button type="button" class="pri" data-a="issue">إصدار وتنزيل PDF</button><button type="button" data-a="dpdf">تنزيل مسودة PDF</button><span class="small nm-msg" role="status" aria-live="polite"></span></div>';
  return h}
function purposeSel(key){return '<div class="nm-row"><label class="nm-f w"><span>صيغ جاهزة</span><select data-a="pur" data-l="'+key+'"><option value="">— اختار صيغة —</option>'+N().LIB[key].map((p,i)=>opt(i,p.replace(/\*\*/g,''),'')).join('')+'</select></label></div>'}
function rowsTable(k,cols){const R=D[k]||[];return '<div class="scroll"><table class="nm-rt"><thead><tr>'+cols.map(c=>'<th>'+esc(c[1])+'</th>').join('')+'<th></th></tr></thead><tbody>'
  +R.map((r,i)=>'<tr>'+cols.map(c=>'<td><input data-r="'+k+'" data-i="'+i+'" data-c="'+c[0]+'" value="'+esc(r[c[0]]??'')+'"'+(c[2]?' inputmode="decimal" dir="ltr"':'')+'></td>').join('')+'<td><button type="button" class="x" data-a="rdel" data-k="'+k+'" data-i="'+i+'" aria-label="شيل السطر">×</button></td></tr>').join('')
  +'</tbody></table></div><div class="nm-row"><button type="button" data-a="radd" data-k="'+k+'">+ سطر</button>'+(k==='liab'?'<span class="small">الإجمالي: <b>'+N().money(R.reduce((s,r)=>s+N().n0(r.rem),0),2)+'</b></span>':'')+'</div>'}
const amtOf=it=>{const r=(D.chk||[]).find(x=>(x.item||'').trim()===it);return r?N().n0(r.amt):null};
function surplusAuto(){const a=amtOf('قيمة الشيك'),b=amtOf('قيمة العقار');return a&&b?a-b:null}
function chkNote(){const s=has(D.surplus)?N().n0(D.surplus):surplusAuto();if(s==null)return 'الفائض = قيمة الشيك − قيمة العقار.';
  const parts=['الدفعة الأولى','الضريبة','السعي'].map(amtOf).reduce((x,v)=>x+(v||0),0);
  return Math.abs(parts-s)<0.5?'الفائض بيساوي الدفعة الأولى + الضريبة + السعي.':'تنبيه: الدفعة الأولى + الضريبة + السعي = '+N().money(parts)+'، والفائض '+N().money(s)+'.'}

/* ---------- الاسترداد: النماذج اللي ليها تاريخ استرداد ولسه ما اتسددتش (بيظهر لصاحب البرنامج بس، ومفيش إشعارات لحد) ---------- */
const todayISO=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh'}).format(new Date());
const dayDiff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/864e5);
const dueOf=f=>f.due_date||((f.data||{}).d||{}).back_date||null;
function openRec(){const t=todayISO();return FORMS.filter(f=>f.kind!=='TR'&&f.status==='issued'&&!f.recovered_on&&dueOf(f)).map(f=>Object.assign({},f,{_due:dueOf(f),_left:dayDiff(dueOf(f),t)})).sort((a,b)=>a._left-b._left)}
const SOON=7;
function recAlerts(){return own()?openRec().filter(f=>f._left<=SOON).length:0}
function vRec(){if(!own())return '';const R=openRec();if(!R.length)return '';
  const over=R.filter(f=>f._left<0),soon=R.filter(f=>f._left>=0&&f._left<=SOON),later=R.filter(f=>f._left>SOON);
  const tot=a=>N().money(a.reduce((x,f)=>x+N().n0(f.amount),0));
  const row=f=>'<tr data-id="'+esc(f.id)+'"><th class="name" dir="ltr">'+esc(f.no)+'</th><td>'+esc(f.party||'—')+'</td><td class="num">'+N().money(f.amount)+'</td><td class="nm-d">'+esc(N().dmy(f._due))+'</td><td>'
    +(f._left<0?'<span class="nm-bx bad">متأخر '+(-f._left)+' يوم</span>':f._left===0?'<span class="nm-bx warn">النهارده</span>':'<span class="nm-bx '+(f._left<=SOON?'warn':'mute')+'">باقي '+f._left+' يوم</span>')+'</td>'
    +'<td class="nm-ac"><button type="button" class="x" data-a="lrec">اتسدد</button></td></tr>';
  return '<div class="panel nm-rec"><h3>مبالغ مستحقة الاسترداد <small>(بتظهر ليك إنت بس)</small></h3><p class="small">'
    +(over.length?'<b class="bad">'+over.length+' متأخر</b> بإجمالي '+tot(over)+' ريال · ':'')+(soon.length?'<b class="warn">'+soon.length+' خلال '+SOON+' أيام</b> بإجمالي '+tot(soon)+' ريال · ':'')+(later.length?later.length+' بعد كده بإجمالي '+tot(later)+' ريال':'').replace(/ · $/,'')
    +'</p><div class="scroll"><table class="pv-t nm-log"><thead><tr><th>الرقم</th><th>العميل</th><th class="num">المبلغ</th><th>تاريخ الاسترداد</th><th>الحالة</th><th></th></tr></thead><tbody>'+R.map(row).join('')+'</tbody></table></div></div>'}

/* ---------- تصدير السجل Excel (ملف xlsx حقيقي) ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}})();
function zip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  const u16=v=>[v&255,(v>>8)&255],u32=v=>[v&255,(v>>8)&255,(v>>16)&255,(v>>>24)&255];
  for(const [name,str] of files){const nb=enc.encode(name),db=enc.encode(str),crc=CRC(db);
    const lh=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(db.length),...u32(db.length),...u16(nb.length),...u16(0)]);
    parts.push(lh,nb,db);cd.push({nb,crc,len:db.length,off});off+=lh.length+nb.length+db.length}
  const cds=[];let cdl=0;for(const c of cd){const h=new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c.crc),...u32(c.len),...u32(c.len),...u16(c.nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(c.off)]);cds.push(h,c.nb);cdl+=h.length+c.nb.length}
  const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(cd.length),...u16(cd.length),...u32(cdl),...u32(off),...u16(0)]);
  return new Blob([...parts,...cds,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const xe=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const col=i=>{let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
const xdate=iso=>{if(!iso)return null;const t=Date.parse(String(iso).slice(0,10)+'T00:00:00Z');return isNaN(t)?null:t/864e5+25569};
/* rows: [[{v,t:'s'|'n'|'d'|'f',st}]] ; st: 1=عنوان 2=رقم 3=تاريخ 4=إجمالي رقم 5=إجمالي نص */
function xlsx(sheet,rows,widths){
  const cell=(c,ri,ci)=>{const r=col(ci)+(ri+1),st=c.st?' s="'+c.st+'"':'';
    if(c.t==='n'&&c.v!==''&&c.v!=null&&isFinite(c.v))return '<c r="'+r+'"'+st+'><v>'+(+c.v)+'</v></c>';
    if(c.t==='d'){const d=xdate(c.v);if(d!=null)return '<c r="'+r+'"'+st+'><v>'+d+'</v></c>'}
    if(c.t==='f')return '<c r="'+r+'"'+st+'><f>'+xe(c.v)+'</f></c>';
    return '<c r="'+r+'"'+st+' t="inlineStr"><is><t xml:space="preserve">'+xe(c.v)+'</t></is></c>'};
  const sh='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    +'<cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'
    +rows.map((r,ri)=>'<row r="'+(ri+1)+'">'+r.map((c,ci)=>cell(c,ri,ci)).join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:'+col(widths.length-1)+'1"/></worksheet>';
  const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>'
    +'<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>'
    +'<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F2328"/><bgColor indexed="64"/></patternFill></fill></fills>'
    +'<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    +'<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>'
    +'<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  return zip([['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="'+xe(sheet)+'" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">\''+xe(sheet)+'\'!$A$1:$'+col(widths.length-1)+'$1</definedName></definedNames></workbook>'],
    ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml',sh],['xl/styles.xml',styles]])}
const monthOf=f=>String(f.form_date||f.created_at||'').slice(0,7);
function exportMonth(m){const K=N().KINDS,brn=k=>(cfg().branches.find(b=>b.k===k)||{}).name||k||'';
  const R=FORMS.filter(f=>!m||monthOf(f)===m).sort((a,b)=>a.kind.localeCompare(b.kind)||a.seq-b.seq);
  const H=['الرقم','النموذج','التاريخ','الفرع','العميل أو مقدم الطلب','المبلغ','الحالة','سبب الإلغاء','تاريخ الاسترداد','اتسدد في','أصدره','النسخة الموقعة'];
  const st=f=>f.status==='cancelled'?'ملغي':f.signed_path?'معتمد':'ساري';
  const rows=[H.map(v=>({v,st:1}))];
  for(const f of R)rows.push([{v:f.no},{v:K[f.kind]?K[f.kind].name:f.kind},{v:f.form_date||String(f.created_at||'').slice(0,10),t:'d',st:3},{v:brn(f.branch)},{v:f.party||''},{v:+f.amount||0,t:'n',st:2},{v:st(f)},{v:f.cancel_reason||''},
    {v:dueOf(f)||'',t:'d',st:3},{v:f.recovered_on||'',t:'d',st:3},{v:f.created_by_name||''},{v:f.signed_path?'مرفوعة':'لا'}]);
  const n=R.length+1;rows.push([]);
  for(const k of Object.keys(K)){rows.push([{v:'إجمالي '+K[k].name+' (من غير الملغي)',st:5},{v:'',st:5},{v:'',st:5},{v:'',st:5},{v:'',st:5},{v:'SUMIFS(F2:F'+n+',B2:B'+n+',"'+K[k].name+'",G2:G'+n+',"<>ملغي")',t:'f',st:4}])}
  return xlsx('سجل النماذج',rows,[18,26,12,16,32,14,10,28,14,12,18,14])}

const SHORT={ES:'سداد مبكر',DP:'دفعة أولى',TR:'طلب تحويل'};
function vLog(){
  const K=N().KINDS,y=new Set(FORMS.map(f=>f.year));
  let h='<div class="nm-row nm-lf"><label class="nm-f"><span>النوع</span><select data-lf="k"><option value="">الكل</option>'+Object.values(K).map(x=>opt(x.code,x.name,LF.k)).join('')+'</select></label>'
    +'<label class="nm-f"><span>السنة</span><select data-lf="y"><option value="">الكل</option>'+[...y].sort((a,b)=>b-a).map(v=>opt(v,v,LF.y)).join('')+'</select></label>'
    +'<label class="nm-f"><span>بحث</span><input data-lf="q" value="'+esc(LF.q)+'" placeholder="الرقم أو الاسم"></label><button type="button" data-a="reload">تحديث</button></div>';
  const ms=[...new Set(FORMS.map(monthOf).filter(Boolean))].sort().reverse();if(!LF.m||!ms.includes(LF.m))LF.m=ms[0]||'';
  h+=(ms.length?'<div class="nm-row nm-xl"><label class="nm-f"><span>تصدير شهر</span><select data-lf="m">'+ms.map(m=>opt(m,m.slice(5)+'-'+m.slice(0,4),LF.m)).join('')+'</select></label><button type="button" data-a="xls">تنزيل Excel</button><span class="small nm-xm" role="status"></span></div>':'')+vRec();
  const R=FORMS.filter(f=>(!LF.k||f.kind===LF.k)&&(!LF.y||String(f.year)===LF.y)&&(!LF.q||(f.no+' '+f.party).includes(LF.q)));
  if(!R.length)return h+'<p class="pv-empty">مفيش نماذج اتطلعت لسه.</p>';
  const brn=k=>(cfg().branches.find(b=>b.k===k)||{}).name||k||'—';
  h+='<div class="panel scroll"><table class="pv-t nm-log"><thead><tr><th>الرقم</th><th>النموذج</th><th>التاريخ</th><th>العميل أو مقدم الطلب</th><th class="num">المبلغ</th><th>الفرع</th><th>أصدره</th><th>الحالة</th><th></th></tr></thead><tbody>'
    +R.map(f=>'<tr data-id="'+esc(f.id)+'"'+(f.status==='cancelled'?' class="nm-cx"':'')+'><th class="name" dir="ltr">'+esc(f.no)+'</th><td class="nm-k">'+esc(SHORT[f.kind]||f.kind)+'</td><td class="nm-d">'+esc(N().dmy(f.form_date||f.created_at))+'</td><td>'+esc(f.party||'—')+'</td><td class="num">'+N().money(f.amount)+'</td><td>'+esc(brn(f.branch))+'</td><td>'+esc(f.created_by_name||'—')+'</td>'
      +'<td>'+(f.status==='cancelled'?'<span class="nm-bx">ملغي</span>'+(f.cancel_reason?'<small>'+esc(f.cancel_reason)+'</small>':''):(f.signed_path?'<span class="nm-bx ok">معتمد</span>':'ساري'))
        +(f.kind!=='TR'&&f.status==='issued'&&dueOf(f)?'<small>'+(f.recovered_on?'اتسدد ':'الاسترداد ')+'<bdi dir="ltr" class="nm-d">'+esc(N().dmy(f.recovered_on||dueOf(f)))+'</bdi></small>':'')+'</td>'
      +'<td class="nm-ac"><button type="button" class="x" data-a="lpdf">تنزيل PDF</button>'+(PREVIEW()?'':'<button type="button" class="x" data-a="lprint">طباعة</button>')
      +(f.kind!=='TR'&&f.status==='issued'?'<button type="button" class="x" data-a="ltr">طلب تحويل</button>':'')
      +(f.signed_path?'<button type="button" class="x" data-a="lview">الموقعة</button>':'')
      +(f.status==='issued'&&(own()&&true||!f.signed_path&&f.created_by===me().id)?'<label class="x nm-upx">'+(f.signed_path?'استبدال الموقعة':'رفع الموقعة')+'<input type="file" accept="application/pdf,image/jpeg,image/png" data-a="lsignf" hidden></label>':'')
      +(own()&&f.kind!=='TR'&&f.status==='issued'&&dueOf(f)?(f.recovered_on?'<button type="button" class="x" data-a="lunrec">رجّع الاسترداد</button>':'<button type="button" class="x" data-a="lrec">اتسدد</button>'):'')
      +(f.status==='issued'&&own()?'<button type="button" class="x del" data-a="lcx">إلغاء</button>':'')+'</td></tr>').join('')+'</tbody></table></div>';
  return h}
let LF={k:'',y:'',q:'',m:''};

function vSet(){
  if(!own())return '<p class="note">الإعدادات لصاحب البرنامج بس.</p>';
  const c=cfg(),P=c.people,A=c.accounts.length?c.accounts:[{k:'a1'},{k:'a2'}];
  let h='<form class="nm-set"><fieldset><legend>الأسماء في النماذج</legend><div class="nm-row">'
    +[['ceo','المدير التنفيذي (مختصر، يظهر في «سعادة...»)'],['ceo_full','المدير التنفيذي (الاسم الكامل للتوقيع)'],['cfo','المدير المالي'],['requester','مقدم طلب التحويل الافتراضي']].map(([k,l])=>'<label class="nm-f"><span>'+l+'</span><input name="p_'+k+'" value="'+esc(P[k]||'')+'"></label>').join('')+'</div></fieldset>';
  h+='<fieldset><legend>الفروع (التذييل)</legend><div class="scroll"><table class="nm-rt"><thead><tr><th>الفرع</th><th>العنوان</th><th>السجل التجاري</th><th>الهاتف</th><th>البريد</th></tr></thead><tbody>'
    +c.branches.map((b,i)=>'<tr><td><input name="b_name_'+i+'" value="'+esc(b.name||'')+'"><input type="hidden" name="b_k_'+i+'" value="'+esc(b.k)+'"></td>'+['addr','cr','phone','email'].map(k=>'<td><input name="b_'+k+'_'+i+'" value="'+esc(b[k]||'')+'"'+(k!=='addr'?' dir="ltr"':'')+'></td>').join('')+'</tr>').join('')+'</tbody></table></div></fieldset>';
  h+='<fieldset><legend>الحسابات (طلب التحويل)</legend><p class="small">الآيبان بيتحفظ في قاعدة البيانات بس، ومحدش يشوفه غير اللي عنده صلاحية النماذج.</p><div class="scroll"><table class="nm-rt nm-acc"><thead><tr><th>البنك</th><th>اسم الحساب</th><th>الاسم المختصر في الجملة</th><th>الآيبان</th><th></th></tr></thead><tbody>'
    +A.map((a,i)=>'<tr><td><input name="a_bank_'+i+'" value="'+esc(a.bank||'')+'"><input type="hidden" name="a_k_'+i+'" value="'+esc(a.k||'a'+(i+1))+'"></td><td><input name="a_label_'+i+'" value="'+esc(a.label||'')+'"></td><td><input name="a_short_'+i+'" value="'+esc(a.short||'')+'"></td><td><input name="a_iban_'+i+'" dir="ltr" value="'+esc(a.iban||'')+'" placeholder="SA.. .... ...."></td><td><button type="button" class="x" data-a="adel" data-i="'+i+'" aria-label="شيل الحساب">×</button></td></tr>').join('')
    +'</tbody></table></div><div class="nm-row"><button type="button" data-a="aadd">+ حساب</button></div></fieldset>';
  return h+'<div class="nm-act"><button type="submit" class="pri">حفظ الإعدادات</button><span class="small nm-msg" role="status"></span></div></form>'}
function readSet(f){const g=n=>(f.elements[n]&&f.elements[n].value||'').trim(),c=cfg();
  const people={ceo:g('p_ceo'),ceo_full:g('p_ceo_full'),cfo:g('p_cfo'),requester:g('p_requester')};
  const branches=c.branches.map((b,i)=>({k:g('b_k_'+i)||b.k,name:g('b_name_'+i),addr:g('b_addr_'+i),cr:g('b_cr_'+i),phone:g('b_phone_'+i),email:g('b_email_'+i)}));
  const accounts=[];for(let i=0;f.elements['a_k_'+i];i++){const a={k:g('a_k_'+i),bank:g('a_bank_'+i),label:g('a_label_'+i),short:g('a_short_'+i),iban:g('a_iban_'+i).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/(.{4})(?=.)/g,'$1 ')};if(a.bank||a.label||a.iban)accounts.push(a)}
  return {people,branches,accounts}}

const VIEWS=[['new','نموذج جديد'],['log','سجل النماذج'],['set','الإعدادات']];
function draw(){if(!root)return;ensureCss();
  const vs=VIEWS.filter(v=>v[0]!=='set'||own());if(!vs.some(v=>v[0]===view))view='new';
  root.innerHTML='<section class="band"><div class="wrap nm"><nav class="pv-nav nm-nav" aria-label="أقسام النماذج">'+vs.map(v=>'<a href="#forms-'+v[0]+'" class="'+(v[0]===view?'on':'')+'"'+(v[0]===view?' aria-current="page"':'')+'>'+v[1]+(v[0]==='log'&&recAlerts()?' <span class="nm-badge" title="مبالغ استرداد متأخرة أو قريبة">'+recAlerts()+'</span>':'')+'</a>').join('')+'</nav>'+(STACK.length?'<button type="button" class="nm-back" data-a="back"><span aria-hidden="true">→</span> رجوع</button>':'')+'<div class="nm-body">'
    +(view==='new'?vNew():view==='log'?vLog():vSet())+'</div></div></section>';
  fitPaper()}
let STACK=[];
function go(v,back){if(v===view)return;if(!back)STACK.push(view);view=v;try{history.replaceState(null,'','#forms-'+v)}catch(e){}draw();scrollTo(0,0)}
function goBack(){const v=STACK.pop();if(v)go(v,true)}
function refresh(){/* المعاينة بس من غير ما نعيد رسم الخانات (عشان الكتابة ما تتقطعش) */
  clearTimeout(prevT);prevT=setTimeout(()=>{const p=$('.nm-paper');if(p){p.innerHTML=docHtml(kind,D,{draft:true});fitPaper()}
    const w=$$('.nm-words');if(w[0]){w[0].textContent=kind==='DP'?(N().n0(D.dp)+N().n0(D.tax)?'الإجمالي '+N().money(N().n0(D.dp)+N().n0(D.tax))+' ريال: '+N().words(N().n0(D.dp)+N().n0(D.tax)):''):has(D.amount)?N().words(D.amount,kind==='TR'?{cur:'ريال سعودي'}:{}):''}
    const ck=$('.nm-chk');if(ck)ck.textContent=chkNote();const iw=$('.nm-idw');if(iw){const e=idErr();iw.textContent=e||idOk();iw.classList.toggle('nm-warn',!!e)}saveDraft()},120)}
function redraw(){saveDraft();const y=scrollY;draw();scrollTo(0,y)}

/* الصفقات (متابعة المشاريع) للدفعة الأولى */
let PMW=null;
async function watchPm(){const x=window.__sbx;if(!x||PMW)return;await x.ready;PMW={};for(const t of['pm_units','pm_projects'])PMW[t]=await x.watch(t)}
function deals(){if(!PMW)return [];const P=new Map([...PMW.pm_projects.rows.values()].map(p=>[p.id,p]));
  return [...PMW.pm_units.rows.values()].filter(u=>u.status==='محجوز'||u.status==='مباع').map(u=>{const p=P.get(u.project_id)||{};
    return Object.assign({},u,{p,label:(p.name||'')+' · '+(u.kind||'وحدة')+' '+(u.no||'')+(u.buyer?' · '+u.buyer:'')+' ('+u.status+')'})}).sort((a,b)=>a.label.localeCompare(b.label,'ar'))}
function pickDeal(id){const u=deals().find(x=>x.id===id);if(!u)return;
  if(u.buyer)D.client=u.buyer;D.ptype=[u.kind,u.p.name].filter(has).join(' - ');if(u.deed)D.deed=u.deed;
  D.loc=['الرياض',u.p.loc,u.plot?'قطعة '+u.plot:''].filter(has).join('، ');
  const r=(D.chk||[]).find(x=>x.item==='قيمة العقار');if(r&&u.price)r.amt=u.price;D.unit_id=u.id;redraw()}

/* تقرير سمة */
async function readSimah(inp){const f=inp.files&&inp.files[0],m=$('.nm-sm');if(!f)return;m.textContent='بقرا التقرير…';
  try{if(!window.SIMAH)throw new Error('no parser');const r=await window.SIMAH.readFile(f);
    if(r.scanned){m.textContent='التقرير ده صورة ممسوحة ومفيهوش نص، اكتب الالتزامات والتقييم باليد.';return}
    if(r.name&&!has(D.client))D.client=r.name;if(r.name&&has(D.client)&&D.client!==r.name)D.client=r.name;if(r.id)D.nid=r.id;
    if(r.score)D.score=String(r.score);if(r.band)D.band=r.band;
    if(r.date){const p=r.date.split('-');D.rep_date=p[2]+'-'+p[1]+'-'+p[0]}
    if(kind==='ES')D.liab=r.rows.map(x=>({lender:x.lender,type:x.type,status:x.status,rem:x.rem}));
    else D.liab_txt=r.rows.length?r.rows.length+' التزامات، المتبقي '+N().money(r.total,2)+' ريال':'لا يوجد';
    D.simah={kind:r.kind,date:r.date,total:r.total,id:r.id||''};
    redraw();const mm=$('.nm-sm');
    mm.textContent='اتقرا '+(r.kind||'التقرير')+' بتاريخ '+(r.date||'—')+': '+r.rows.length+' التزام، الإجمالي '+N().money(r.total,2)+' ريال'+(r.totalReported!=null?' (التقرير: القائم '+N().money(r.totalReported,2)+' + المتعثر '+N().money(r.defaultReported||0,2)+')':'')+'. '+(r.warnings||[]).join(' ')+' راجع الجدول قبل الإصدار.'}
  catch(e){console.error('simah',e);m.textContent='ما قدرتش أقرا الملف ده. اتأكد إنه PDF من سمة، أو اكتب البيانات باليد.'}
  finally{inp.value=''}}

/* تعريف الراتب */
async function readSal(inp){const f=inp.files&&inp.files[0],m=$('.nm-sm');if(!f)return;m.textContent='بقرا تعريف الراتب…';
  try{if(!window.SIMAH||!window.SIMAH.readSalary)throw new Error('no parser');const r=await window.SIMAH.readSalary(f);const M=N().money;
    if(r.scanned){D.sal_id='';D.sal_id_read='';redraw();$('.nm-sm').textContent='تعريف الراتب ده صورة ممسوحة ومفيهوش نص يتقري، اكتب جهة العمل والراتب ورقم الهوية اللي فيه باليد.';return}
    const want=kind==='DP'?'net':'gross',alt=want==='net'?'gross':'net',v=r[want]!=null?r[want]:r[alt];
    if(r.employer)D.employer=r.employer;if(v!=null)D.salary=String(v);D.sal_id=r.id||'';D.sal_id_read=r.id||'';
    const F=r.found||{},lab={basic:'الأساسي',housing:'السكن',transport:'النقل',other:'بدلات أخرى',gross:'الإجمالي',net:'الصافي',gosi:'التأمينات'};
    const parts=Object.keys(lab).filter(k=>F[k]!=null).map(k=>lab[k]+' '+M(F[k]));
    const out=[];
    out.push(r.employer?'جهة العمل: '+r.employer+'.':'ما لقيتش جهة العمل، اكتبها باليد.');
    out.push(r.id?'رقم الهوية في التعريف: '+r.id+'.':'ما لقيتش رقم الهوية في التعريف، اكتبه باليد في خانة «رقم الهوية في تعريف الراتب».');
    if(parts.length)out.push('اللي في التعريف: '+parts.join('، ')+'.');
    if(v==null)out.push('ما لقيتش الراتب، اكتبه باليد.');
    else{const nm=want==='net'?'صافي الراتب':'إجمالي الراتب';
      if(r[want]==null)out.push('التعريف مفيهوش '+(want==='net'?'الصافي':'الإجمالي')+'، فحطيت '+(want==='net'?'الإجمالي':'الصافي')+' '+M(v)+'. عدّله لو عندك الرقم.');
      else{let t='حطيت '+nm+' '+M(v);
        if(want==='gross'&&r.grossCalc)t+=' (الأساسي + البدلات)';
        if(want==='net'&&r.netEst)t+=' تقديري: الأساسي + البدلات − تأمينات '+M(r.gosiEst)+' (9.75% من الأساسي + السكن). عدّله لو التأمينات الفعلية مختلفة';
        else if(want==='net'&&r.netCalc)t+=' (الأساسي + البدلات − التأمينات)';
        out.push(t+'.')}}
    redraw();$('.nm-sm').textContent=out.join(' ')+' راجعهم قبل الإصدار.'}
  catch(e){console.error('salary',e);m.textContent='ما قدرتش أقرا الملف ده. اكتب جهة العمل والراتب باليد.'}
  finally{inp.value=''}}

/* طلب الصياغة */
async function copyPrompt(){const t=N().prompt(kind,D),m=$('.nm-cm');
  try{await navigator.clipboard.writeText(t);m.textContent='اتنسخ. الزقه في Claude وهات الرد.'}
  catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();
    m.textContent=ok?'اتنسخ. الزقه في Claude وهات الرد.':'ما قدرتش أنسخ لوحدي.';if(!ok){const d=modal('<h3>طلب الصياغة</h3><p class="small">علّم الكلام كله وانسخه.</p><textarea rows="14" style="width:100%">'+esc(t)+'</textarea><div class="tools"><button type="button" data-a="x">إغلاق</button></div>');d.querySelector('[data-a=x]').onclick=()=>d.close()}}}
function fillReply(){const t=$('textarea[data-a=reply]').value,r=N().parseReply(t),m=$('.nm-cm');
  const n=Object.keys(r).length;if(!n){m.textContent='ما لقيتش [الضمانات] أو [التوصية] أو [الغرض] في الرد.';return}
  if(r.purpose)D.purpose=r.purpose;if(r.guar&&r.guar.length){D.guar=r.guar;D.gshort=r.guar.map(()=>'')}if(r.rec)D.rec=r.rec;redraw();const mm=$('.nm-cm');if(mm)mm.textContent='اتملت الخانات من الرد. راجعها في المعاينة.'}

/* الإصدار */
function missing(){const m=[];const req=kind==='TR'?[['requester','اسم مقدم الطلب'],['amount','المبلغ'],['purpose','الغرض']]:kind==='DP'?[['client','اسم العميل'],['dp','الدفعة الأولى']]:[['client','اسم العميل'],['amount','المبلغ']];
  for(const [k,l] of req)if(!has(D[k]))m.push(l);
  if(kind!=='TR'){if(!has(D.nid))m.push('رقم الهوية');if(!has(D.sal_id))m.push('رقم الهوية في تعريف الراتب')}
  if(kind==='TR'){const A=cfg().accounts;if(!A.find(a=>a.k===D.from)||!A.find(a=>a.k===D.to))m.push('الحسابين');else if(D.from===D.to)m.push('حساب مختلف للتحويل')}
  return m}
const braces=()=>docHtml(kind,D,{}).replace(/<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').match(/\{[^{}<>]+\}/g)||[];
async function issue(btn){const msg=$('.nm-msg'),miss=missing();
  if(miss.length){msg.textContent='ناقص: '+miss.join('، ')+'.';return}
  const ie=idErr();if(ie){msg.textContent=ie;return}
  const b=braces();if(b.length){msg.textContent='لسه فيه خانات بين {} ما اتملتش: '+[...new Set(b)].join('، ')+'. املاها أو امسحها قبل الإصدار.';return}
  const K=N().KINDS[kind],br=(cfg().branches.find(x=>x.k===D.branch)||{}).name||'';
  const d=modal('<h3>إصدار '+esc(K.name)+'</h3><p>هيتحجز رقم جديد للنموذج ده من التسلسل، ومش هيتمسح بعد كده. لو فيه غلط بعد الإصدار، ألغيه من السجل وطلّع غيره.</p>'
    +'<ul class="small"><li>الفرع: '+esc(br)+'</li><li>'+esc(N().summary(kind,D).name)+' · '+N().money(N().summary(kind,D).amount)+' ريال</li></ul>'
    +'<div class="tools"><button type="button" class="pri" data-a="y">إصدار</button><button type="button" data-a="n">رجوع</button></div>');
  d.addEventListener('click',async e=>{const a=e.target.dataset&&e.target.dataset.a;if(a==='n')d.close();if(a!=='y')return;e.target.disabled=true;d.close();
    btn.disabled=true;msg.textContent='بحجز الرقم…';
    try{const c=cfg(),snap={people:c.people,branches:c.branches.filter(x=>x.k===D.branch),accounts:c.accounts.filter(x=>x.k===D.from||x.k===D.to)};
      const s=N().summary(kind,D);
      const {data,error}=await C.sb.rpc('form_issue',{p_kind:kind,p_branch:D.branch||'',p_date:D.date||null,p_party:s.name,p_amount:s.amount,p_data:{d:D,cfg:snap},p_due:(kind!=='TR'&&D.back_date)||null});
      if(error||!data)throw error||new Error('no row');const row=Array.isArray(data)?data[0]:data;
      FORMS.unshift(row);msg.textContent='اتصدر برقم '+row.no+'.';
      try{await output(docHtml(kind,D,{no:row.no,cfg:snap}),fname(kind,D,row.no),msg)}
      catch(e2){console.error(e2);msg.textContent='اتصدر برقم '+row.no+'، بس الملف ما طلعش. اطبعه من السجل.'}
      try{localStorage.removeItem(DKEY(kind))}catch(_){}D=blank(kind);setTimeout(()=>{if(view==='new')go('log')},4000)}
    catch(e3){console.error('issue',e3);msg.textContent='ما اتصدرش: '+((e3&&e3.message)||'جرّب تاني')}
    finally{btn.disabled=false}})}
async function draftPdf(btn){const msg=$('.nm-msg');btn.disabled=true;msg.textContent='مسودة من غير رقم.';
  try{await output(docHtml(kind,D,{draft:true}),fname(kind,D,'مسودة'),msg)}catch(e){console.error(e);msg.textContent='ما قدرتش أجهز المسودة.'}finally{btn.disabled=false}}
const rowDoc=f=>{const x=f.data||{};return docHtml(f.kind,x.d||{},{no:f.no,cfg:x.cfg&&x.cfg.people?Object.assign({branches:[],accounts:[]},x.cfg):cfg(),cancelled:f.status==='cancelled'})};
async function signUp(inp){const tr=inp.closest('tr[data-id]'),f=tr&&FORMS.find(x=>x.id===tr.dataset.id),file=inp.files&&inp.files[0];inp.value='';if(!f||!file)return;
  if(!/^(application\/pdf|image\/(jpeg|png))$/.test(file.type)){alert('ارفع PDF أو صورة JPG أو PNG.');return}
  if(file.size>10*1024*1024){alert('الملف أكبر من 10 ميجا.');return}
  const lab=inp.closest('label');if(lab)lab.classList.add('busy');
  try{const ext=file.type==='application/pdf'?'pdf':file.type==='image/png'?'png':'jpg',path=f.id+'/'+f.no+'-'+Date.now()+'.'+ext;
    const up=await C.sb.storage.from('forms-signed').upload(path,file,{contentType:file.type,upsert:false});if(up.error)throw up.error;
    const {data,error}=await C.sb.rpc('form_sign',{p_id:f.id,p_path:path});if(error){try{await C.sb.storage.from('forms-signed').remove([path])}catch(_){}throw error}Object.assign(f,Array.isArray(data)?data[0]:data);draw()}
  catch(e){alert('ما اترفعتش: '+((e&&e.message)||'جرّب تاني'))}finally{if(lab)lab.classList.remove('busy')}}
async function logAct(a,tr,btn){const f=FORMS.find(x=>x.id===tr.dataset.id);if(!f)return;const K=N().KINDS[f.kind];
  if(a==='lprint')return printHtml(rowDoc(f),fname(f.kind,(f.data||{}).d||{},f.no));
  if(a==='lpdf'){const l=btn.textContent;btn.disabled=true;btn.textContent='بيتجهز…';try{await savePdf(rowDoc(f),fname(f.kind,(f.data||{}).d||{},f.no));btn.textContent='اتنزل'}catch(e){console.error('pdf',e);btn.textContent='ما اتنزلش'}finally{btn.disabled=false;setTimeout(()=>{btn.textContent=l},2500)}return}
  if(a==='ltr'){kind='TR';const dd=(f.data||{}).d||{};D=blank('TR');D.link=f.no;D.amount=String(f.amount||'');
    D.purpose=f.kind==='DP'?N().fill(N().LIB.p_tr[0],{'الدفعة الأولى':N().money(dd.dp),'الضريبة':N().money(dd.tax),'اسم العميل':f.party}):N().fill(N().LIB.p_tr[1],{'اسم العميل':f.party,'رقم النموذج':f.no});go('new');return}
  if(a==='lview'){const l=btn.textContent;btn.disabled=true;try{const {data,error}=await C.sb.storage.from('forms-signed').createSignedUrl(f.signed_path,300);if(error||!data)throw error||new Error('x');
      const w=window.open(data.signedUrl,'_blank','noopener');if(!w){const a2=document.createElement('a');a2.href=data.signedUrl;a2.target='_blank';a2.rel='noopener';document.body.appendChild(a2);a2.click();a2.remove()}}
    catch(e){alert('ما قدرتش أفتح النسخة الموقعة: '+((e&&e.message)||''))}finally{btn.disabled=false;btn.textContent=l}return}
  if(a==='lrec'){const t=todayISO(),d=modal('<h3>اتسدد مبلغ '+esc(f.no)+'</h3><p>'+esc(f.party||'')+' · '+N().money(f.amount)+' ريال. تاريخ الاسترداد '+esc(N().dmy(dueOf(f)))+'.</p><label class="nm-f"><span>اتسدد يوم</span><input type="date" data-d="1" value="'+t+'"></label><label class="nm-f w"><span>ملاحظة (اختياري)</span><input data-r="1" placeholder="مثلا: اتحول من فائض الشيك"></label><div class="tools"><button type="button" class="pri" data-a="y">تسجيل</button><button type="button" data-a="n">رجوع</button></div>');
    d.addEventListener('click',async e=>{const k=e.target.dataset&&e.target.dataset.a;if(k==='n')d.close();if(k!=='y')return;const on=d.querySelector('[data-d]').value;if(!on)return;
      e.target.disabled=true;const {data,error}=await C.sb.rpc('form_recover',{p_id:f.id,p_on:on,p_note:d.querySelector('[data-r]').value.trim()});d.close();
      if(error){alert('ما اتسجلش: '+error.message);return}Object.assign(f,Array.isArray(data)?data[0]:data);draw()});return}
  if(a==='lunrec'){if(!confirm('ترجّع '+f.no+' لحالة «لسه ما اتسددش»؟'))return;const {data,error}=await C.sb.rpc('form_recover',{p_id:f.id,p_on:null,p_note:null});
    if(error){alert('ما اتعملش: '+error.message);return}Object.assign(f,Array.isArray(data)?data[0]:data);draw();return}
  if(a==='lcx'){const d=modal('<h3>إلغاء '+esc(f.no)+'</h3><p>الرقم هيفضل في السجل بحالة «ملغي»، ومش هيتعاد استخدامه. السبب لازم يتكتب.</p><label class="nm-f w"><span>سبب الإلغاء</span><input data-r="1"></label><div class="tools"><button type="button" class="del" data-a="y">إلغاء النموذج</button><button type="button" data-a="n">رجوع</button></div>');
    d.addEventListener('click',async e=>{const k=e.target.dataset&&e.target.dataset.a;if(k==='n')d.close();if(k!=='y')return;const r=d.querySelector('[data-r]').value.trim();if(r.length<3){d.querySelector('[data-r]').focus();return}
      e.target.disabled=true;const {data,error}=await C.sb.rpc('form_cancel',{p_id:f.id,p_reason:r});d.close();
      if(error){alert('ما اتلغاش: '+error.message);return}const row=Array.isArray(data)?data[0]:data;Object.assign(f,row||{status:'cancelled',cancel_reason:r});draw()})}}

/* ---------- الأحداث ---------- */
function wire(){
  root.addEventListener('input',e=>{const t=e.target;
    if(t.dataset.k){D[t.dataset.k]=t.value;refresh();return}
    if(t.dataset.r){const R=D[t.dataset.r];if(R&&R[+t.dataset.i]){R[+t.dataset.i][t.dataset.c]=t.value;refresh()}return}
    if(t.dataset.g!=null){D.guar[+t.dataset.g]=t.value;refresh();return}
    if(t.dataset.lf){LF[t.dataset.lf]=t.value;if(t.tagName!=='INPUT'){draw()}else{clearTimeout(t._t);t._t=setTimeout(()=>{draw();const q=$('[data-lf=q]');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}},300)}}});
  root.addEventListener('change',e=>{const t=e.target,a=t.dataset.a;
    if(t.dataset.k==='decision'||t.dataset.k==='branch'&&kind==='TR'){D[t.dataset.k]=t.value;redraw();return}
    if(t.dataset.lf&&t.tagName==='SELECT')return;
    if(a==='simah')return readSimah(t);
    if(a==='salary')return readSal(t);
    if(a==='lsignf')return signUp(t);
    if(a==='deal'&&t.value)return pickDeal(t.value);
    if(a==='pur'&&t.value!==''){D.purpose=N().LIB[t.dataset.l][+t.value];redraw();return}
    if(a==='gadd'&&t.value!==''){const L=N().LIB[kind==='ES'?'g_es':'g_dp'];D.guar=D.guar||[];D.gshort=D.gshort||[];
      if(t.value==='new'){D.guar.push('');D.gshort.push('')}else{const g=L[+t.value];
        const vals={'المبلغ':has(D.amount)?N().money(D.amount):has(D.dp)?N().money(N().n0(D.dp)+N().n0(D.tax)):undefined,'تاريخ الاسترداد':D.back_date?N().dmy(D.back_date):undefined,'الفائض':has(D.surplus)?N().money(D.surplus):surplusAuto()!=null?N().money(surplusAuto()):undefined,'التاريخ':N().dmy(N().isoToday())};
        D.guar.push(N().fill(g.t,vals));D.gshort.push(g.short)}redraw();return}
    if(a==='link'){D.link=t.value;const f=FORMS.find(x=>x.no===t.value);if(f){const dd=(f.data||{}).d||{};D.amount=String(f.amount||'');
      D.purpose=f.kind==='DP'?N().fill(N().LIB.p_tr[0],{'الدفعة الأولى':N().money(dd.dp),'الضريبة':N().money(dd.tax),'اسم العميل':f.party}):N().fill(N().LIB.p_tr[1],{'اسم العميل':f.party,'رقم النموذج':f.no})}redraw()}});
  root.addEventListener('click',e=>{const sv=e.target.closest('.nm-nav a[href^="#forms-"]');if(sv){e.preventDefault();const v=sv.getAttribute('href').slice(7);if(v==='log')loadForms().then(()=>go(v));else go(v);return}
    const b=e.target.closest('button,[data-kind]');if(!b||!root.contains(b))return;const a=b.dataset.a;
    if(b.dataset.kind){if(b.dataset.kind===kind)return;saveDraft();kind=b.dataset.kind;D=loadDraft(kind)||blank(kind);draw();return}
    if(a==='back')return goBack();
    if(a==='radd'){(D[b.dataset.k]=D[b.dataset.k]||[]).push({});redraw();return}
    if(a==='rdel'){D[b.dataset.k].splice(+b.dataset.i,1);redraw();return}
    if(a==='gdel'){D.guar.splice(+b.dataset.i,1);(D.gshort||[]).splice(+b.dataset.i,1);redraw();return}
    if(a==='rec'){D.rec=N().recommend(kind,D);redraw();return}
    if(a==='copy')return copyPrompt();
    if(a==='fill')return fillReply();
    if(a==='issue')return issue(b);
    if(a==='dpdf')return draftPdf(b);
    if(a==='reset'){const d=modal('<h3>تفريغ النموذج؟</h3><p>كل الخانات اللي كتبتها في النموذج ده هتتمسح مرة واحدة.</p><div class="tools"><button type="button" class="pri" data-a="y">فرّغ النموذج</button><button type="button" data-a="n">رجوع</button></div>');
      d.addEventListener('click',ev=>{const k=ev.target.dataset&&ev.target.dataset.a;if(k==='y'){D=blank(kind);try{localStorage.removeItem(DKEY(kind))}catch(_){}d.close();draw()}if(k==='n')d.close()});return}
    if(a==='reload'){loadForms().then(draw);return}
    if(a==='xls'){const m=LF.m,x=$('.nm-xm');b.disabled=true;(async()=>{try{await save('سجل النماذج - '+(m?m.slice(5)+'-'+m.slice(0,4):'كل الشهور')+'.xlsx',exportMonth(m));if(x)x.textContent='اتنزل.'}catch(e){console.error(e);if(x)x.textContent='ما اتنزلش.'}finally{b.disabled=false}})();return}
    if(a==='aadd'||a==='adel'){const f=b.closest('form');const c=readSet(f);if(a==='aadd')c.accounts.push({k:'a'+Date.now().toString(36),bank:'',label:'',short:'',iban:''});else c.accounts.splice(+b.dataset.i,1);
      CFG=Object.assign({},CFG,c);if(!c.accounts.length)CFG.accounts=[{k:'a1'}];draw();return}
    const tr=b.closest('tr[data-id]');if(tr&&a&&a.startsWith('l'))return logAct(a,tr,b)});
  root.addEventListener('submit',async e=>{const f=e.target.closest('form.nm-set');if(!f)return;e.preventDefault();const m=f.querySelector('.nm-msg');m.textContent='بحفظ…';
    const v=readSet(f);const {error}=await C.sb.from('forms_set').upsert({key:'cfg',value:v});
    if(error){m.textContent='ما اتحفظش: '+error.message;return}CFG=v;m.textContent='اتحفظت الإعدادات.'});
  addEventListener('resize',()=>fitPaper());
}

function tabs(){const a=document.querySelector('.tabs a[data-t="forms"]');if(a)a.hidden=!can()}
window.NM={can,
  mount(c){C=c;tabs()},
  async show(el,h){if(!can()){el.innerHTML='';return}root=el;
    const k=(h||'').replace(/^#forms-?/,'');if(VIEWS.some(v=>v[0]===k))view=k;
    if(!mounted){mounted=true;el.innerHTML='<section class="band"><div class="wrap"><p class="note">بحمّل النماذج…</p></div></section>';wire();
      await Promise.all([loadCfg(),loadForms(),watchPm().catch(()=>{})]);D=loadDraft(kind)||blank(kind)}
    else if(view==='log')await loadForms();
    draw()},
  _t:{docHtml,pageDoc,fit,pdfBlob,missing:()=>missing(),get D(){return D},set D(v){D=v},get kind(){return kind},set kind(v){kind=v},cfg,FORMS:()=>FORMS}};
if(window.__mcCtx){window.NM.mount(window.__mcCtx);if(/^#forms/.test(location.hash))try{dispatchEvent(new HashChangeEvent('hashchange'))}catch(e){}}
})();
