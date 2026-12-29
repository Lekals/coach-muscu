/* Moteur de l'athlète : squelette, matériel et rendu encré (WebGL2 maison, sans bibliothèque) */
const ATH=(()=>{
const KNEE=.5,{spline,STYLES}=PERSO,MODELS=CORPS;
const RAD=Math.PI/180;
/* ---------- Vecteurs et quaternions ---------- */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]},mad=(a,d,k)=>[a[0]+d[0]*k,a[1]+d[1]*k,a[2]+d[2]*k];
const clamp=(x,a,b)=>x<a?a:x>b?b:x,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u;
/* Repère orthonormé (d, e rendu orthogonal, d×e) sous forme de quaternion */
function frame(d,e){d=nrm(d);let f=mad(e,d,-dot(e,d));if(len(f)<1e-3){f=Math.abs(d[1])<.9?[0,1,0]:[1,0,0];f=mad(f,d,-dot(f,d))}f=nrm(f);const g=cross(d,f);return qm(d,f,g)}
function qm(a,b,c){const t=a[0]+b[1]+c[2];let q;
 if(t>0){const s=Math.sqrt(t+1)*2;q=[(b[2]-c[1])/s,(c[0]-a[2])/s,(a[1]-b[0])/s,s/4]}
 else if(a[0]>b[1]&&a[0]>c[2]){const s=Math.sqrt(1+a[0]-b[1]-c[2])*2;q=[s/4,(b[0]+a[1])/s,(c[0]+a[2])/s,(b[2]-c[1])/s]}
 else if(b[1]>c[2]){const s=Math.sqrt(1+b[1]-a[0]-c[2])*2;q=[(b[0]+a[1])/s,s/4,(c[1]+b[2])/s,(c[0]-a[2])/s]}
 else{const s=Math.sqrt(1+c[2]-a[0]-b[1])*2;q=[(c[0]+a[2])/s,(c[1]+b[2])/s,s/4,(a[1]-b[0])/s]}
 return q}
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qinv=q=>[-q[0],-q[1],-q[2],q[3]];
const qrot=(q,v)=>{const u=[q[0],q[1],q[2]],t=mul(cross(u,v),2);return add(add(v,mul(t,q[3])),cross(u,t))};
const qax=(a,deg)=>{const s=Math.sin(deg*RAD/2);a=nrm(a);return [a[0]*s,a[1]*s,a[2]*s,Math.cos(deg*RAD/2)]};
function slerp(a,b,u){let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1}let x=1-u,y=u;if(d<.9995){const o=Math.acos(d),i=1/Math.sin(o);x=Math.sin((1-u)*o)*i;y=Math.sin(u*o)*i}
 const q=[a[0]*x+b[0]*y*s,a[1]*x+b[1]*y*s,a[2]*x+b[2]*y*s,a[3]*x+b[3]*y*s],l=Math.hypot(...q);return q.map(v=>v/l)}
/* Plus petite rotation qui amène a sur b */
function swing(a,b){a=nrm(a);b=nrm(b);const c=cross(a,b),w=1+dot(a,b);if(w<1e-4)return qax(Math.abs(a[0])<.9?cross(a,[1,0,0]):cross(a,[0,1,0]),180);const l=Math.hypot(c[0],c[1],c[2],w);return [c[0]/l,c[1]/l,c[2]/l,w/l]}

/* ---------- Squelette au repos (bras écartés à 55°, jambes à 7°) ---------- */
const HIP=[0,80,8.4],SHO=[-.8,121,17.4];
const AD=[0,-Math.cos(58*RAD),Math.sin(58*RAD)],LD=[0,-Math.cos(7*RAD),Math.sin(7*RAD)];
const UA=28,FA=28,WR=22.5,TH=37,SH=37;
const ELB=mad(SHO,AD,UA),WRI=mad(ELB,AD,WR),KNE=mad(HIP,LD,TH),ANK=mad(KNE,LD,SH);
const B={pel:0,spi:1,che:2,nec:3,hea:4};
['cla','shH','uaP','ua','elH','fa','faT','han','hiH','th','knH','sh','foo','toe'].forEach((n,i)=>{B[n+'R']=5+i;B[n+'L']=19+i});
B.hnR=33;B.hnL=34;const NB=35;

const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz,k0=Math.sqrt(a*a+b*b+c*c);if(k0<1e-4)return -Math.min(rx,ry,rz);const a2=a/rx,b2=b/ry,c2=c/rz;return k0*(k0-1)/Math.sqrt(a2*a2+b2*b2+c2*c2)};
const cone=(x,y,z,A,Bb,ra,rb)=>{const bx=Bb[0]-A[0],by=Bb[1]-A[1],bz=Bb[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2],h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-mix(ra,rb,h)};
/* Chaussure : cheville à l'origine, semelle à y = -6 */
function shoeSdf(x,y,z){
 const c2=(a,b,ra,rb)=>{const bx=b[0]-a[0],bz=b[1]-a[1],h=clamp(((x-a[0])*bx+(z-a[1])*bz)/(bx*bx+bz*bz),0,1);return Math.hypot(x-a[0]-bx*h,z-a[1]-bz*h)-mix(ra,rb,h)};
 /* Semelle : empreinte (talon, voûte, avant-pied, pointe) extrudée, pointe légèrement relevée */
 const out=smin(c2([-1.9,0],[6,.3],3.35,3),c2([10.4,.7],[14,.1],4.15,3.3),4),up=y-sst(11,18,x)*1.5;
 const top=mix(-2.9,-3.9,sst(-2,9,x)),h=(top+6)/2,a=out+.75-sst(-4,-6,y)*.25,b=Math.abs(up-(top-6)/2)-h+.75;
 const sole=Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-.75;
 /* Tige : talon, cou-de-pied, avant-pied */
 const zz=(z-.5*sst(4,11,x))/mix(1,1.32,sst(1,10,x));
 let u=cone(x,y,z,[-1.1,3.4,0],[-1.5,-2.6,0],2.95,3.35);
 u=smin(u,cone(x,y,zz,[.4,-.6,0],[8.6,-2.7,0],3.6,2.75),2.6);
 u=smin(u,ell(x,up,z,11.6,-3.5,.4,5.5,2.75,3.9),2.4);
 u=smax(u,y-(3.3-(Math.min(x,3)+1)*.3)-Math.max(0,x-3)*3,.5);                                       // ouverture, plus haute au talon
 return smin(sole,u,.35)}
/* Maillage par « surface nets » : on ne visite que les blocs proches de la surface */
function mesh(f,lo,hi,c,f0=f){
 const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/c/4)*4+1),N=n[0]*n[1]*n[2],g=new Float32Array(N).fill(9),ix=(i,j,k)=>i+n[0]*(j+n[1]*k);
 const cells=[];
 for(let k=0;k<n[2]-1;k+=4)for(let j=0;j<n[1]-1;j+=4)for(let i=0;i<n[0]-1;i+=4){
  if(Math.abs(f(lo[0]+(i+2)*c,lo[1]+(j+2)*c,lo[2]+(k+2)*c))>c*7.5)continue;cells.push([i,j,k]);
  for(let r=0;r<5;r++)for(let q=0;q<5;q++)for(let p=0;p<5;p++){const a=ix(i+p,j+q,k+r);if(g[a]===9)g[a]=f(lo[0]+(i+p)*c,lo[1]+(j+q)*c,lo[2]+(k+r)*c)}}
 const vid=new Map(),P=[],I=[];
 const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(const [bi,bj,bk] of cells)for(let k=bk;k<bk+4;k++)for(let j=bj;j<bj+4;j++)for(let i=bi;i<bi+4;i++){
  const v=[];let s=0;for(let q=0;q<8;q++){const x=g[ix(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(x);if(x<0)s++}
  if(!s||s===8)continue;let a=0,x=0,y=0,z=0;
  for(const [p,q] of E)if(v[p]<0!==v[q]<0){const t=v[p]/(v[p]-v[q]);x+=mix(p&1,q&1,t);y+=mix(p>>1&1,q>>1&1,t);z+=mix(p>>2,q>>2,t);a++}
  vid.set(ix(i,j,k),P.length/3);P.push(lo[0]+(i+x/a)*c,lo[1]+(j+y/a)*c,lo[2]+(k+z/a)*c)}
 const st=[1,n[0],n[0]*n[1]];
 for(const a of vid.keys())for(let ax=0;ax<3;ax++){const s0=g[a],s1=g[a+st[ax]];if(s0<0===s1<0)continue;
  const u=st[(ax+1)%3],w=st[(ax+2)%3],A=vid.get(a),b=vid.get(a-u),d=vid.get(a-u-w),e=vid.get(a-w);
  if(b==null||d==null||e==null)continue;s0<0?I.push(A,b,d,A,d,e):I.push(A,d,b,A,e,d)}
 const Nn=new Float32Array(P.length),h=.35;
 for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];const m=nrm([f0(x+h,y,z)-f0(x-h,y,z),f0(x,y+h,z)-f0(x,y-h,z),f0(x,y,z+h)-f0(x,y,z-h)]);
  const o=f0(x,y,z);if(Math.abs(o)<1){P[i]-=m[0]*o;P[i+1]-=m[1]*o;P[i+2]-=m[2]*o}Nn[i]=m[0];Nn[i+1]=m[1];Nn[i+2]=m[2]}
 return {P:new Float32Array(P),N:Nn,I}}

/* ---------- Poids des os ---------- */
const tri=(s,c,h)=>{const u=clamp((s-c)/h,-1,1);return [Math.max(0,-u),1-Math.abs(u),Math.max(0,u)]};
function wBody(x,y,z){const S=z>=0?'R':'L',az=Math.abs(z),W={};const put=(b,w)=>{if(w>.004)W[b]=(W[b]||0)+w};
 const p=[x-SHO[0],y-SHO[1],az-SHO[2]],s=dot(p,AD),r=len(mad(p,AD,-s));
 const arm=s<=-7?0:sst(-7,5,s)*(1-sst(7.5,13,r-Math.max(0,2-s)*.3));
 const t=1-arm;
 if(t>0){const h=sst(131,136,y),n=sst(121.5,129,y)*(1-sst(9,15,az))*(1-h),c=(1-n-h)*sst(100,110,y),sp=(1-n-h)*(1-sst(100,110,y))*sst(89,99,y),pe=Math.max(0,1-n-h-c-sp);
  const cl=c*sst(5,12,az)*sst(108,117,y);put(B.hea,t*h);put(B.nec,t*n);put(B.che,t*(c-cl));put(B['cla'+S],t*cl);put(B.spi,t*sp);put(B.pel,t*pe)}
 if(arm>0){const [a,b,c]=tri(s,2,8);put(B['cla'+S],arm*a);put(B['shH'+S],arm*b);
  const [d,e,g]=tri(s,UA,6.5);const u=c*d,tw=sst(5,20,s);put(B['uaP'+S],arm*u*(1-tw));put(B['ua'+S],arm*u*tw);put(B['elH'+S],arm*e);
  const q=s-UA,t1=sst(3,12,q),t2=sst(12,21,q);put(B['fa'+S],arm*g*(1-t1));put(B['faT'+S],arm*g*(t1-t1*t2));const hn=t1*t2,t3=sst(20,24.5,q);put(B['han'+S],arm*g*hn*(1-t3));put(B['hn'+S],arm*g*hn*t3)}
 return W}
