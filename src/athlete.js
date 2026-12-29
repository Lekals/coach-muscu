/* ============================================================
   Athlète 3D de Vision Coach
   - Le corps est sculpté par le code (champ de distance), maillé une fois au
     premier affichage, puis animé par un squelette de 33 os.
   - Proportions Drillis et Contini (H = 150 unités) : cuisse 37, jambe 37,
     tronc 43, bras 28, avant-bras jusqu'à la prise 28.
   - Repère : X vers l'avant, Y vers le haut, Z vers la droite de l'athlète.
   Les mouvements sont dans poses.js.
   ============================================================ */
const ATH=(()=>{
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
const HIP=[0,80,7.4],SHO=[-.8,121,17];
const AD=[0,-Math.cos(58*RAD),Math.sin(58*RAD)],LD=[0,-Math.cos(7*RAD),Math.sin(7*RAD)];
const UA=28,FA=28,WR=22.5,TH=37,SH=37;
const ELB=mad(SHO,AD,UA),WRI=mad(ELB,AD,WR),KNE=mad(HIP,LD,TH),ANK=mad(KNE,LD,SH);
const B={pel:0,spi:1,che:2,nec:3,hea:4};
['cla','shH','uaP','ua','elH','fa','faT','han','hiH','th','knH','sh','foo','toe'].forEach((n,i)=>{B[n+'R']=5+i;B[n+'L']=19+i});
const NB=33;

/* ---------- Sculpture : champs de distance ---------- */
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz,k0=Math.sqrt(a*a+b*b+c*c);if(k0<1e-4)return -Math.min(rx,ry,rz);const a2=a/rx,b2=b/ry,c2=c/rz;return k0*(k0-1)/Math.sqrt(a2*a2+b2*b2+c2*c2)};
const cone=(x,y,z,A,Bb,ra,rb)=>{const bx=Bb[0]-A[0],by=Bb[1]-A[1],bz=Bb[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2],h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-mix(ra,rb,h)};
/* Ellipsoïde allongé le long d'un membre : s = abscisse, o = décalage avant, w = décalage latéral */
const limb=(O,D)=>{const F=[1,0,0],G=cross(D,F);return (x,y,z,s,f,g,rs,rf,rg)=>{const p=[x-O[0],y-O[1],z-O[2]];return ell(dot(p,D),dot(p,F),dot(p,G),s,f,g,rs,rf,rg)}};
const armL=limb(SHO,AD),foreL=limb(ELB,AD);
/* Tête façon manhwa : visage fin, joues planes, mâchoire en V, nez court. headS est dessinée à l’échelle 1 puis réduite de HK autour de HY */
const HK=.92,HY=131,HX=.6;
function headSdf(x,y,z){return HK*headS((x-HX)/HK,HY+(y-HY)/HK,z/HK)}
function headS(x,y,z){const az=Math.abs(z);
 let h=ell(x,y,z,-1.2,144.4,0,9.3,8.9,7.5);
 h=smin(h,ell(x,y,z,1.9,138,0,6.3,9.4,6.3),2);
 h=smax(h,(az-5.5)*.85+(136.9-y)*.53,1.1);
 h=smax(h,(az-2.9)*.60+(x-7.2)*.80,1);
 h=smax(h,(131.2-y)*.90+(4-x)*.44,.7);
 h=smin(h,ell(x,y,z,6.5,131.8,0,1.3,1.2,1.5),1);
 h=smin(h,cone(x,y,z,[7,142.2,0],[8.7,138,0],.5,.72),1);
 return h}
function bodySdf(x,y,z){const az=Math.abs(z);
 let d=1e9;
 if(y<135){
  d=ell(x,y,az,-.2,108,0,9.9,18.5,14.6);                         // cage thoracique
  d=smin(d,ell(x,y,az,-1.2,117.6,7.4,7.8,8,10.2),5);                    // haut du thorax
  d=smin(d,ell(x,y,az,0,90,0,7.8,14,10.9),5);                      // taille
  d=smin(d,ell(x,y,az,-.4,80.5,0,9.4,9,12.9),5);                   // bassin
  d=smin(d,ell(x,y,az,5.9,114,7.2,4.7,5.8,8),1.9);             // pectoral
  d=smin(d,ell(x,y,az,-3.4,107,11.4,5.8,13,5),4);                // grand dorsal
  d=smin(d,ell(x,y,az,-6,114,6.2,3.4,8,5.4),3);                    // omoplate
  d=smin(d,cone(x,y,az,[-2.4,129,2.4],[-2.4,122.6,14.4],2.9,3.3),6); // trapèze
  d+=Math.exp(-(z*z)/2.2)*sst(-3,-8,x)*1.1*sst(82,92,y)*(1-sst(122,128,y)); // gouttière du dos
 }
 if(y>116)d=smin(d,cone(x,y,az,[-1.7,121,0],[.1,136,0],4.5,3.3),2.4);  // cou
 if(az>7&&y<134){                                                  // bras
  let a=armL(x,y,az,2,0,.6,8.8,6.6,6.9);                             // deltoïde
  a=smin(a,cone(x,y,az,SHO,ELB,5,3.7),2.5);
  a=smin(a,armL(x,y,az,15.5,1.9,0,8.8,3.9,3.9),1.5);                   // biceps
  a=smin(a,armL(x,y,az,13,-2.1,0,10.5,4,4.3),1.5);                   // triceps
  a=smin(a,cone(x,y,az,ELB,WRI,3.7,2.35),2);
  a=smin(a,foreL(x,y,az,6.5,.5,.3,8.8,4.4,4.2),1.7);                   // avant-bras
  d=smin(d,a,3.6);
 }
 if(y>126){                                                        // tête
  const h=headSdf(x,y,z);
  d=smin(d,h,.9);
 }
 return Math.max(d,85-y);
}
/* Oreille droite : pavillon incliné vers l'arrière et décollé de 24°, avec ourlet, conque, tragus et lobe */
const EAR=(()=>{const a=12*RAD,b=24*RAD,U=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),-Math.sin(b)],V=[-Math.sin(a),Math.cos(a),0];return {C:[-1.1,140,6.7],U,V,N:cross(U,V)}})();
function earSdf(x,y,z){return HK*earS((x-HX)/HK,HY+(y-HY)/HK,z/HK)}
function earS(x,y,z){const p=[x-EAR.C[0],y-EAR.C[1],z-EAR.C[2]],u=dot(p,EAR.U),v=dot(p,EAR.V),w=dot(p,EAR.N);
 const a=mix(1.35,2.05,sst(-3,1.6,v)),q=Math.hypot(u/a,v/3.15);
 let d=ell(u,v,w,0,0,-.1,a,3.15,.6);
 d=smin(d,ell(u,v,w,.6,-.1,-1,1.4,2.5,1.2),.6);                         // attache
 d=smax(d,-ell(u,v,w,.35,-.35,.75,1.05,1.45,1),.35);                    // conque
 d=smin(d,Math.hypot((q-.88)*1.9,w-.3)-mix(.22,.44,sst(-2.4,-.6,v)),.3); // ourlet
 d=smin(d,Math.hypot((q-.5)*1.9,w-.2)-.3*sst(.7,-.3,u)*sst(-1.9,-.8,v),.3); // pli intérieur
 d=smin(d,ell(u,v,w,1.35,-.5,.15,.5,.7,.6),.35);                        // tragus
 return smin(d,ell(u,v,w,.4,-2.65,.05,1.05,.95,.55),.5)}               // lobe
