/* Scène du Cockpit : l'athlète de l'app (moteur inchangé), une caméra qui se déplace et l'aura. */
const Scene=(()=>{
const R=Math.PI/180,T=Math.tan(11*R),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
POSES.debout={b:{fz:12,fy:16,g:[1,0,0],ep:[-1,0,.9]},k:[{p:[120,80.3],hr:[3,-50.5,13]},{p:[120,80],hr:[3,-50.5,13]}],m:[[],[]]};
POSES.las={b:{fz:10,fy:12,g:[1,0,0],ep:[-1,0,.5],hd:-26,t:-84,cb:-3},k:[{p:[118,81],hr:[7,-52,9]},{p:[118,80.7],hr:[7,-52,9]}],m:[[],[]]};
/* Points du corps : tête (côté de la chevelure), cœur, poitrine, hanche */
const PT={slp:s=>[2,146.5,-9*s],rhr:()=>[11,113,-5],hrv:()=>[11,108,5],rec:s=>[0,88,-15*s]};
const base=(yaw,pitch)=>{const y=yaw*R,p=pitch*R,back=[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)],r=[Math.cos(y),0,-Math.sin(y)];return{back,r,u:cross(back,r)}};
return class{
 constructor(el,o){Object.assign(this,{el,t:700,yaw:0,q:2.25,slow:0,rec:null,pose:'debout'},o);
  this.au=document.createElement('canvas');this.au.className='aura';this.cv=document.createElement('canvas');this.cv.className='ath';this.cv.setAttribute('role','img');this.cv.setAttribute('aria-label','Ton athlète, debout');
  el.prepend(this.au,this.cv);this.x=this.cv.getContext('2d');this.ax=this.au.getContext('2d');this.s1=document.createElement('canvas');this.s2=document.createElement('canvas');this.cam=null;this.size()}
 size(){const w=this.el.clientWidth,h=this.el.clientHeight,d=Math.min(devicePixelRatio||1,this.q);if(!w||!h||w===this.w&&h===this.h&&d===this.d)return false;this.w=w;this.h=h;this.d=d;this.cv.width=Math.round(w*d);this.cv.height=Math.round(h*d);const a=5;for(const c of[this.au,this.s1,this.s2]){c.width=Math.ceil(w/a);c.height=Math.ceil(h/a)}this.dirty=1;return true}
 /* Place les hauteurs y0..y1 du corps (en unités, 0 = sol, 158 = cheveux) entre deux ordonnées de l'écran */
 place(y0,y1,top,bot,xf=.5,yaw=76,pitch=3){const k=(y1-y0)/(bot-top),h=k*this.h,{r}=base(yaw,pitch),cy=y1+top*k-h/2,c=add([0,cy,0],mul(r,-(xf-.5)*this.w*k));return{c,h,yaw,pitch}}
 to(cam,now){this.goal=cam;if(now||!this.cam||reduce.matches){this.cam={...cam,c:[...cam.c]}}this.dirty=1;this.from={...this.cam,c:[...this.cam.c]};this.k=now||reduce.matches?1:0}
 proj(p,cam=this.goal){const yaw=cam.yaw+(cam===this.goal||cam===this.cam?this.yaw:0),{back,r,u}=base(yaw,cam.pitch),q=sub(p,add(cam.c,mul(back,cam.h/2/T))),d=-dot(q,back);return[(.5+dot(q,r)/(d*T*this.w/this.h)/2)*this.w,(.5-dot(q,u)/(d*T)/2)*this.h]}
 /* Les points suivent la posture (debout ou épaules basses) */
 point(k,s,cam){const j=k==='slp'?'head':k==='rec'?'p':'c',J=id=>ATH.solve(ATH.pose(id,.5)).joints[j];return this.proj(add(PT[k](s),sub(J(this.pose),J('debout'))),cam)}
 step(ms,dt){if(!this.el.isConnected||!this.goal||this.off)return;const still=reduce.matches;if(still&&!this.dirty)return;if(this.size())this.resized?.();
  if(this.k<1){this.k=Math.min(1,this.k+dt/420);const e=1-(1-this.k)**3,f=this.from,g=this.goal,m=(a,b)=>a+(b-a)*e;this.cam={c:f.c.map((v,i)=>m(v,g.c[i])),h:m(f.h,g.h),yaw:m(f.yaw,g.yaw),pitch:m(f.pitch,g.pitch)}}else this.cam=this.goal;
  this.t+=dt;const b=this.t%4700,br=still?0:Math.sin(this.t/4200*2*Math.PI);
  const c=this.cam;if(!ATH.draw(this.x,this.pose,.5+br*.5,{cam:{...c,yaw:c.yaw+this.yaw},halo:'#8fe9ff',haloW:1.2*this.d,ground:false,br:br*.8,lid:!still&&b<150?1:0})){this.el.classList.add('sans3d');return}
  if(still){this.ax.clearRect(0,0,this.au.width,this.au.height);for(let i=0;i<34;i++)this.aura(i*33)}else this.aura(this.t);this.dirty=0}
 /* Aura : la silhouette laisse une traînée qui monte. Haute récupération = dense, large et régulière. */
 aura(t){const w=this.au.width,h=this.au.height,x=this.ax;if(this.rec==null){x.clearRect(0,0,w,h);return}const r=this.rec/100,k=Math.max(0,Math.min(1,(r-.2)/.75)),a=this.s1.getContext('2d'),s=this.s2.getContext('2d');
  a.globalCompositeOperation='copy';a.drawImage(this.au,0,0);a.globalCompositeOperation='source-over';
  x.globalCompositeOperation='copy';x.fillStyle='#0000';x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';x.globalAlpha=.70+.2*k;
  const n=6,up=.5+1.9*k;for(let y=0;y<h;y+=n){const o=Math.sin(y*.09+t*.0021)*.4+Math.sin(y*.23-t*.0034)*.32;x.drawImage(this.s1,0,y,w,n,o,y-up,w,n+.6)}
  x.globalAlpha=1;s.globalCompositeOperation='copy';s.drawImage(this.cv,0,0,w,h);s.globalCompositeOperation='source-in';const g=s.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8b5cf6');g.addColorStop(.45,'#22e1ff');g.addColorStop(1,'#2f6bff');s.fillStyle=g;s.fillRect(0,0,w,h);
  x.globalAlpha=.10+.22*k;x.drawImage(this.s2,0,0);x.globalAlpha=1}
}})();