function wShorts(x,y,z){const S=z>=0?'R':'L',az=Math.abs(z),W={};const s=(y-HIP[1])*LD[1]+(az-HIP[2])*LD[2];
 const side=sst(-2.5,2.5,z),[a,b,c]=tri(s,2.5,9);W[B.pel]=a;
 W[B.hiHR]=b*side;W[B.hiHL]=b*(1-side);W[B.thR]=c*side;W[B.thL]=c*(1-side);return W}
function wLeg(x,y){const W={},s=-y,[a,b,c]=tri(s,TH,7.5),f=sst(69,74,s);W[B.thR]=a;W[B.knHR]=b;W[B.shR]=c*(1-f);W[B.fooR]=c*f;return W}
const wHead=()=>({[B.hea]:1});
function wShoe(x){const t=sst(8,13.5,x);return {[B.fooR]:1-t,[B.toeR]:t}}

/* ---------- Muscles : zones douces au repos ---------- */
const MUS=['pec','dav','dmo','dar','bic','tri','abr','dor','hdo','lom','abd','obl','fes','mfe','qua','isc','add','mol','per'];
function heat(part,x,y,z){const az=Math.abs(z),o=[];const g=(m,v)=>{if(v>.02)o.push([MUS.indexOf(m),Math.min(1,v)])};
 const e=(cx,cy,cz,rx,ry,rz)=>1-sst(.55,1.05,Math.hypot((x-cx)/rx,(y-cy)/ry,(az-cz)/rz));
 if(part===0){
  const p=[x-SHO[0],y-SHO[1],az-SHO[2]],s=dot(p,AD),r=len(mad(p,AD,-s)),arm=sst(-3,1,s)*(1-sst(9,13,r));
  if(arm>.05&&az>9){const f=x-SHO[0],L=(a,b,c,d)=>sst(a,b,s)*(1-sst(c,d,s))*arm,dl=L(-5,0,8,13);
   g('dav',dl*sst(.5,3.2,f));g('dmo',dl*(1-sst(3,5.5,Math.abs(f))));g('dar',dl*sst(.5,3.2,-f));
   g('bic',L(6,14,20,29)*sst(-.4,1.8,f));g('tri',L(4,13,19,28)*sst(-.4,1.8,-f));g('abr',L(25,33,37,48))}
  if(x>0)g('pec',e(6,112.6,7.4,11,10.4,12)*(1-arm*.6));
  if(x<2){g('dor',e(-5,103,10,9,15,9)*(1-arm*.7));g('hdo',e(-8,115,5,9,11.5,10.5)*sst(1,-3,x)*(1-arm*.7));g('lom',e(-8,95,3.4,6,15,5.5)*sst(0,-3,x))}
  if(x>1)g('abd',e(8,95,2,7,15,6.6)*sst(1,4,x));
  g('obl',e(1,92,11,9,11.5,6)*sst(-5,-1,x));
 }else if(part===1){g('fes',e(-7,77,6,8,9.5,8.5)*sst(1,-3,x));g('mfe',e(-1,83,12,7,6,6));g('add',e(2,64,3.5,10,13,7));g('qua',e(8,66,8,7,12,8)*sst(2,6,x));g('isc',e(-8,64,8,6,9,8)*sst(-3,-6,x))}
 else if(part===2){const u=-y;g('qua',sst(8,14,u)*(1-sst(32,37,u))*sst(-1.4,1.4,x));g('isc',sst(8,14,u)*(1-sst(31,37,u))*sst(.4,-2.2,x));g('add',sst(8,12,u)*(1-sst(22,30,u))*sst(-2,-5,z));
  g('mol',sst(38,43,u)*(1-sst(60,67,u))*sst(.8,-1.4,x));g('per',sst(41,46,u)*(1-sst(60,67,u))*sst(1.4,3.2,z))}
 return o.sort((a,b)=>b[1]-a[1]).slice(0,2)}

/* ---------- Matériel ---------- */
function rbox(w,h,d,r,col){const P=[],N=[],C=[],I=[],K=5;
 for(let f=0;f<6;f++){const ax=f>>1,sg=f&1?1:-1,b=P.length/3;
  for(let j=0;j<=K;j++)for(let i=0;i<=K;i++){const q=[0,0,0],uv=[i,j].map(t=>t<=2?-1+t*.0001:1-(K-t)*.0001);
   const ang=t=>t<=2?-(2-t)/2:t>=3?(t-3)/2:0;q[ax]=sg;q[(ax+1)%3]=ang(i);q[(ax+2)%3]=ang(j);
   const n=nrm(q),H=[w/2-r,h/2-r,d/2-r],c=[0,0,0];c[ax]=sg*H[ax];c[(ax+1)%3]=Math.sign(uv[0])*H[(ax+1)%3];c[(ax+2)%3]=Math.sign(uv[1])*H[(ax+2)%3];
   P.push(...mad(c,n,r));N.push(...n);C.push(...col)}
  for(let j=0;j<K;j++)for(let i=0;i<K;i++){const a=b+j*(K+1)+i,e=a+1,g=a+K+1,h2=g+1;sg>0?I.push(a,e,h2,a,h2,g):I.push(a,h2,e,a,g,h2)}}
 return {P,N,C,I}}
/* Révolution autour de l'axe X : prof = [x, rayon, couleur] ; faces nettes */
function lathe(prof,K=56){const P=[],N=[],C=[],I=[];
 for(let s=0;s<prof.length-1;s++){const [x0,r0]=prof[s],[x1,r1,col]=prof[s+1],dx=x1-x0,dr=r1-r0,l=Math.hypot(dx,dr)||1,nx=-dr/l,nr=dx/l,b=P.length/3;
  for(let i=0;i<=K;i++){const a=i/K*2*Math.PI,c=Math.cos(a),q=Math.sin(a);P.push(x0,r0*c,r0*q,x1,r1*c,r1*q);N.push(nx,nr*c,nr*q,nx,nr*c,nr*q);C.push(...col,...col)}
  for(let i=0;i<K;i++){const a=b+i*2;I.push(a,a+3,a+1,a,a+2,a+3)}}
 return {P,N,C,I}}
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
const IRON=hex('#17191f'),IRON2=hex('#2a2e38'),STEEL=hex('#c9ced8'),PAD=hex('#2b2f3a'),FRM=hex('#9aa5ba'),ORA=hex('#ff5a1f'),BND=hex('#ffc21a'),MAT=hex('#b9c6e0'),WOOD=hex('#f2f3f5');
const bell=()=>{const h=[[-14.5,0,STEEL],[-14.5,1.1,STEEL],[-13,1.1,STEEL],[-13,1.9,ORA],[-11.6,1.9,ORA],[-11.6,4.6,IRON2],[-11.2,5.1,IRON2],[-9.7,5.1,IRON2],[-9.4,4.7,IRON2],[-9.4,7.2,IRON],[-8.9,7.8,IRON],[-6.7,7.8,IRON],[-6.2,7.2,IRON],[-6.2,1.7,IRON],[-5.4,1.7,STEEL],[-5.4,1.15,STEEL]];return lathe(h.concat(h.slice().reverse().map((a,i,A)=>[-a[0],a[1],(A[i-1]||a)[2]])))};
const kettle=()=>{const p=[[-7.4,0,IRON],[-7.4,4.2,IRON]];for(let i=5;i<=56;i++){const a=Math.PI*(1-i/60);p.push([Math.cos(a)*8.2,Math.sin(a)*8.2,i>=24&&i<=34?ORA:IRON])}p.push([8,0,IRON]);const m=lathe(p);for(let i=0;i<m.P.length;i+=3){const v=[m.P[i],m.P[i+1],m.P[i+2]],l=len(v);if(Math.abs(l-8.2)<.15)for(let k=0;k<3;k++)m.N[i+k]=v[k]/l}
 const T=16,K=10,b0=m.P.length/3;for(let i=0;i<=T;i++){const a=Math.PI*i/T,cx=7+Math.sin(a)*8.6,cy=-Math.cos(a)*5.6;for(let j=0;j<=K;j++){const q=j/K*2*Math.PI,n=nrm([Math.sin(a)*Math.cos(q),-Math.cos(a)*Math.cos(q),Math.sin(q)]);m.P.push(cx+n[0]*1.35,cy+n[1]*1.35,n[2]*1.35);m.N.push(...n);m.C.push(...IRON2)}}
 for(let i=0;i<T;i++)for(let j=0;j<K;j++){const a=b0+i*(K+1)+j;m.I.push(a,a+K+1,a+1,a+1,a+K+1,a+K+2)}return m};

/* ---------- Pose : cinématique ---------- */
/* Les cibles sont écrites en [x, y(, z)] avec y vers le bas (sol à 160), comme sur un croquis de profil. */
const W3=(p,z)=>[p[0]-120,160-p[1],p[2]??z];
/* Avant de la cuisse : suit la jambe quand le bassin bascule, sans vriller */
const cuisse=(f,a,b)=>{const c=1+dot(a,b);if(c<.15)return f;return sub(f,mul(add(a,b),dot(b,f)/c))};
function ik3(P,Q,l1,l2,pole){let v=sub(Q,P),d=len(v);const n=nrm(v);d=clamp(d,Math.abs(l1-l2)+.5,(l1+l2)*.9995);
 const a=(l1*l1+d*d-l2*l2)/(2*d),h=Math.sqrt(Math.max(l1*l1-a*a,0));let e=mad(pole,n,-dot(pole,n));e=len(e)<1e-3?[0,0,1]:nrm(e);
 return [add(mad(P,n,a),mul(e,h)),mad(P,n,d),e]}