const thighS=limb(HIP,LD);
function shortsSdf(x,y,z){const az=Math.abs(z);
 let d=smin(ell(x,y,az,-.4,81,0,9.5,10.5,12.3),Math.max(ell(x,y,az,-.5,80,0,10.2,24,13.2),81-y),2);
 d=smin(d,ell(x,y,az,-4.6,77.2,5.9,6.6,8,6.8),3);                  // fessiers
 let t=cone(x,y,az,[.2,79,7.2],mad(HIP,LD,23),8.6,8.9);
 const s=(x-HIP[0])*LD[0]+(y-HIP[1])*LD[1]+(az-HIP[2])*LD[2];
 t=Math.max(t,s-20.5);
 d=smin(d,t,3);return Math.max(d,y-89)}
/* Jambe : repère local, hanche à l'origine, vers -Y ; x avant, z extérieur */
function legSdf(x,y,z){
 let d=cone(x,y,z,[0,-10,0],[.3,-36,0],7,4.5);
 d=smin(d,ell(x,y,z,2.2,-21,1.3,4.7,12.5,5.2),2.4);                    // quadriceps
 d=smin(d,ell(x,y,z,2.6,-30,-3.1,2.9,5,2.5),1.4);                    // vaste interne
 d=smin(d,ell(x,y,z,-2.8,-21,0,4.3,13,5.1),2.2);                     // ischios
 d=smin(d,ell(x,y,z,2.6,-37,0,2.9,3.4,3.1),2);                     // rotule
 d=smin(d,cone(x,y,z,[0,-37,0],[-.3,-71,0],4.1,2.35),2);
 d=smin(d,ell(x,y,z,-2.9,-47.5,-1.9,3.6,8.8,3),1.3);                   // mollet interne
 d=smin(d,ell(x,y,z,-2.6,-46,2,3.4,8,2.9),1.3);                // mollet externe
 d=smin(d,ell(x,y,z,-1.4,-56,0,2.8,9,3.3),2.5);                    // soléaire
 d=smin(d,ell(x,y,z,-.3,-69.6,1.5,1.5,1.8,1.5),1);d=smin(d,ell(x,y,z,.1,-70.4,-1.5,1.5,1.8,1.4),1);   // malléoles
 return Math.max(d,y+16.5)}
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
/* Mains : poignet à l'origine, x vers les doigts, y pouce, z paume */
function fistSdf(x,y,z){let d=ell(x,y,z,3.6,0,-.9,3.8,3.2,1.8);
 for(let i=0;i<4;i++){const yy=2.4-i*1.6;d=smin(d,cone(x,y,z,[6.6,yy,-.9],[7.7,yy,1.6],1.05,1),.5);d=smin(d,cone(x,y,z,[7.7,yy,1.6],[5,yy,2.9],1,.9),.5)}
 d=smin(d,cone(x,y,z,[2.4,2.6,.2],[4.8,3.7,2],1.2,1.05),.9);d=smin(d,cone(x,y,z,[4.8,3.7,2],[6.9,2.6,3.2],1.05,.9),.5);
 return smin(d,cone(x,y,z,[-2,0,0],[2,0,-.4],2.3,2.2),1.5)}
function flatSdf(x,y,z){let d=ell(x,y,z,4,0,0,4.4,3.5,1.4);
 for(let i=0;i<4;i++){const yy=2.5-i*1.65,l=[5,5.6,5.2,4][i];d=smin(d,cone(x,y,z,[7,yy,.1],[7+l,yy*1.25,.6],1,.8),.6)}
 d=smin(d,cone(x,y,z,[2,2.6,0],[6.6,5.6,.6],1.2,.9),1);
 return smin(d,cone(x,y,z,[-2,0,0],[2,0,0],2.3,2),1.6)}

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

/* ---------- Cheveux : mèches en pointe, courbes, à section en losange adouci ---------- */
/* Chaque mèche suit le crâne puis décolle vers la pointe :
   [angle racine, élévation racine, angle pointe, élévation pointe, écart au crâne, décollement, largeur, épaisseur]
   angle en radians autour de la tête (0 = devant, + = à droite), élévation en degrés (90 = sommet) */
const LOCKS=(()=>{const o=[];let sd=29;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,PI=Math.PI,L=(...a)=>o.push(a);
 const ring=(n,f0,f1,fn)=>{for(let k=0;k<n;k++)fn(PI*(f0+(f1-f0)*k/(n-1))+(rn()-.5)*.1,rn(),rn(),k)};
 ring(7,.64,1.36,(p,u,v)=>L(p,25,p+(u-.5)*.3,-66+v*10,1.04,.10+u*.12,5.2,1.6));                   // nuque
 ring(8,.56,1.44,(p,u,v)=>L(p,62,p+(u-.5)*.5,-26+v*14,1.08,.16+u*.18,6.4,2.2));                 // arrière
 for(const g of [1,-1]){L(g*1.55,62,g*1.86,-22,1.10,.20,5.6,2);L(g*1.40,64,g*1.52,-8,1.12,.16,5,1.8);L(g*1.10,66,g*1.20,-40,1.12,.05,4.4,1.5);L(g*.95,66,g*.98,-6,1.08,.05,6,1.5);L(g*1.3,66,g*1.34,2,1.08,.05,6,1.5)} // tempes
 for(const [p0,p1,e,w,fl] of [[.62,1.02,-14,5,.10],[.50,.80,-28,4.6,.06],[.42,.52,-10,4.6,.10],[.30,.22,-22,4.4,.08],[.26,-.02,-31,3.8,.09],[.20,-.30,-15,4.8,.10],[.12,-.58,-30,5,.07],[.02,-.88,-16,5,.10],[-.3,-1.08,-36,4.6,.06]])L(p0,80,p1,e,1.13,fl,w,1.5); // frange, raie à droite
 ring(9,.34,1.66,(p,u,v)=>L(p,86,p+(u-.5)*.7,4+v*20,1.16,.22+u*.22,7,2.6));                    // dessus
 for(const [p,p1,e,fl,w] of [[.3,.9,30,.30,6],[.2,-.75,28,.30,6.4],[2.5,2.3,46,.42,6.4],[-2.4,-2.7,44,.46,6.4],[3.1,3.2,62,.36,6],[.8,1.2,60,.30,5.4],[-.9,-1.3,62,.28,5.4],[1.5,1.7,42,.34,6],[-1.3,-1.7,44,.34,6]])L(p,88,p1,e,1.2,fl,w,2.8);                               // épis
 return o})();
