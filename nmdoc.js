/* النماذج المرقّمة: شكل النموذج نفسه (A4) والمبلغ بالحروف ومكتبة الصيغ وطلب الصياغة.
   الملف ده من غير أي بيانات للمؤسسة: العناوين والأسماء والحسابات بتيجي من إعدادات التبويب في قاعدة البيانات. */
(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* **كلمة** بتطلع عريض في النموذج */
const bidi=h=>h.replace(/(?:[A-Z]{2,}(?:-[A-Z0-9]+)+|\d{1,4}(?:[-\/]\d{1,4}){1,2})/g,m=>'<bdi dir="ltr">'+m+'</bdi>');
const md=s=>bidi(esc(s)).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
const n0=v=>{if(typeof v==='number')return isFinite(v)?v:0;const x=+String(v??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,\s٬]/g,'').replace('٫','.');return isFinite(x)?x:0};
const has=v=>v!=null&&String(v).trim()!=='';
const money=(v,dec)=>{const x=n0(v);const d=dec===2?2:(Math.abs(x%1)>0.0001?2:0);return x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})};
const pad=x=>String(x).padStart(2,'0');
const isoToday=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const pd=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'')||/^(\d\d)[-/](\d\d)[-/](\d{4})/.exec(s||'');if(!m)return null;return m[1].length===4?new Date(+m[1],+m[2]-1,+m[3]):new Date(+m[3],+m[2]-1,+m[1])};
const dmy=(s,sep)=>{const d=pd(s);return d?pad(d.getDate())+(sep||'-')+pad(d.getMonth()+1)+(sep||'-')+d.getFullYear():''};
const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const DAY=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const longDate=s=>{const d=pd(s);return d?DAY[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear():''};

/* ---------- المبلغ بالحروف (ريال سعودي، مذكر) ---------- */
const U=['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
const TENS=['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'];
const HUN=['','مائة','مائتان','ثلاثمائة','أربعمائة','خمسمائة','ستمائة','سبعمائة','ثمانمائة','تسعمائة'];
function w999(n){const h=Math.floor(n/100),r=n%100,p=[];if(h)p.push(HUN[h]);
  if(r){if(r<20)p.push(U[r]);else{const u=r%10,t=Math.floor(r/10);p.push(u?U[u]+' و'+TENS[t]:TENS[t])}}
  return p.join(' و')}
function scale(n,one,two,few,many){if(n===1)return one;if(n===2)return two;if(n>=3&&n<=10)return w999(n)+' '+few;return w999(n).replace(/مائتان$/,'مائتا')+' '+many}
function intWords(n){n=Math.floor(Math.abs(n));if(!n)return 'صفر';const p=[];
  const b=Math.floor(n/1e9),m=Math.floor(n%1e9/1e6),t=Math.floor(n%1e6/1e3),r=n%1e3;
  if(b)p.push(scale(b,'مليار','ملياران','مليارات','مليار'));
  if(m)p.push(scale(m,'مليون','مليونان','ملايين','مليون'));
  if(t)p.push(scale(t,'ألف','ألفان','آلاف','ألف'));
  if(r)p.push(w999(r));
  return p.join(' و')}
/* gen: بعد "مبلغ" أو حرف جر (اثنين، عشرين، ألفين...) */
function genitive(s){return s.replace(/ون(?=$|\s)/g,'ين').replace(/اثنان/g,'اثنين').replace(/اثنا عشر/g,'اثني عشر').replace(/مائتا(?=\s)/g,'مائتي').replace(/(ألف|مائت|مليون|مليار)ان(?=$|\s)/g,'$1ين')}
function words(v,opt){opt=opt||{};const x=Math.round(n0(v)*100)/100;const r=Math.floor(x),h=Math.round((x-r)*100);
  let s=intWords(r)+' '+(opt.cur||'ريال');if(h)s+=' و'+intWords(h)+' هللة';
  return opt.gen?genitive(s):s}

/* ---------- مكتبة الصيغ ---------- */
/* {..} خانة تتملا. short = اسم الضمان المختصر اللي بيدخل في التوصية */
const LIB={
 g_es:[
  {t:'سند لأمر إلكتروني عبر منصة نافذ رقم **{رقم السند}** بمبلغ {المبلغ} ريال، **تمت الموافقة** عليه من العميل.',short:'سند الأمر المعتمد'},
  {t:'تعهد موقّع من مدير الفرع بتاريخ {التاريخ} بسداد كامل المبلغ في حال عدم سداد العميل.',short:'تعهد مدير الفرع'},
  {t:'تعهد موقّع من العميل بسداد المبلغ كاملًا في موعد أقصاه {تاريخ الاسترداد}.',short:'تعهد العميل'},
  {t:'شيك ضمان باسم مؤسسة موافقة العقارية بمبلغ {المبلغ} ريال.',short:'شيك الضمان'},
  {t:'خصم المبلغ من مستحقات العميل عند الإفراغ، بموجب إقرار موقّع منه.',short:'إقرار الخصم من مستحقات الإفراغ'},
  {t:'كفالة غرم وأداء من {اسم الكفيل} بكامل المبلغ.',short:'كفالة الغرم والأداء'}],
 g_dp:[
  {t:'إقرار وتعهد موقّع من المالك **{اسم المالك}** برد فائض الشيك وقدره **{الفائض} ريال** للمؤسسة.',short:'تعهد المالك برد الفائض'},
  {t:'اكتمال معاملة العميل لدى البنك وتوقيعه **العقود النهائية**، والمتبقي سداد الدفعة الأولى والإفراغ.',short:'اكتمال معاملة العميل لدى البنك'},
  {t:'استلام شيك البنك المصدّق باسم المالك قبل الإفراغ، واسترداد المبلغ من الفائض مباشرة.',short:'استلام الشيك قبل الإفراغ'},
  {t:'سند لأمر إلكتروني عبر منصة نافذ رقم **{رقم السند}** بمبلغ {المبلغ} ريال، **تمت الموافقة** عليه من العميل.',short:'سند الأمر المعتمد'},
  {t:'تعهد موقّع من مدير الفرع بتاريخ {التاريخ} بمتابعة استرداد المبلغ.',short:'تعهد مدير الفرع'}],
 p_es:['نأمل اعتماد السداد المبكر للمبلغ أعلاه ليستكمل العميل إجراءات **التمويل العقاري** لدى البنك.',
  'نأمل اعتماد السداد المبكر للمبلغ أعلاه لرفع نسبة الاستقطاع المتاحة للعميل واستكمال **التمويل العقاري**.',
  'نأمل اعتماد السداد المبكر للمبلغ أعلاه لتسوية **الالتزامات المتأخرة** واستكمال إجراءات التمويل لدى البنك.'],
 p_dp:['نأمل اعتماد سداد مبلغ **{المبلغ بالحروف}** عن العميل، لاستكمال إجراءات **الإفراغ**.'],
 p_tr:['سداد الدفعة الأولى {الدفعة الأولى} ريال والضريبة {الضريبة} ريال للعميل {اسم العميل}',
  'سداد مبكر لالتزامات العميل {اسم العميل} حسب النموذج رقم {رقم النموذج}',
  'سداد الدفعة الأولى للعميل {اسم العميل} حسب النموذج رقم {رقم النموذج}',
  'مصروفات تشغيلية: {البيان}']};

/* التوصية من التقييم الائتماني والضمانات */
function band(score){const s=+score;if(!s)return '';return s>=800?'ممتاز':s>=700?'جيد':s>=600?'متوسط':s>=530?'منخفض':'منخفض جداً'}
function joinAnd(a){a=a.filter(Boolean);return a.length<2?(a[0]||''):a.slice(0,-1).join('، ')+' و'+a[a.length-1]}
function recommend(kind,d){
  const sh=(d.gshort||[]).filter(Boolean),gs=sh.length?joinAnd(sh):'';
  const dec=d.decision||'yes',ok='**نوصي بالموافقة**',cond='**نوصي بالموافقة بشرط** ',no='**لا نوصي بالموافقة**';
  if(kind==='DP'){
    const a=d.reg_date?'، وتوقع الإفراغ يوم '+longDate(d.reg_date):'';const b=d.back_date?'، على أن يُسترد المبلغ مع السعي في موعد أقصاه **'+longDate(d.back_date)+'**':'';
    if(dec==='no')return 'نظراً لعدم اكتمال أوراق العميل ومعاملته لدى البنك حتى تاريخه، فإننا '+no+' على السداد في الوقت الحالي، ونقترح إعادة العرض بعد اكتمال المعاملة.';
    return 'نظراً لاكتمال أوراق العميل ومعاملته'+a+(gs?'، وللضمانات المقدمة المتمثلة في **'+gs+'**':'')+'، فإننا '+(dec==='cond'?cond+(d.cond||'{الشرط}'):ok)+' على السداد'+b+'.'}
  /* السداد المبكر */
  const s=+d.score||0,low=s&&s<600,mid=s>=600&&s<700,back=d.back_date?'، على أن يُسترد المبلغ في موعد أقصاه '+longDate(d.back_date):'';
  if(dec==='no')return (low?'نظراً لتعثر العميل ائتمانياً':'نظراً لعدم كفاية الضمانات المقدمة')+'، فإننا '+no+' على السداد إلا بعد تقديم ضمان كافٍ يغطي كامل المبلغ.';
  const tail=dec==='cond'?cond+(d.cond||'{الشرط}')+' على السداد':ok+' على السداد';
  if(low)return 'على الرغم من تعثر العميل ائتمانياً'+(gs?'، ونظراً للضمانات المقدمة المتمثلة في **'+gs+'**':'')+(d.small!==false?'، ولكون المبلغ محدوداً نسبياً':'')+'، فإننا '+tail+back+'، ونأمل اعتمادكم لاتخاذ الإجراءات اللازمة.';
  if(mid)return 'نظراً لمستوى العميل الائتماني المقبول'+(s?' (التقييم '+s+')':'')+(gs?'، وللضمانات المقدمة المتمثلة في **'+gs+'**':'')+'، فإننا '+tail+back+'، ونأمل اعتمادكم لاتخاذ الإجراءات اللازمة.';
  return 'نظراً لجدارة العميل الائتمانية'+(s?' (التقييم '+s+')':'')+' وانتظامه في السداد'+(gs?'، ولكون المبلغ مضموناً بـ**'+gs+'**':'')+'، فإننا '+tail+back+'، ونأمل اعتمادكم لاتخاذ الإجراءات اللازمة.'}

/* ---------- أنواع النماذج ---------- */
const KINDS={
 ES:{code:'ES',name:'السداد المبكر لالتزامات العميل',title:'نموذج اعتماد سداد مبكر لالتزامات عميل',file:'نموذج اعتماد سداد مبكر'},
 DP:{code:'DP',name:'سداد الدفعة الأولى للعميل',title:'نموذج اعتماد سداد الدفعة الأولى لعميل',file:'نموذج اعتماد سداد الدفعة الأولى'},
 TR:{code:'TR',name:'طلب تحويل مبلغ مالي',title:'نموذج طلب تحويل مبلغ مالي',file:'طلب تحويل مبلغ'}};
const fmtNo=(code,year,seq)=>'MQ-'+code+'-'+year+'-'+String(seq).padStart(4,'0');
/* اسم العميل أو المستفيد والمبلغ اللي بيتسجلوا في السجل */
function summary(kind,d){
  if(kind==='TR')return {name:d.requester||'',amount:n0(d.amount),label:d.purpose||''};
  if(kind==='DP')return {name:d.client||'',amount:n0(d.dp)+n0(d.tax),label:d.ptype||''};
  return {name:d.client||'',amount:n0(d.amount),label:''}}

/* ---------- شكل النموذج ---------- */
const card=(label,val,o)=>{o=o||{};return '<div class="nmd-c'+(o.hi?' hi':'')+(o.w?' w'+o.w:'')+'"><span class="l">'+esc(label)+' /</span><span class="vr"><span class="v'+(o.ltr?' ltr':'')+'">'+(has(val)?(o.raw?val:bidi(esc(val))):'<i class="e">—</i>')+'</span>'+(o.u?'<span class="u">'+esc(o.u)+'</span>':'')+'</span></div>'};
/* الكروت في جدول (مش grid) عشان الترتيب من اليمين يطلع صح في كل برامج الـ PDF */
function grid(cols,cells){let h='<table class="nmd-gt c'+cols+'"><colgroup>'+'<col>'.repeat(cols)+'</colgroup>';
  for(let i=0;i<cells.length;i+=cols){h+='<tr>'+cells.slice(i,i+cols).map(c=>'<td>'+c+'</td>').join('')+'</tr>'}return h+'</table>'}
const sec=(n,t)=>'<div class="nmd-s"><span class="n">'+n+'</span><h2>'+esc(t)+'</h2><span class="ln"></span></div>';
const note=t=>has(t)?'<div class="nmd-note">'+md(t)+'</div>':'';
const glist=a=>{a=(a||[]).filter(has);return a.length?'<ol class="nmd-g">'+a.map((x,i)=>'<li><span class="k">'+(i+1)+'</span><span>'+md(x)+'</span></li>').join('')+'</ol>':'<p class="nmd-empty">لا يوجد</p>'};
const ibanBox=s=>{const c=String(s||'').replace(/\s+/g,'').toUpperCase()||'                        ';
  const g=c.match(/.{1,4}/g)||[];return '<span class="ib" dir="ltr">'+g.map(x=>'<span class="gp">'+x.split('').map(ch=>'<b>'+esc(ch)+'</b>').join('')+'</span>').join('')+'</span>'};
const scoreTxt=d=>has(d.score)?esc(d.score)+(has(d.band)?' ('+esc(d.band)+')':''):'';
function fill(t,vals){return String(t||'').replace(/\{([^}]+)\}/g,(m,k)=>has(vals[k])?vals[k]:m)}

function body(kind,d,cfg,meta){
  cfg=cfg||{};meta=meta||{};const P=cfg.people||{};
  const br=(cfg.branches||[]).find(b=>b.k===d.branch)||(cfg.branches||[])[0]||{};
  const K=KINDS[kind];let h='';
  h+='<header class="nmd-h"><img class="lg" src="'+(meta.logo||'logo.png')+'" alt="موافقة العقارية"><div class="meta"><p><span>التاريخ:</span><b dir="ltr">'+(dmy(d.date||meta.date||isoToday(),'/')||'—')+'</b></p>'
    +'<p><span>الرقم:</span><b dir="ltr">'+esc(meta.no||'— مسودة —')+'</b></p></div></header>';
  h+='<h1 class="nmd-t">'+esc(K.title)+'</h1>';
  if(kind!=='TR'&&has(P.ceo))h+='<p class="nmd-to">سعادة المدير التنفيذي / '+esc(P.ceo)+'</p>';
  if(kind==='ES'){
    h+=sec(1,'بيانات العميل')+grid(3,[card('اسم العميل',d.client),card('رقم الهوية',d.nid,{ltr:1}),card('جهة العمل',d.employer),
      card('إجمالي الراتب',has(d.salary)?money(d.salary):'',{u:'ريال'}),card('التقييم الائتماني',scoreTxt(d)),card('تاريخ التقرير الائتماني',dmy(d.rep_date),{u:'م'})]);
    h+=sec(2,'السداد المطلوب اعتماده')+grid(3,[card('المبلغ',has(d.amount)?money(d.amount):'',{hi:1,u:'ريال'}),card('المبلغ كتابةً',has(d.amount)?words(d.amount):'',{u:'فقط لا غير'}),card('تاريخ استحقاق الاسترداد',dmy(d.back_date),{u:'م'})]);
    h+=note(d.purpose);
    const L=(d.liab||[]).filter(r=>has(r.lender)||has(r.rem));
    h+=sec(3,'التزامات العميل القائمة حسب التقرير الائتماني');
    h+=L.length?'<table class="nmd-tb"><thead><tr><th>الجهة</th><th>نوع الالتزام</th><th>حالة السداد</th><th class="num">المتبقي (ريال)</th></tr></thead><tbody>'
      +L.map(r=>'<tr><td>'+esc(r.lender)+'</td><td>'+esc(r.type)+'</td><td>'+esc(r.status)+'</td><td class="num">'+money(r.rem,2)+'</td></tr>').join('')
      +'</tbody><tfoot><tr><td colspan="3">الإجمالي</td><td class="num">'+money(L.reduce((s,r)=>s+n0(r.rem),0),2)+'</td></tr></tfoot></table>':'<p class="nmd-empty">لا توجد التزامات قائمة حسب التقرير الائتماني.</p>';
    h+=sec(4,'الضمانات')+glist(d.guar)+sec(5,'توصية المدير المالي')+note(d.rec||'')+sec(6,'اعتماد المدير التنفيذي');
    h+='<table class="nmd-ap"><tr><td><span class="l">المدير التنفيذي /</span><b>'+esc(P.ceo||'')+'</b></td><td><span class="l">التوقيع والتاريخ /</span></td></tr></table>';
  }else if(kind==='DP'){
    h+=sec(1,'بيانات العميل والعقار')+grid(3,[card('اسم العميل',d.client),card('رقم الهوية',d.nid,{ltr:1}),card('جهة العمل',d.employer),
      card('صافي الراتب',has(d.salary)?money(d.salary)+' ريال':''),card('التقييم الائتماني',scoreTxt(d)),card('الالتزامات الائتمانية القائمة',d.liab_txt),
      card('نوع العقار',d.ptype),card('رقم الصك',d.deed,{ltr:1}),card('الموقع',d.loc)]);
    const tot=n0(d.dp)+n0(d.tax);
    h+=sec(2,'السداد المطلوب اعتماده')+grid(3,[card('إجمالي المبلغ',tot?money(tot)+' ريال':'',{hi:1}),card('الدفعة الأولى',has(d.dp)?money(d.dp)+' ريال':''),card('الضريبة',has(d.tax)?money(d.tax)+' ريال':'')]);
    h+=note(fill(d.purpose||LIB.p_dp[0],{'المبلغ بالحروف':tot?words(tot,{gen:1}):'','المبلغ':tot?money(tot):''}));
    const R=(d.chk||[]).filter(r=>has(r.item)||has(r.amt));
    h+=sec(3,'توزيع قيمة الشيك والمبلغ المسترد');
    if(R.length){h+='<table class="nmd-tb"><thead><tr><th>البند</th><th>البيان</th><th class="num">المبلغ (ريال)</th></tr></thead><tbody>'
      +R.map(r=>'<tr><td>'+esc(r.item)+'</td><td>'+esc(r.desc)+'</td><td class="num">'+(has(r.amt)?money(r.amt):'')+'</td></tr>').join('')+'</tbody>';
      if(has(d.surplus))h+='<tfoot><tr><td>'+esc(d.surplus_lbl||'الفائض المسترد')+'</td><td>'+esc(d.surplus_desc||'قيمة الشيك ناقص قيمة العقار')+'</td><td class="num">'+money(d.surplus)+'</td></tr></tfoot>';
      h+='</table>'}else h+='<p class="nmd-empty">—</p>';
    h+=sec(4,'الضمانات')+glist(d.guar)+sec(5,'توصية المدير المالي')+note(d.rec||'')+sec(6,'اعتماد المدير التنفيذي');
    h+='<table class="nmd-ap"><tr><td><span class="l">المدير التنفيذي /</span><b>'+esc(P.ceo||'')+'</b></td><td><span class="l">التوقيع والتاريخ /</span></td></tr></table>';
  }else{
    const A=cfg.accounts||[],fa=A.find(a=>a.k===d.from)||{},ta=A.find(a=>a.k===d.to)||{};
    const al=a=>[a.bank,a.label].filter(has).join(' - ');
    h+=sec(1,'بيانات الطلب')+note(d.intro||('أنا الموقع أدناه، أطلب تحويل المبلغ الموضح في هذا النموذج من **'+(fa.short||'الحساب')+'** لمؤسسة موافقة إلى حساب **'+(ta.short||'')+'**'+(fa.bank&&fa.bank===ta.bank?'، وكلاهما لدى '+fa.bank:'')+'.'));
    h+=grid(2,[card('اسم مقدم الطلب',d.requester),card('تاريخ الطلب',dmy(d.date||meta.date||isoToday(),'/'),{u:'م'})]);
    h+=sec(2,'بيانات الحسابين')+'<div class="nmd-acc"><p><span class="l">من حساب /</span><b class="gd">'+esc(al(fa)||'—')+'</b></p><p><span class="l">رقم الآيبان /</span>'+ibanBox(fa.iban)+'</p></div>'
      +'<div class="nmd-acc"><p><span class="l">إلى حساب /</span><b class="gd">'+esc(al(ta)||'—')+'</b></p><p><span class="l">رقم الآيبان /</span>'+ibanBox(ta.iban)+'</p></div>';
    h+=sec(3,'المبلغ والغرض')+grid(2,[card('المبلغ رقماً',has(d.amount)?money(d.amount):'',{u:'ريال'}),card('المبلغ كتابةً',has(d.amount)?words(d.amount,{cur:'ريال سعودي'}):'',{u:'فقط لا غير'})]);
    h+='<div class="nmd-c w2 tall"><span class="l">الغرض من التحويل /</span><span class="v">'+(has(d.purpose)?md(d.purpose):'<i class="e">—</i>')+'</span></div>';
    h+=sec(4,'إقرار')+note(d.decl||'أقر بصحة المعلومات الواردة أعلاه، وبأن المبلغ المحول **عهدة** تُصرف في الغرض المذكور.');
    h+=sec(5,'التوقيع والاعتماد')+'<table class="nmd-ap tr"><tr><td><b class="gd">المدير المالي</b><p><span class="l">الاسم /</span> '+esc(P.cfo||'')+'</p><p><span class="l">التوقيع /</span></p></td>'
      +'<td><b class="gd">المدير التنفيذي</b><p><span class="l">الاسم /</span> '+esc(P.ceo_full||P.ceo||'')+'</p><p><span class="l">التوقيع /</span></p></td></tr></table>';
  }
  let ft='<footer class="nmd-f">'+(has(br.cr)?'<span>السجل التجاري: <b dir="ltr">'+esc(br.cr)+'</b></span>':'')+(has(br.addr)?'<span>العنوان: <b>'+esc(br.addr)+'</b></span>':'')
    +(has(br.phone)?'<span>الهاتف: <b dir="ltr">'+esc(br.phone)+'</b></span>':'')+(has(br.email)?'<span>البريد: <b dir="ltr">'+esc(br.email)+'</b></span>':'')+'</footer>';
  return '<div class="nmd'+(meta.cancelled?' x':'')+(meta.draft?' dr':'')+'" dir="rtl" lang="ar"><img class="wm" src="'+(meta.mark||'nm-mark.png')+'" alt=""><div class="in">'+h+'</div>'+ft
    +(meta.cancelled?'<div class="st">ملغي</div>':meta.draft?'<div class="st dr">مسودة</div>':'')+'</div>'}

/* مقاس A4 = 794×1123 بكسل */
const CSS=`:where(.nmd) table{width:auto;border-collapse:separate;margin:0}:where(.nmd) th,:where(.nmd) td{padding:0;border:0;text-align:inherit;vertical-align:top;background:none;font-size:inherit;color:inherit;white-space:normal}:where(.nmd) p{margin:0}
.nmd{position:relative;width:794px;min-height:1122px;box-sizing:border-box;padding:24px 46px 12px;display:flex;flex-direction:column;background:#fff;color:#1f2328;font-family:"IBM Plex Sans Arabic",Tahoma,sans-serif;font-size:13.5px;line-height:1.55;overflow:hidden;text-align:right;direction:rtl}
.nmd *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}.nmd .in{position:relative;z-index:1;flex:1 0 auto}.nmd bdi{unicode-bidi:isolate}
.nmd .wm{position:absolute;z-index:0;left:50%;top:50%;width:470px;transform:translate(-50%,-44%);opacity:.055;pointer-events:none}
.nmd-h{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #ad823a;padding-bottom:8px;margin-bottom:10px}
.nmd-h .lg{height:60px;width:auto;display:block}
.nmd-h .meta{flex:none;font-size:12.5px;line-height:1.75;white-space:nowrap;margin:0;padding:0}
.nmd-h .meta p{display:flex;align-items:baseline;gap:8px;margin:0;padding:0}
.nmd-h .meta span{flex:none;width:44px;font-weight:400;color:#6b7178;text-align:right}
.nmd-h .meta b{font-weight:700;color:#1f2328;letter-spacing:0;font-variant-numeric:tabular-nums;unicode-bidi:isolate}
.nmd-t{font-size:24px;font-weight:700;text-align:center;margin:0 0 2px;line-height:1.35}
.nmd-to{text-align:center;margin:0 0 2px;font-size:14px;font-weight:500;color:#33383e}
.nmd-s{display:flex;align-items:center;gap:9px;margin:9px 0 6px}
.nmd-s .n{flex:none;width:25px;height:25px;border-radius:50%;background:#1f2328;color:#fff;font-size:12.5px;font-weight:700;display:flex;align-items:center;justify-content:center;line-height:1}
.nmd-s h2{margin:0;font-size:17.5px;font-weight:700;white-space:nowrap}.nmd-s .ln{flex:1;height:1px;background:#cfd3d7}
.nmd-gt{width:calc(100% + 20px);margin:-6px -10px;border-collapse:separate;border-spacing:10px 6px;table-layout:fixed}.nmd-gt td{height:1px;padding:0;vertical-align:top}
.nmd-c{position:relative;border:1.4px solid #d8dbdf;border-radius:8px;padding:5px 12px 6px;min-height:51px;height:100%;background:#fff}
.nmd-c.w2{height:auto;min-height:54px;margin-top:6px}
.nmd-c .l{display:block;font-size:11.5px;font-weight:700;color:#2a2f35;line-height:1.5}.nmd-c .vr{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:1px}.nmd-c .v{display:block;font-size:15px;font-weight:700;line-height:1.45;min-width:0;overflow-wrap:anywhere}
.nmd-c.w2 .v{white-space:normal}
.nmd-c .v.ltr{direction:ltr;text-align:right;unicode-bidi:isolate}.nmd-c .u{flex:none;font-size:11px;color:#9aa0a6;font-weight:400;white-space:nowrap}
.nmd-c.hi{background:#f7f3ea;border-color:#c7a869}.nmd-c.hi .l{color:#ad823a}
.nmd .e{color:#b9bec4;font-style:normal;font-weight:400}
.nmd-note{background:#f6f4ef;border-right:4px solid #ad823a;border-radius:6px;padding:7px 14px;margin:8px 0 0;font-size:13.5px;line-height:1.7}
.nmd-tb{width:100%;border-collapse:separate;border-spacing:0;border:1.4px solid #d8dbdf;border-radius:8px;overflow:hidden;font-size:13px}
.nmd-tb th{background:#1f2328;color:#fff;font-weight:700;padding:6px 12px;text-align:right;font-size:12.5px}
.nmd-tb td{padding:4px 12px;border-top:1px solid #e3e5e8}.nmd-tb tbody tr:nth-child(even) td{background:#fafaf8}
.nmd-tb .num{text-align:left;direction:ltr;font-variant-numeric:tabular-nums;white-space:nowrap}.nmd-tb th.num{direction:rtl}
.nmd-tb tfoot td{background:#f6f4ef;border-top:2px solid #c7a869;font-weight:700;padding:7px 12px}
.nmd-g{list-style:none;margin:0;padding:0}.nmd-g li{display:flex;gap:10px;align-items:flex-start;margin:0 0 5px;font-size:13.5px;line-height:1.65}
.nmd-g .k{flex:none;width:22px;height:22px;border-radius:50%;border:1.5px solid #ad823a;color:#ad823a;font-size:11.5px;font-weight:700;display:flex;align-items:center;justify-content:center;margin-top:1px}
.nmd-empty{margin:0;color:#6b7178}
.nmd-ap{width:calc(100% + 28px);margin:-8px -14px 0;border-collapse:separate;border-spacing:14px 8px;table-layout:fixed}.nmd-ap td{border:1.4px solid #d8dbdf;border-radius:8px;padding:6px 14px;height:62px;vertical-align:top}
.nmd-ap .l{font-size:11.5px;font-weight:700;color:#2a2f35;display:block}.nmd-ap b{font-size:15px}
.nmd-ap.tr td{height:104px}.nmd-ap.tr p{margin:6px 0 0;font-size:13.5px}.nmd-ap.tr .l{display:inline}
.nmd .gd{color:#ad823a;font-weight:700}
.nmd-acc{border:1.4px solid #d8dbdf;border-radius:8px;padding:7px 14px;margin-bottom:9px}.nmd-acc p{margin:3px 0}
.nmd-acc .l{display:inline-block;font-size:11.5px;font-weight:700;color:#2a2f35;min-width:84px;margin-left:6px}
.nmd .ib{display:inline-block;direction:ltr;white-space:nowrap;unicode-bidi:isolate}.nmd .ib .gp{display:inline-block;margin-right:8px}.nmd .ib b{display:inline-block;width:17px;height:21px;line-height:19px;vertical-align:middle;margin-right:2px;border:1px solid #cfd3d7;border-radius:3px;text-align:center;font-size:11.5px;font-weight:600}
.nmd-f{position:relative;z-index:1;margin-top:10px;padding-top:6px;border-top:1px solid #dcdfe2;display:flex;justify-content:space-between;gap:10px;font-size:10.5px;color:#7a8087;flex-wrap:wrap}
.nmd-f b{color:#ad823a;font-weight:700}

.nmd .st{position:absolute;z-index:2;left:50%;top:46%;transform:translate(-50%,-50%) rotate(-24deg);font-size:120px;font-weight:700;color:rgba(200,30,30,.16);border:8px solid rgba(200,30,30,.16);border-radius:18px;padding:0 40px;pointer-events:none}
.nmd.k1 .nmd-s{margin:6px 0 5px}.nmd.k1 .nmd-c{min-height:47px;padding-top:3px}.nmd.k1 .nmd-tb td{padding:2px 12px}.nmd.k1 .nmd-note{padding:5px 14px;margin-top:6px}.nmd.k1 .nmd-ap td{height:54px}.nmd.k1 .nmd-h .lg{height:54px}
.nmd.k2{font-size:12.5px}.nmd.k2 .nmd-tb{font-size:12px}.nmd.k2 .nmd-c .v{font-size:14px}.nmd.k2 .nmd-note,.nmd.k2 .nmd-g li{font-size:12.5px;line-height:1.55}.nmd.k2 .nmd-t{font-size:22px}
.nmd-f span{white-space:nowrap}
.nmd-note+.nmd-gt,.nmd-note+.nmd-tb,.nmd-note+.nmd-acc{margin-top:4px}.nmd-note+.nmd-gt{margin-top:2px}
.nmd-g li>span:last-child{flex:1;min-width:0}
.nmd tr,.nmd-g li,.nmd-c,.nmd-ap,.nmd-acc,.nmd-note{break-inside:avoid;page-break-inside:avoid}.nmd-s{break-after:avoid;page-break-after:avoid}
@media print{.nmd{min-height:296mm;width:210mm}}
.nmd .st.dr{color:rgba(120,120,120,.12);border-color:rgba(120,120,120,.12);font-size:110px}`;

/* ---------- طلب الصياغة اللي بيتلزق في Claude، والرد بصيغة ثابتة ---------- */
const TAGS={purpose:'[الغرض]',guar:'[الضمانات]',rec:'[التوصية]'};
function prompt(kind,d,meta){
  const K=KINDS[kind],L=(d.liab||[]).filter(r=>has(r.rem)),lines=[];
  lines.push('أنت المدير المالي لمؤسسة موافقة العقارية في الرياض. اكتب الأجزاء المتغيرة في «'+K.title+'» بأسلوب رسمي مختصر ومهني، بالعربية الفصحى، وبنفس طريقة الأمثلة تحت.');
  lines.push('','بيانات النموذج:');
  if(kind==='TR'){lines.push('- المبلغ: '+money(d.amount)+' ريال','- مقدم الطلب: '+(d.requester||'—'));if(d.link)lines.push('- مرتبط بالنموذج: '+d.link);if(d.purpose)lines.push('- الغرض المبدئي: '+d.purpose)}
  else{
    lines.push('- المبلغ المطلوب اعتماده: '+(kind==='DP'?money(n0(d.dp)+n0(d.tax))+' ريال (الدفعة الأولى '+money(d.dp)+' والضريبة '+money(d.tax)+')':money(d.amount)+' ريال'));
    if(has(d.salary))lines.push('- الراتب: '+money(d.salary)+' ريال');
    if(has(d.score))lines.push('- التقييم الائتماني: '+d.score+(d.band?' ('+d.band+')':''));
    if(kind==='ES'){if(L.length){lines.push('- الالتزامات القائمة حسب التقرير الائتماني:');L.forEach(r=>lines.push('  • '+[r.lender,r.type,r.status,money(r.rem,2)+' ريال'].join(' | ')))}else lines.push('- لا توجد التزامات قائمة.')}
    else{if(has(d.liab_txt))lines.push('- الالتزامات القائمة: '+d.liab_txt);if(has(d.ptype))lines.push('- العقار: '+d.ptype+(d.loc?'، '+d.loc:''));(d.chk||[]).filter(r=>has(r.item)).forEach(r=>lines.push('  • '+r.item+': '+money(r.amt)+' ('+(r.desc||'')+')'));if(has(d.surplus))lines.push('- الفائض المسترد: '+money(d.surplus))}
    if(d.back_date)lines.push('- موعد الاسترداد: '+longDate(d.back_date));if(d.reg_date)lines.push('- موعد الإفراغ المتوقع: '+longDate(d.reg_date));
    const g=(d.guar||[]).filter(has);if(g.length){lines.push('- الضمانات المتاحة:');g.forEach(x=>lines.push('  • '+x.replace(/\*\*/g,'')))}
    if(d.hint)lines.push('- ملاحظات: '+d.hint)}
  lines.push('','أمثلة على الأسلوب:');
  if(kind==='TR')lines.push('[الغرض] سداد الدفعة الأولى 156,000 ريال والضريبة 28,000 ريال للعميل محمد عبدالله محمد الودمان');
  else{lines.push('[الضمانات]','- سند لأمر إلكتروني عبر منصة نافذ رقم 1022122632701039 بمبلغ 20,000 ريال، **تمت الموافقة** عليه من العميل.','- تعهد موقّع من مدير الفرع بتاريخ 22-12-2026 بسداد كامل المبلغ في حال عدم سداد العميل.');
    lines.push('[التوصية]','على الرغم من تعثر العميل ائتمانياً، ونظراً للضمانات المقدمة المتمثلة في **سند الأمر المعتمد وتعهد مدير الفرع**، ولكون المبلغ محدوداً نسبياً، فإننا **نوصي بالموافقة** على السداد، ونأمل اعتمادكم لاتخاذ الإجراءات اللازمة.')}
  lines.push('','اكتب الرد بالشكل ده بالظبط ومن غير أي كلام قبله أو بعده، وحط الكلمات المهمة بين نجمتين **كده**:');
  if(kind==='TR')lines.push(TAGS.purpose,'(سطر واحد أو اتنين)');
  else{if(kind==='ES')lines.push(TAGS.purpose,'(جملة واحدة تبدأ بـ «نأمل اعتماد»)');lines.push(TAGS.guar,'- (ضمان في كل سطر، من الضمانات المتاحة بس)',TAGS.rec,'(فقرة واحدة من 2 لـ 3 سطور)')}
  lines.push('','ما تضيفش أي أرقام أو ضمانات مش موجودة في البيانات.');
  return lines.join('\n')}
function parseReply(txt){
  const t=String(txt||'').replace(/\r/g,''),out={};
  const keys=Object.entries(TAGS),pos=keys.map(([k,tag])=>[k,t.indexOf(tag),tag]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]);
  pos.forEach(([k,i,tag],j)=>{const end=j+1<pos.length?pos[j+1][1]:t.length;let v=t.slice(i+tag.length,end).trim();
    if(k==='guar')out.guar=v.split('\n').map(s=>s.replace(/^\s*(?:[-•*]|\d+[.)-])\s*/,'').trim()).filter(Boolean);else out[k]=v.replace(/^\s*[-•]\s*/,'').trim()});
  return out}

const API={esc,md,n0,money,dmy,longDate,words,genitive,LIB,band,recommend,KINDS,fmtNo,summary,body,CSS,prompt,parseReply,fill,isoToday};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.NMDOC=API;
})(typeof window!=='undefined'?window:globalThis);
