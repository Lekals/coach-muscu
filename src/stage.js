/* Scène de l'avatar : halo, liseré clair et lignes vers les muscles. N'utilise que l'API publique d'ATH. */
const Stage=(()=>{
const R=Math.PI/180,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rot=(q,v)=>{const u=q.slice(0,3),t=mul(cross(u,v),2);return add(add(v,mul(t,q[3])),cross(u,t))};
/* Point de chaque muscle au repos, avec l'os qui le porte (indices de athlete.js) */
const SHO=[-.8,121,17.4],AD=[0,-Math.cos(58*R),Math.sin(58*R)],HIP=[0,80,8.4],LD=[0,-Math.cos(7*R),Math.sin(7*R)];
const arm=(s,x,z=0)=>[SHO[0]+AD[0]*s+x,SHO[1]+AD[1]*s+z,SHO[2]+AD[2]*s],leg=(s,x,z=0)=>[HIP[0]+x,HIP[1]+LD[1]*s,HIP[2]+LD[2]*s+z];
const MU={pec:['Pectoraux',2,[10,113,7]],dor:['Grand dorsal',2,[-7,104,13]],hdo:['Haut du dos',2,[-10,116,5]],lom:['Lombaires',1,[-9,95,3]],abd:['Abdominaux',1,[11,96,0]],obl:['Obliques',1,[2,92,12]],
 dav:['Épaule avant',8,arm(4,5)],dmo:['Épaules',8,arm(4,0,5)],dar:["Arrière d'épaule",8,arm(4,-5)],bic:['Biceps',8,arm(18,4)],tri:['Triceps',8,arm(18,-4)],abr:['Avant-bras',10,arm(32,0)],
 fes:['Fessiers',0,[-10,77,8]],mfe:['Moyen fessier',0,[-1,83,14]],qua:['Quadriceps',14,leg(20,7)],isc:['Ischios',14,leg(20,-7)],add:['Adducteurs',14,leg(16,0,-5)],mol:['Mollets',16,leg(50,-5)],per:['Péroniers',16,leg(52,2,3)]};
const FOV=22*R,W3=(p,z)=>[p[0]-120,160-p[1],p[2]??z];
function bounds(id){const A=POSES[id],pts=[];if(A.bs)return A.bs;for(const u of[0,.5,1]){const s=ATH.solve(ATH.pose(id,u));for(const k in s.joints){const j=s.joints[k],r=k==='head'?15:k[0]==='h'&&A.w?12:k[0]==='a'?13:7;for(const d of[[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r],[0,0,-r]])pts.push(add(j,d));if(k==='head')pts.push(add(j,rot(s.M[4].q,[-1,23,0])))}}
 for(const g of A.pr||[]){if(g.b==='bench'||g.b==='box')for(const x of[g.x1,g.x2])for(const z of[-12,12])pts.push([x-120,160-g.y,z],[x-120,0,z]);if(g.b==='inc'){const h=W3(g.h,0);for(const z of[-10,10])pts.push([h[0]+Math.cos(g.a*R)*g.l,h[1]+Math.sin(g.a*R)*g.l,z])}if(g.b==='door')pts.push(W3([g.x,g.y],g.z||0))}
 return A.bs=pts}
/* Même caméra que ATH.draw, pour savoir où tombe un muscle à l'écran */
function projector(id,yaw,pitch,as,pad){const pts=bounds(id),[cy,sy,cp,sp]=[Math.cos(yaw*R),Math.sin(yaw*R),Math.cos(pitch*R),Math.sin(pitch*R)],back=[sy*cp,sp,cy*cp],r=[cy,0,-sy],u=cross(back,r);
 const ty=Math.tan(FOV/2)*(1-pad.b-pad.t),tx=Math.tan(FOV/2)*as*(1-pad.x*2),xs=pts.map(p=>dot(p,r)),ys=pts.map(p=>dot(p,u)),c=add(mul(r,(Math.min(...xs)+Math.max(...xs))/2),mul(u,(Math.min(...ys)+Math.max(...ys))/2));
 let dist=0;for(const p of pts){const q=sub(p,c),k=dot(q,back);dist=Math.max(dist,Math.abs(dot(q,r))/tx+k,Math.abs(dot(q,u))/ty+k)}
 dist=Math.max(dist,(pad.min??300)*Math.max(1,.95/as));const eye=add(c,mul(back,dist)),T=Math.tan(FOV/2);
 return p=>{const q=sub(p,eye),d=-dot(q,back);return[.5+dot(q,r)/(d*T*as)/2,.5-(dot(q,u)/(d*T)+pad.b-pad.t)/2]}}
class Stage{
 constructor(el,id,o={}){Object.assign(this,{el,id,t:0,yaw:0,paused:reduce.matches,rim:'#8fe9ff',pad:{x:.06,t:.06,b:.1,min:300}},o);
  this.cv=document.createElement('canvas');this.ctx=this.cv.getContext('2d');
  this.svg=document.createElementNS('http://www.w3.org/2000/svg','svg');this.cv.setAttribute('role','img');this.cv.setAttribute('aria-label',byId[id]?'Démonstration : '+byId[id].n:'Fin de séance');this.svg.setAttribute('aria-hidden','true');el.append(this.cv,this.svg);
  const m=POSES[id].m,L=this.labels===false?[]:[...m[0].map(k=>[k,1]),...(m[1]||[]).map(k=>[k,0])].slice(0,this.max||3);
  this.L=L.map(([k,main])=>{const b=document.createElement('span');b.className='mu'+(main?' main':'');b.textContent=MU[k][0];el.append(b);const p=document.createElementNS('http://www.w3.org/2000/svg','path'),c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('r',main?4:3);if(main)p.classList.add('main'),c.classList.add('main');this.svg.append(p,c);return{k,b,p,c}});
  this.size();live.add(this);document.fonts?.ready.then(()=>{if(this.w)this.place();this.dirty=true});this.off=new AbortController();const sg={signal:this.off.signal};let x0=null,y0=0;el.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;x0=e.clientX;y0=this.yaw;try{el.setPointerCapture(e.pointerId)}catch(_){}},sg);el.addEventListener('pointermove',e=>{if(x0!==null)this.yaw=y0-(e.clientX-x0)*.55},sg);for(const n of['pointerup','pointercancel'])el.addEventListener(n,()=>x0=null,sg)}
 end(){live.delete(this);this.off.abort();this.cv.remove();this.svg.remove();this.L.forEach(l=>l.b.remove())}
 size(){const w=this.el.clientWidth,h=this.el.clientHeight,d=Math.min(devicePixelRatio||1,Q);if(!w||!h||w===this.w&&h===this.h&&d===this.d)return;this.w=w;this.h=h;this.d=d;this.cv.width=w*d;this.cv.height=h*d;this.svg.setAttribute('viewBox',`0 0 ${w} ${h}`);this.place()}
 anchors(u,yaw){const P=POSES[this.id],s=ATH.solve(ATH.pose(this.id,u)),f=projector(this.id,yaw,P.pitch??10,this.w/this.h,this.pad);return this.L.map(l=>{const[,b,p]=MU[l.k],m=s.M[b],q=f(add(m.o,rot(m.q,sub(p,m.o0))));return[q[0]*this.w,q[1]*this.h]})}
 /* Étiquettes dans les coins, du côté du muscle, pour ne jamais couvrir l'avatar */
 place(){const a=this.anchors(.4,POSES[this.id].yaw??35),ord=this.L.map((l,i)=>i).sort((i,j)=>a[i][0]-a[j][0]),top=this.lt??14,n=ord.length;
  ord.forEach((i,k)=>{const l=this.L[i];l.side=n===1?(a[i][0]<this.w/2?0:1):k<n/2?0:1});for(const s of[0,1]){let y=top;for(const i of ord.filter(i=>this.L[i].side===s).sort((i,j)=>a[i][1]-a[j][1])){const l=this.L[i];l.y=y;l.b.style.cssText=`top:${y}px;${s?'right':'left'}:${this.lx??14}px`;y+=34;l.bw=l.b.offsetWidth}}}
 step(ms,dt){if(this.on===false||!this.el.isConnected||!this.el.clientWidth)return;this.size();const st=[this.yaw,this.w,this.h,this.d].join();if(this.paused&&!this.dirty&&st===this.st)return;this.st=st;this.dirty=false;if(!this.paused)this.t+=dt;
  const tp=byId[this.id]?.tp||[.7,.1,.7,.1],P=POSES[this.id],p=this.paused&&reduce.matches?{i:1,k:1,u:.6}:ATH.phase(tp,this.t),yaw=(P.yaw??35)+this.yaw,b=ms%4300,still=reduce.matches;
  if(!ATH.draw(this.ctx,this.id,p.u,{yaw,pitch:P.pitch,pad:this.pad,halo:this.rim,haloW:(this.rw||1.3)*this.d,ground:false,lid:!still&&b<150?Math.sin(b/150*Math.PI):0,br:still?0:ATH.souffle(tp,this.t,EFFORT.has(this.id)),lag:still?null:ATH.lag(this.id,tp,this.t)}))return;
  const a=this.anchors(p.u,yaw);this.L.forEach((l,i)=>{const[x,y]=a[i],x0=l.side?this.w-(this.lx??14)-l.bw-6:(this.lx??14)+l.bw+6,y0=l.y+13,s=l.side?-1:1,run=Math.min(26,Math.abs(x-x0)*.4);l.p.setAttribute('d',`M${x0} ${y0}h${s*run}L${x} ${y}`);l.c.setAttribute('cx',x);l.c.setAttribute('cy',y)});
  this.tick&&this.tick(p,tp)}}
return Stage})();