function locks(){const P=[],N=[],S=[],I=[],R=12,K=8,O=[-1.2,144.4,0];
 for(const [p0,e0,p1,e1,f0,fl,w,h] of LOCKS){const b0=P.length/3;
  const at=u=>{const v=u*u*(1.5-.5*u),p=mix(p0,p1,v),e=mix(e0,e1,u)*RAD,f=f0+fl*Math.pow(u,2.4),r=nrm([Math.cos(p)*Math.cos(e)/9.3,Math.sin(e)/8.9,Math.sin(p)*Math.cos(e)/7.5]);return [[O[0]+9.5*Math.cos(p)*Math.cos(e)*f,O[1]+9.2*Math.sin(e)*f,O[2]+7.7*Math.sin(p)*Math.cos(e)*f],r]};
  for(let i=0;i<=R;i++){const u=i/R,[p,r]=at(u),d=nrm(sub(at(Math.min(1,u+.02))[0],at(Math.max(0,u-.02))[0])),sd=nrm(cross(r,d)),up=cross(d,sd),k=Math.pow(1-u,.62)*(.62+.85*u)+.003;
   for(let j=0;j<K;j++){const q=j/K*2*Math.PI,cq=Math.cos(q),sq=Math.sin(q),v=add(p,add(mul(sd,cq*w*.5*k),mul(up,sq*Math.abs(sq)*h*.5*k))),n=nrm(add(mul(sd,cq/w),mul(up,sq/h)));
    P.push(...v);N.push(...n);S.push(...nrm(add(mul(nrm(sub(v,O)),1.1),n)))}}                 // S : normale lissée vers le crâne, pour un éclairage d'ensemble
  for(let i=0;i<R;i++)for(let j=0;j<K;j++){const x=b0+i*K+j,y=b0+i*K+(j+1)%K;I.push(x,y+K,x+K,x,y,y+K)}}
 for(let i=0;i<P.length;i+=3){P[i]=HX+P[i]*HK;P[i+1]=HY+(P[i+1]-HY)*HK;P[i+2]*=HK}
 return {P:new Float32Array(P),N:new Float32Array(N),C:S,I}}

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
  const q=s-UA,t1=sst(3,12,q),t2=sst(12,21,q);put(B['fa'+S],arm*g*(1-t1));put(B['faT'+S],arm*g*(t1-t1*t2));put(B['han'+S],arm*g*t1*t2)}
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
function lathe(prof,K=28){const P=[],N=[],C=[],I=[];
 for(let s=0;s<prof.length-1;s++){const [x0,r0]=prof[s],[x1,r1,col]=prof[s+1],dx=x1-x0,dr=r1-r0,l=Math.hypot(dx,dr)||1,nx=-dr/l,nr=dx/l,b=P.length/3;
  for(let i=0;i<=K;i++){const a=i/K*2*Math.PI,c=Math.cos(a),q=Math.sin(a);P.push(x0,r0*c,r0*q,x1,r1*c,r1*q);N.push(nx,nr*c,nr*q,nx,nr*c,nr*q);C.push(...col,...col)}
  for(let i=0;i<K;i++){const a=b+i*2;I.push(a,a+3,a+1,a,a+2,a+3)}}
 return {P,N,C,I}}
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
const IRON=hex('#17191f'),IRON2=hex('#2a2e38'),STEEL=hex('#c9ced8'),PAD=hex('#2b2f3a'),FRM=hex('#e8eaee'),ORA=hex('#ff5a1f'),BND=hex('#ffc21a'),MAT=hex('#ffffff'),WOOD=hex('#f2f3f5');
const bell=()=>{const h=[[-14.5,0,STEEL],[-14.5,1.1,STEEL],[-13,1.1,STEEL],[-13,1.9,ORA],[-11.6,1.9,ORA],[-11.6,4.6,IRON2],[-11.2,5.1,IRON2],[-9.7,5.1,IRON2],[-9.4,4.7,IRON2],[-9.4,7.2,IRON],[-8.9,7.8,IRON],[-6.7,7.8,IRON],[-6.2,7.2,IRON],[-6.2,1.7,IRON],[-5.4,1.7,STEEL],[-5.4,1.15,STEEL]];return lathe(h.concat(h.slice().reverse().map((a,i,A)=>[-a[0],a[1],(A[i-1]||a)[2]])))};
const kettle=()=>{const p=[[-7.4,0,IRON],[-7.4,4.2,IRON]];for(let i=2;i<=14;i++){const a=Math.PI*(1-i/15);p.push([Math.cos(a)*8.2,Math.sin(a)*8.2,i>=6&&i<=8?ORA:IRON])}p.push([8,0,IRON]);const m=lathe(p);
 const T=16,K=10,b0=m.P.length/3;for(let i=0;i<=T;i++){const a=Math.PI*i/T,cx=7+Math.sin(a)*8.6,cy=-Math.cos(a)*5.6;for(let j=0;j<=K;j++){const q=j/K*2*Math.PI,n=nrm([Math.sin(a)*Math.cos(q),-Math.cos(a)*Math.cos(q),Math.sin(q)]);m.P.push(cx+n[0]*1.35,cy+n[1]*1.35,n[2]*1.35);m.N.push(...n);m.C.push(...IRON2)}}
 for(let i=0;i<T;i++)for(let j=0;j<K;j++){const a=b0+i*(K+1)+j;m.I.push(a,a+K+1,a+1,a+1,a+K+1,a+K+2)}return m};