const flip=v=>[v[0],v[1],-v[2]];
function solve(P){const br=P.br||0,M=[],set=(b,q,o0,o)=>{M[B[b]]={q,o0,o}};
 const t=P.t*RAD,dir=[Math.cos(t),-Math.sin(t),0],up=P.lean?nrm([dir[0],dir[1],Math.tan(P.lean*RAD)]):dir;
 let fw=[Math.sin(-t),-Math.cos(-t)*-1,0];fw=[-Math.sin(t),-Math.cos(t),0];
 const roll=qax(up,P.roll||0),pf=qrot(roll,fw),p0=W3(P.p,P.pz||0),c0=mad(p0,up,43);
 const side=cross(pf,up),bend=P.cb||0,md=add(mad(p0,up,21),mul(pf,-bend)),cq0=[0,123,0];
 const uL=nrm(sub(md,p0)),uU=nrm(sub(c0,md)),R0=frame([0,1,0],[1,0,0]);
 const qs=(u,f)=>qmul(frame(u,f),qinv(R0));
 const pt=P.pt?qrot(qax(side,P.pt),up):up;
 const qP=qs(bend?nrm(add(uL,mul(up,.2))):pt,P.pt?qrot(qax(side,P.pt),pf):pf);
 let qC=qs(uU,pf);if(P.tw)qC=qmul(qax(uU,P.tw),qC);
 const qS=slerp(qP,qC,.5);
 set('pel',qP,[0,80,0],p0);set('spi',qS,[0,101,0],md);set('che',qC,cq0,c0);
 const hu=qrot(qax(side,-(P.hd||0)),uU),hf=qrot(qax(side,-(P.hd||0)),pf);let qH=qs(hu,hf);if(P.hy||P.tw)qH=qmul(qax(hu,(P.hy||0)+(P.tw||0)*.5),qH);
 const nb=add(c0,qrot(qC,[-1.2,1+br*.3,0]));set('nec',slerp(qC,qH,.5),[-1.2,124,0],nb);
 const hb=add(nb,qrot(slerp(qC,qH,.5),[1.2,9,0]));set('hea',qH,[0,133,0],hb);
 const out={M,joints:{p:p0,c:c0,head:add(hb,qrot(qH,[0,10,0]))},hand:{},foot:{}};
 for(const s of ['R','L']){const L=s==='L',m=L?flip:v=>v;
  /* Bras : l'épaule accompagne le bras (rythme scapulo-huméral) */
  const S0=add(c0,qrot(qC,add(m(sub(SHO,cq0)),[br*.25,br*.55,0]))),flat=L?(P.flatL??P.flat):P.flat;
  let T;const ab=L?(P.abL??P.ab):P.ab;
  if(ab!=null){const a=ab*RAD,k=(P.fl||0)*RAD,l=P.La||55;T=add(S0,qrot(qC,m([Math.sin(k)*l*Math.sin(a),-Math.cos(a)*l,Math.cos(k)*Math.sin(a)*l])))}
  else{const h=L?(P.fh||P.h):P.h,hz=L?(P.fhz??P.hz):P.hz,hr=L&&P.fhr||P.hr||[2,-54];
   T=P.hb?add(c0,qrot(qC,m([P.hb[0],P.hb[1],hz??5]))):h&&!(L&&P.fhr)?W3(h,L?-(hz??16):(hz??16)):add(S0,m([hr[0],hr[1],hr[2]??2]))}
  const od=qrot(qinv(qC),nrm(sub(T,S0))),el=clamp((od[1]+.35)/1.35,0,1),S=add(S0,qrot(qC,m([clamp(od[0],-.5,1)*1.8*(1-el),el*4.6,-el*2.2])));
  let pole=(L?(P.epL||P.ep&&flip(P.ep)):P.ep)||m([-1,-.3,.25]);if(P.epb)pole=qrot(qC,m(P.epb));
  const l2=flat?WR:FA,[E,Wt,pe]=ik3(S,T,UA,l2,pole),dU=nrm(sub(E,S)),dF=nrm(sub(Wt,E));
  const hin=nrm(cross(dU,pe)),eF=cross(hin,dF),fr0=frame(m(AD),[-1,0,0]);
  const qU=qmul(frame(dU,pe),qinv(fr0)),qF=qmul(frame(dF,eF),qinv(fr0)),qSw=qmul(swing(qrot(qC,m(AD)),dU),qC);
  const W=mad(E,dF,WR);let g=L?(P.gL||(P.g&&P.g!=='n'?flip(P.g):P.g)):P.g;if(!g||g==='n')g=mul(eF,-1);
  const hd=flat?((L?(P.pdL||P.pd&&flip(P.pd)):P.pd)||dF):dF;
  const h0=frame(m(AD),[1,0,0]),qT=qmul(frame(dF,g),qinv(h0)),qHa=qmul(frame(hd,g),qinv(h0)),wr0=m(WRI);
  set('cla'+s,slerp(qC,qSw,.06),m(SHO),S);set('shH'+s,slerp(qC,qSw,.5),m(SHO),S);set('uaP'+s,slerp(qSw,qU,.5),m(SHO),S);set('ua'+s,qU,m(SHO),S);
  set('elH'+s,slerp(qU,qF,.5),m(ELB),E);{/* pli du coude */const fx=Math.acos(clamp(dot(dU,dF),-1,1))/RAD,k=1+KNEE*sst(60,120,fx),q=slerp(qU,qF,.5),a=[m(AD),[1,0,0],cross(m(AD),[1,0,0])],b=a.map(v=>qrot(q,v));M[B['elH'+s]]={R:[a,[b[0],mul(b[1],k),b[2]]],o0:add(m(ELB),[-3.5,0,0]),o:mad(E,b[1],-3.5)}}set('fa'+s,qF,m(ELB),E);set('faT'+s,slerp(qF,qT,.6),m(ELB),E);set('han'+s,slerp(qT,qHa,.5),wr0,W);
  /* Main : x doigts, y pouce, z paume (droite) ; miroir à gauche */
  const X=nrm(hd),Y=nrm(mad(g,X,-dot(g,X))),Z=L?cross(Y,X):cross(X,Y);
  out.hand[s]={o:W,X,Y,Z:mul(Z,-1),flat,grip:add(mad(W,X,5.6),mul(Z,-1.2)),fa:{q:slerp(qF,qT,.6),E,dF}};
  {const h=out.hand[s],r0=[m(AD),[1,0,0]],Z0=L?cross(r0[0],r0[1]):mul(cross(r0[0],r0[1]),-1);M[B['hn'+s]]={R:[[m(AD),[1,0,0],Z0],[h.X,h.Y,h.Z]],o0:wr0,o:W}}out.joints['h'+s]=out.hand[s].grip;out.joints['e'+s]=E;out.joints['s'+s]=S;
  /* Jambe */
  const H=add(p0,qrot(qP,m(sub(HIP,[0,80,0])))),f=L?(P.ff||P.f):P.f,A0=W3(f,L?-(P.ffz??P.fz??8):(P.fz??8));
  const kp=(L?(P.kpL||P.kp&&flip(P.kp)):P.kp)||add(cuisse(pf,qrot(qP,[0,-1,0]),nrm(sub(A0,H))),mul(side,L?-.12:.12)),[K,A,ke]=ik3(H,A0,TH,SH,kp);
  const dT=nrm(sub(K,H)),dS=nrm(sub(A,K)),h2=nrm(cross(dT,ke)),eS=cross(h2,dS),l0=frame(m(LD),[1,0,0]);
  const qTh=qmul(frame(dT,ke),qinv(l0)),qSh=qmul(frame(dS,eS),qinv(l0));
  const fa=(L?P.ffa:P.fa)*RAD,yw=(L?-(P.ffy??P.fy??6):(P.fy??6))*RAD;
  let fd=[Math.cos(fa)*Math.cos(yw),-Math.sin(fa),Math.sin(yw)*Math.abs(Math.cos(fa))],fu=[Math.sin(fa),Math.cos(fa),0];
  const xd=L?P.fdL:P.fd;if(xd){fd=xd;fu=(L?P.fuL:P.fu)||[0,1,0]}
  const qFo=frame(fd,fu);
  set('hiH'+s,slerp(qP,qTh,.5),m(HIP),H);set('th'+s,qTh,m(HIP),H);set('knH'+s,slerp(qTh,qSh,.5),m(KNE),K);{/* pli du genou : la chair remplit le creux quand la jambe se plie */const fx=Math.acos(clamp(dot(dT,dS),-1,1))/RAD,k=Math.min(1.5,1/Math.cos(fx/2*RAD)),q=slerp(qTh,qSh,.5),a=[m(LD),[1,0,0],cross(m(LD),[1,0,0])],b=a.map(v=>qrot(q,v));M[B['knH'+s]]={R:[a,[b[0],mul(b[1],k),b[2]]],o0:add(m(KNE),[6,0,0]),o:mad(K,b[1],6)}}set('sh'+s,qSh,m(KNE),K);
  const f0=frame([1,0,0],[0,1,0]),qf=qmul(qFo,qinv(f0));set('foo'+s,qf,m(ANK),A);
  /* Orteils : restent à plat au sol quand le talon se lève */
  let to=0;const by=add(A,qrot(qf,[11,-5,0]));if(!xd&&fa>-.7&&fa<1.5){const fl=(P.floors||[]).concat(0);to=clamp(fa/RAD,-28,62)*(1-sst(1.2,6.5,Math.min(...fl.map(y=>Math.abs(by[1]-y)))))}
  const tb=[11,-4.5,0];set('toe'+s,qmul(qf,qax([0,0,1],to)),add(m(ANK),tb),add(A,qrot(qf,tb)));
  out.joints['k'+s]=K;out.joints['a'+s]=A;out.foot[s]=A}
 return out}

/* ================= Personnage encré ================= */
/* Le corps vient de données (positions, normales, creux) ; le style vient de STYLES (style.js). */
const un64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
function unpack(m){const p=new Int16Array(un64(m.p)),q=new Int8Array(un64(m.q)),n=m.n,P=new Float32Array(n*3),N=new Float32Array(n*3),K=new Float32Array(n);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=p[i*3+k]/200;N[i*3+k]=q[i*4+k]/127}K[i]=q[i*4+3]/127}
 return {P,N,K,I:Array.from(new Uint16Array(un64(m.i)))}}
const mirror=m=>{const P=m.P.slice(),N=m.N.slice();for(let i=2;i<P.length;i+=3){P[i]*=-1;N[i]*=-1}const I=[];for(let i=0;i<m.I.length;i+=3)I.push(m.I[i],m.I[i+2],m.I[i+1]);return {P,N,K:m.K,I}};
/* Subdivision : arrondit les facettes en s'appuyant sur les normales */
function subdiv(m){const P=Array.from(m.P),N=Array.from(m.N),K=Array.from(m.K),I=[],E=new Map();const mid=(a,b)=>{const k=a<b?a*70000+b:b*70000+a;if(E.has(k))return E.get(k);const A=a*3,C=b*3,p=[0,1,2].map(i=>(P[A+i]+P[C+i])/2),f=j=>{const h=(p[0]-P[j])*N[j]+(p[1]-P[j+1])*N[j+1]+(p[2]-P[j+2])*N[j+2];return Math.max(-.6,Math.min(.6,h))},h=f(A),g=f(C),n=nrm([0,1,2].map(i=>N[A+i]+N[C+i])),r=P.length/3;for(let i=0;i<3;i++)P.push(p[i]-.5*(h*N[A+i]+g*N[C+i]));N.push(...n);K.push((K[a]+K[b])/2);E.set(k,r);return r};
 for(let i=0;i<m.I.length;i+=3){const [a,b,c]=[m.I[i],m.I[i+1],m.I[i+2]],x=mid(a,b),y=mid(b,c),z=mid(c,a);I.push(a,x,z,x,b,y,z,y,c,x,y,z)}
 return {P:new Float32Array(P),N:new Float32Array(N),K:new Float32Array(K),I}}
