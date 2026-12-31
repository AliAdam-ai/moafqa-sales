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
const AMT=/\(?\s*(\d{1,3}(?:[,٬]\d{3})+(?:\.\d+)?|\d{3,7}(?:\.\d+)?)\s*\)?/;
const SAL=[['gross',/(إجمالي|اجمالي)\s*(الراتب|الأجر|الاجر|المرتب)|(الراتب|الأجر|الاجر)\s*(الإجمالي|الاجمالي)|راتبا?\s*شهريا?\s*(إجماليا?|اجماليا?)|total\s*(salary|monthly)|gross\s*salary/i],
  ['net',/صافي\s*(الراتب|الأجر|الاجر|المرتب)|(الراتب|الأجر)\s*الصافي|net\s*salary/i],
  ['basic',/(الراتب|الأجر|الاجر)\s*(الأساسي|الاساسي)|basic\s*salary/i],
  ['housing',/بدل\s*(ال)?سكن|housing/i],
  ['transport',/بدل\s*(ال)?(نقل|مواصلات)|transport/i],
  ['other',/بدلات\s*(أخرى|اخرى)|بدل\s*(طبيعة|اتصال|إعاشة|اعاشة)|other\s*allowance/i],
  ['gosi',/(التأمينات|التامينات|تأمينات|تامينات)|gosi|social\s*insurance/i]];
function salary(pagesItems){
  const pages=pagesItems.map(lines);const L=[].concat(...pages);const T=L.map(l=>l.t);
  if(T.join('').length<40)return {scanned:true};
  const r={scanned:false,found:{}};const all=T.join('\n');
  /* جهة العمل */
  const emp=[/(?:تشهد|تفيد)\s+(.{3,70}?)\s+(?:بأن|بان|أن|ان)\s/,/يعمل\s+(?:لدى|لدي|في|بـ?)\s*(.{3,70}?)(?:\s+بوظيفة|\s+بمسمى|\s+منذ|\s+اعتبارا|،|\.|\||$)/,
    /(?:جهة العمل|اسم المنشأة|اسم المنشاة|اسم الجهة|صاحب العمل|المنشأة|المنشاة|employer|company)\s*[:：]?\s*\|?\s*([^|\n]{3,70})/i];
  for(const re of emp){const m=re.exec(all);if(m){r.employer=m[1].replace(/[|]/g,' ').replace(/\s+/g,' ').replace(/^(شركة|مؤسسة|وزارة)\s*/,(x)=>x).trim();break}}
  /* المبالغ: كل سطر فيه كلمة من القائمة وبعدها رقم */
  for(const l of L){const t=l.t;
    for(const [k,re] of SAL){if(r.found[k]!=null||!re.test(t))continue;
      const after=t.slice(t.search(re));const m=AMT.exec(after.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)))||AMT.exec(t);
      if(m){const v=+m[1].replace(/[,٬]/g,'');if(v>=100&&v<5e6)r.found[k]=v}}}
  const f=r.found,parts=['basic','housing','transport','other'].reduce((x,k)=>x+(f[k]||0),0);
  r.gross=f.gross!=null?f.gross:(f.basic?parts:null);
  /* الصافي: لو مكتوب. ولو لأ: الأساسي + السكن + البدلات المعترف بيها − التأمينات (قاعدة علي) */
  r.net=f.net!=null?f.net:(f.basic&&f.gosi!=null?Math.round((parts-f.gosi)*100)/100:null);
  r.netCalc=f.net==null&&r.net!=null;
  return r}
async function readSalary(file){const lib=await pdfjs();const buf=new Uint8Array(await file.arrayBuffer());return salary(await itemsOf(buf,lib))}

const API={parse,lines,itemsOf,readFile,salary,readSalary};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SIMAH=API;
})(typeof window!=='undefined'?window:globalThis);