/* ---------- Pose : cinématique ---------- */
/* Les cibles sont écrites en [x, y(, z)] avec y vers le bas (sol à 160), comme sur un croquis de profil. */
const W3=(p,z)=>[p[0]-120,160-p[1],p[2]??z];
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
  set('elH'+s,slerp(qU,qF,.5),m(ELB),E);set('fa'+s,qF,m(ELB),E);set('faT'+s,slerp(qF,qT,.6),m(ELB),E);set('han'+s,slerp(qT,qHa,.5),wr0,W);
  /* Main : x doigts, y pouce, z paume (droite) ; miroir à gauche */
  const X=nrm(hd),Y=nrm(mad(g,X,-dot(g,X))),Z=L?cross(Y,X):cross(X,Y);
  out.hand[s]={o:W,X,Y,Z:mul(Z,-1),flat,grip:add(mad(W,X,5.6),mul(Z,-1.2)),fa:{q:slerp(qF,qT,.6),E,dF}};
  out.joints['h'+s]=out.hand[s].grip;out.joints['e'+s]=E;out.joints['s'+s]=S;
  /* Jambe */
  const H=add(p0,qrot(qP,m(sub(HIP,[0,80,0])))),f=L?(P.ff||P.f):P.f,A0=W3(f,L?-(P.ffz??P.fz??8):(P.fz??8));
  const kp=(L?(P.kpL||P.kp&&flip(P.kp)):P.kp)||add(pf,mul(side,L?-.12:.12)),[K,A,ke]=ik3(H,A0,TH,SH,kp);
  const dT=nrm(sub(K,H)),dS=nrm(sub(A,K)),h2=nrm(cross(dT,ke)),eS=cross(h2,dS),l0=frame(m(LD),[1,0,0]);
  const qTh=qmul(frame(dT,ke),qinv(l0)),qSh=qmul(frame(dS,eS),qinv(l0));
  const fa=(L?P.ffa:P.fa)*RAD,yw=(L?-(P.ffy??P.fy??6):(P.fy??6))*RAD;
  let fd=[Math.cos(fa)*Math.cos(yw),-Math.sin(fa),Math.sin(yw)*Math.abs(Math.cos(fa))],fu=[Math.sin(fa),Math.cos(fa),0];
  const xd=L?P.fdL:P.fd;if(xd){fd=xd;fu=(L?P.fuL:P.fu)||[0,1,0]}
  const qFo=frame(fd,fu);
  set('hiH'+s,slerp(qP,qTh,.5),m(HIP),H);set('th'+s,qTh,m(HIP),H);set('knH'+s,slerp(qTh,qSh,.5),m(KNE),K);set('sh'+s,qSh,m(KNE),K);
  const f0=frame([1,0,0],[0,1,0]),qf=qmul(qFo,qinv(f0));set('foo'+s,qf,m(ANK),A);
  /* Orteils : restent à plat au sol quand le talon se lève */
  let to=0;const by=add(A,qrot(qf,[11,-5,0]));if(!xd&&fa>-.7&&fa<1.5){const fl=(P.floors||[]).concat(0);if(fl.some(y=>Math.abs(by[1]-y)<3.2))to=clamp(fa/RAD,-28,62)}
  const tb=[11,-4.5,0];set('toe'+s,qmul(qf,qax([0,0,1],to)),add(m(ANK),tb),add(A,qrot(qf,tb)));
  out.joints['k'+s]=K;out.joints['a'+s]=A;out.foot[s]=A}
 return out}