/* Normales soudées : contour continu aux arêtes vives du matériel */
function weld(m){const g=new Map(),n=m.P.length/3,S=new Float32Array(n*3),key=i=>[0,1,2].map(k=>Math.round(m.P[i*3+k]*50)).join();for(let i=0;i<n;i++){const k=key(i),a=g.get(k)||[0,0,0,new Set()],q=[0,1,2].map(j=>Math.round(m.N[i*3+j]*20)).join();if(!a[3].has(q)){a[3].add(q);for(let j=0;j<3;j++)a[j]+=m.N[i*3+j]}g.set(k,a)}for(let i=0;i<n;i++)S.set(nrm(g.get(key(i)).slice(0,3)),i*3);return S}
/* Poids : haut du corps, puis bassin, cuisse, genou, jambe, pied le long de la jambe */
function wAll(x,y,z){if(y>92||Math.abs(z)>22)return wBody(x,y,z);
 const az=Math.abs(z),s=(y-HIP[1])*LD[1]+(az-HIP[2])*LD[2],side=sst(-2.2,2.2,z),[a,b,c]=tri(s,2.5,9),W={};const put=(n,w,r)=>{if(w<=.003)return;const q=r==null?null:1;if(!q){W[B[n]]=(W[B[n]]||0)+w}else{if(side>.003)W[B[n+'R']]=(W[B[n+'R']]||0)+w*side;if(side<.997)W[B[n+'L']]=(W[B[n+'L']]||0)+w*(1-side)}};
 const sp=sst(89,99,y);put('pel',a*(1-sp));put('spi',a*sp);put('hiH',b,1);
 if(c>0){const [d,e,f]=tri(s,TH,5+5.5*sst(-3,4,x)),g=sst(69,74,s);put('th',c*d,1);put('knH',c*e,1);put('sh',c*f*(1-g),1);put('foo',c*f*g,1)}return W}
const LG=cross(LD,[1,0,0]);
function hAll(x,y,z){const az=Math.abs(z),o={};const put=l=>l.forEach(([m,v])=>o[m]=Math.max(o[m]||0,v));
 if(y>84||az>22)put(heat(0,x,y,z));if(y<92&&y>58&&az<22)put(heat(1,x,y,z));
 if(y<72&&az<22){const p=[x-HIP[0],y-HIP[1],az-HIP[2]];put(heat(2,x,-dot(p,LD),-dot(p,LG)))}
 return Object.entries(o).map(([m,v])=>[+m,v]).sort((a,b)=>b[1]-a[1]).slice(0,5)}

/* ---------- Traits d'encre posés sur la surface ---------- */
function boules(m){const P=m.P,I=m.I,n=I.length/3,b=new Float32Array(n*4);for(let t=0;t<n;t++){const a=I[t*3]*3,c=I[t*3+1]*3,e=I[t*3+2]*3;let r=0;for(let k=0;k<3;k++)b[t*4+k]=(P[a+k]+P[c+k]+P[e+k])/3;for(const v of [a,c,e])r=Math.max(r,(P[v]-b[t*4])**2+(P[v+1]-b[t*4+1])**2+(P[v+2]-b[t*4+2])**2);b[t*4+3]=r*1.02+1e-4}return b}
function hit(m,o,d){let best=1e9,r=null;const P=m.P,I=m.I,bo=m.bo||(m.bo=boules(m)),ox=o[0],oy=o[1],oz=o[2],dx=d[0],dy=d[1],dz=d[2];for(let i=0,j=0;i<I.length;i+=3,j+=4){
  const x=bo[j]-ox,y=bo[j+1]-oy,z=bo[j+2]-oz,s0=x*dx+y*dy+z*dz;if(x*x+y*y+z*z-s0*s0>bo[j+3])continue;const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;
  const e1=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],e2=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],h=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],D=e1[0]*h[0]+e1[1]*h[1]+e1[2]*h[2];if(D<1e-9)continue;
  const s=[o[0]-P[a],o[1]-P[a+1],o[2]-P[a+2]],u=(s[0]*h[0]+s[1]*h[1]+s[2]*h[2])/D;if(u<0||u>1)continue;const q=[s[1]*e1[2]-s[2]*e1[1],s[2]*e1[0]-s[0]*e1[2],s[0]*e1[1]-s[1]*e1[0]],v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])/D;if(v<0||u+v>1)continue;
  const t=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])/D;if(t>0&&t<best){best=t;const N=m.N;r=[0,1,2].map(k=>N[a+k]*(1-u-v)+N[b+k]*u+N[c+k]*v)}}
 return r&&{p:mad(o,d,best),n:nrm(r)}}
const AG=cross(AD,[1,0,0]); // vers l'extérieur du bras
const RAY={f:([z,y])=>[[60,y,z],[-1,0,0]],b:([z,y])=>[[-60,y,z],[1,0,0]],s:([x,y])=>[[x,y,60],[0,0,-1]],i:([x,y])=>[[x,y,0],[0,0,1]],
 a:([s,g])=>{const t=g*RAD,d=add(mul([1,0,0],Math.cos(t)),mul(AG,-Math.sin(t))),c=mad(SHO,AD,s);return [mad(c,d,30),mul(d,-1)]},
 l:([s,g])=>{const t=g*RAD,d=add([Math.cos(t),0,0],mul(LG,-Math.sin(t))),c=mad(HIP,LD,s);return [mad(c,d,30),mul(d,-1)]}};
/* largeur : effilée aux deux bouts, ventre décalé vers t0 */
const taper=(t,k=.42)=>Math.pow(Math.max(0,t<k?t/k:(1-t)/(1-k)),.7);
function ribbons(list,meshes,kw){const P=[],N=[],I=[];
 for(const L of list){const m=meshes[L.on||'body'];if(!m)continue;const n=L.p.length*9,hs=spline(L.p,n).map(p=>hit(m,...RAY[L.v](p)));
  for(const mir of L.one?[1]:[1,-1]){let run=[];const flush=()=>{if(run.length>2){const b=P.length/3;run.forEach((h,i)=>{const a=run[Math.max(0,i-1)].p,c=run[Math.min(run.length-1,i+1)].p,d=nrm(sub(c,a)),s=nrm(cross(d,h.n)),w=L.w*kw*.5*taper(i/(run.length-1),L.k)+.004;for(const g of [1,-1]){const q=mad(mad(h.p,s,w*g),h.n,.07);P.push(q[0],q[1],q[2]*mir);N.push(h.n[0],h.n[1],h.n[2]*mir)}if(i){const j=b+i*2;mir>0?I.push(j-2,j-1,j,j,j-1,j+1):I.push(j-2,j,j-1,j,j+1,j-1)}})}run=[]};
   for(const h of hs){if(!h){flush();continue}run.push(h)}flush()}}
 return {P:new Float32Array(P),N:new Float32Array(N),K:new Float32Array(P.length/3),I}}

/* ---------- Cheveux : grandes mèches qui suivent le crâne ---------- */
function locks(H){const P=[],N=[],S=[],T=[],I=[],R=18,K=8,O=H.o,Q=H.r;
 for(const [p0,e0,p1,e1,f0,fl,w,h,bend=0] of H.l){const b0=P.length/3;
  const at=u=>{const v=u*u*(1.5-.5*u),p=mix(p0,p1,v)+bend*Math.sin(u*Math.PI),e=mix(e0,e1,u)*RAD,f=f0+fl*Math.pow(u,2.2);return [[O[0]+Q[0]*Math.cos(p)*Math.cos(e)*f,O[1]+Q[1]*Math.sin(e)*f,O[2]+Q[2]*Math.sin(p)*Math.cos(e)*f],nrm([Math.cos(p)*Math.cos(e)/Q[0],Math.sin(e)/Q[1],Math.sin(p)*Math.cos(e)/Q[2]])]};
  for(let i=0;i<=R;i++){const u=i/R,[p,r]=at(u),d=nrm(sub(at(Math.min(1,u+.02))[0],at(Math.max(0,u-.02))[0])),sd=nrm(cross(r,d)),up=cross(d,sd),k=Math.pow(1-u,.7)*(.55+1.05*u)*(H.root?sst(-.02,.2,u):1)+.002;
   for(let j=0;j<K;j++){const q=j/K*2*Math.PI,cq=Math.cos(q),sq=Math.sin(q),v=add(p,add(mul(sd,cq*w*.5*k),mul(up,sq*h*.5*k))),n=nrm(add(mul(sd,cq/w),mul(up,sq/h)));
    P.push(...v);N.push(...n);S.push(...nrm(add(mul(nrm(sub(v,O)),1.3),n)));T.push(u,sq>=-.01?cq:9,(p0*7.3+p1*3.1+90)%1)}}
  for(let i=0;i<R;i++)for(let j=0;j<K;j++){const x=b0+i*K+j,y=b0+i*K+(j+1)%K;I.push(x,y+K,x+K,x,y,y+K)}}
 return {P:new Float32Array(P),N:new Float32Array(N),C:S,T,K:new Float32Array(P.length/3),I}}

/* ---------- Visage : dessiné à plat autour de la tête, puis enroulé ---------- */
const FX=2,FW=3072,FU=9,FY0=126,FY1=156,FS_=FW/(2*Math.PI*FU);
function faceTex(S,ferme){const c=document.createElement('canvas');c.width=FW;c.height=Math.round((FY1-FY0)*FS_);const x=c.getContext('2d'),X=s=>FW/2+s*FS_,Y=y=>(FY1-y)*FS_;
 const T={x,ferme,line(p,w,col,k){const q=spline(p,Math.max(14,p.length*9)),a=[],b=[];q.forEach((o,i)=>{const e=q[Math.max(0,i-1)],f=q[Math.min(q.length-1,i+1)],d=Math.hypot(f[0]-e[0],f[1]-e[1])||1,nx=-(f[1]-e[1])/d,ny=(f[0]-e[0])/d,t=i/(q.length-1),h=(Array.isArray(w)?spline(w.map(v=>[v]),q.length-1)[i][0]:w*taper(t,k))*.5;a.push([o[0]+nx*h,o[1]+ny*h]);b.push([o[0]-nx*h,o[1]-ny*h])});T.fill(a.concat(b.reverse()),col||S.ink,1)},
  fill(p,col,raw){const q=raw?p:spline(p.concat([p[0]]),p.length*10);x.fillStyle=col;x.beginPath();q.forEach((o,i)=>i?x.lineTo(X(o[0]),Y(o[1])):x.moveTo(X(o[0]),Y(o[1])));x.closePath();x.fill()},
  clip(p,f){const q=spline(p.concat([p[0]]),p.length*10);x.save();x.beginPath();q.forEach((o,i)=>i?x.lineTo(X(o[0]),Y(o[1])):x.moveTo(X(o[0]),Y(o[1])));x.closePath();x.clip();f();x.restore()},
  oval(cx,cy,rx,ry,col){x.fillStyle=col;x.beginPath();x.ellipse(X(cx),Y(cy),rx*FS_,ry*FS_,0,0,7);x.fill()}};
 S.face(T);return c}

