/* ربط إضافات العرض ثلاثي الأبعاد وتنبيه الحجوزات وملخص الإدارة بقاعدة Supabase الحقيقية.
   بيقرأ نفس الجداول بنفس صلاحيات المستخدم اللي داخل، ومش بيكتب غير مدة التنبيه (app_settings)،
   واللي يظهر لكل مستخدم (user_features) وده لصاحب البرنامج بس. */
(function(){
'use strict';
let boot;
const ready=new Promise(r=>{boot=r});
const live={};
let SB=null;
const PAGE=1000,MAXR=20000;
const KEY={app_settings:'key',user_features:'user_id'};
async function fetchAll(t){
  const out=[];
  for(let a=0;a<MAXR;a+=PAGE){
    let q=SB.from(t).select('*');
    q=t==='audit_log'?q.order('at',{ascending:false}):t==='unit_events'?q.order('id',{ascending:false}):q.order(KEY[t]||'id');
    const {data,error}=await q.range(a,a+PAGE-1);
    if(error)throw error;
    out.push(...(data||[]));
    if(!data||data.length<PAGE||t==='unit_events')break; /* آخر 1000 حركة كفاية للإشعارات */
  }
  return out;
}
function toMap(t,rs){
  if(t==='app_settings')return new Map(rs.map(r=>[r.key,r.value||{}]));
  if(t==='user_features')return new Map(rs.map(r=>[String(r.user_id),r]));
  return new Map(rs.map(r=>[String(r.id),r]));
}
/* الجداول اللي في Realtime بتتحدث لوحدها، والباقي بيتحدث معاها */
const RT=new Set(['projects','units','pm_groups','pm_projects','pm_units']);
const FOLLOW=['audit_log','unit_costs'];
let chan=null;
async function refresh(t){
  const L=live[t];if(!L)return;
  try{L.rows=toMap(t,await fetchAll(t));L.got=true}catch(e){return}
  for(const f of [...L.subs])try{f(t)}catch(e){}
}
const tmr={};
const kick=t=>{clearTimeout(tmr[t]);tmr[t]=setTimeout(()=>refresh(t),400)};
function listen(){
  if(chan)return;
  chan=SB.channel('sales-3d');
  for(const t of RT)chan.on('postgres_changes',{event:'*',schema:'public',table:t},()=>{kick(t);for(const x of FOLLOW)kick(x)});
  chan.on('postgres_changes',{event:'*',schema:'public',table:'app_settings'},()=>kick('app_settings'));
  chan.on('postgres_changes',{event:'*',schema:'public',table:'user_features'},()=>kick('user_features'));
  chan.on('postgres_changes',{event:'INSERT',schema:'public',table:'unit_events'},()=>kick('unit_events'));
  chan.subscribe();
}
async function watch(t){
  await ready;
  if(live[t])return live[t].p.then(()=>live[t]);
  const L=live[t]={rows:new Map(),subs:new Set(),got:false};
  L.p=(async()=>{try{L.rows=toMap(t,await fetchAll(t));L.got=true}catch(e){/* مفيش صلاحية: الجدول بيفضل فاضي */}})();
  await L.p;listen();return L;
}
const cmp=(a,b)=>{if(a==null&&b==null)return 0;if(a==null)return 1;if(b==null)return -1;
  if(typeof a==='number'&&typeof b==='number')return a-b;return String(a)<String(b)?-1:String(a)>String(b)?1:0};
/* الوحدة وقرينتها: نفس رقم المشروع (المشروع N = "يذبل N")، ونفس النوع، ونفس الترتيب داخل النوع. نفس القاعدة اللي في قاعدة البيانات. */
const TW=['projects','units','pm_projects','pm_units'];
function twin(){
  if(!TW.every(t=>live[t]&&live[t].got))return null;
  const pno={};for(const p of live.projects.rows.values())pno[p.id]=p.no;
  const yp={};for(const p of live.pm_projects.rows.values()){const m=/^يذبل\s*(\d+)$/.exec(String(p.name||'').trim());if(m)yp[p.id]=+m[1]}
  const us=[...live.units.rows.values()].sort((a,b)=>cmp(+a.sort,+b.sort)||cmp(a.id,b.id));
  const c={},ok={},kp={};
  for(const u of us){const n=pno[u.project_id];if(n==null)continue;const k=n+'|'+u.kind;c[k]=(c[k]||0)+1;ok[u.id]=k+'|'+c[k]}
  for(const u of live.pm_units.rows.values()){const n=yp[u.project_id];if(n==null||u.no==null||u.no==='')continue;kp[n+'|'+u.kind+'|'+String(u.no).trim()]=u.id}
  const o2p={},p2o={};for(const id in ok){const pid=kp[ok[id]];if(pid!=null){o2p[id]=pid;p2o[pid]=id}}
  return {o2p,p2o};
}
/* مدة تنبيه الحجوزات: الحاجة الوحيدة اللي الإضافات بتكتبها */
const db={doc(path){const [t,k]=String(path).split('/');return {async set(v){
  if(t!=='app_settings')throw new Error('غير مسموح');
  const {error}=await SB.from('app_settings').upsert({key:k,value:v});if(error)throw error;kick('app_settings')}}}};
window.__live={boot(sb,me,own){if(SB)return;SB=sb;ME=Object.assign({},me,{owner:!!own});boot({db,me:ME})}};
/* إظهار وإخفاء الأجزاء لمستخدم: صاحب البرنامج بس (وقاعدة البيانات بترفض غيره) */
let ME=null;
async function setFeat(uid,hidden){await ready;if(!ME||!ME.owner)throw new Error('غير مسموح');
  const {error}=await SB.from('user_features').upsert({user_id:uid,hidden:[...hidden],updated_at:new Date().toISOString()});
  if(error)throw error;await refresh('user_features')}
/* بيانات الصفقة (المرحلة التانية): الخانات الخمسة بس، والصلاحية في قاعدة البيانات زي أي تعديل على الوحدة */
const DK=['pay_type','bank','deposit','marketer','delay_reason'];
async function setDeal(t,id,patch){await ready;if(t!=='units'&&t!=='pm_units')throw new Error('غير مسموح');
  const p={};for(const k of DK)if(k in patch)p[k]=patch[k]==null||patch[k]===''?null:String(patch[k]).slice(0,200);
  const {error}=await SB.from(t).update(p).eq('id',String(id));if(error)throw error;
  const L=live[t],r=L&&L.rows.get(String(id));if(r)Object.assign(r,p);kick(t)}
/* الإشعار على الموبايل (المرحلة التالتة): تسجيل الجهاز وشيله وإشعار تجريبي. قاعدة البيانات بتربط الجهاز بالمستخدم الداخل بس */
const push={
  async key(){await ready;let {data,error}=await SB.rpc('push_public_key');if(error)throw error;
    if(!data){const r=await SB.functions.invoke('push',{body:{init:true}});if(r.error)throw r.error;data=r.data&&r.data.publicKey}
    if(!data)throw new Error('no key');return data},
  async add(j,ua){await ready;const {error}=await SB.rpc('push_subscribe',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:String(ua||'').slice(0,200)});if(error)throw error},
  async drop(ep){await ready;const {error}=await SB.rpc('push_unsubscribe',{p_endpoint:ep});if(error)throw error},
  async test(){await ready;const r=await SB.functions.invoke('push',{body:{test:true}});if(r.error)throw r.error;return r.data||{}}
};
window.__sbx={watch,ready,twin,setFeat,setDeal,push};
window.__save=(name,blob)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};
})();
