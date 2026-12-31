/* قراءة تقرير سمة (تقرير ملم / الأساسي / الذكي) جوه المتصفح نفسه: الملف ما بيتبعتش لأي مكان.
   بيطلّع: اسم العميل، رقم الهوية، تاريخ التقرير، التقييم الائتماني ودرجته، وجدول الالتزامات القائمة
   (المنتجات النشطة + منتجات اشتري الآن ادفع لاحقًا بمتبقي + المنتجات المتعثرة النشطة).
   لو التقرير صورة ممسوحة (مفيش نص جواه) بيرجع scanned:true والجدول يتملا باليد. */
(function(root){
'use strict';
const AR_DIG='٠١٢٣٤٥٦٧٨٩';
const clean=s=>String(s||'').normalize('NFKC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'')
  .replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[٠-٩]/g,d=>AR_DIG.indexOf(d));
const NUMTOK=/^[\d.,/:\-]+$/;
const rev=s=>s.split('').reverse().join('');

/* السطور: بنجمّع الحروف اللي على نفس الارتفاع، وبنرتبها من اليمين للشمال، وبنفصل الكلمات بالمسافات */
function lines(items){
  const it=items.map(i=>({s:clean(i.s),x:i.x,y:i.y,w:i.w||0})).filter(i=>i.s.trim());
  it.sort((a,b)=>b.y-a.y||b.x-a.x);
  const L=[];
  for(const i of it){let l=null;for(let k=L.length-1;k>=0&&k>=L.length-4;k--)if(Math.abs(L[k].y-i.y)<2.6){l=L[k];break}
    if(!l)L.push(l={y:i.y,a:[]});l.a.push(i)}
  L.sort((a,b)=>b.y-a.y);
  return L.map(l=>{l.a.sort((a,b)=>b.x-a.x);const ch=[];let cur=null,prev=null;
    for(const i of l.a){const g=prev?prev.x-(i.x+i.w):0;
      if(!cur||g>9){cur={s:'',x0:i.x,x1:i.x+i.w};ch.push(cur)}else if(g>1.6)cur.s+=' ';
      cur.s+=i.s;cur.x0=Math.min(cur.x0,i.x);cur.x1=Math.max(cur.x1,i.x+i.w);prev=i}
    ch.forEach(c=>{c.s=c.s.replace(/\s+/g,' ').trim();c.c=(c.x0+c.x1)/2});
    return {y:l.y,ch:ch.filter(c=>c.s),t:ch.map(c=>c.s).join(' | ')}}).filter(l=>l.ch.length)}

/* بعض النسخ المطبوعة من الآيفون بتطلع الأرقام مقلوبة (30/50/8102 بدل 2018/05/03) */
function fixDigits(pages){
  let ok=0,bad=0;
  for(const P of pages)for(const l of P)for(const c of l.ch)for(const w of c.s.split(' ')){
    if(/^(19|20)\d\d\/\d\d\/\d\d$/.test(w))ok++;else if(/^\d\d\/\d\d\/\d\d(91|02)$/.test(w))bad++}
  if(bad<=ok)return false;
  for(const P of pages)for(const l of P){for(const c of l.ch)c.s=c.s.split(' ').map(w=>NUMTOK.test(w)?rev(w):w).join(' ');l.t=l.ch.map(c=>c.s).join(' | ')}
  return true}

const num=s=>{const m=String(s||'').replace(/,/g,'').match(/-?\d+(?:\.\d+)?/);return m?+m[0]:null};
const isNum=s=>/^-?\d[\d,]*(\.\d+)?$/.test(String(s||'').trim());
const isDate=s=>/^\d{4}\/\d\d\/\d\d$/.test(String(s||'').trim());
const dmy=s=>{const m=/(\d{4})\/(\d\d)\/(\d\d)/.exec(s||'');return m?m[3]+'-'+m[2]+'-'+m[1]:''};
const fixWords=s=>String(s||'').replace(/جد ا/g,'جدا').replace(/\s+/g,' ').trim();

const SECT=['ملخص المنتجات النشطة','المنتجات النشطة المكفولة','منتجات اشتري الآن ادفع لاحقا','ملخص المنتجات المتعثرة','المنتجات المتعثرة النشطة',
  'المنتجات المتعثرة المدفوعة','ملخص المنتجات المتعثرة المكفولة','المنتجات المتعثرة المكفولة النشطة','المنتجات المتعثرة المكفولة المدفوعة','الشيكات المرتجعة',
  'تفاصيل المنتجات','الاستعلامات الأخيرة','قرارات محاكم التنفيذ','الملاحظات','البيانات الشخصية','ملخص عام','التقييم الائتماني'];
const norm=s=>clean(s).replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
const SN=SECT.map(norm);
const secOf=l=>l.ch.length===1?SN.indexOf(norm(l.ch[0].s)):-1;

/* كل السطور ورا بعض، وكل سطر عارف صفحته وقسمه */
function flat(pages){const out=[];let sec=-1;
  pages.forEach((P,pi)=>P.forEach(l=>{
    if(/^صفحة \d/.test(l.t)||/بواسطة الشركة السعودية/.test(l.t)||/رقم الهوية:/.test(l.t)||/التاريخ والوقت/.test(l.t)||l.ch.length===1&&/^(الذكي|الأساسي|الاساسي|الائتماني|تقرير|التقرير|ملم)$/.test(l.ch[0].s))return;
    const s=secOf(l);if(s>=0){sec=s;out.push({p:pi,l,sec,head:true});return}
    out.push({p:pi,l,sec})}));
  return out}

/* جدول بعنوانين (سطرين) وأعمدة: بنوزّع كل جزء على أقرب عمود */
function table(rows){
  const res=[];let i=0;
  while(i<rows.length){
    const a=rows[i].l,b=rows[i+1]&&rows[i+1].l;
    if(!(b&&a.ch.length>=5&&b.ch.length>=5&&a.ch.every(c=>!isNum(c.s))&&a.ch.some(c=>/^(نوع|الجهة)$/.test(c.s)))){i++;continue}
    const cols=a.ch.map(c=>{const m=b.ch.reduce((x,d)=>Math.abs(d.c-c.c)<Math.abs(x.c-c.c)?d:x,b.ch[0]);return {c:c.c,name:(c.s+' '+(Math.abs(m.c-c.c)<30?m.s:'')).trim()}});
    let j=i+2;const body=[];
    while(j<rows.length){const l=rows[j].l,n2=rows[j+1]&&rows[j+1].l;
      if(n2&&l.ch.length>=5&&l.ch.every(c=>!isNum(c.s))&&l.ch.some(c=>/^(نوع|الجهة|تاريخ)$/.test(c.s))&&n2.ch.length>=5)break; /* عنوان جدول تاني */
      if(/^لا توجد/.test(l.t)){j++;break}
      body.push(l);j++}
    const anchors=body.filter(l=>l.ch.filter(c=>isNum(c.s.split(' ')[0])||isDate(c.s.split(' ')[0])).length>=2);
    const recs=anchors.map(l=>({y:l.y,cells:cols.map(()=>[])}));
    for(const l of body){if(!recs.length)break;
      let r=recs.reduce((x,q)=>Math.abs(q.y-l.y)<Math.abs(x.y-l.y)?q:x,recs[0]);
      for(const c of l.ch){let k=0,best=1e9;cols.forEach((co,ci)=>{const dd=Math.abs(co.c-c.c);if(dd<best){best=dd;k=ci}});
        r.cells[k].push({y:l.y,s:c.s})}}
    for(const r of recs){const o={};cols.forEach((co,ci)=>{o[co.name]=r.cells[ci].sort((x,y)=>y.y-x.y).map(z=>z.s).join(' ').replace(/\s+/g,' ').trim()});res.push(o)}
    i=j}
  return res}
const pick=(o,...keys)=>{for(const k of keys){const f=Object.keys(o).find(n=>norm(n).includes(norm(k)));if(f&&o[f])return o[f]}return ''};

/* بلوكات اشتري الآن ادفع لاحقًا: اسم الجهة وحالة المنتج، وبعدين صف أرقام بنفس ترتيب العناوين */
function bnpl(rows){
  const out=[];let cur=null;
  for(let i=0;i<rows.length;i++){const l=rows[i].l;
    const st=/حالة المنتج: ?([^|]+)/.exec(l.t);
    if(st){const nm=l.ch.filter(c=>!/حالة المنتج|رقم الحس|^منتج /.test(c.s)&&!/^[A-F0-9-]+$/i.test(c.s)).map(c=>c.s);
      cur={lender:nm.join(' '),status:st[1].replace(/^منتج\s*/,'').trim(),y:l.y};
      /* اسم الجهة ممكن يكون مكسور على سطرين قبل وبعد السطر ده */
      for(const k of[i-1,i+1]){const q=rows[k]&&rows[k].l;if(q&&Math.abs(q.y-l.y)<9){const extra=q.ch.filter(c=>c.c>420&&!/رقم الحس|حالة|^منتج /.test(c.s)&&!/^[A-F0-9-]+$/i.test(c.s)).map(c=>c.s).join(' ');
        if(extra)cur.lender=k<i?extra+' '+cur.lender:cur.lender+' '+extra}}
      if(!cur.lender){const q=rows[i-1]&&rows[i-1].l;if(q)cur.lender=q.ch.filter(c=>c.c>420).map(c=>c.s).join(' ')}
      cur.lender=cur.lender.replace(/\s+/g,' ').trim();out.push(cur);continue}
    if(cur&&cur.rem==null){const v=l.ch.map(c=>c.s);if(v.length>=8&&isDate(v[0])&&v.slice(1,7).every(x=>isNum(x)||isDate(x))){cur.rem=num(v[4]);cur.over=num(v[5]);cur.inst=num(v[6]);cur.upd=v[7]}}}
  return out.filter(b=>b.rem!=null)}

const dual=(n,one,two,many)=>n===1?one:n===2?two:n+' '+(n<=10?many:one);

function parse(pagesItems){
  const pages=pagesItems.map(lines);
  const textLen=pages.reduce((s,P)=>s+P.reduce((x,l)=>x+l.t.length,0),0);
  if(textLen<200)return {scanned:true,rows:[]};
  const reversed=fixDigits(pages);
  const all=flat(pages);
  const lineText=all.map(r=>r.l.t);
  const r={scanned:false,reversed,rows:[],warnings:[]};
  const find=re=>{for(const t of lineText){const m=re.exec(t);if(m)return m}return null};
  /* البيانات الشخصية */
  const nm=all.find(x=>/^اسم العميل:/.test(x.l.ch[0].s));if(nm&&nm.l.ch[1])r.name=fixWords(nm.l.ch[1].s);
  const id=find(/رقم الهوية ?: \| (\d{10})/);if(id)r.id=id[1];
  for(const P of pages){for(const l of P){const m=/التاريخ والوقت: ?(\d{4}\/\d\d\/\d\d|\d\d\/\d\d\/\d{4})/.exec(l.t);if(m){r.date=dmy(m[1].length===10&&m[1][2]==='/'?m[1].split('/').reverse().join('/'):m[1]);break}}if(r.date)break}
  const top=pages[0]?pages[0].slice(0,12).map(l=>l.t).join(' '):'';r.kind=/ملم/.test(top)?'تقرير ملم الائتماني':/الذكي/.test(top)?'التقرير الائتماني الذكي':/الأساسي|الاساسي/.test(top)?'التقرير الائتماني الأساسي':'';
  const tot=find(/إجمالي الالتزامات الائتمانية القائمة : \| ([\d.]+)/);if(tot)r.totalReported=num(tot[1]);
  const totd=find(/المتبقي من الالتزامات الائتمانية المتعثرة : \| ([\d.]+)/);if(totd)r.defaultReported=num(totd[1]);
  /* التقييم: رقم من 300 لـ 900 لوحده في قسم التقييم، والدرجة كلمة من القائمة */
  const sc=all.filter(x=>x.sec===SN.indexOf(norm('التقييم الائتماني')));
  const BANDS=['منخفض جدا','منخفض','متوسط','مقبول','جيد جدا','جيد','ممتاز'];
  for(const x of sc)for(const c of x.l.ch){if(c.c<400)continue;const s=fixWords(c.s);if(r.score==null&&/^\d{3}$/.test(s)&&+s>=300&&+s<=900)r.score=+s;
    if(!r.band){const b=BANDS.find(b=>norm(s)===norm(b));if(b)r.band=b==='منخفض جدا'?'منخفض جداً':b==='جيد جدا'?'جيد جداً':b}}
  /* الجداول */
  const inSec=name=>all.filter(x=>!x.head&&x.sec===SN.indexOf(norm(name)));
  const act=table(inSec('ملخص المنتجات النشطة'));
  for(const o of act){const rem=num(pick(o,'المبلغ المتبقي'));if(rem==null)continue;if(rem<=0.004){r.zero=(r.zero||0)+1;continue}
    r.rows.push({lender:fixWords(pick(o,'الجهة المانحة')),type:fixWords(pick(o,'نوع المنتج')),status:fixWords(pick(o,'حالة السداد'))||'—',rem,inst:num(pick(o,'مبلغ القسط')),src:'active'})}
  const bn=bnpl(inSec('منتجات اشتري الآن ادفع لاحقا'));
  const groups=new Map();
  for(const b of bn){if(!(b.rem>0.004))continue;const k=norm(b.lender);if(!groups.has(k))groups.set(k,{lender:b.lender,n:0,rem:0,over:0,def:0});
    const g=groups.get(k);g.n++;g.rem+=b.rem;g.over+=b.over||0;if(/متعثر/.test(b.status))g.def++}
  for(const g of groups.values()){
    const st=g.over>0.004||g.def?'متأخر':'منتظم';
    const tail=g.def?'، منها '+(g.def===1?'حساب متعثر':g.def===2?'حسابان متعثران':g.def+' حسابات متعثرة'):'';
    r.rows.push({lender:fixWords(g.lender),type:'شراء آجل'+(g.n>1?' ('+dual(g.n,'حساب','حسابان','حسابات')+')':''),status:st+tail,rem:Math.round(g.rem*100)/100,src:'bnpl'})}
  const hasBnplDefault=[...groups.values()].some(g=>g.def>0);
  for(const [sname,tag] of [['المنتجات المتعثرة النشطة',''],['المنتجات المتعثرة المكفولة النشطة',' (مكفول)']]){
    for(const o of table(inSec(sname))){const type=fixWords(pick(o,'نوع المنتج'));
      if(/تسوق|اشتري/.test(type)&&(hasBnplDefault||groups.size))continue; /* موجود في الشراء الآجل */
      const rem=num(pick(o,'المبلغ المتعثر حاليا','المتعثر حاليا'))??num(pick(o,'مبلغ التعثر'));if(rem==null||rem<=0)continue;
      r.rows.push({lender:fixWords(pick(o,'الجهة المانحة')),type:type+tag,status:'متعثر'+(pick(o,'حالة التعثر')?' - '+fixWords(pick(o,'حالة التعثر')):''),rem,src:'default'})}}
  r.total=Math.round(r.rows.reduce((s,x)=>s+(+x.rem||0),0)*100)/100;
  if(!r.rows.length)r.warnings.push('ما لقيتش التزامات قائمة في التقرير.');
  if(r.score==null)r.warnings.push(lineText.some(t=>/اشترك بالباقة/.test(t))?'التقرير ده أساسي وما فيهوش تقييم ائتماني، اكتبه باليد لو عندك.':'ما لقيتش التقييم الائتماني، اكتبه باليد.');
  if(r.reversed)r.warnings.push('أرقام التقرير كانت مقلوبة في الملف واتعدلت، راجع الجدول.');
  return r}

/* pdf.js (4.10.38) من jsdelivr بنسخة ثابتة وبصمة (SRI)، والقراية بتحصل على الجهاز نفسه في الصفحة (من غير worker خارجي) */
const PJ='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
const PJS=[['pdf.min.mjs','sha384-z/XbAtvhBXJoK+yvYimnFuTCF6/2wTCDSIFD09/HtIfwFtvDKOMdAe5Z3wOChkmW','pdfjsLib'],
  ['pdf.worker.min.mjs','sha384-vbNBYP03jHFPlgtK4qSXtazEmGfmpTWlSsfq9OiU20MroW/Q9TbaEXiM7PpeWg+6','pdfjsWorker']];
let PDFJS=null;
function modScript(f,sri,g){return new Promise((ok,no)=>{if(globalThis[g]&&Object.keys(globalThis[g]).length)return ok();
  const s=document.createElement('script');s.type='module';s.src=PJ+f;s.integrity=sri;s.crossOrigin='anonymous';
  s.onload=()=>globalThis[g]?ok():no(new Error('pdfjs '+g));s.onerror=()=>{s.remove();no(new Error('pdfjs load'))};document.head.appendChild(s)})}
async function pdfjs(){if(PDFJS)return PDFJS;
  for(const [f,sri,g] of PJS)await modScript(f,sri,g);
  const m=globalThis.pdfjsLib;m.GlobalWorkerOptions.workerSrc=PJ+PJS[1][0];return PDFJS=m}
async function itemsOf(data,lib){
  const doc=await lib.getDocument({data,verbosity:0,isEvalSupported:false,disableFontFace:true}).promise;
  const pages=[];for(let p=1;p<=Math.min(doc.numPages,40);p++){const pg=await doc.getPage(p);const t=await pg.getTextContent();
    pages.push(t.items.filter(i=>i.str).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width})))}
  try{doc.destroy()}catch(e){}return pages}