const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aB;layout(location=3)in vec4 aW;layout(location=4)in vec4 aM;layout(location=5)in vec3 aC;layout(location=6)in float aK;layout(location=7)in vec3 aS;
uniform vec4 uB[${NB*3}];uniform mat4 uVP,uLP;uniform float uH[20],uW,uZ;uniform int uD,uK;uniform vec3 uE,uL,uLh,uLc;
out vec3 vP,vN,vQ,vC,vM,vT;out float vH,vK;out vec4 vL;
void main(){vec4 p=vec4(aP,1.);vec3 q=vec3(0),n=vec3(0),h=vec3(0);vec3 m=uK==7?aC:aN;
 for(int k=0;k<4;k++){float w=aW[k];if(w<=0.)continue;int i=int(aB[k]+.5)*3;vec4 a=uB[i],b=uB[i+1],c=uB[i+2];
  q+=w*vec3(dot(a,p),dot(b,p),dot(c,p));n+=w*vec3(dot(a.xyz,aN),dot(b.xyz,aN),dot(c.xyz,aN));h+=w*vec3(dot(a.xyz,m),dot(b.xyz,m),dot(c.xyz,m));}
 if(uD==2&&uK==5)n=vec3(dot(uB[0].xyz,aS),dot(uB[1].xyz,aS),dot(uB[2].xyz,aS));
 if(uK==7)q+=uLh*pow(aS.x,1.6);if(uK==2)q+=uLc*smoothstep(99.,83.,aP.y);if(uK==3)q+=uLc*.7*smoothstep(76.,60.,aP.y);
 n=normalize(n);vec3 V=normalize(uE-q);
 if(uD==2){float f=mix(.50,1.30,smoothstep(.55,-.75,dot(n,uL)));if(uK<2)f*=mix(1.,.25,smoothstep(.05,.30,aK));if(uK==7)f*=.62;if(uK==0&&aP.y>130.&&aP.x>4.)f*=mix(mix(.7,.38,smoothstep(6.,9.,aP.x)),.3,smoothstep(9.,11.5,aP.x)*smoothstep(135.,136.5,aP.y));if(uK==0&&aP.y>137.&&aP.y<142.4&&abs(aP.z)>5.2&&aP.x<3.4)f*=.5;if(uK==1)f*=.70;if(uK==5)f*=.8;q+=n*uW*f;q-=V*uW*(uK==7?.2:.55);}
 if(uK==8)q+=V*.16;
 vP=q;vN=n;vM=h;vQ=aP;vC=aC;vK=aK;vT=aS;vH=0.;for(int i=0;i<4;i++){float a=aM[i];vH=max(vH,fract(a)/.95*uH[int(a)]);};vL=uLP*vec4(uD==1?q:q+n*(uK==9?0.:.7),1.);gl_Position=uD==1?vL:uVP*vec4(q,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 vP,vN,vQ,vC,vM,vT;in float vH,vK;in vec4 vL;out vec4 o;
uniform int uD,uK;uniform vec3 uE,uL,uInk,uSkin,uSh,uTank,uShort,uShoe,uSole,uHair,uHairS,uHairL,uHot,uTrim,uClS,uS;uniform sampler2DShadow uT;uniform sampler2D uX;uniform vec4 uF[4],uG;uniform float uO,uHat,uPx,uCr,uHw,uHl;
float shad(float b){vec3 s=vL.xyz*.5+.5;s.z-=b;if(any(greaterThan(abs(s-.5),vec3(.495))))return 1.;float a=0.;for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.),t=float(i)*2.4;a+=texture(uT,vec3(s.xy+vec2(cos(t),sin(t))*r*.0011,s.z));}return a/8.;}
float aa(float d){float w=fwidth(d)*.7+1e-5;return smoothstep(-w,w,d);}
/* débardeur : > 0 = tissu */
float tank(vec3 q){float az=abs(q.z);float nk=length(vec2(q.z/uG.x,(q.y-129.5)/(q.x>0.?uG.y:uG.z)))-1.,ar=length(vec2((az-25.5+3.6*smoothstep(110.,130.,q.y))/uG.w,(q.y-117.)/24.))-1.;return min(min(nk*8.,ar*8.),131.8-q.y);}
float leg(vec3 q){return (q.y-80.)*-.99255+(abs(q.z)-8.4)*.12187;}
void main(){vec3 q=vQ;float az=abs(q.z),cut=1e3;
 if(uK==0){if(az<22.&&q.y>84.&&tank(q)>(uD==2?-.35:.3))discard;if(az<22.&&q.y<=92.&&leg(q)<19.5)discard;if(q.y<8.2)discard;}
 if(uK==2){cut=min(tank(q),(q.y-82.6)*1.);if(cut<0.||q.y<82.6)discard;}
 if(uK==3){cut=min(21.5-leg(q)+.12*sin(q.x*.5+q.z),87.8-q.y);if(cut<0.)discard;}
 if(uD==1){o=vec4(1);return;}
 if(uD==2){o=vec4(uInk,1);return;}
 if(uK==8){o=vec4(uInk,1);return;}
 vec3 N=normalize(vM);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uE-vP);
 if(uK==9){float s=1.-shad(.002);o=vec4(uS,1.)*s;float r=0.;for(int i=0;i<4;i++){vec2 d=vP.xz-uF[i].xy;r=max(r,uF[i].w*step(length(d),uF[i].z));}o=vec4(uS*.0+uS,1.)*max(s,0.);return;}
 float nl=dot(N,uL),lit=aa(nl-.12);float s=aa(shad(.0022+.003*(1.-max(nl,0.)))-.5);
 if(uK==0&&q.y>136.5&&q.y<142.4&&az>5.5&&q.x<3.4){nl=dot(normalize(vM+mix(vec3(0),vec3(0,.2,sign(q.z)),1.)*1.6),uL);lit=aa(nl-.12);}
 bool face=uK==0&&q.y>129.;float fw=smoothstep(1.,4.5,q.x)*smoothstep(129.5,132.5,q.y);if(q.y<142.4&&q.x>7.5&&az<4.6)s=1.;
 if(face){vec3 fn=normalize(vec3(vN.x,vN.y*.55,vN.z));vec3 fc=normalize(vec3(.75*(q.x-1.),.25*(q.y-139.),q.z)),fb=vN;float t0=dot(normalize(vN),uL)-.12;lit=aa(mix(t0,dot(normalize(fc),uL)+.10,fw*.97));}
 if(uK==5)s=mix(1.,s,step(.6,nl));
 lit*=s;
 if(!(lit>=0.&&lit<=1.))lit=0.;
 vec3 c=uSkin,sh=uSh;float hot=0.;
 if(uK==0&&!gl_FrontFacing)lit=0.;
 if(uK==0){c=q.y<17.?uSole:uSkin;if(q.y<17.&&q.y>16.4)c=uInk;}
 if(uK==2){c=gl_FrontFacing?mix(uTrim,uTank,aa(cut-1.0)):uTrim;sh=uClS;}
 if(uK==3){c=mix(uTrim,uShort,aa(cut-1.1));sh=uClS;}
 if(uK==4){float up=q.y-smoothstep(11.,18.,q.x)*1.5,top=mix(-2.9,-3.9,smoothstep(-2.,9.,q.x));c=mix(uSole,uShoe,aa(up-top));sh=uClS;}
 if(uK==5){c=vC;sh=uClS;}if(uK==6){c=mix(uS,vec3(1),.35);sh=uClS;}
 if(uK==7){c=mix(uHairS,uHair,lit*aa(nl-.3));sh=vec3(1.);float k=vT.y,u=vT.x,z=vT.z,wl=.13*uHw*smoothstep(.12,.4,u)*(1.-smoothstep(.75,.97,u));if(k<2.){float a=abs(k-mix(-.35,.35,z)),b=abs(k-mix(.55,-.6,fract(z*3.7)));float g=.42+.12*z,kk=k*1.25-.1,hs=1.-abs(u-g-.05*k)/max((.10+.07*fract(z*5.))*(1.-kk*kk),.001);c=mix(c,uHairL,aa(hs-.3)*lit*aa(nl-.2)*step(1.-uHl,fract(z*9.1)));c=mix(c,uInk,max(1.-aa(a-wl),1.-aa(b-wl*.7*step(.4,fract(z*5.3))))*step(.001,wl));}}
 float h=vH;if(uO!=0.)h*=uK==0||uK==2?smoothstep(-2.,2.,q.z*uO):uO*q.z>0.?1.:0.;
 if(uK<4)c=mix(c,uHot,aa(h-.34));
 vec3 r=mix(c*sh,c,lit);
 if(uHat>0.&&uK<4&&nl==nl){float d=dot(gl_FragCoord.xy,vec2(.7071,.7071))/uPx;float w=(.12-nl)*1.1;w=s<.5?max(w,.42):w;w=clamp(w,0.,.5)*step(nl*s,.12);float t=abs(fract(d)-.5);r=mix(r,uInk,(1.-smoothstep(w-.08,w+.08,t))*step(.02,w)*uHat);}
 if(uK==0&&q.y>127.){float a=atan(q.z,q.x-${FX.toFixed(1)});vec2 tu=vec2(a/6.2831853+.5,(q.y-${FY0}.)/${FY1-FY0}.),tv=vec2(fract(tu.x+.5),tu.y),gx=dFdx(tu),gy=dFdy(tu);if(abs(tu.x-.5)>.25){gx=dFdx(tv);gy=dFdy(tv);}vec4 t=textureGrad(uX,tu,gx,gy);vec3 tc=t.a>0.?t.rgb/t.a:vec3(0);tc=pow(tc,vec3(2.2));r=mix(r,tc*mix(vec3(1),mix(vec3(1),sh,.5),1.-lit),t.a);}
 float ck=vK;if(uK==0)ck=0.;
 if(uK==1)r=mix(r,uInk,aa(ck-uCr*.7));
 if(uK==4){float up=q.y-smoothstep(11.,18.,q.x)*1.5,top=mix(-2.9,-3.9,smoothstep(-2.,9.,q.x)),zz=abs(q.z-.3);r=mix(r,uInk,1.-aa(abs(up-top)-.10));
  float tg=(1.-aa(zz-1.5))*aa(q.x-1.8)*(1.-aa(q.x-9.));float la=abs(fract((q.x-1.6)/1.45)-.5)*1.45;r=mix(r,uInk,tg*(1.-aa(la-.10))*aa(up-top));r=mix(r,uInk,(1.-aa(abs(zz-1.55)-.09))*aa(q.x-1.6)*(1.-aa(q.x-9.2))*aa(up-top));
  r=mix(r,uInk,(1.-aa(abs(q.x-11.-(up+3.)*.6)-.09))*aa(up-top)*aa(zz-1.9));}
 if(uK==2||uK==3)r=mix(r,uInk,1.-aa(cut-.22));
 o=vec4(pow(r,vec3(1./2.2)),1.);}`;

let gl=null,cv,pg,U={},G={},shF,shT,boxes={},ready=false,dead=false,models={},cur=null;
const SHR=2048;
function vao(m,kind){const n=m.P.length/3,a=gl.createVertexArray();gl.bindVertexArray(a);
 const buf=(l,d,s)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)};
 buf(0,new Float32Array(m.P),3);buf(1,new Float32Array(m.N),3);if(m.W){buf(2,m.J,4);buf(3,m.W,4);buf(4,m.H,4)}if(m.C)buf(5,new Float32Array(m.C),3);if(m.K)buf(6,m.K,1);if(kind===5)buf(7,weld(m),3);if(m.T)buf(7,new Float32Array(m.T),3);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(m.I),gl.STATIC_DRAW);gl.bindVertexArray(null);return {a,n:m.I.length,t:gl.UNSIGNED_INT,k:kind,skin:!!m.W}}
function skin(m,wf,hf){const hs=[];const n=m.P.length/3;m.J=new Float32Array(n*4);m.W=new Float32Array(n*4);m.H=new Float32Array(n*4);
 for(let i=0;i<n;i++){const x=m.P[i*3],y=m.P[i*3+1],z=m.P[i*3+2],w=Object.entries(wf(x,y,z)).sort((a,b)=>b[1]-a[1]).slice(0,4),s=w.reduce((a,b)=>a+b[1],0);
  w.forEach(([b,v],k)=>{m.J[i*4+k]=+b;m.W[i*4+k]=v/s});if(hf)hs.push(hf(x,y,z))}
 if(hf)lisse(m,hs);return m}
/* Zones musculaires : bords arrondis, moyenne de chaque muscle dans un petit rayon sur le corps au repos */
function lisse(m,hs){const n=hs.length,R=5,P=m.P,R2=R*R,NX=64,seen=new Set(),src=[],c=new Int32Array(n);
 const cl=v=>Math.floor(v/R)+32;for(let i=0;i<n;i++)c[i]=(cl(P[i*3])*NX+cl(P[i*3+1]))*NX+cl(P[i*3+2]);
 for(let i=0;i<n;i++){const s=(Math.round(P[i*3]*50)+8192)*268435456+(Math.round(P[i*3+1]*50)+8192)*16384+Math.round(P[i*3+2]*50)+8192;if(!seen.has(s)){seen.add(s);src.push(i)}}
 src.sort((a,b)=>c[a]-c[b]);const N=src.length,X=new Float32Array(N*3),hI=new Int8Array(N*5).fill(-1),hV=new Float32Array(N*5),st=new Map();
 src.forEach((v,k)=>{X.set([P[v*3],P[v*3+1],P[v*3+2]],k*3);hs[v].forEach(([t,h],r)=>{hI[k*5+r]=t;hV[k*5+r]=h*(MUS[t]==='fes'||MUS[t]==='mfe'?1.4:1)});if(!st.has(c[v]))st.set(c[v],[k,k]);st.get(c[v])[1]=k+1});
 const A=new Float64Array(MUS.length),ch=new Map(),chaud=q=>{let r=ch.get(q);if(r===undefined){r=[];let any=0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let w=-1;w<2;w++){const l=st.get(q+(u*NX+v)*NX+w);if(!l)continue;r.push(l);for(let k=l[0];k<l[1]&&!any;k++)any=hI[k*5]>=0}if(!any)r=null;ch.set(q,r)}return r};
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let sw=0;A.fill(0);
  const vo=chaud(c[i]);if(!vo)continue;for(const l of vo){
   for(let k=l[0];k<l[1];k++){const a=X[k*3]-x,b=X[k*3+1]-y,g=X[k*3+2]-z,e=1-(a*a+b*b+g*g)/R2;if(e<=0||X[k*3+2]*z<-1)continue;sw+=e;for(let r=k*5,q=r+5;r<q&&hI[r]>=0;r++)A[hI[r]]+=hV[r]*e}}
  for(let r=0;r<4;r++){let b=-1,bv=1e-6;for(let t=0;t<A.length;t++)if(A[t]>bv){bv=A[t];b=t}if(b<0)break;m.H[i*4+r]=b+.95*Math.min(1,bv/sw);A[b]=0}}}
function init(){if(ready||dead)return ready;
 try{cv=document.createElement('canvas');gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!gl)throw 0}catch(e){dead=true;return false}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;gl=null;models={};cur=null;boxes={};for(const k in G)delete G[k];lost&&lost()});
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 pg=gl.createProgram();gl.attachShader(pg,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pg));
 const k=gl.getProgramParameter(pg,gl.ACTIVE_UNIFORMS);for(let i=0;i<k;i++){const n=gl.getActiveUniform(pg,i).name.replace('[0]','');U[n]=gl.getUniformLocation(pg,n)}
 G.bell=vao(bell(),5);G.kb=vao(kettle(),5);G.rod=vao(lathe([[0,0,BND],[0,1,BND],[1,1,BND],[1,0,BND]],14),5);G.steel=vao(lathe([[0,0,FRM],[0,1,FRM],[1,1,FRM],[1,0,FRM]],16),5);
 G.watch=vao(lathe([[-1.5,2.5,IRON],[-1.5,3.05,IRON],[1.5,3.05,IRON],[1.5,2.5,IRON]],24),5);G.face=vao(rbox(4,1.2,4,.5,IRON2),5);
 G.floor=vao({P:[-400,0,-400,400,0,-400,400,0,400,-400,0,400],N:[0,1,0,0,1,0,0,1,0,0,1,0],C:new Array(12).fill(0),I:[0,2,1,0,3,2]},9);
 shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SHR,SHR);
 for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return ready=true}
/* Prépare un personnage : données + style */
function use(name){init();if(models[name]){cur=models[name];return}const D=MODELS[name],S=STYLES[name],m={S,parts:[],hand:{}},M={};for(const k in D)M[k]=subdiv(unpack(D[k]));
 const hw=()=>({}) ;
 const wH=(x,y,z)=>wBody(x,y,z);
 m.parts.push(vao(skin(M.body,wAll,hAll),0),vao(skin(M.tank,wAll,(x,y,z)=>hAll(x,y,z).filter(([k])=>!['fes','qua','isc','add'].includes(MUS[k]))),2),vao(skin(M.short,wAll,hAll),3));
 for(const g of ['grip','flat']){const r=M[g],l=mirror(r);m.hand[g]={R:vao(skin(r,wH),1),L:vao(skin(l,wH),1)}}
 const sm=mesh(shoeSdf,[-8,-8,-7],[20,8,7],.55),yaw=6*RAD;for(let i=0;i<sm.P.length;i+=3){sm.P[i]+=0}
 const shoe=s=>{const q=s>0?{P:sm.P.slice(),N:sm.N.slice(),I:sm.I,K:new Float32Array(sm.P.length/3)}:mirror({P:sm.P,N:sm.N,I:sm.I,K:new Float32Array(sm.P.length/3)});
  const loc=q.P.slice(),n=q.P.length/3;q.J=new Float32Array(n*4);q.W=new Float32Array(n*4);q.H=new Float32Array(n*4);q.C=Array.from(loc);
  for(let i=0;i<n;i++){const t=sst(8,13.5,loc[i*3]);q.J[i*4]=B[s>0?'fooR':'fooL'];q.W[i*4]=1-t;q.J[i*4+1]=B[s>0?'toeR':'toeL'];q.W[i*4+1]=t}q.off=s;return q};
 for(const s of [1,-1]){const v=vao(shoe(s),4);v.shoe=s;m.parts.push(v)}
 m.parts.push(vao(skin(locks(S.hair),()=>({[B.hea]:1})),7));
 const rb=ribbons(S.lines,M,S.lw||1);m.parts.push(vao(skin(rb,wAll),8));
 const face=f=>{const tx=gl.createTexture(),fc=faceTex(S,f);gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fc);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return [tx,fc]};{const [a,b]=face(0);m.tex=a;m.fc=b;m.clos=face(1)[0]}
 models[name]=cur=m}
let lost=null;
const boxOf=(w,h,d,r,c)=>{const k=[w,h,d,r,c].map(v=>Array.isArray(v)?v.map(x=>x.toFixed(2)).join():(+v).toFixed(1)).join('|');return boxes[k]||(boxes[k]=vao(rbox(w,h,d,r,c),5))};

/* Matrices 4×4 en colonnes */
function m4(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function look(e,c){const f=nrm(sub(c,e)),r=nrm(cross(f,[0,1,0])),u=cross(r,f);return new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e),-dot(u,e),dot(f,e),1])}
const persp=(fv,as,n,f)=>{const t=1/Math.tan(fv/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
const ortho=(s,n,f)=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
/* 3 lignes d'une transformation affine : base (X,Y,Z) + origine */
const rows=(X,Y,Z,o)=>[X[0],Y[0],Z[0],o[0],X[1],Y[1],Z[1],o[1],X[2],Y[2],Z[2],o[2]];
const mrows=(M)=>{if(!M.R)return qrows(M.q,M.o0,M.o);const [a,b]=M.R,c=[0,1,2].map(i=>add(add(mul(b[0],a[0][i]),mul(b[1],a[1][i])),mul(b[2],a[2][i])));return rows(c[0],c[1],c[2],sub(M.o,add(add(mul(c[0],M.o0[0]),mul(c[1],M.o0[1])),mul(c[2],M.o0[2]))))};
const qrows=(q,o0,o)=>{const X=qrot(q,[1,0,0]),Y=qrot(q,[0,1,0]),Z=qrot(q,[0,0,1]);return rows(X,Y,Z,o0?sub(o,qrot(q,o0)):o)};

const vaoMat=(w,d)=>{const m=boxOf(w,1.3,d,.6,MAT);m.k=6;return m};
function matSpan(A){if(A.ms)return A.ms;let a=1e9,b=-1e9,z=22;for(const u of [0,1]){const P=pose(A,u),j=solve(P).joints;for(const k in j){if(j[k][1]<34){a=Math.min(a,j[k][0]);b=Math.max(b,j[k][0]);z=Math.max(z,Math.abs(j[k][2])+9)}}}return A.ms=[a-4,b+8,2*z]}
/* Accessoires → liste d'objets rigides {mesh, lignes} */
function gear(A,P,sk){const o=[],box=(c,w,h,d,ang=0,r=1.4,col=PAD)=>{const a=ang*RAD,X=[Math.cos(a),Math.sin(a),0],Y=[-Math.sin(a),Math.cos(a),0];o.push([boxOf(w,h,d,r,col),rows(X,Y,[0,0,1],c)])};
 const rod=(a,b,r,m='rod')=>{const d=sub(b,a),l=len(d),X=nrm(d),Y=nrm(cross(X,Math.abs(X[1])>.9?[1,0,0]:[0,1,0])),Z=cross(X,Y);o.push([G[m],rows(mul(X,l),mul(Y,r),mul(Z,r),a)])};
 const legs=(x1,x2,y,z=0)=>{rod([x1,2,z],[x2,2,z],1.3,'steel');for(const x of [x1,x2]){rod([x,2,z],[x,y,z],1.5,'steel');rod([x,1.6,z-13],[x,1.6,z+13],1.6,'steel')}};
 for(const g of A.pr||[]){
  if(g.b==='bench'){const x1=g.x1-120,x2=g.x2-120,y=160-g.y;box([(x1+x2)/2,y-2.6,g.z||0],x2-x1,5.2,21,0,2.2);legs(x1+10,x2-10,y-5,g.z||0)}
  if(g.b==='inc'){/* dossier réglable : charnière h, angle a, longueur l ; assise s */
   const h=W3(g.h,0),a=g.a,u=[Math.cos(a*RAD),Math.sin(a*RAD),0],n=[Math.sin(a*RAD),-Math.cos(a*RAD),0],k=n[1]>0?-1:1,c=add(mad(h,u,g.l/2),mul(n,2.6*k));box(c,g.l,5.2,21,a,2.2);
   if(g.s)box([h[0]+g.s*.5+1.5*Math.sign(g.s),h[1]-2.6+(g.sy||0),0],Math.abs(g.s),5.2,21,g.sa||0,2.2);
   const fx=h[0]+(g.s||0)*.75,bx=h[0]+u[0]*g.l*.62;legs(Math.min(fx,bx),Math.max(fx,bx),8);rod([fx,2,0],[h[0]+(g.s||0)*.4,h[1]-5,0],1.5,'steel');rod([bx,2,0],add(mad(h,u,g.l*.62),mul(n,5*k)),1.5,'steel')}
  if(g.b==='box'){const x1=g.x1-120,x2=g.x2-120,y=160-g.y;box([(x1+x2)/2,y/2,g.z||0],x2-x1,y,g.d||34,0,1.6,WOOD);box([(x1+x2)/2,y-.6,g.z||0],x2-x1+.4,1.6,(g.d||34)+.4,0,.7,PAD)}
  if(g.b==='mat'){const [a,b,c]=matSpan(A);o.push([vaoMat(b-a+16,g.d||c),rows([1,0,0],[0,1,0],[0,0,1],[(a+b)/2,-.35,0])])}
  if(g.b==='bar'){const a=W3([g.x,g.y],0);rod([a[0],a[1],-46],[a[0],a[1],46],1.5,'steel');/* poignées parallèles */if(g.hz)for(const z of [-g.hz,g.hz])rod([a[0]-9,a[1],z],[a[0]+9,a[1],z],1.5,'steel')}
  if(g.b==='pad')box([g.x-120,(160-g.y)/2,0],30,160-g.y,30,0,2,hex('#7fb8ff'));
  if(g.b==='wall')box([g.x-120+3,70,g.z||0],6,140,g.d||70,0,1.2,WOOD);
  if(g.b==='door'||g.b==='post'){const a=W3([g.x,g.y],g.z||0);if(g.b==='post')rod([a[0],0,a[2]],[a[0],a[1]+14,a[2]],2,'steel');box(a,5,5,5,0,1.4,PAD)}}
 const H=sk.hand,w=A.w;
 const hold=(s,m='bell')=>{const h=H[s],c=add(h.grip,mul(h.Z,0));o.push([G[m],rows(h.Y,mul(h.X,-1),nrm(cross(h.Y,mul(h.X,-1))),c)])};
 if(w==='n'||w==='nf')hold('R');if(w==='nf'||w==='f')hold('L');
 if(w==='cup'||w==='two'){/* une haltère tenue à deux mains, verticale */const c=mul(add(H.R.grip,H.L.grip),.5),d=P.wd?nrm(P.wd):nrm(add(H.R.X,H.L.X)),Y=nrm(cross(d,[0,0,1])),k=w==='two'?9.5:4;o.push([G.bell,rows(d,Y,cross(d,Y),mad(c,d,k))])}
 if(w==='kb'){const c=mul(add(H.R.grip,H.L.grip),.5),d=[0,1,0];o.push([G.kb,rows(d,[0,0,1],cross(d,[0,0,1]),[c[0]+.5,c[1]-12.5,0])])}
 if(w==='lap'){o.push([G.bell,rows([0,0,1],[1,0,0],[0,1,0],add(P.lap?W3(P.lap,0):mul(add(H.R.grip,H.L.grip),.5),[0,0,0]))])}
 const bn=A.band;if(bn){const an=bn.at?W3(bn.at,bn.z||0):null;
  if(bn.to==='hands'){for(const s of ['R','L'])rod(an,H[s].grip,.85)}
  if(bn.to==='feet')for(const s of ['R','L']){const f=add(sk.foot[s],[4,0,0]);rod(f,H[s].grip,.85)}
  if(bn.to==='both')for(const s of ['R','L'])rod(an,H[s].grip,.8);
  if(bn.to==='knees'){const a=sk.joints.kR,b=sk.joints.kL,u=[0,7,0];for(const x of [-6,6]){rod(add(a,[x,7,x?1:0]),add(b,[x,7,0]),.8)}rod(add(a,[-6,7,0]),add(a,[0,7,6.4]),.8);rod(add(a,[6,7,0]),add(a,[0,7,6.4]),.8);rod(add(b,[-6,7,0]),add(b,[0,7,-6.4]),.8);rod(add(b,[6,7,0]),add(b,[0,7,-6.4]),.8)}
  if(bn.to==='footR'){rod(an,add(sk.foot.R,qrot(sk.M[B.fooR].q,[11,-3,3])),.85)}
  if(bn.to==='back'){const c=sk.joints.c,q=sk.M[B.che].q;const b1=add(c,qrot(q,[-11,-6,11])),b2=add(c,qrot(q,[-11,-6,-11]));rod(b1,b2,.85);rod(b1,H.R.grip,.85);rod(b2,H.L.grip,.85)}}
 /* Montre au poignet gauche */
 const f=H.L.fa,X=f.dF,qv=qrot(f.q,[1,0,0]),wc=mad(f.E,X,19.8);const Y0=nrm(mad(mul(H.L.Z,-1),X,-dot(mul(H.L.Z,-1),X))),Z0=cross(X,Y0);o.push([G.watch,rows(X,Y0,Z0,wc)],[G.face,rows(X,Y0,Z0,mad(wc,Y0,2.9))]);
 return o}

/* ---------- Animation ---------- */
/* Passage d'une étape à l'autre : cubique monotone, sans à-coup au milieu du geste ni dépassement aux extrémités */
const cub=(p,a,b,n,u)=>{const d=b-a,l=p==null?d:a-p,r=n==null?d:n-b,t=(x,y)=>x*y<=0?0:2*x*y/(x+y),m0=p==null?d:t(l,d),m1=n==null?d:t(d,r),u2=u*u,u3=u2*u;return a+(3*u2-2*u3)*d+(u3-2*u2+u)*m0+(u3-u2)*m1};
const val=(p,a,b,n,u)=>Array.isArray(a)&&Array.isArray(b)?a.map((v,i)=>cub(Array.isArray(p)?p[i]:null,v,b[i]??v,Array.isArray(n)?n[i]:null,u)):typeof a==='number'&&typeof b==='number'?cub(typeof p==='number'?p:null,a,b,typeof n==='number'?n:null,u):a;
const REST={p:[120,80],t:-90,f:[120,154],fa:0,ffa:0};
function keys(A){if(A.K)return A.K;let prev=Object.assign({},REST,A.b||{});return A.K=A.k.map(k=>prev=Object.assign({},prev,k))}
function pose(id,u){const A=typeof id==='string'?POSES[id]:id,K=keys(A),n=K.length-1,x=clamp(u,0,1)*n,i=Math.min(Math.floor(x),n-1),f=x-i,o={};
 for(const k in K[i])o[k]=val(i?K[i-1][k]:null,K[i][k],K[i+1][k]??K[i][k],i+2<=n?K[i+2][k]:null,f);return o}
/* Cadrage : on projette les articulations de toutes les étapes et on recule jusqu'à tout voir */
const FOV=22*RAD;
function bounds(id){const A=POSES[id];if(A.bb)return A.bb;const pts=[];for(const u of [0,.5,1]){const P=pose(id,u),s=solve(P);for(const k in s.joints){const j=s.joints[k],r=k==='head'?15:k[0]==='h'&&A.w?12:k[0]==='a'?13:7;for(const d of [[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r],[0,0,-r]])pts.push(add(j,d));if(k==='head')pts.push(add(j,qrot(s.M[B.hea].q,[-1,23,0])))}}
 for(const g of A.pr||[]){if(g.b==='bench'||g.b==='box')for(const x of [g.x1,g.x2])for(const z of [-12,12])pts.push([x-120,160-g.y,z],[x-120,0,z]);if(g.b==='inc'){const h=W3(g.h,0);for(const z of [-10,10])pts.push([h[0]+Math.cos(g.a*RAD)*g.l,h[1]+Math.sin(g.a*RAD)*g.l,z])}if(g.b==='door')pts.push(W3([g.x,g.y],g.z||0))}
 return A.bb=pts}
function camera(id,yaw,pitch,as,pad){const pts=bounds(id),cy=Math.cos(yaw*RAD),sy=Math.sin(yaw*RAD),cp=Math.cos(pitch*RAD),sp=Math.sin(pitch*RAD),back=[sy*cp,sp,cy*cp],r=[cy,0,-sy],u=cross(back,r);
 let c=[0,0,0];const ty=Math.tan(FOV/2)*(1-pad.b-pad.t),tx=Math.tan(FOV/2)*as*(1-pad.x*2);let dist=200;
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){const a=dot(p,r),b=dot(p,u);x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
 c=add(mul(r,(x0+x1)/2),mul(u,(y0+y1)/2));
 for(let i=0;i<5;i++){let d=0;for(const p of pts){const q=sub(p,c),k=dot(q,back);d=Math.max(d,Math.abs(dot(q,r))/tx+k,Math.abs(dot(q,u))/ty+k)}dist=d}
 dist=Math.max(dist,(pad.min??300)*Math.max(1,.95/as));
 const eye=mad(c,back,dist),off=(pad.b-pad.t);return {eye,dist,vp:m4(persp(FOV,as,20,1600),look(eye,c)),off}}


/* Retard des cheveux et du tissu : un petit ressort amorti suit la tête et le bassin.
   On le calcule une fois sur plusieurs cycles, puis on garde le dernier : la boucle reste invisible. */
const lagT={};
function lag(id,tp,ms){const k=id+tp,tot=tp.reduce((a,b)=>a+b,0),n=Math.round(tot*60);let T=lagT[k];
 if(!T){const pos=[];for(let i=0;i<n;i++){const s=solve(pose(id,phase(tp,i/n*tot*1000).u));pos.push([s.joints.head,s.joints.p])}
  T=[];const st=[[2*Math.PI*1.9,.38,1.7],[2*Math.PI*2.4,.45,.9]].map(([w,z,lim])=>({w,z,lim,x:[0,0,0],v:[0,0,0]})),h=tot/n;
  for(let c=0;c<5;c++)for(let i=0;i<n;i++){const r=[];st.forEach((s,b)=>{const p=j=>pos[(j+n)%n][b],a=mul(add(sub(p(i+1),mul(p(i),2)),p(i-1)),1/h/h);for(let q=0;q<4;q++){const f=sub(sub(mul(s.x,-s.w*s.w),mul(s.v,2*s.z*s.w)),a);s.v=mad(s.v,f,h/4);s.x=mad(s.x,s.v,h/4)}const l=len(s.x);r.push(l>1e-6?mul(s.x,s.lim*Math.tanh(l/s.lim)/l):[0,0,0])});if(c===4)T.push(r)}lagT[k]=T}
 const f=(ms/1000%tot)/tot*n,i=Math.floor(f)%n,j=(i+1)%n,e=f-Math.floor(f);return [0,1].map(b=>add(mul(T[i][b],1-e),mul(T[j][b],e)))}
/* Respiration liée au geste : on inspire en descendant, on souffle en remontant */
const souffle=(tp,ms,effort)=>{if(effort)return -souffle(tp,ms);const p=phase(tp,ms),c=x=>.5-.5*Math.cos(Math.PI*x);return p.i===0?-.6+1.6*c(p.k):p.i===1?1:p.i===2?1-1.6*c(p.k):-.6};

/* o = {cam:{c:[x,y,z]|articulation,h:hauteur visible,yaw,pitch}, ink, sil} */
function draw(ctx,id,u,o={}){if(!init())return false;if(!cur)use('mix');ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);const A=typeof id==='string'?POSES[id]:id,S=cur.S,w=ctx.canvas.width,h=ctx.canvas.height;if(cv.width<w||cv.height<h){cv.width=Math.max(cv.width,w);cv.height=Math.max(cv.height,h)}
 const P=pose(id,u);P.floors=A.floors;P.br=o.br||0;const sk=solve(P),GR=gear(A,P,sk);let cam;
 if(o.cam){const k=o.cam,c=add(typeof k.c==='string'?sk.joints[k.c]:k.c,k.d||[0,0,0]),y=k.yaw*RAD,p=k.pitch*RAD,back=[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)],dist=k.h/2/Math.tan(FOV/2),eye=mad(c,back,dist);cam={eye,dist,vp:m4(persp(FOV,w/h,Math.max(8,dist-200),dist+400),look(eye,c)),off:0}}
 else cam=camera(id,o.yaw??A.yaw??35,o.pitch??A.pitch??10,w/h,Object.assign({x:.06,t:.07,b:.08},o.pad));
 const vp=cam.vp;if(cam.off)for(let i=0;i<4;i++)vp[i*4+1]+=cam.off*vp[i*4+3];
 const by=(o.cam?o.cam.yaw:o.yaw??A.yaw??35)*RAD,ld=S.light||[-.62,.66,.52],Lw=nrm([Math.cos(by)*ld[0]+Math.sin(by)*ld[2],ld[1],-Math.sin(by)*ld[0]+Math.cos(by)*ld[2]]);
 const mid=[sk.joints.p[0]*.5+sk.joints.c[0]*.5,60,0],lp=m4(ortho(112,10,460),look(mad(mid,Lw,230),mid));
 const fl=new Float32Array(NB*12);for(let i=0;i<NB;i++)fl.set(mrows(sk.M[i]),i*12);
 const shM=s=>{const f=fl.slice(),K=s>0?'R':'L';for(const n of ['foo','toe']){const M=sk.M[B[n+K]],o1=add(M.o,qrot(M.q,sub([ANK[0],ANK[1],ANK[2]*s],M.o0)));f.set(rows(qrot(M.q,[1,0,0]),qrot(M.q,[0,1,0]),qrot(M.q,[0,0,1]),o1),B[n+K]*12)}return f};
 const list=[];for(const m of cur.parts)list.push([m,m.shoe?shM(m.shoe):fl,0]);
 for(const s of ['R','L'])list.push([cur.hand[sk.hand[s].flat?'flat':'grip'][s],fl,0]);
 for(const [m,r] of GR){const X=[r[0],r[4],r[8]],Y=[r[1],r[5],r[9]],Z=[r[2],r[6],r[10]];list.push([m,new Float32Array(r),dot(cross(X,Y),Z)<0?1:0])}
 const go=dp=>{for(const [m,b,neg] of list){if(dp===2&&(m.k===6||m.k===8))continue;if(dp===1&&(m.k===8||m.k===7&&S.noCast))continue;gl.uniform4fv(U.uB,b);gl.uniform1i(U.uK,m.k);gl.frontFace(neg?gl.CW:gl.CCW);if(dp===0&&(m.k===0||m.k===2||m.k===3||m.k===8))gl.disable(gl.CULL_FACE);else gl.enable(gl.CULL_FACE);gl.bindVertexArray(m.a);if(!m.skin){gl.vertexAttrib4f(2,0,0,0,0);gl.vertexAttrib4f(3,1,0,0,0);gl.vertexAttrib4f(4,19,0,19,0)}gl.drawElements(gl.TRIANGLES,m.n,m.t,0)}gl.enable(gl.CULL_FACE)};
 gl.useProgram(pg);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);
 gl.uniformMatrix4fv(U.uLP,false,lp);gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uL,Lw);gl.uniform3fv(U.uE,cam.eye);
 gl.uniform3fv(U.uLh,(o.lag||[])[0]||[0,0,0]);gl.uniform3fv(U.uLc,(o.lag||[])[1]||[0,0,0]);
 const C=(n,v)=>U[n]&&gl.uniform3fv(U[n],hex(v));C('uInk',S.ink);C('uSkin',S.skin);C('uSh',S.shade);C('uClS',S.clShade||S.shade);C('uTank',S.tank);C('uShort',S.short);C('uTrim',S.trim);C('uShoe',S.shoe);C('uSole',S.sole);C('uHair',S.hairC);C('uHairS',S.hairS);C('uHairL',S.hairL||S.hairC);C('uHot',S.hot||'#ff5a1f');C('uS',o.floor||'#c9d6e6');
 gl.uniform4fv(U.uG,S.cut||[7.2,14,9,9.4]);gl.uniform1f(U.uO,A.one?1:0);gl.uniform1f(U.uHat,S.hatch||0);gl.uniform1f(U.uPx,(S.hatchPx||9)*h/1200);gl.uniform1f(U.uCr,S.crease||.2);gl.uniform1f(U.uHw,S.hw||1);gl.uniform1f(U.uHl,S.hl??.75);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,(o.lid>.4||A.eyes)?cur.clos:cur.tex);gl.uniform1i(U.uX,1);gl.uniform1i(U.uT,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SHR,SHR);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1i(U.uD,1);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);go(1);gl.disable(gl.POLYGON_OFFSET_FILL);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,shT);gl.viewport(0,cv.height-h,w,h);gl.scissor(0,cv.height-h,w,h);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.SCISSOR_TEST);
 const H=new Float32Array(20),mu=o.mus===false?[[],[]]:A.m||[[],[]];mu[0].forEach(m=>H[MUS.indexOf(m)]=1);gl.uniform1fv(U.uH,H);
 gl.uniform1i(U.uD,0);go(0);
 gl.uniform1i(U.uD,2);gl.uniform1f(U.uW,(o.ink||1)*(S.out||.5));gl.cullFace(gl.FRONT);go(2);gl.cullFace(gl.BACK);gl.uniform1i(U.uD,0);
 if(o.ground!==false){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.frontFace(gl.CCW);gl.disable(gl.CULL_FACE);gl.uniform4fv(U.uB,new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0]));gl.uniform1i(U.uK,9);gl.bindVertexArray(G.floor.a);gl.vertexAttrib4f(2,0,0,0,0);gl.vertexAttrib4f(3,1,0,0,0);gl.vertexAttrib4f(4,19,0,19,0);gl.drawElements(gl.TRIANGLES,6,G.floor.t,0);gl.depthMask(true)}
 gl.bindVertexArray(null);if(o.halo){const t=draw.t=draw.t||document.createElement('canvas'),x=t.getContext('2d');t.width=w;t.height=h;x.drawImage(cv,0,0,w,h,0,0,w,h);x.globalCompositeOperation='source-in';x.fillStyle=o.halo;x.fillRect(0,0,w,h);const r=o.haloW||h/420;for(let i=0;i<16;i++){const a=i/8*Math.PI;ctx.drawImage(t,Math.cos(a)*r,Math.sin(a)*r)}}
 ctx.drawImage(cv,0,0,w,h,0,0,w,h);return true}
/* Position dans la répétition : tp = [phase 1, tenue, phase 2, tenue] en secondes */
/* Vitesse d'une vraie répétition : départ et arrivée amortis sur une demi-seconde, régulière entre les deux ;
   la montée part plus franchement qu'elle ne finit. */
const ease=(k,T,a=.45,b=.45)=>{let p=Math.min(.6,a*1000/T),q=Math.min(.6,b*1000/T);if(p+q>1){const s=p+q;p/=s;q/=s}
 const A=1-(p+q)/2,R=(x,r)=>{x/=r;return r*(x*x*x-x*x*x*x/2)};return (k<p?R(k,p):k>1-q?A-R(1-k,q):p/2+k-p)/A};
function phase(tp,ms){const T=(tp||[1.2,.3,1.2,.4]).map(x=>Math.max(x,0)*1000),tot=T.reduce((a,b)=>a+b,0)||1;let t=ms%tot;
 for(let i=0;i<4;i++){if(t<T[i]||i===3){const k=T[i]?clamp(t/T[i],0,1):1;return {i,k,u:i===0?ease(k,T[0]):i===1?1:i===2?1-ease(k,T[2],.3,.6):0}}t-=T[i]}}
return {draw,phase,lag,souffle,solve,pose,has:id=>!!POSES[id],get ok(){return !dead},init,onLost:f=>lost=f,hex}
})();