/* ---------- WebGL ---------- */
const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aB;layout(location=3)in vec4 aW;layout(location=4)in vec4 aM;layout(location=5)in vec3 aC;
uniform vec4 uB[${NB*3}];uniform mat4 uVP,uLP;uniform float uH[20],uW;uniform int uD,uK;
out vec3 vP,vN,vQ,vC;out float vH;out vec4 vL;
void main(){int i;vec4 p=vec4(aP,1.);vec3 q=vec3(0),n=vec3(0);
 for(int k=0;k<4;k++){float w=aW[k];if(w<=0.)continue;i=int(aB[k]+.5)*3;vec4 a=uB[i],b=uB[i+1],c=uB[i+2];
  q+=w*vec3(dot(a,p),dot(b,p),dot(c,p));vec3 m=uK==11&&uD==0?aC:aN;n+=w*vec3(dot(a.xyz,m),dot(b.xyz,m),dot(c.xyz,m));}
 if(uD==2)q+=normalize(n)*uW*(uK==11?.6:1.);
 vP=q;vN=n;vQ=aP;vC=aC;vH=max(aM.y*uH[int(aM.x+.5)],aM.w*uH[int(aM.z+.5)]);vL=uLP*vec4(q,1.);gl_Position=uD==1?vL:uVP*vec4(q,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 vP,vN,vQ,vC;in float vH;in vec4 vL;out vec4 o;
uniform int uD,uK;uniform vec3 uE,uS;uniform sampler2DShadow uT;uniform float uA;
uniform vec4 uF[4];uniform float uO,uY;uniform vec2 uC;const vec3 uG=vec3(.10,.22,.95);
float shad(float b){vec3 s=vL.xyz*.5+.5;s.z-=b;float a=0.;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),t=float(i)*2.4;a+=texture(uT,vec3(s.xy+vec2(cos(t),sin(t))*r*(uK==9?.0085:.0028),s.z));}return a/12.;}
float ell(vec3 p,vec3 c,vec3 r){vec3 k=(p-c)/r;float a=length(k);return a*(a-1.)/length(k/r);}
float aa(float d){float w=fwidth(d)*.75+1e-4;return smoothstep(-w,w,d);}
void main(){if(uD==1){o=vec4(1);return;}if(uD==2){if(vQ.y<uC.x||vQ.y>uC.y)discard;o=vec4(uK==5||uK==6?vec3(.05,.055,.075):vec3(.045,.03,.045),1.);return;}
 vec3 N=normalize(vN),V=normalize(uE-vP),L=normalize(vec3(.42,.86,.62));
 if(uK==9){float s=1.-shad(.002),r=0.;for(int i=0;i<4;i++){vec2 d=vP.xz-uF[i].xy;r+=uF[i].w*exp(-dot(d,d)/(uF[i].z*uF[i].z));}
  float f=1.-smoothstep(95.,150.,length(vP.xz-uE.xz*.0));o=vec4(uS*.18,(s*.30+min(r,.42)*(1.-s*.5))*f);o.rgb*=o.a;return;}
 vec3 c=vC,sk=vec3(.80,.52,.39),q=vQ;float sss=0.,hf=0.;float az=abs(q.z);
 if(uK==0||uK==2||uK==4||uK==10){sss=1.;c=sk;}
 if(uK==0){
  float neck=length(vec2(q.z/7.0,(q.y-127.5)/(q.x>0.?12.5:8.5)))-1.,arm=length(vec2((az-22.5)/9.6,(q.y-114.5)/15.5))-1.;
  float sh=min(min(neck*8.,arm*8.),131.-q.y);if(q.y<101.&&az<17.)sh=max(sh,1.);if(az>17.5)sh=-1.;
  float inS=q.y>131.?0.:aa(sh);vec3 wh=vec3(.030,.033,.046);
  c=mix(c,wh,inS);float tr=inS*(1.-aa(min(neck*8.,arm*8.)-1.15))*step(100.,q.y);c=mix(c,uG*.55,tr);if(inS>.5&&q.x>1.){float pe=q.y-(108.6+.055*(az-8.)*(az-8.)),l=min(abs(pe)-.16+step(13.5,az)*9.,abs(az)-.13);float ab=min(max(abs(az)-.18,max(q.y-119.,86.-q.y)),min(max(min(abs(q.y-103.2),min(abs(q.y-97.6),abs(q.y-92.)))-.18,az-5.6),max(abs(az-6.2+(103.-q.y)*.06)-.12,max(q.y-106.,86.-q.y))));l=min(max(abs(pe)-.24,az-13.),ab);c=mix(c,c*.25,1.-aa(l));}
  if(inS>.5&&q.x<-1.){float l=min(max(az-.13,max(q.y-121.,88.-q.y)),max(abs(az-7.6+(q.y-108.)*(q.y-108.)*.035)-.16,abs(q.y-111.)-6.));l=min(l,max(abs(q.y-97.-az*.9)-.14,abs(az-5.)-3.));c=mix(c,c*.25,1.-aa(l));} // colonne, omoplates, lombaires
  if(inS>.5){sss=0.;}
  if(q.y>130.&&uK==0){q=vec3((q.x-.6)/.92,131.+(q.y-131.)/.92,q.z/.92);az=abs(q.z);
   vec3 hc=vec3(.017,.013,.017);
   float bot=mix(136.,140.5,smoothstep(-5.,-.5,q.x)),ln=max(min(2.2-q.x,q.y-bot-max(0.,q.x+2.2)*1.7),q.y-146.4-smoothstep(3.,7.,q.x)*1.2);
   float hr=aa(ln);
   if(q.x>3.){vec2 d=vec2(az-3.05,q.y-140.6);vec3 ink=vec3(.014,.010,.012);
    d.y+=.15;float hi=mix(.42+.20*d.x-.10*d.x*d.x,-.5,uY),lo=-.62+.20*d.x+.10*d.x*d.x,sd=max(-d.x-1.75,d.x-1.95);
    float in1=(1.-aa(max(max(d.y-hi,lo-d.y),sd)))*step(uY,.8);vec3 ey=vec3(.86,.88,.93);
    float ir=length((d-vec2(-.12,.02))/vec2(.62,.74))-1.;ey=mix(ey,uG,1.-aa(ir));ey=mix(ey,uG*.18,(1.-aa(ir))*smoothstep(-.1,.45,d.y));ey=mix(ey,ink,1.-aa(ir+.62));ey=mix(ey,ink,(1.-aa(abs(ir)-.12)));
    ey=mix(ey,vec3(1.),1.-aa((length(d-vec2(sign(q.z)*.2-.12,.16))-.14)*3.));ey*=mix(.55,1.,aa(hi-d.y-.24));
    c=mix(c,ey,in1);sss*=1.-in1;
    float up=max(abs(d.y-hi-.03)-mix(.10,.24,smoothstep(-1.6,1.8,d.x)),max(-d.x-1.85,d.x-2.35)),dn=max(abs(d.y-lo+.02)-.06,max(-d.x-.4,d.x-1.7)),fd=max(abs(d.y-hi-.62)-.05,max(-d.x-1.1,d.x-1.7));
    c=mix(c,ink,1.-aa(min(up,dn)));c=mix(c,c*.62,1.-aa(fd));
    float bx=az-1.05,by=141.95+min(bx*.30,1.15-(bx-3.)*.35),th=mix(.36,.07,smoothstep(1.4,4.3,bx));
    c=mix(c,hc,1.-aa(max(abs(q.y-by-.3)-th,max(-bx,bx-4.3))));
    float mx=q.z+.2,my=q.y-(134.35+.03*mx*mx+.04*mx);c=mix(c,vec3(.20,.06,.055),1.-aa(max(abs(my)-.09,abs(mx)-1.6)));
    c=mix(c,c*.74,1.-aa(max(abs(q.y-133.35)-.07,abs(q.z)-.55)));
    c=mix(c,c*.55,(1.-aa(max(abs(q.y-137.2)-.08,abs(az-.45)-.25)))*step(7.,q.x));}
   c=mix(c,hc,hr);sss*=1.-hr;hf=hr;}
 }
 if(uK==11){sss=0.;c=vec3(.017,.013,.017);}
 if(uK==10){q.xy=vec2((q.x-.6)/.92,131.+(q.y-131.)/.92);float k=length((q.xy-vec2(-.7,139.8))/vec2(1.3,1.9));c*=mix(vec3(.62,.50,.46),vec3(1.),smoothstep(.35,1.25,k));c=mix(c,c*vec3(1.06,.90,.86),.6);}
 if(uK==1){c=vec3(.028,.032,.045);float s=(q.y-80.)*-.9925+(az-7.4)*.1219;c=mix(c,uG*.8,(1.-aa(abs(s-18.6)-.28)));}
 if(uK==2){float s=-q.y;float lg=1.-aa(s-41.);if(s<41.)sss=0.;c=mix(c,vec3(.026,.028,.040),lg);c=mix(c,uG*.6,1.-aa(abs(s-41.)-.3));c=mix(c,vec3(.05,.053,.07),aa(s-63.5));if(s>63.5)sss=0.;}
 if(uK==3){vec3 wh=vec3(.055,.058,.075),dk=vec3(.02,.02,.03),or=uG;float up=q.y-smoothstep(11.,18.,q.x)*1.5,top=mix(-2.9,-3.9,smoothstep(-2.,9.,q.x)),az=abs(q.z-.3);
  c=wh;float u=aa(q.y-top);
  c=mix(c,or,u*(1.-aa(abs(q.x-2.6-(q.y+1.)*.75)-.75))*aa(az-1.9)*(1.-aa(q.y-1.6)));      // bande latérale
  c=mix(c,or,u*(1.-aa(q.x+3.9))*(1.-aa(abs(q.y-1.1)-1.2)));                              // languette du talon
  float tg=(1.-aa(az-1.55))*aa(q.x-1.6)*(1.-aa(q.x-9.2))*u;c=mix(c,vec3(.30,.33,.40),tg); // languette et lacets
  c=mix(c,wh*1.05,tg*(1.-aa(abs(fract((q.x-1.6)/1.5)-.5)*1.5-.42)));
  c=mix(c,vec3(.80,.82,.88),(1.-aa(q.y-top)));                                   // jonction semelle
  c=mix(c,dk,1.-aa(up+5.05));c=mix(c,dk,aa(q.y-(2.8-(q.x+1.)*.3))*(1.-aa(q.x-2.9)));}
 if(uK==6)c=uS*.74;
 float h=clamp(vH,0.,1.);if(uO!=0.)h*=uK<2?smoothstep(-3.,2.5,q.z):uO>0.?1.:0.;h=h*h*(3.-2.*h);vec3 hot=mix(vec3(1.,.30,.05),vec3(1.,.075,.012),h);c=mix(c,hot,h*.94);
 /* Aplats façon dessin animé : une limite nette entre lumière et ombre, un léger dégradé dans chacune */
 float nl=dot(N,L),s=smoothstep(.38,.62,shad(.0035+.004*(1.-max(nl,0.)))),w=fwidth(nl)*.8+.012;if(uK==0&&vQ.y>max(130.,135.6-.9*vQ.x)&&(vQ.x<4.4||vQ.y<139.9)&&hf<.5)s=1.;if(uK==10)s=1.;float lit=smoothstep(.10-w,.10+w,nl)*s;
 float ao=mix(.80,1.,smoothstep(-2.,16.,vP.y+N.y*5.));
 vec3 shc=sss>.5?vec3(.74,.56,.62):vec3(.62,.64,.88);
 float half1=smoothstep(.10,.62,nl)*s;
 vec3 r=c*mix(shc*(.80+.22*N.y)*ao,mix(vec3(1.18,1.13,1.10),vec3(1.62,1.58,1.52),half1),lit);
 vec3 H=normalize(L+V);float nh=dot(N,H),fr=1.-max(dot(N,V),0.);
 vec3 R=normalize(vec3(-.75,.25,-.55));float rim=smoothstep(.52,.60,fr)*smoothstep(-.15,.25,dot(N,R));
 if(uK==11||hf>.5){float b=smoothstep(.90,.915,nh)*(1.-smoothstep(.965,.975,nh))*lit;r=c*mix(.55,1.35,lit)+vec3(.075,.085,.135)*b+vec3(.009,.010,.019)*smoothstep(.0,.9,N.y);}
 r+=rim*vec3(.16,.19,.27)*(uK==0&&vQ.y>130.&&hf<.5?.25:sss>.5?.8:.75);
 if(uK==5)r+=vec3(.30)*smoothstep(.955,.97,nh)*s*(vC.g>.05?1.:.35);
 if(vC.g>.45&&vC.b<.05&&uK==5)r=mix(r,vC*1.25,.6);
 r+=hot*h*.30;
 r=r/(1.+r*.16);r=pow(clamp(r,0.,1.),vec3(1./2.2));o=vec4(r,1.);}`;

let gl=null,cv,pg,U={},parts=[],G={},shF,shT,boxes={},ready=false,dead=false;
const SHR=1024;
function vao(m,kind){const n=m.P.length/3,a=gl.createVertexArray();gl.bindVertexArray(a);
 const buf=(l,d,s)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)};
 buf(0,new Float32Array(m.P),3);buf(1,new Float32Array(m.N),3);
 if(m.W){buf(2,m.J,4);buf(3,m.W,4);buf(4,m.H,4)}else{gl.vertexAttrib4f(2,0,0,0,0);gl.vertexAttrib4f(3,1,0,0,0)}
 if(m.C)buf(5,new Float32Array(m.C),3);
 const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,n<65536?new Uint16Array(m.I):new Uint32Array(m.I),gl.STATIC_DRAW);gl.bindVertexArray(null);
 return {a,n:m.I.length,t:n<65536?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,k:kind,skin:!!m.W}}
function skin(m,wf,part){const n=m.P.length/3;m.J=new Float32Array(n*4);m.W=new Float32Array(n*4);m.H=new Float32Array(n*4);
 for(let i=0;i<n;i++){const x=m.P[i*3],y=m.P[i*3+1],z=m.P[i*3+2],w=Object.entries(wf(x,y,z)).sort((a,b)=>b[1]-a[1]).slice(0,4),s=w.reduce((a,b)=>a+b[1],0);
  w.forEach(([b,v],k)=>{m.J[i*4+k]=+b;m.W[i*4+k]=v/s});heat(part,x,y,z).forEach(([b,v],k)=>{m.H[i*4+k*2]=b;m.H[i*4+k*2+1]=v})}
 return m}
/* Jambe et chaussure sont sculptées dans leur repère, puis posées au repos. vQ garde le repère local. */
function init(){if(ready||dead)return ready;
 try{cv=document.createElement('canvas');gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});if(!gl)throw 0}catch(e){dead=true;return false}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;gl=null;lost&&lost()});
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 pg=gl.createProgram();gl.attachShader(pg,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pg));
 for(const n of ['uB','uVP','uLP','uH','uD','uK','uE','uS','uT','uF','uO','uY','uW','uC'])U[n]=gl.getUniformLocation(pg,n);
 parts=[];
 parts.push([vao(skin(mesh((x,y,z)=>Math.max(bodySdf(x,y,z),y-129.5),[-14,75,-66],[14,133,66],1.35,bodySdf),wBody,0),0),0]);parts[0][0].c=[-999,128.1];
 parts.push([vao(skin(mesh((x,y,z)=>Math.max(bodySdf(x,y,z),128.5-y),[-13,126,-11],[14,158,11],.5,bodySdf),wBody,0),0),0]);
 parts[1][0].c=[129.9,999];
 const er=mesh(earSdf,[-5,133,3.5],[3,146,11],.33),n0=er.P.length/3,mz=A=>{const o=new Float32Array(A.length*2);o.set(A);for(let i=0;i<A.length;i++)o[A.length+i]=i%3===2?-A[i]:A[i];return o};
 parts.push([vao(skin({P:mz(er.P),N:mz(er.N),I:er.I.concat(er.I.map((_,i,I)=>n0+I[i-i%3+[0,2,1][i%3]]))},wHead,9),10),0]);
 parts.push([vao(skin(mesh(shortsSdf,[-14,54,-24],[13,92,24],1.35),wShorts,1),1),0]);
 parts.push([vao(skin(locks(),wHead,9),11),0]);
 const lm=skin(mesh(legSdf,[-11,-76,-10],[11,-6,10],1.35),wLeg,2),sm=skin(mesh(shoeSdf,[-8,-8,-7],[20,8,7],.72),wShoe,3);
 parts.push([vao(lm,2),1],[vao(sm,3),2]);
 for(const k of ['fist','flat']){const m=mesh(k==='fist'?fistSdf:flatSdf,[-5,-6,-5],[15,8,6],.62);G[k]=vao(m,4)}
 G.bell=vao(bell(),5);G.kb=vao(kettle(),5);
 G.rod=vao(lathe([[0,0,BND],[0,1,BND],[1,1,BND],[1,0,BND]],14),5);G.steel=vao(lathe([[0,0,FRM],[0,1,FRM],[1,1,FRM],[1,0,FRM]],16),5);
 G.watch=vao(lathe([[-1.5,2.5,IRON],[-1.5,3.05,IRON],[1.5,3.05,IRON],[1.5,2.5,IRON]],24),5);G.face=vao(rbox(4,1.2,4,.5,IRON2),5);
 G.floor=vao({P:[-400,0,-400,400,0,-400,400,0,400,-400,0,400],N:[0,1,0,0,1,0,0,1,0,0,1,0],C:new Array(12).fill(0),I:[0,2,1,0,3,2]},9);
 shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SHR,SHR);
 for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 boxes={};ready=true;return true}
let lost=null;
const boxOf=(w,h,d,r,c)=>{const k=[w,h,d,r,c].map(v=>Array.isArray(v)?v.map(x=>x.toFixed(2)).join():(+v).toFixed(1)).join('|');return boxes[k]||(boxes[k]=vao(rbox(w,h,d,r,c),5))};

/* Matrices 4×4 en colonnes */
function m4(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function look(e,c){const f=nrm(sub(c,e)),r=nrm(cross(f,[0,1,0])),u=cross(r,f);return new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e),-dot(u,e),dot(f,e),1])}
const persp=(fv,as,n,f)=>{const t=1/Math.tan(fv/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
const ortho=(s,n,f)=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
/* 3 lignes d'une transformation affine : base (X,Y,Z) + origine */
const rows=(X,Y,Z,o)=>[X[0],Y[0],Z[0],o[0],X[1],Y[1],Z[1],o[1],X[2],Y[2],Z[2],o[2]];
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
function bounds(id){const A=POSES[id];if(A.bb)return A.bb;const pts=[];for(const u of [0,.5,1]){const P=pose(id,u),s=solve(P);for(const k in s.joints){const j=s.joints[k],r=k==='head'?15:k[0]==='h'&&A.w?12:7;for(const d of [[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r],[0,0,-r]])pts.push(add(j,d));if(k==='head')pts.push(add(j,qrot(s.M[B.hea].q,[-1,23,0])))}}
 for(const g of A.pr||[]){if(g.b==='bench'||g.b==='box')for(const x of [g.x1,g.x2])for(const z of [-12,12])pts.push([x-120,160-g.y,z],[x-120,0,z]);if(g.b==='inc'){const h=W3(g.h,0);for(const z of [-10,10])pts.push([h[0]+Math.cos(g.a*RAD)*g.l,h[1]+Math.sin(g.a*RAD)*g.l,z])}if(g.b==='door')pts.push(W3([g.x,g.y],g.z||0))}
 return A.bb=pts}
function camera(id,yaw,pitch,as,pad){const pts=bounds(id),cy=Math.cos(yaw*RAD),sy=Math.sin(yaw*RAD),cp=Math.cos(pitch*RAD),sp=Math.sin(pitch*RAD),back=[sy*cp,sp,cy*cp],r=[cy,0,-sy],u=cross(back,r);
 let c=[0,0,0];const ty=Math.tan(FOV/2)*(1-pad.b-pad.t),tx=Math.tan(FOV/2)*as*(1-pad.x*2);let dist=200;
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){const a=dot(p,r),b=dot(p,u);x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
 c=add(mul(r,(x0+x1)/2),mul(u,(y0+y1)/2));
 for(let i=0;i<5;i++){let d=0;for(const p of pts){const q=sub(p,c),k=dot(q,back);d=Math.max(d,Math.abs(dot(q,r))/tx+k,Math.abs(dot(q,u))/ty+k)}dist=d}
 dist=Math.max(dist,(pad.min??300)*Math.max(1,.95/as));
 const eye=mad(c,back,dist),off=(pad.b-pad.t);return {eye,dist,vp:m4(persp(FOV,as,20,1600),look(eye,c)),off}}

const S0=[1,1,1];
/* Dessine l'exercice dans un canvas 2D. o = {yaw, pitch, tint, pad, glow} */
function draw(ctx,id,u,o={}){if(!init()||gl.isContextLost())return false;const A=POSES[id];if(!A)return false;
 const w=ctx.canvas.width,h=ctx.canvas.height;if(!w||!h)return false;
 if(cv.width<w||cv.height<h){cv.width=Math.max(cv.width,w);cv.height=Math.max(cv.height,h)}
 const P=pose(id,u);P.floors=A.floors;P.br=o.br||0;P.hd=(P.hd||0)-(o.br||0)*.8;const sk=solve(P),GR=gear(A,P,sk);
 const pad=Object.assign({x:.06,t:.07,b:.08},o.pad),cam=camera(id,o.yaw??A.yaw??35,o.pitch??A.pitch??10,w/h,pad);
 const vp=cam.vp;if(cam.off)for(let i=0;i<4;i++)vp[i*4+1]+=cam.off*vp[i*4+3];
 const L=nrm([.42,.86,.62]),mid=[sk.joints.p[0]*.5+sk.joints.c[0]*.5,45,0],lp=m4(ortho(112,10,460),look(mad(mid,L,230),mid));
 const fl=new Float32Array(NB*12);for(let i=0;i<NB;i++)fl.set(qrows(sk.M[i].q,sk.M[i].o0,sk.M[i].o),i*12);
 /* Pièces locales : jambe et chaussure (repère local → repos → pose) ; côté gauche en miroir */
 const lq=frame(LD,[1,0,0]),l0=frame([0,-1,0],[1,0,0]),lr=qmul(lq,qinv(l0));
 const legM=(side)=>{const f2=new Float32Array(NB*12),X=qrot(lr,[1,0,0]),Y=qrot(lr,[0,1,0]),Z=qrot(lr,[0,0,1]);
  for(const n of ['th','knH','sh','foo']){const b=sk.M[B[n+side]],R=[1,1,side==='L'?-1:1],Q=v=>qrot(b.q,[v[0],v[1],v[2]*R[2]]),o1=add(b.o,qrot(b.q,sub([HIP[0],HIP[1],HIP[2]*R[2]],b.o0)));f2.set(rows(Q(X),Q(Y),Q(Z),o1),B[n+'R']*12)}return f2};
 const shoeM=(side)=>{const f2=new Float32Array(NB*12);for(const n of ['foo','toe']){const b=sk.M[B[n+side]],s=side==='L'?-1:1,o1=add(b.o,qrot(b.q,sub([ANK[0],ANK[1],ANK[2]*s],b.o0)));f2.set(rows(qrot(b.q,[1,0,0]),qrot(b.q,[0,1,0]),qrot(b.q,[0,0,s]),o1),B[n+'R']*12)}return f2};
 const list=[];
 for(const [m,t] of parts){if(!t)list.push([m,fl,0]);else for(const s of ['R','L'])list.push([m,t===1?legM(s):shoeM(s),s==='L'?1:0])}
 for(const s of ['R','L']){const q=sk.hand[s];list.push([q.flat?G.flat:G.fist,new Float32Array(rows(q.X,q.Y,q.Z,q.o)),dot(cross(q.X,q.Y),q.Z)<0?1:0])}
 for(const [m,r] of GR){const X=[r[0],r[4],r[8]],Y=[r[1],r[5],r[9]],Z=[r[2],r[6],r[10]];list.push([m,new Float32Array(r),dot(cross(X,Y),Z)<0?1:0])}
 const go=dp=>{for(const [m,b,neg] of list){if(dp===2){if(m.k===6)continue;gl.uniform2fv(U.uC,m.c||[-999,999])}gl.uniform4fv(U.uB,b);gl.uniform1i(U.uK,m.k);gl.uniform1f(U.uO,A.one?(neg?-1:1):0);gl.frontFace(neg?gl.CW:gl.CCW);gl.bindVertexArray(m.a);if(!m.skin){gl.vertexAttrib4f(2,0,0,0,0);gl.vertexAttrib4f(3,1,0,0,0);gl.vertexAttrib4f(4,19,0,19,0)}gl.drawElements(gl.TRIANGLES,m.n,m.t,0)}};
 gl.useProgram(pg);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);
 gl.uniformMatrix4fv(U.uLP,false,lp);gl.uniformMatrix4fv(U.uVP,false,vp);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SHR,SHR);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1i(U.uD,1);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);go(1);gl.disable(gl.POLYGON_OFFSET_FILL);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,shT);gl.uniform1i(U.uT,0);gl.viewport(0,cv.height-h,w,h);gl.scissor(0,cv.height-h,w,h);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.SCISSOR_TEST);
 const H=new Float32Array(20),mu=A.m||[[],[]],gw=o.glow??1;mu[0].forEach(m=>H[MUS.indexOf(m)]=gw);(mu[1]||[]).forEach(m=>H[MUS.indexOf(m)]=.45*gw);gl.uniform1fv(U.uH,H);
 gl.uniform1f(U.uY,A.eyes?1:o.lid||0);const tint=o.tint||S0;gl.uniform1i(U.uD,0);gl.uniform3fv(U.uE,cam.eye);gl.uniform3fv(U.uS,tint);
 go(0);
 /* Trait de contour : la même silhouette, un peu gonflée et vue de l'intérieur */
 gl.uniform1i(U.uD,2);gl.uniform1f(U.uW,cam.dist*.00055);gl.cullFace(gl.FRONT);go(2);gl.cullFace(gl.BACK);gl.uniform1i(U.uD,0);
 /* Sol : ombre portée et ombres de contact, en transparence */
 const J=sk.joints,ct=[];for(const k of ['aR','aL','p','c'])ct.push(J[k][0]+(k[0]==='a'?4:0),J[k][2],k[0]==='a'?11:20,Math.max(0,.55-Math.max(0,J[k][1]-6)/(k[0]==='a'?16:48)));
 gl.uniform4fv(U.uF,ct);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.frontFace(gl.CCW);gl.disable(gl.CULL_FACE);
 gl.uniform4fv(U.uB,new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0]));gl.uniform1i(U.uK,9);gl.bindVertexArray(G.floor.a);gl.vertexAttrib4f(2,0,0,0,0);gl.vertexAttrib4f(3,1,0,0,0);gl.vertexAttrib4f(4,19,0,19,0);gl.drawElements(gl.TRIANGLES,6,G.floor.t,0);
 gl.depthMask(true);gl.bindVertexArray(null);
 ctx.clearRect(0,0,w,h);ctx.drawImage(cv,0,0,w,h,0,0,w,h);return true}

/* Position dans la répétition : tp = [phase 1, tenue, phase 2, tenue] en secondes */
/* Vitesse d'une vraie répétition : départ et arrivée amortis sur une demi-seconde, régulière entre les deux ;
   la montée part plus franchement qu'elle ne finit. */
const ease=(k,T,a=.45,b=.45)=>{let p=Math.min(.6,a*1000/T),q=Math.min(.6,b*1000/T);if(p+q>1){const s=p+q;p/=s;q/=s}
 const A=1-(p+q)/2,R=(x,r)=>{x/=r;return r*(x*x*x-x*x*x*x/2)};return (k<p?R(k,p):k>1-q?A-R(1-k,q):p/2+k-p)/A};
function phase(tp,ms){const T=(tp||[1.2,.3,1.2,.4]).map(x=>Math.max(x,0)*1000),tot=T.reduce((a,b)=>a+b,0)||1;let t=ms%tot;
 for(let i=0;i<4;i++){if(t<T[i]||i===3){const k=T[i]?clamp(t/T[i],0,1):1;return {i,k,u:i===0?ease(k,T[0]):i===1?1:i===2?1-ease(k,T[2],.3,.6):0}}t-=T[i]}}
return {draw,phase,solve,pose,has:id=>!!POSES[id],get ok(){return !dead},init,onLost:f=>lost=f,hex}
})();