async function readFile(file){const lib=await pdfjs();const buf=new Uint8Array(await file.arrayBuffer());return parse(await itemsOf(buf,lib))}


/* ---------- تعريف الراتب: جهة العمل والراتب (الإجمالي والصافي ومكوناته لو مكتوبة) ---------- */
const nrm=s=>clean(s).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[یى](?=\S)/g,'ي').replace(/ی/g,'ي').replace(/ک/g,'ك').replace(/٫/g,'.').replace(/٬/g,',');
const isAr=s=>(s.match(/[\u0600-\u06FF]/g)||[]).length>=(s.match(/[A-Za-z]/g)||[]).length;
const SAL=[
  ['gross',/(?:إجمالي|اجمالي|الإجمالي|الاجمالي|الأجمالي)\s*(?:الراتب|الأجر|الاجر|المرتب|شهريا|الشهري)?|(?:الراتب|الأجر|الاجر)\s*(?:الإجمالي|الاجمالي|الأجمالي)|total\s*(?:monthly\s*)?(?:salary|package)?|gross\s*(?:monthly\s*)?salary|يتقاضى[^\n]{0,30}قدره/i],
  ['net',/صافي\s*(?:ال)?(?:راتب|أجر|اجر|مرتب)|(?:الراتب|الأجر|الاجر)\s*الصافي|net\s*(?:monthly\s*)?salary|monthly\s*net/i],
  ['basic',/(?:الراتب|الأجر|الاجر|راتب|أجر)\s*(?:ال)?(?:أساسي|اساسي)|رات\s*\|?\s*[أا]ساسي|basic\s*(?:monthly\s*)?salary|monthly\s*basic/i],
  ['housing',/بدل?\s*\|?\s*(?:ال)?سكن|housing/i],
  ['transport',/بدل?\s*\|?\s*(?:ال)?(?:نقل|مواصل|مواصال)|(?:^|[\s|+])النقل|transport(?:ation)?/i],
  ['other',/بدل\s*(?:ال)?(?:جوال|هاتف|اتصال|طبيعة|إعاشة|اعاشة|تمثيل|خطر|ندرة)|بدلات\s*(?:أخرى|اخرى)|(?:mobile|phone|food)\s*allowance|other\s*allowances?/i],
  ['gosi',/التأمينات|التامينات|تأمينات|تامينات|gosi|social\s*insurance|حسم\s*التقاعد/i]];
