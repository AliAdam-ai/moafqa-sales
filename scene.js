/* ===== 3D site model (presentation only) ===== */
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const VILLA_KINDS=['فيلا','تاون هاوس','دوبلكس','أرض','عمارة'];
function Scene3D(host,opts){
 opts=opts||{};
 const box=document.createElement('div');box.className='scene';
 box.innerHTML='<canvas aria-hidden="true"></canvas><div class="lbls"></div><div class="tip"></div>'+
  '<div class="legend">'+(opts.legend||'')+'</div><div class="sc-ctl"><button type="button" data-z="in" aria-label="تقريب">+</button><button type="button" data-z="out" aria-label="تبعيد">−</button><button type="button" class="t" data-z="fit">عرض الكل</button>'+(opts.extra||'')+'</div>';
 host.appendChild(box);
 const cv=box.querySelector('canvas'),lbls=box.querySelector('.lbls'),tip=box.querySelector('.tip');
 const api={box,set(){},fit(){},select(){},req(){},destroy(){},legend(h){box.querySelector('.legend').innerHTML=h}};
 const T=window.THREE;
 let R;
 try{if(!T)throw 0;R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'low-power'});}
 catch(e){cv.remove();box.querySelector('.sc-ctl').remove();const o=document.createElement('div');o.className='sc-off';o.textContent='العرض ثلاثي الأبعاد غير متاح على هذا الجهاز. كل الأرقام موجودة في الجداول تحت.';box.appendChild(o);return api}
 R.setPixelRatio(Math.min(devicePixelRatio||1,2));
 const scene=new T.Scene();
 const cam=new T.PerspectiveCamera(38,1,0.1,800);
 scene.add(new T.HemisphereLight(0xfff3df,0x2a241c,0.75));
 const sun=new T.DirectionalLight(0xffffff,0.85);sun.position.set(-18,30,22);scene.add(sun);
 const fill=new T.DirectionalLight(0xd0a35c,0.25);fill.position.set(20,10,-10);scene.add(fill);
 const stripe=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#3a3127';g.fillRect(0,0,64,64);g.strokeStyle='#D0A35C';g.lineWidth=9;for(let i=-64;i<128;i+=18){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
 const M={
  sold:new T.MeshStandardMaterial({color:0xB0843E,roughness:.42,metalness:.35}),
  res:new T.MeshStandardMaterial({map:stripe,roughness:.55,metalness:.1}),
  av:new T.MeshStandardMaterial({color:0xe9e2d4,transparent:true,opacity:.16,roughness:.1,metalness:.0,depthWrite:false}),
  pos:new T.MeshStandardMaterial({color:0x2a9aa4,roughness:.45,metalness:.2}),
  neg:new T.MeshStandardMaterial({color:0xd2476f,roughness:.45,metalness:.2}),
  eq:new T.MeshStandardMaterial({color:0xB0843E,roughness:.42,metalness:.35}),
  pad:new T.MeshStandardMaterial({color:0x2c271f,roughness:1}),
  padOn:new T.MeshStandardMaterial({color:0x4a3c26,roughness:1})
 };
 const MC={};const mc=h=>MC[h]||(MC[h]=new T.MeshStandardMaterial({color:new T.Color(h),roughness:.45,metalness:.2}));
 const EDGE={av:new T.LineBasicMaterial({color:0xb9b0a3,transparent:true,opacity:.55}),sold:new T.LineBasicMaterial({color:0x1e1b17,transparent:true,opacity:.35})};
 const root=new T.Group();scene.add(root);
 let meshes=[],lotsInfo=[],labelEls=[],center=new T.Vector3(),radius=10,theta=-0.55,phi=1.02,dist=30,animT=0,anim=false,need=true,first=true,sel=null;
 function clear(){for(const o of [...root.children]){root.remove(o);o.traverse(x=>{if(x.geometry)x.geometry.dispose()})}meshes=[];lbls.innerHTML='';labelEls=[];lotsInfo=[]}
 const GW=1.0,GH=0.86,GD=1.0,GAP=0.1,VW=1.7,VD=2.3,VH=1.9,LG=1.6;
 function layoutLot(lot){/* returns {w,d,h,items:[{x,y,z,w,h,d,u}]} in local coords, x grows leftwards (negative) */
  const tower=[],row=[];for(const u of lot.units){(VILLA_KINDS.includes(u.kind)&&u.floor==null?row:tower).push(u)}
  const items=[];let w=0,d=0,h=0;
  if(tower.length){const byF={};for(const u of tower){const f=u.floor==null?0:u.floor;(byF[f]=byF[f]||[]).push(u)}
   const fl=Object.keys(byF).map(Number).sort((a,b)=>a-b);const per=Math.max(...fl.map(f=>byF[f].length));
   const cols=Math.min(per,per>8?5:4),rows=Math.ceil(per/cols);
   fl.forEach((f,fi)=>byF[f].forEach((u,i)=>{const c=i%cols,r=Math.floor(i/cols);items.push({x:-(c*(GW+GAP)+GW/2),y:fi*(GH+GAP)+GH/2,z:r*(GD+GAP)+GD/2,w:GW,h:GH,d:GD,u})}));
   w=cols*(GW+GAP)-GAP;d=rows*(GD+GAP)-GAP;h=fl.length*(GH+GAP)}
  if(row.length){const off=w?w+0.6:0;row.forEach((u,i)=>{const hh=u.kind==='أرض'?0.12:VH;items.push({x:-(off+i*(VW+0.35)+VW/2),y:hh/2,z:VD/2,w:VW,h:hh,d:VD,u})});
   w=off+row.length*(VW+0.35)-0.35;d=Math.max(d,VD);h=Math.max(h,VH)}
  if(!items.length){w=1;d=1}
  return {w,d,h,items}}
 api.set=function(lots,o){o=o||{};clear();const groups=[];const gi={};
  for(const l of lots){const g=l.group||'';if(!(g in gi)){gi[g]=groups.length;groups.push({name:g,lots:[]})}groups[gi[g]].lots.push(l)}
  let z=0,maxW=0;const placed=[];
  for(const g of groups){const L=g.lots.map(l=>({l,lay:layoutLot(l)}));
   const rowW=L.reduce((a,x)=>a+x.lay.w,0)+LG*(L.length-1);maxW=Math.max(maxW,rowW);
   let x=rowW/2,depth=0;for(const it of L){it.x0=x;it.z0=z;x-=it.lay.w+LG;depth=Math.max(depth,it.lay.d);placed.push(it)}
   if(g.name)placed.push({glabel:g.name,x:rowW/2,z:z+depth+1.2});
   z+=depth+(g.name?4.2:3)}
  let mi=0;
  for(const it of placed){
   if(it.glabel){const e=document.createElement('div');e.className='lbl g';e.textContent=it.glabel;lbls.appendChild(e);labelEls.push({e,p:new T.Vector3(it.x+0.3,0.05,it.z),g:1});continue}
   const {l,lay}=it;const lotG=new T.Group();lotG.position.set(it.x0,0,it.z0);root.add(lotG);
   const pad=new T.Mesh(new T.BoxGeometry(lay.w+0.8,0.08,lay.d+0.8),M.pad);pad.position.set(-lay.w/2,-0.04,lay.d/2);pad.userData={lot:l.key,pad:1};lotG.add(pad);
   const info={key:l.key,pad,meshes:[],idx:lotsInfo.length};lotsInfo.push(info);
   for(const b of lay.items){const mat=b.u.hex?mc(b.u.hex):(M[b.u.c]||M.av);const m=new T.Mesh(new T.BoxGeometry(b.w,b.h,b.d),mat);m.position.set(b.x,b.y,b.z);m.userData={lot:l.key,u:b.u,y:b.y,h:b.h,order:mi++};
    const ek=b.u.hex?'sold':b.u.c;if(ek==='av'||ek==='sold'){const e=new T.LineSegments(new T.EdgesGeometry(m.geometry),EDGE[ek]);m.add(e)}
    lotG.add(m);meshes.push(m);info.meshes.push(m)}
   const e=document.createElement('div');e.className='lbl';e.innerHTML=l.label+(l.sub?'<small>'+l.sub+'</small>':'');e.tabIndex=-1;
   e.addEventListener('click',ev=>{ev.stopPropagation();opts.onPick&&opts.onPick(l.key)});
   lbls.appendChild(e);labelEls.push({e,p:new T.Vector3(it.x0-lay.w/2,lay.h+0.35,it.z0+lay.d/2),key:l.key})}
  const bb=new T.Box3().setFromObject(root);bb.getCenter(center);radius=Math.max(4,bb.getSize(new T.Vector3()).length()/2);
  if(first||o.refit)api.fit(true);
  if(first&&!RM){anim=true;animT=performance.now();for(const m of meshes){m.scale.y=0.001;m.position.y=0}}
  first=false;highlight(sel);req()};
 function highlight(key){sel=key;for(const li of lotsInfo){const on=li.key===key;li.pad.material=on?M.padOn:M.pad}for(const le of labelEls)if(le.key)le.e.style.borderColor=le.key===key?'#D0A35C':'';req()}
 api.select=highlight;
 api.fit=function(silent){const a=cv.clientWidth/Math.max(1,cv.clientHeight);cam.aspect=a;const vf=cam.fov*Math.PI/360;const hf=Math.atan(Math.tan(vf)*a);dist=radius/Math.sin(Math.min(vf,hf))*0.92;theta=-0.55;phi=1.02;if(!silent)req()};
 function place(){const sp=Math.sin(phi);cam.position.set(center.x+dist*sp*Math.sin(theta),center.y+dist*Math.cos(phi),center.z+dist*sp*Math.cos(theta)+0);cam.lookAt(center)}
 function resize(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();req()}
 const ro=new ResizeObserver(resize);ro.observe(box);
 const v=new T.Vector3();
 function frame(t){need=false;place();cam.updateProjectionMatrix();
  if(anim){const k=(t-animT)/1100;let done=true;for(const m of meshes){const d=Math.min(1,Math.max(0,(k*1.6-m.userData.order/Math.max(1,meshes.length))));const e=1-Math.pow(1-d,3);if(d<1)done=false;m.scale.y=Math.max(0.001,e);m.position.y=m.userData.y*e}if(done)anim=false;else need=true}
  R.render(scene,cam);const W=cv.clientWidth,H=cv.clientHeight;
  for(const le of labelEls){v.copy(le.p);v.project(cam);const vis=v.z<1&&v.x>-1.1&&v.x<1.1&&v.y>-1.1&&v.y<1.1;le.e.style.display=vis?'':'none';if(vis){le.e.style.left=((v.x+1)/2*W)+'px';le.e.style.top=((1-v.y)/2*H)+'px';le.e.style.transform=le.g?'translate(-100%,0)':'translate(-50%,-100%)'}}
  if(need)raf=requestAnimationFrame(frame)}
 let raf=0;function req(){if(!need){need=true}cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
 /* controls */
 const pts=new Map();let downX=0,downY=0,moved=false,pinch0=0,dist0=0;
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});downX=e.clientX;downY=e.clientY;moved=false;if(pts.size===2){const [a,b]=[...pts.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);dist0=dist}});
 cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p){hover(e);return}
  if(pts.size===2){p.x=e.clientX;p.y=e.clientY;const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0)dist=clampD(dist0*pinch0/d);moved=true;req();return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(Math.abs(e.clientX-downX)+Math.abs(e.clientY-downY)>5)moved=true;
  theta-=dx*0.006;phi=Math.min(1.42,Math.max(0.32,phi-dy*0.005));tip.style.display='none';req()});
 const up=e=>{const was=pts.has(e.pointerId);pts.delete(e.pointerId);if(was&&!moved&&e.type==='pointerup')pick(e)};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('pointerleave',()=>{if(!pts.size)tip.style.display='none'});
 const clampD=d=>Math.min(radius*6,Math.max(radius*0.5,d));
 cv.addEventListener('wheel',e=>{e.preventDefault();dist=clampD(dist*(1+Math.sign(e.deltaY)*0.12));req()},{passive:false});
 box.querySelector('.sc-ctl').addEventListener('click',e=>{const b=e.target.closest('button[data-z]');if(!b)return;const z=b.dataset.z;if(z==='in')dist=clampD(dist*0.82);else if(z==='out')dist=clampD(dist*1.2);else api.fit(true);req()});
 const ray=new T.Raycaster(),mv=new T.Vector2();
 function hit(e){const r=cv.getBoundingClientRect();mv.x=(e.clientX-r.left)/r.width*2-1;mv.y=-(e.clientY-r.top)/r.height*2+1;ray.setFromCamera(mv,cam);const h=ray.intersectObjects(meshes,false)[0];return h?h.object:null}
 function showTip(m,e){if(!m||!m.userData.u.tip){tip.style.display='none';return}const r=box.getBoundingClientRect();tip.innerHTML=m.userData.u.tip;tip.style.display='block';let x=e.clientX-r.left+14,y=e.clientY-r.top+14;const tw=tip.offsetWidth,th=tip.offsetHeight;if(x+tw>r.width-6)x=e.clientX-r.left-tw-14;if(y+th>r.height-6)y=e.clientY-r.top-th-14;tip.style.left=Math.max(6,x)+'px';tip.style.top=Math.max(6,y)+'px'}
 function hover(e){if(e.pointerType!=='mouse')return;showTip(hit(e),e)}
 function pick(e){const m=hit(e);showTip(m,e);if(m&&opts.onPick)opts.onPick(m.userData.lot,m.userData.u);else if(!m&&opts.onPick)opts.onPick(null)}
 api.destroy=()=>{ro.disconnect();cancelAnimationFrame(raf);clear();R.dispose();box.remove()};
 api.req=req;
 return api}

window.Scene3D=Scene3D;