const OK3=/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/,PLAIN=/^\d{1,7}(?:\.\d{1,2})?$/;
/* رقم من نص: بيرجع {v,raw} أو null. لو الرقم مقلوب (٠٠٠,٧) بيعدله */
function amounts(t){const out=[];const re=/\d[\d,.]*\d|\d/g;let m;
  while((m=re.exec(t))){const raw=m[0].replace(/[.,]$/,''),pre=t[m.index-1]||'',post=t[m.index+m[0].length]||'';
    if(/[\/\-]/.test(pre)&&/\d/.test(t[m.index-2]||'')||/[\/\-]\d/.test(t.slice(m.index+m[0].length,m.index+m[0].length+2)))continue;
    let v=null;if(OK3.test(raw)||PLAIN.test(raw)&&raw.replace('.','').length<=8)v=+raw.replace(/,/g,'');
    else{const r=rev(raw);if(OK3.test(r))v=+r.replace(/,/g,'')}
    if(v!=null&&v<2e6&&!(raw.length>=9&&!/[.,]/.test(raw)))out.push({v,raw,i:m.index})}
  return out}
function salary(pagesItems){
  const pages=pagesItems.map(lines);const L=[].concat(...pages);
  L.forEach(l=>{l.ch.forEach(c=>{c.s=nrm(c.s)});l.t=l.ch.map(c=>c.s).join(' | ');
    l.lat=!isAr(l.t)?[...l.ch].sort((a,b)=>a.x0-b.x0).map(c=>c.s).join(' | '):l.t});
  const letters=L.map(l=>l.t).join('').replace(/[^A-Za-z\u0600-\u06FF]/g,'');
  if(letters.length<40)return {scanned:true};
  const r={scanned:false,found:{},raw:{}};
  /* جهة العمل */
  const AR=L.map(l=>l.ch.filter(c=>isAr(c.s)).map(c=>c.s).join(' ')).filter(Boolean).join(' '),EN=L.filter(l=>!isAr(l.t)).map(l=>l.lat.replace(/\s*\|\s*/g,' ')).join(' ');
  const emp=[[AR,/(?:تشهد|تفيد|نفيدكم\s+نحن|نفيد\s+نحن)\s+(.{3,70}?)\s*[،,]?\s+(?:بأن|بان)\s/],
    [AR,/(?:يعمل|تعمل)\s+(?:لدى|لدي)\s+(.{3,80}?)(?=\s+(?:بداية|منذ|بوظيفة|بمسمى|اعتبارا|بمهنة)|\s*[،.|]|$)/],
    [AR,/(?:يعمل|تعمل)\s+لدينا\s+(?:ب)?((?:شركة|مؤسسة)\s+.{2,50}?)(?=\s+(?:ولا|و?منذ|بوظيفة|بمسمى)|\s*[،.|]|$)/],
    [AR,/(?:جهة العمل|اسم المنشأة|اسم المنشاة|صاحب العمل)\s*[:：]?\s*([^|،.]{3,60}?)(?=\s+رقم|\s*[|،.]|$)/],
    [EN,/employed\s+(?:by|with|at)\s+([A-Z][\w&'.\- ]{2,60}?)(?=\s+(?:since|until|from|as|and)\b|\s*[.,]|$)/],
    [EN,/working\s+(?:for|with|at)\s+([A-Z][\w&'.\- ]{2,70}?)(?=\s+(?:since|until|from|as|and)\b|\s*[.,]|$)/],
    [EN,/^\s*([A-Z][\w&'.\- ]{3,90}?),?\s+certifies\s+that/m],
    [EN,/,\s*([A-Z][\w&'.\-]+(?:\s+[A-Z][\w&'.\-]+){0,5})\s+has\s+been\s+employed\s+(?:with|by)\b/]];
  for(const [txt,re] of emp){const m=re.exec(txt);if(m){r.employer=m[1].replace(/[|]/g,' ').replace(/\s+/g,' ').replace(/[،,.:\s]+$/,'').trim();if(r.employer.length>=3)break;delete r.employer}}
  /* المبالغ */
  const hits=l=>{const h=[];for(const t of [l.t,l.lat]){for(const [k,re] of SAL){const g=new RegExp(re.source,'gi');let m;while((m=g.exec(t))){h.push({k,i:m.index,e:m.index+m[0].length,t});if(!m[0].length)g.lastIndex++}}}
    return h.sort((a,b)=>a.i-b.i)};
  const otherSeen=new Set();
  L.forEach((l,li)=>{const H=hits(l);
    for(const h of H){if(h.k!=='other'&&r.found[h.k]!=null)continue;
      const same=H.filter(x=>x.t===h.t),nx=same.find(x=>x.i>=h.e),pv=[...same].reverse().find(x=>x.e<=h.i);
      let a=amounts(h.t.slice(h.e,nx?nx.i:undefined))[0];
      if(!a)a=amounts(h.t.slice(pv?pv.e:0,h.i)).pop();
      if(!a){const n=L[li+1];if(n&&!hits(n).length)a=amounts(n.t)[0]}
      if(!a)continue;
      if(h.k==='other'){if(otherSeen.has(li))continue;otherSeen.add(li);r.found.other=(r.found.other||0)+a.v;(r.raw.other=r.raw.other||[]).push(a.raw)}
      else{r.found[h.k]=a.v;r.raw[h.k]=a.raw}}});
  const f=r.found,P=['basic','housing','transport','other'],sum=()=>P.reduce((x,k)=>x+(f[k]||0),0);
  /* لو المكونات مش بتساوي الإجمالي: جرّب تعدل رقم مقلوب (005 = 500) */
  if(f.gross!=null&&f.basic!=null&&Math.abs(sum()-f.gross)>0.5){
    for(const k of P){const raws=[].concat(r.raw[k]||[]);for(const raw of raws){if(!/^\d+$/.test(raw))continue;const alt=+rev(raw),d=alt-+raw;
      if(Math.abs(sum()+d-f.gross)<=0.5){f[k]+=d;break}}}}
  const sa=/(?:الجنسي[ةه][^|\n]{0,12}\|?\s*:?\s*\|?\s*(?:ال)?سعودي)|nationality[^\n]{0,15}saudi|saudi[a]?(?:\s*arabia)?\s*:?\s*\|?\s*nationality|سعودي\s*الجنسية/i.test(L.map(l=>l.t+' '+l.lat).join('\n'));
  const parts=sum();
  r.gross=f.gross!=null?f.gross:(f.basic!=null?parts:null);r.grossCalc=f.gross==null&&r.gross!=null;
  if(f.net!=null)r.net=f.net;
  else if(f.basic!=null&&f.gosi!=null)r.net=Math.round((parts-f.gosi)*100)/100,r.netCalc=true;
  else if(f.basic!=null&&sa){r.gosiEst=Math.round(Math.min((f.basic||0)+(f.housing||0),45000)*0.0975*100)/100;r.net=Math.round((parts-r.gosiEst)*100)/100;r.netCalc=true;r.netEst=true}
  else r.net=null;
  r.saudi=sa;r.id=idOf(L);delete r.raw;return r}
/* رقم الهوية في تعريف الراتب: لازم يكون جنبه كلمة هوية أو إقامة أو سجل مدني (عشان ما ناخدش رقم السجل التجاري بالغلط).
   لو الرقم طالع مقلوب (من الكتابة من اليمين للشمال) بنعدله. لو مالقيناهوش بنرجّع null والمستخدم يكتبه باليد. */
function idOf(L){const D=s=>s.replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-0x660).replace(/[\u06F0-\u06F9]/g,d=>d.charCodeAt(0)-0x6F0);
  const re=/(?:هوي[ةه]|الهوي[ةه]|إقام[ةه]|اقام[ةه]|الإقام[ةه]|الاقام[ةه]|السجل\s*المدني|سجل\s*مدني|national\s*id|iqama|id\s*(?:no|number|#)|identity)[^\d]{0,25}(\d{10})(?!\d)/gi;
  const ok=n=>/^[12]\d{9}$/.test(n);
  for(const l of L)for(const t of [l.t,l.lat]){const g=new RegExp(re.source,'gi');let m;while((m=g.exec(D(t)))){const n=m[1];if(ok(n))return n;if(ok(rev(n)))return rev(n)}}
  return null}
async function readSalary(file){const lib=await pdfjs();const buf=new Uint8Array(await file.arrayBuffer());return salary(await itemsOf(buf,lib))}

const API={parse,lines,itemsOf,readFile,salary,readSalary};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SIMAH=API;
})(typeof window!=='undefined'?window:globalThis);
