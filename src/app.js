/* ============================================================
   Vision Coach : écrans et logique. Les données de séance sont dans programme.js.
   ============================================================ */
const $=i=>document.getElementById(i),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Calendrier ---------- */
/* Séance de rechange (s.alt) : choisie dans l'app semaine par semaine, sauf si ADJ impose déjà un remplacement */
const baseKey=(w,s)=>`w${w}_${s.id}`;
const canSwap=(w,s)=>!!s.alt&&!((ADJ[w]||{})[s.id]||{}).sub;
const adj=(w,s)=>{const A=(ADJ[w]||{})[s.id]||{};return canSwap(w,s)&&store.get('swap',{})[baseKey(w,s)]?{...A,...s.alt,sub:1,alt:1}:A};
const sOff=(w,s)=>adj(w,s).off??s.off;
const sDay=(w,s)=>adj(w,s).day||s.day;
const sTi=(w,s)=>adj(w,s).sub?adj(w,s).ti:s.ti;
/* Séance remplacée par un seul exercice : il porte le nom de la séance */
const exName=(A,x)=>A.sub&&A.ex.length===1?A.ti:byId[x.e].n;
const dt=(w,off)=>{const d=new Date(start);d.setDate(d.getDate()+7*w+off);return d};
const fmt=d=>d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const lfmt=d=>d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const sfmt=d=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const today=new Date();today.setHours(0,0,0,0);

/* ---------- Stockage local (clés cm_*, inchangées depuis la première version) ---------- */
const SYNCK=['log','done','hidden','sent','swap'];
const store={get(k,d){try{const v=localStorage.getItem('cm_'+k);return v?JSON.parse(v):d}catch(e){return d}},
 set(k,v){try{localStorage.setItem('cm_'+k,JSON.stringify(v));if(SYNCK.includes(k)){localStorage.setItem('cm_mtime',String(Date.now()));syncSoon()}}catch(e){}}};
const put=(k,key,f,v)=>{const a=store.get(k,{});a[key]=a[key]||{};a[key][f]=v;store.set(k,a)};

/* ---------- État ---------- */
let wk=0,si=0,short=false,pi=0,plays=[];
{let found=false;
 for(let w=0;w<W.length&&!found;w++){const c=S.map((s,i)=>[i,dt(w,sOff(w,s))]).filter(x=>x[1]>=today).sort((a,b)=>a[1]-b[1]);if(c.length){wk=w;si=c[0][0];found=true}}
 if(!found){wk=W.length-1;si=S.length-1}}
const hot=window.claude?.hot;
if(hot?.data&&typeof hot.data.wk==='number'){wk=hot.data.wk;si=hot.data.si;short=!!hot.data.short}
hot?.snapshot?.(()=>({wk,si,short}));

const altKey=(w,s)=>baseKey(w,s)+'_alt';
const keyOf=(w=wk,s=S[si])=>adj(w,s).alt?altKey(w,s):baseKey(w,s);
const rirOf=x=>x.rir||(wk===0&&x.rir1)||RIRT[x.k][wk];
const sets=x=>{let s=x.s;if(x.sx)return s;if((wk===2||wk===3)&&x.ref)s+=1;if(wk===4)s=Math.max(2,Math.round(s*.55));return s};
const hidOf=s=>store.get('hidden',{})[s.id]||[];
/* Exercices de la séance affichée. En version courte : ceux des circuits, avec le nombre de tours. */
function exsOf(w=wk,s=S[si],sh=short){const A=adj(w,s);if(A.sub&&!(sh&&A.short))return A.ex;const H=hidOf(s),all=A.sub?A.ex:s.ex.filter(x=>!H.includes(x.e)&&w+1>=(x.deb||1)&&w+1<=(x.fin||9));
 if(!sh)return all;
 return (A.short||s.short).flatMap(([a,b,t],i)=>{const n=+(t.match(/(\d+) tours/)||[0,3])[1];return [a,b].map(id=>all.find(x=>x.e===id||x.par===id)).filter(Boolean).map(x=>Object.assign({},x,{s:n,sx:String(n),tour:1,ss:A.sub?'AB'[i]:x.ss}))})}
const hasShort=(w,s)=>!adj(w,s).sub||!!adj(w,s).short;
const nSets=x=>x.sx||sets(x);
const kgOf=x=>{const [a,...b]=x.w.split(',');return {m:a.trim(),n:x.wx||b.join(',').trim()}};
/* Enchaînement : « A1 » puis « A2 » se font sans repos entre les deux */
const blocks=L=>{const o=[];L.forEach((x,i)=>{const g=x.ss[0]||String(i);const l=o[o.length-1];l&&l.g===g?l.x.push(x):o.push({g,x:[x]})});return o};
const restOf=b=>{const p=b.x.map(x=>x.p).filter(p=>p!=='—').pop();return b.x[0].tour?'60 s':p};

/* ---------- Résultat noté : « 28 kg : 12, 11, 10 » ---------- */
function preW(w){const t=w.split(',')[0].trim();return /poids du corps|^PDC/i.test(t)?'PDC':t}
function parseLog(v,x){v=(v||'').trim();if(!v)return {load:preW(x.w),reps:[]};
 const m=v.match(/^([^:]*?)\s*:\s*((?:\d+(?:\s*[,\s]\s*\d+)*)?)\s*,?$/);
 return m&&m[1]?{load:m[1],reps:m[2]?m[2].split(/[,\s]+/).filter(Boolean):[]}:{free:v}}
const joinLog=o=>o.load+' : '+o.reps.map(r=>r.trim()).filter(Boolean).join(', ');
const stepKg=(l,d)=>l.replace(/(\d+(?:[.,]\d+)?)(\s*kg)/,(m,n,k)=>String(Math.max(1,parseFloat(n.replace(',','.'))+d)).replace('.',',')+k);
/* Dernier résultat noté avant la semaine affichée */
function lastLog(id){const log=store.get('log',{});for(let w=wk-1;w>=0;w--)for(const s of S)for(const k of [baseKey(w,s),altKey(w,s)]){const v=((log[k]||{})[id]||'').trim();if(v&&!/:$/.test(v))return [W[w].n,v]}return null}

/* ---------- Scènes 3D ---------- */
const TINT={ven:'#a9d3f2',dim:'#a5dcbf',lun:'#cbc4f3'},GT={Pecs:'ven',Dos:'ven','Épaules':'lun',Bras:'lun',Jambes:'dim','Mollets et proprioception':'dim','Hanches et gainage':'dim','Mobilité':'lun'};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const live=new Set();
let Q=2.5,slow=0; // finesse du rendu, réduite d'elle-même si le téléphone peine
/* Exercices où l'effort vient en premier : on souffle en tirant ou en poussant, puis on inspire au retour */
const EFFORT=new Set('ru rp rpa tv re dm el fp ob ci cu cm st tr trl trs trp pal'.split(' '));
class Scene{
 constructor(cv,o){Object.assign(this,{cv,ctx:cv.getContext('2d'),yaw:0,t:0,in:0,paused:reduce.matches,on:true},o);live.add(this);this.size();this.ro=new ResizeObserver(()=>this.size());this.ro.observe(cv)}
 size(){const r=this.cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,Q),w=Math.round(r.width*d),h=Math.round(r.height*d);if(w&&h&&(w!==this.cv.width||h!==this.cv.height)){this.cv.width=w;this.cv.height=h;this.dirty=true}}
 set(id,tint){if(id!==this.id){this.id=id;this.t=0;this.in=reduce.matches?1:0;this.yaw=0}this.dirty=true}
 step(ms,dt){if(!this.on||!this.id||!this.cv.isConnected||!this.cv.width||this.cv.closest('[hidden]'))return;
  if(this.paused&&!this.dirty&&this.in>=1)return;
  if(!this.paused)this.t+=dt;this.in=Math.min(1,this.in+dt/1100);this.dirty=false;
  const e=byId[this.id],tp=e?e.tp:[.7,.1,.7,.1],p=reduce.matches&&this.paused?{i:1,k:1,u:.6}:ATH.phase(tp,this.t),k=1-Math.pow(1-this.in,3),P=POSES[this.id],b=ms%4300;
  ATH.draw(this.ctx,this.id,p.u,{yaw:(P.yaw??35)+this.yaw-(1-k)*48,pitch:P.pitch,pad:this.pad,lid:!reduce.matches&&b<150?Math.sin(b/150*Math.PI):0,br:reduce.matches?0:ATH.souffle(tp,this.t,EFFORT.has(this.id)),lag:reduce.matches?null:ATH.lag(this.id,tp,this.t)});
  this.tick&&this.tick(p,tp)}
 /* Tourner autour de l'athlète avec le doigt, toucher pour mettre en pause */
 drag(el){let x0=null,y0=0,m=0;el.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;x0=e.clientX;y0=this.yaw;m=0;try{el.setPointerCapture(e.pointerId)}catch(_){}});
  el.addEventListener('pointermove',e=>{if(x0===null)return;const d=e.clientX-x0;m=Math.max(m,Math.abs(d));this.yaw=y0-d*.55;this.dirty=true});
  const up=()=>{x0=null};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
 end(){live.delete(this);this.ro.disconnect()}}
let lastF=0;
function loop(ms){requestAnimationFrame(loop);const d=ms-lastF;if(d<15)return;lastF=ms;if(Q>1.2&&live.size&&d<400){slow=d>34?slow+1:Math.max(0,slow-1);if(slow>45){slow=0;Q=Math.max(1.2,Q-.4);live.forEach(s=>s.size())}}live.forEach(s=>s.step(ms,Math.min(d,60)));thumbs()}
/* Vignettes fixes, dessinées une à une quand elles deviennent visibles */
const TH=new Map(),tq=[];
const tio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){tio.unobserve(e.target);tq.push(e.target)}}),{rootMargin:'300px'});
const TU={el:1,ob:1,ru:1,rp:1,rpa:1,tv:1,re:1,fp:1,bs:1,sru:1,rd:1,fa:1,sd:1,gs:1,bd:1,dbg:1,rt:1,pp2:.6,ci:.7,cm:1,cu:1,ht:0,pf:0,mu:0,mg:0,st:.8,dm:.5,mc:1,ev:1,se:1,mw:1,ec:.8,en:1,bf:1,po:1,cv:0,cop:0,plat:0};
function thumbs(){const c=tq.shift();if(!c)return;if(!c.isConnected)return thumbs();const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2.5),w=Math.round(r.width*d),h=Math.round(r.height*d);if(!w||!h)return;
 c.width=w;c.height=h;const id=c.dataset.th,t=c.dataset.t,k=[id,t,w,h].join(),x=c.getContext('2d');if(TH.has(k)){x.drawImage(TH.get(k),0,0);return}
 if(ATH.draw(x,id,TU[id]??.5,{pad:{x:.03,t:.04,b:.05,min:w<260?200:260}})){const m=document.createElement('canvas');m.width=w;m.height=h;m.getContext('2d').drawImage(c,0,0);TH.set(k,m)}}
const th=(id,t)=>`<canvas data-th="${id}" data-t="${t}" aria-hidden="true"></canvas>`;
const watch=r=>$$('canvas[data-th]',r).forEach(c=>tio.observe(c));

const CK='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const IC={x:'<path d="M6 6l12 12M18 6L6 18"/>',l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>',pause:'<path d="M9 6v12M15 6v12"/>',play:'<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>'};
const ico=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* ---------- Accueil ---------- */
let homeS=null;
/* Profil du bloc : une hauteur par semaine, de l'effort le plus doux au plus dur */
const ALT=[.36,.55,.8,1,.24];
function profile(){const X=i=>i*100+50,Y=a=>82-a*68,p=[[0,Y(.2)],...ALT.map((a,i)=>[X(i),Y(a)]),[500,Y(.12)]];
 let d=`M${p[0]}`;const at=[];for(let i=0;i<p.length-1;i++){const [a,b]=[p[i],p[i+1]],h=(b[0]-a[0])/2;d+=`C${a[0]+h} ${a[1]} ${b[0]-h} ${b[1]} ${b}`;at.push([a,b,h])}
 const yAt=x=>{for(const [a,b] of at)if(x<=b[0]){let lo=0,hi=1;const bx=t=>{const h=(b[0]-a[0])/2,u=1-t;return u*u*u*a[0]+3*u*u*t*(a[0]+h)+3*u*t*t*(b[0]-h)+t*t*t*b[0]};for(let k=0;k<16;k++){const m=(lo+hi)/2;bx(m)<x?lo=m:hi=m}const u=1-lo;return (u*u*u+3*u*u*lo)*a[1]+(3*u*lo*lo+lo*lo*lo)*b[1]}return 100};
 const area=d+'V132H0Z',done=store.get('done',{}),sent=store.get('sent',{});
 const days=(today-start)/864e5,px=Math.max(0,Math.min(500,(days+.5)/7*100+14));
 const dots=W.map((_,w)=>S.map((s,i)=>{const x=w*100+22+i*28,k=keyOf(w,s),ok=sent[k]||Object.values(done[k]||{}).some(Boolean);return [x,yAt(x),ok,w===wk&&i===si]})).flat();
 return {area,d,px,dots}}
function renderHome(){
 const s=S[si],A=adj(wk,s),L=exsOf(),D=store.get('done',{})[keyOf()]||{},n=L.filter(x=>D[x.e]).length,sent=store.get('sent',{});
 if(!hasShort(wk,s))short=false;
 const order=S.map((x,i)=>[i,sOff(wk,x)]).sort((a,b)=>a[1]-b[1]),pr=profile(),lead=(L.find(x=>x.ref&&!D[x.e])||L.find(x=>!D[x.e])||L[0]).e;
 const isDone=i=>{const x=S[i],d=store.get('done',{})[keyOf(wk,x)]||{};return sent[keyOf(wk,x)]||exsOf(wk,x,false).every(e=>d[e.e])};
 const date=dt(wk,sOff(wk,s)),diff=Math.round((date-today)/864e5),when=diff===0?"Aujourd'hui":diff===1?'Demain':lfmt(date).replace(/^./,c=>c.toUpperCase());
 const h=$('home');h.className='view t-'+s.id;
 h.innerHTML=`<header class="hero stagebg"><div class="top"><div class="logo">Vision <b>Coach</b></div><span class="mutei"><b>${W[wk].n}</b> du bloc 1</span></div>
 <div class="days" role="group" aria-label="Séances de la semaine">${order.map(([i])=>`<button data-si="${i}" aria-pressed="${i===si}"><b>${adj(wk,S[i]).sub?adj(wk,S[i]).sh||adj(wk,S[i]).ti:S[i].sh}</b><small>${fmt(dt(wk,sOff(wk,S[i])))}</small>${isDone(i)?`<span class="dn tick on">${CK}</span><span class="sr">faite</span>`:''}</button>`).join('')}</div>
 <h1>${esc(sTi(wk,s))}</h1><p class="when">${when}, ${(short?'25 min':(A.dur||s.dur)).replace('environ ','')}${s.day!==sDay(wk,s)?' (reportée)':''}</p>${canSwap(wk,s)?`<button class="swap" id="swap"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h14l-4-4M20 16H6l4 4"/></svg>${A.alt?s.alt.back:s.alt.go}</button>`:''}
 <div class="cv"><canvas id="hcv" role="img" aria-label="Démonstration : ${esc(byId[lead].n)}"></canvas></div>
 <div class="act">${hasShort(wk,s)?`<div class="seg" role="group" aria-label="Durée"><button data-sh="0" aria-pressed="${!short}">Complète</button><button data-sh="1" aria-pressed="${short}">Courte, 25 min</button></div>`:''}
 <button class="go" id="start">${n===0?'Commencer la séance':n<L.length?`Reprendre (${n} sur ${L.length})`:'Revoir la séance'}</button></div></header>
 <div class="side">${A.note?`<p class="note">${A.note}</p>`:''}
 <section class="list" aria-label="Exercices"><h2>Au programme</h2>
 <details class="warm"><summary>Échauffement, ${short?3:8} min</summary><ul>${warmList(A.warm||s.warm)}</ul></details>
 ${blocks(L).map(b=>`<div class="blk">${b.x.map((x,i)=>{const e=byId[x.e],k=kgOf(x),dn=D[x.e];return `${i?'<div class="link">enchaîne sans repos</div>':''}<button class="row${dn?' done':''}" data-go="${L.indexOf(x)}"><span class="th">${th(x.e,s.id)}</span><span><b>${e.n}</b><span class="q">${nSets(x)}${/\d/.test(x.r)?' × ':' séries '}${x.r.split(' /')[0]} <i>${x.r.includes('/')?'par '+x.r.split('/')[1]+', ':''}${esc(k.m)}</i></span></span><span class="tick${dn?' on':''}">${dn?CK+'<span class="sr">fait</span>':''}</span></button>`}).join('')}${restOf(b)?`<p class="rest">Repos ${restOf(b)}</p>`:''}</div>`).join('')}
 ${!A.sub&&hidOf(s).length?`<div class="back"><span class="mute">Retirés :</span>${hidOf(s).filter(id=>byId[id]).map(id=>`<button class="ghost" data-rs="${id}">Remettre ${byId[id].n}</button>`).join('')}</div>`:''}
 </section>
 <div class="fin"><button class="go" id="fbgo">${sent[keyOf()]?'Compléter mon retour':'Envoyer mon retour au coach'}</button>${sent[keyOf()]?`<p class="mute">${sentTxt(sent[keyOf()])}</p>`:''}</div>
 <section class="bloc" aria-label="Bloc 1"><div class="hd"><h2>Bloc 1</h2><span class="mute">5 semaines</span></div>
 <p class="wtx">${W[wk].n} : ${W[wk].txt.charAt(0).toLowerCase()+W[wk].txt.slice(1).replace(' · ',', ')}</p>
 <div class="prof"><svg viewBox="0 0 500 132" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="pc"><rect width="${pr.px}" height="132"/></clipPath></defs><path d="${pr.area}" fill="#e6e8ed"/><path d="${pr.area}" fill="var(--tint)" clip-path="url(#pc)"/><path d="${pr.d}" fill="none" stroke="#15161a" stroke-width="3" vector-effect="non-scaling-stroke" clip-path="url(#pc)"/></svg>
 ${pr.dots.map(([x,y,ok,c])=>`<i style="position:absolute;left:${x/5}%;top:${y}px;width:${c?17:12}px;height:${c?17:12}px;margin:${c?-8.5:-6}px;border-radius:50%;background:${c?'var(--ora)':ok?'#15161a':'#fff'};border:2.5px solid #15161a"></i>`).join('')}
 <div class="wk" role="group" aria-label="Semaines">${W.map((w,i)=>`<button data-wk="${i}" aria-pressed="${i===wk}"><span>${w.n}</span><small>${sfmt(dt(i,0))}</small></button>`).join('')}</div></div></section><div style="height:28px"></div></div>`;
 $$('[data-si]',h).forEach(b=>b.onclick=()=>{si=+b.dataset.si;renderHome()});
 $$('[data-wk]',h).forEach(b=>b.onclick=()=>{wk=+b.dataset.wk;const y=scrollY;renderHome();scrollTo(0,y)});
 $$('[data-sh]',h).forEach(b=>b.onclick=()=>{short=b.dataset.sh==='1';renderHome()});
 $$('[data-go]',h).forEach(b=>b.onclick=()=>openPlay(+b.dataset.go));
 $$('[data-rs]',h).forEach(b=>b.onclick=()=>{const a=store.get('hidden',{});a[s.id]=(a[s.id]||[]).filter(x=>x!==b.dataset.rs);store.set('hidden',a);const y=scrollY;renderHome();scrollTo(0,y)});
 if($('swap'))$('swap').onclick=()=>{const a=store.get('swap',{});a[baseKey(wk,s)]=!A.alt;store.set('swap',a);renderHome();$('swap').focus({focusVisible:false})};
 $('start').onclick=()=>{const i=L.findIndex(x=>!D[x.e]);openPlay(i<0?0:i)};
 $('fbgo').onclick=()=>openPlay(L.length);
 const old=homeS;if(old)old.end();homeS=new Scene($('hcv'),{pad:{x:.04,t:.04,b:.08,min:330}});homeS.set(lead,s.id);if(old&&old.id===lead){homeS.in=1;homeS.t=old.t}homeS.drag($('hcv').parentNode);
 watch(h)}
const warmList=w=>w.replace(/\.$/,'').split(/, (?:puis )?(?![^(]*\))/).map(t=>`<li>${t}</li>`).join('');

/* ---------- Séance plein écran ---------- */
/* Ce que fait l'athlète à chaque phase de l'animation : aller, tenue, retour, tenue */
const PH={_:['Descends','Pause','Monte',''],pull:['Tire','Tiens','Relâche',''],up:['Monte','Tiens','Redescends',''],hold:['Tiens','Tiens','Tiens','Tiens']};
Object.assign(PH,{ru:PH.pull,rp:PH.pull,rpa:PH.pull,tv:PH.pull,re:PH.pull,fp:PH.pull,tr:['Tire','Tiens','Redescends',''],trl:['Tire','Tiens','Redescends',''],trs:['Tire','Tiens','Redescends',''],trp:['Tire','Tiens','Redescends',''],cu:PH.up,dm:['Pousse','','Redescends',''],el:PH.up,ob:PH.up,ci:PH.up,cm:PH.up,st:PH.up,ht:['Descends','','Monte','Serre'],pf:['Descends','','Monte','Serre'],
 pl:PH.hold,eq:PH.hold,plat:['Descends','','Monte','Tiens'],cop:['Descends','','Monte','Tiens'],se:['Va toucher loin','','Reviens',''],ev:['Tourne vers l\'extérieur','','Reviens',''],mw:['Écarte','','Ramène',''],dbg:['Allonge','','Reviens',''],bd:['Allonge','Tiens','Reviens',''],pal:['Pousse','Tiens','Ramène',''],sc:['Marche','Marche','Marche','Marche'],cv:['Creuse le dos','','Enroule',''],rt:['Ouvre','','Referme',''],mc:['Avance le genou','','Reviens',''],h90:['Bascule','','Bascule','']});
function tempoUI(el){let last='',lid='';return function(p,tp){const L=PH[this.id]||PH._,seg=tp.map((t,i)=>[t,L[i],i]).filter(x=>x[1]&&x[0]>=.5);
 if(lid!==this.id){lid=this.id;last='';el.innerHTML=`<b></b><div>${seg.map(([t,,i])=>`<i data-i="${i}" style="flex:${t}"></i>`).join('')}</div>`}
 const c=seg.find(x=>x[2]===p.i),b=el.firstChild;if(c){const s=c[1]===L[(p.i+1)%4]?'':` ${String(Math.round(c[0]*10)/10).replace('.',',')} s`,t=c[1]+s;if(t!==last){last=t;b.textContent=t}}
 $$('i',el).forEach(i=>i.style.setProperty('--k',+i.dataset.i<p.i?1:+i.dataset.i===p.i?p.k.toFixed(3):0))}}
let playS=null;
function openPlay(i){pi=i;if(location.hash!=='#seance')location.hash='seance';else renderPlay()}
function sceneHtml(id){return `<div class="scene" id="${id}"><canvas></canvas><button class="ico pp" aria-label="Mettre l'animation en pause">${ico(reduce.matches?'play':'pause')}</button><div class="tempo" aria-hidden="true"></div></div>`}
function bindScene(el){const sc=new Scene(el.querySelector('canvas'),{pad:{x:.05,t:.05,b:.2,min:330}});sc.tick=tempoUI(el.querySelector('.tempo'));sc.drag(el);const b=el.querySelector('.pp');b.onclick=()=>{sc.paused=!sc.paused;b.innerHTML=ico(sc.paused?'play':'pause');b.setAttribute('aria-label',sc.paused?"Relancer l'animation":"Mettre l'animation en pause")};
 if(!ATH.init()){sc.on=false;el.querySelector('.tempo').innerHTML="<b>Animation indisponible sur cet appareil</b>"}return sc}
function renderPlay(){
 const s=S[si],L=exsOf(),key=keyOf(),A=adj(wk,s),el=$('play');plays=L;pi=Math.max(0,Math.min(pi,L.length));
 el.className='play t-'+s.id;
 el.innerHTML=`<div class="bar"><button class="ico" id="px" aria-label="Fermer la séance">${ico('x')}</button><div class="steps">${L.map((x,i)=>`<button data-p="${i}" aria-label="${esc(byId[x.e].n)}"><i></i></button>`).join('')}<button data-p="${L.length}" aria-label="Retour au coach"><i></i></button></div></div>
 ${sceneHtml('pscene')}
 <div class="sheet"><div class="pager" id="pager">${L.map((x,i)=>pageHtml(x,i,L,key)).join('')}${endHtml(s,key)}</div>
 <div class="foot"><button class="ico" id="pp" aria-label="Exercice précédent">${ico('l')}</button><button class="go" id="pdo"></button><button class="ico" id="pn" aria-label="Exercice suivant">${ico('r')}</button></div></div>`;
 if(playS)playS.end();playS=bindScene($('pscene'));
 $('px').onclick=closeTop;
 const pg=$('pager');
 $$('[data-p]',el).forEach(b=>b.onclick=()=>goTo(+b.dataset.p));
 $('pp').onclick=()=>goTo(pi-1);$('pn').onclick=()=>goTo(pi+1);
 let raf=0;pg.addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{const i=Math.round(pg.scrollLeft/pg.clientWidth);if(i!==pi&&(!pg.dataset.to||+pg.dataset.to===i)){pi=i;delete pg.dataset.to;sync()}})});
 L.forEach((x,i)=>bindLog(x,pg.children[i],key));
 bindEnd(s,key,L);
 $$('[data-rm]',el).forEach(b=>b.onclick=()=>{const a=store.get('hidden',{});a[s.id]=[...new Set([...(a[s.id]||[]),b.dataset.rm])];store.set('hidden',a);renderPlay()});
 $('pdo').onclick=()=>{const x=plays[pi];if(!x){sendNow(s,key,L);return}
  const D=store.get('done',{})[key]||{},v=!D[x.e];const p=pg.children[pi],cur=p._val&&p._val();if(v&&cur&&cur.trim())put('log',key,x.e,cur);
  put('done',key,x.e,v);navigator.vibrate?.(v?14:0);sync();
  if(v){const D2=store.get('done',{})[key];let n=L.findIndex((y,j)=>j>pi&&!D2[y.e]);if(n<0)n=L.findIndex(y=>!D2[y.e]);if(n<0)n=L.length;setTimeout(()=>goTo(n),260)}};
 pg.scrollLeft=pi*pg.clientWidth;sync()}
function goTo(i){i=Math.max(0,Math.min(i,plays.length));const pg=$('pager');pi=i;pg.dataset.to=i;pg.scrollTo({left:i*pg.clientWidth,behavior:reduce.matches?'auto':'smooth'});sync()}
function sync(){const key=keyOf(),D=store.get('done',{})[key]||{},x=plays[pi],s=S[si],el=$('play');
 $$('.steps button',el).forEach((b,i)=>{b.classList.toggle('c',i===pi);b.classList.toggle('d',i<plays.length?!!D[plays[i].e]:!!store.get('sent',{})[key]);b.toggleAttribute('aria-current',i===pi)});
 $$('.pg',el).forEach((p,i)=>p.inert=i!==pi);
 const d=$('pdo'),on=x&&D[x.e];d.classList.toggle('ok',!!on);d.setAttribute('aria-pressed',String(!!on));
 d.innerHTML=x?(on?CK+' Fait':'Fait'):(store.get('sent',{})[key]?'Renvoyer mon retour':'Envoyer au coach');
 $('pp').disabled=pi===0;$('pn').disabled=pi===plays.length;
 $('pscene').querySelector('.tempo').hidden=!x;$('pscene').querySelector('canvas').setAttribute('role','img');$('pscene').querySelector('canvas').setAttribute('aria-label',x?'Démonstration : '+byId[x.e].n:'Fin de séance');
 playS.set(x?x.e:'win',s.id);
 if(!x){const left=plays.filter(y=>!D[y.e]).length;$('endt').textContent=left?(left===1?'Il reste 1 exercice':`Il reste ${left} exercices`):'Séance terminée'}}
function pageHtml(x,i,L,key){const e=byId[x.e],k=kgOf(x),[r,per]=x.r.split(' /'),b=blocks(L).find(b=>b.x.includes(x)),j=b.x.indexOf(x),nx=b.x[j+1],rs=restOf(b),pv=lastLog(x.e);
 const then=nx?`Enchaîne sans repos avec ${byId[nx.e].n.charAt(0).toLowerCase()+byId[nx.e].n.slice(1)}`:j>0?`Repos ${rs}, puis reviens à ${byId[b.x[0].e].n.charAt(0).toLowerCase()+byId[b.x[0].e].n.slice(1)}`:rs?`Repos ${rs} entre les séries`:'';
 return `<section class="pg" aria-label="${esc(e.n)}"><h2>${e.n}</h2><p class="mus">${e.m}</p>
 <div class="big"><div><b>${/\d/.test(r)?nSets(x)+' × '+r:nSets(x)}</b><small>${!/\d/.test(r)?'séries '+r:x.tour?'tours × reps':'séries × reps'}${per?', par '+per:''}</small></div><div><b class="${k.m.length>9?'s':k.m.length>6?'m':''}">${esc(k.m)}</b><small>${esc(k.n||'charge prévue')}</small></div><div><b>${rirOf(x).split(' (')[0]}</b><small>${(rirOf(x).match(/\((.*)\)/)||[0,'RIR'])[1]}</small></div></div>
 <div class="log" data-log="${x.e}"></div>
 ${then?`<p class="then">${then}</p>`:''}
 ${pv?`<p class="prev">Dernière fois (${pv[0]}) : <b>${esc(pv[1])}</b></p>`:''}
 <details class="tech"><summary>Technique</summary><ul>${e.c.map(c=>`<li>${c}</li>`).join('')}</ul><p>Tempo ${x.t}</p><p>Si ça gêne : ${e.alt.charAt(0).toLowerCase()+e.alt.slice(1)}</p>${adj(wk,S[si]).sub?'':`<button class="lnk" data-rm="${x.e}">Retirer de la séance</button>`}</details></section>`}
function bindLog(x,pg,key){const box=pg.querySelector('[data-log]');let o=parseLog((store.get('log',{})[key]||{})[x.e],x);
 const val=()=>o.free!=null?o.free:joinLog(o);pg._val=val;
 const save=()=>put('log',key,x.e,val());
 const draw=()=>{const id=`lg_${key}_${x.e}`;
  if(o.free!=null){box.innerHTML=`<div class="lh"><h3><label for="${id}">Mon résultat</label></h3><button class="lnk">Saisie rapide</button></div><input class="free" id="${id}" value="${esc(o.free)}" placeholder="28 kg : 12, 11, 10">`;
   box.querySelector('input').oninput=e=>{o.free=e.target.value;save()};
   box.querySelector('.lnk').onclick=()=>{const p=parseLog(o.free,x);o=p.free!=null?{load:preW(x.w),reps:(o.free.split(':')[1]||'').match(/\d+/g)||[]}:p;draw()};return}
  const kg=/\d\s*kg$/.test(o.load),n=Math.max(sets(x),o.reps.length);
  box.innerHTML=`<div class="lh"><h3>Mon résultat</h3><button class="lnk">Écrire librement</button></div>
  <div class="load">${kg?`<button data-d="-1" aria-label="Moins 1 kg">−</button><output aria-live="polite">${esc(o.load)}</output><button data-d="1" aria-label="Plus 1 kg">+</button>`:`<span class="fix">${esc(o.load==='PDC'?'Poids du corps':o.load)}</span>`}</div>
  <div class="reps">${Array.from({length:n},(_,i)=>`<label><input id="${id}_${i}" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" enterkeyhint="${i<n-1?'next':'done'}" value="${esc(o.reps[i]||'')}" placeholder="${/^\d/.test(x.r)?x.r.split(' /')[0].split('-').pop():'–'}">Série ${i+1}</label>`).join('')}</div>`;
  box.querySelector('.lnk').onclick=()=>{o={free:joinLog(o)};draw();box.querySelector('input').focus()};
  $$('[data-d]',box).forEach(b=>b.onclick=()=>{o.load=stepKg(o.load,+b.dataset.d);box.querySelector('output').textContent=o.load;save()});
  $$('input',box).forEach((f,i,F)=>{f.oninput=()=>{f.value=f.value.replace(/\D/g,'');for(let k=0;k<F.length;k++)o.reps[k]=F[k].value;save()};
   f.onfocus=()=>f.select();f.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();F[i+1]?F[i+1].focus():f.blur()}}})};
 draw()}

/* ---------- Fin de séance et envoi au coach ---------- */
const FEEL=['Facile','Comme prévu','Trop dur','Une douleur'];
function endHtml(s,key){const L=store.get('log',{})[key]||{};return `<section class="pg" aria-label="Retour au coach"><h2 id="endt">Séance terminée</h2><p class="mus">Ton coach lit ce retour ce soir et ajuste la suite.</p>
 <div class="chips" style="margin-top:16px">${FEEL.map(f=>`<button class="chip" data-f="${f}">${f}</button>`).join('')}</div>
 <label class="sr" for="fb_${key}">Mon ressenti</label><textarea id="fb_${key}" placeholder="Énergie, douleur, séries ratées…">${esc(L._fb||'')}</textarea>
 <p class="st" id="cpd" role="status"></p><textarea id="cpbox" aria-label="Retour en texte" readonly hidden></textarea></section>`}
function bindEnd(s,key){const t=$('fb_'+key),mark=()=>$$('[data-f]',$('play')).forEach(b=>b.setAttribute('aria-pressed',String(t.value.includes(b.dataset.f))));
 t.oninput=()=>{put('log',key,'_fb',t.value);mark()};
 $$('[data-f]',$('play')).forEach(b=>b.onclick=()=>{const f=b.dataset.f;t.value=t.value.includes(f)?t.value.replace(new RegExp(f+'\\.?\\s*'),'').trim():(t.value.trim()+(t.value.trim()&&!/[.!?]$/.test(t.value.trim())?'. ':t.value.trim()?' ':'')+f+'. ');put('log',key,'_fb',t.value);mark()});
 mark();const at=store.get('sent',{})[key];if(at)$('cpd').textContent=sentTxt(at)}
const sentTxt=t=>'Envoyé le '+new Date(t).toLocaleString('fr-FR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'.';
function sendNow(s,key,L){const lg=store.get('log',{})[key]||{},fb=lg._fb||'',A=adj(wk,s),D=store.get('done',{})[key]||{};
 const v=x=>(lg[x.e]||'').trim(),nm=x=>exName(A,x),off=sOff(wk,s);
 const txt=`${sTi(wk,s)} (${sDay(wk,s)} ${fmt(dt(wk,off))}, semaine ${wk+1})${short?', version courte':''}\n`+L.map(x=>`- ${nm(x)} : ${v(x)||(D[x.e]?'fait':'—')}`).join('\n')+`\nRessenti : ${fb||'—'}`;
 sendFeedback(key,txt,{semaine:wk+1,seance:s.id+(A.sub?'_sub':''),titre:sTi(wk,s),date:fmt(dt(wk,off)),court:short,
  exercices:Object.fromEntries(L.map(x=>[nm(x),v(x)||(D[x.e]?'fait':'')])),
  prevu:Object.fromEntries(L.map(x=>[nm(x),`${nSets(x)} × ${x.r} · ${x.w}${x.wx?' '+x.wx:''} · RIR ${rirOf(x)}`])),ressenti:fb})}
/* Firebase Firestore, REST */
const FB={p:'vision-coach-3f660',k:'AIzaSyBM34ssRDsF4kK-0R1yyhr_CTfLZSf42Q0'},FSB=`https://firestore.googleapis.com/v1/projects/${FB.p}/databases/(default)/documents/`;
function fsVal(v){if(typeof v==='string')return{stringValue:v};if(typeof v==='number')return{integerValue:String(v)};if(typeof v==='boolean')return{booleanValue:v};
 if(v&&typeof v==='object')return{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fsVal(x)]))}};return{nullValue:null}}
async function sendFeedback(key,txt,doc){const bt=$('pdo'),cp=$('cpd');bt.disabled=true;bt.textContent='Envoi…';
 const data=Object.assign({cle:key,ts:new Date().toISOString(),source:location.protocol==='https:'&&!/claude/.test(location.hostname)?'app':'claude'},doc);
 try{const r=await fetch(`${FSB}retours?key=${FB.k}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,fsVal(v)]))})});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const all=store.get('sent',{});all[key]=data.ts;store.set('sent',all);cp.textContent=sentTxt(data.ts);navigator.vibrate?.(20)
 }catch(e){try{await navigator.clipboard.writeText(txt);cp.textContent="L'envoi n'est pas passé. Ton retour est copié : colle-le dans le chat, ou réessaie avec du réseau."}
  catch(e2){const t=$('cpbox');t.hidden=false;t.value=txt;t.select();cp.textContent="L'envoi n'est pas passé. Copie ce texte dans le chat, ou réessaie avec du réseau."}}
 bt.disabled=false;sync()}

/* ---------- Carnet sauvegardé en ligne (document /carnets/{code}) ---------- */
function syncCode(){let c=localStorage.getItem('cm_code');if(!c){const a=new Uint8Array(15);crypto.getRandomValues(a);c='VC'+[...a].map(x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('');localStorage.setItem('cm_code',c)}return c}
function snap(){const o={};SYNCK.forEach(k=>o[k]=store.get(k,{}));return o}
function applySnap(o){SYNCK.forEach(k=>{if(o&&o[k]!=null)localStorage.setItem('cm_'+k,JSON.stringify(o[k]))})}
function mergeSnap(a,b){const out={};SYNCK.forEach(k=>{const x=a[k]||{},y=b[k]||{};if(k==='hidden'){out[k]=Object.keys(x).length?x:y;return}
 const r=JSON.parse(JSON.stringify(y));for(const kk in x){if(r[kk]&&typeof x[kk]==='object'&&!Array.isArray(x[kk])){for(const f in x[kk]){if(x[kk][f]!==''&&x[kk][f]!=null)r[kk][f]=x[kk][f]}}else if(x[kk]!==''&&x[kk]!=null)r[kk]=x[kk]}out[k]=r});return out}
let syncT=null,syncState='';
function syncSoon(){clearTimeout(syncT);syncT=setTimeout(pushSync,1500)}
async function pushSync(){try{const ts=localStorage.getItem('cm_mtime')||String(Date.now());
 const r=await fetch(`${FSB}carnets/${syncCode()}?key=${FB.k}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({fields:{data:{stringValue:JSON.stringify(snap())},ts:{integerValue:ts}}})});
 if(!r.ok)throw 0;localStorage.setItem('cm_synced',ts);syncState='ok'}catch(e){syncState='off'}showSync()}
async function pullSync(merge){try{const r=await fetch(`${FSB}carnets/${syncCode()}?key=${FB.k}`);
 /* Un carnet vide n'est envoyé qu'à la première note */
 if(r.status===404){if(localStorage.getItem('cm_mtime'))await pushSync();else{syncState='ok';showSync()}return}if(!r.ok)throw 0;const d=await r.json();
 const rts=+(d.fields.ts.integerValue||0),remote=JSON.parse(d.fields.data.stringValue||'{}'),lts=+(localStorage.getItem('cm_mtime')||0);
 if(merge){applySnap(mergeSnap(snap(),remote));localStorage.setItem('cm_mtime',String(Date.now()));await pushSync()}
 else if(rts>lts){applySnap(remote);localStorage.setItem('cm_mtime',String(rts));localStorage.setItem('cm_synced',String(rts));syncState='ok'}
 else if(lts>rts)await pushSync();else{syncState='ok';showSync();return}
 if(location.hash!=='#seance')route()}catch(e){syncState='off';showSync()}}
function showSync(){const el=$('sync');if(!el)return;const c=syncCode();
 el.innerHTML=`<div class="hd"><h3>Sauvegarde en ligne</h3><b style="color:${syncState==='ok'?'var(--ok)':'var(--mute)'}">${syncState==='ok'?'Activée':syncState==='off'?'Hors ligne':'Connexion…'}</b></div>
 <p class="mute" style="margin-top:6px">Garde ce code pour retrouver ton carnet sur un autre appareil.</p><code>${c.replace(/(.{4})/g,'$1 ').trim()}</code>
 <details><summary>J'ai déjà un code</summary><div class="join"><input id="lnk" placeholder="VC…" aria-label="Code de sauvegarde" autocapitalize="none" autocomplete="off"><button class="go" id="lnkb">Relier</button></div><p class="st" id="lnks" role="status"></p></details>`;
 $('lnkb').onclick=()=>{const v=$('lnk').value.replace(/\s/g,'');if(/^VC[a-z0-9]{15,}$/.test(v)){localStorage.setItem('cm_code',v);syncState='';pullSync(true)}else $('lnks').textContent='Ce code n\'est pas complet. Il commence par VC et compte 17 caractères.'}}

/* ---------- Bibliothèque ---------- */
const GR=['Tous','Pecs','Dos','Épaules','Bras','Jambes','Mollets et proprioception','Hanches et gainage','Mobilité'];
const EQ=['Haltères','Banc','Élastiques','Kettlebell','Poids du corps','Tapis','Marche','Mur'];
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let fg='Tous',fe=new Set(),fq='',libS=null;
function renderLib(){const el=$('lib');
 if(!el.firstChild){el.innerHTML=`<div class="pad"><div class="logo">Vision <b style="color:#e8420a">Coach</b></div><h1>Bibliothèque</h1><input class="find" id="q" type="search" placeholder="Un exercice, un muscle…" aria-label="Chercher un exercice ou un muscle"></div><div class="stick"><div class="scr" id="fg" role="group" aria-label="Groupe musculaire"></div></div><details class="eqf"><summary id="eqs">Mon matériel</summary><div class="chips" id="fe"></div></details><p class="cnt" id="cnt" role="status"></p><div class="grid" id="grid"></div>`;
  $('q').oninput=e=>{fq=e.target.value;libGrid()};
  $('fg').innerHTML=GR.map((g,i)=>`<button class="chip" id="g${i}">${g==='Mollets et proprioception'?'Mollets, équilibre':g}</button>`).join('');
  $('fe').innerHTML=EQ.map((g,i)=>`<button class="chip" id="e${i}">${g}</button>`).join('');
  GR.forEach((g,i)=>$('g'+i).onclick=()=>{fg=g;libGrid();$('g'+i).scrollIntoView({inline:'center',block:'nearest',behavior:reduce.matches?'auto':'smooth'})});
  EQ.forEach((g,i)=>$('e'+i).onclick=()=>{fe.has(g)?fe.delete(g):fe.add(g);libGrid()});libGrid()}}
function libGrid(){GR.forEach((g,i)=>$('g'+i).setAttribute('aria-pressed',String(g===fg)));EQ.forEach((g,i)=>$('e'+i).setAttribute('aria-pressed',String(fe.has(g))));
 $('eqs').textContent=fe.size?'Matériel : '+[...fe].join(', '):'Filtrer par matériel';
 const q=norm(fq.trim()),l=EX.filter(e=>!e.eq.includes('Barre')&&(fg==='Tous'||e.g===fg)&&[...fe].every(x=>e.eq.includes(x))&&(!q||norm(e.n+' '+e.m+' '+e.g).includes(q)));
 $('cnt').textContent=l.length?`${l.length} exercice${l.length>1?'s':''}`:'Aucun exercice avec ces filtres. Retire un filtre ou change de mot.';
 $('grid').innerHTML=l.map(e=>`<button class="card t-${GT[e.g]}" data-x="${e.id}"><span class="im">${th(e.id,GT[e.g])}</span><b>${e.n}</b><small>${e.m}</small></button>`).join('');
 $$('[data-x]',$('grid')).forEach(b=>b.onclick=()=>{location.hash='ex-'+b.dataset.x});watch($('grid'))}
function renderFiche(id){const e=byId[id],el=$('fiche'),t=GT[e.g];el.className='play t-'+t;
 el.innerHTML=`<div class="bar"><button class="ico" id="fx" aria-label="Fermer la fiche">${ico('x')}</button></div>${sceneHtml('fscene')}<div class="sheet"><div class="ficheb"><h2>${e.n}</h2><p class="mute">${e.m}</p><p>${e.why}</p><h3>Bien le faire</h3><ul>${e.c.map(c=>`<li>${c}</li>`).join('')}</ul><h3>Si ça gêne</h3><p>${e.alt}</p><h3>Matériel</h3><p>${e.eq.join(', ')}</p></div></div>`;
 if(libS)libS.end();libS=bindScene($('fscene'));libS.set(id,t);$('fscene').querySelector('canvas').setAttribute('role','img');$('fscene').querySelector('canvas').setAttribute('aria-label','Démonstration : '+e.n);$('fx').onclick=closeTop}

/* ---------- Carnet ---------- */
let carS=null;
function carRows(s){const log=store.get('log',{}),H=hidOf(s);
 const rows=s.ex.filter(x=>!H.includes(x.e)).map(x=>({x,n:byId[x.e].n,l:W.map((w,i)=>{const v=((log[baseKey(i,s)]||{})[x.e]||'').trim();return v&&!/:$/.test(v)?[w.n,v]:null}).filter(Boolean)}));
 W.forEach((w,i)=>{const A=adj(i,s);if(A.sub&&!A.alt)A.ex.filter(x=>!rows.some(r=>r.x.e===x.e)).forEach(x=>{const v=((log[baseKey(i,s)]||{})[x.e]||'').trim();if(v&&!/:$/.test(v))rows.push({x,n:exName(A,x),l:[[w.n,v]]})})});
 /* Séance de rechange : ses exercices s'ajoutent, un exercice commun garde une seule fiche */
 if(s.alt)s.alt.ex.forEach(x=>W.forEach((w,i)=>{const v=((log[altKey(i,s)]||{})[x.e]||'').trim();if(!v||/:$/.test(v))return;
  let r=rows.find(r=>r.x.e===x.e);if(!r)rows.push(r={x,n:byId[x.e].n,l:[]});r.l.push([w.n,v])}));
 return {rows,fb:W.flatMap((w,i)=>[baseKey(i,s),altKey(i,s)].map(k=>{const v=((log[k]||{})._fb||'').trim();return v?[w.n,v]:null})).filter(Boolean)}}
function renderCar(){if(carS===null)carS=si;const s=S[carS],D=carRows(s),el=$('car');el.className='view page t-'+s.id;
 const line=([w,v])=>{const p=v.match(/^([^:]*):(.*)$/);return p?`<div class="ln"><span>${w}</span><b>${esc(p[1].trim())}</b><i>${esc(p[2].trim())}</i></div>`:`<div class="ln f"><span>${w}</span><i>${esc(v)}</i></div>`};
 el.innerHTML=`<div class="pad"><div class="logo">Vision <b style="color:#e8420a">Coach</b></div><h1>Carnet</h1><div class="seg g" role="group" aria-label="Séance">${S.map((x,i)=>`<button data-cs="${i}" aria-pressed="${i===carS}">${x.sh}</button>`).join('')}</div>
 <div style="margin-top:18px">${D.rows.map(r=>`<div class="cr"><span class="th">${th(r.x.e,s.id)}</span><div><h3>${esc(r.n)}</h3>${r.l.length?r.l.map(line).join(''):`<p class="mute">Rien de noté. Prévu : ${esc(r.x.w.split(',')[0])}</p>`}</div></div>`).join('')}</div>
 ${D.fb.length?`<h2 style="margin:26px 0 8px">Ressenti</h2>${D.fb.map(x=>`<p style="margin-top:6px"><b>${x[0]}</b> ${esc(x[1])}</p>`).join('')}`:''}
 <button class="ghost" id="ccopy" style="margin-top:22px;width:100%">Copier tout le carnet</button><p class="st" id="ccpd" role="status"></p><textarea id="ccbox" readonly hidden aria-label="Carnet en texte"></textarea></div><div class="sync" id="sync"></div>`;
 $$('[data-cs]',el).forEach(b=>b.onclick=()=>{carS=+b.dataset.cs;renderCar()});
 $('ccopy').onclick=async()=>{const txt=['Carnet de charges, bloc 1'].concat(S.map(s=>{const d=carRows(s);return `\n${s.ti}\n`+d.rows.map(r=>`- ${r.n} (prévu ${r.x.w}) : ${r.l.length?r.l.map(x=>x.join(' ')).join(' | '):'pas noté'}`).join('\n')+(d.fb.length?`\nRessenti : ${d.fb.map(x=>x.join(' ')).join(' | ')}`:'')})).join('\n');
  try{await navigator.clipboard.writeText(txt);$('ccpd').textContent='Carnet copié.'}catch(e){const t=$('ccbox');t.hidden=false;t.value=txt;t.select();$('ccpd').textContent='Sélectionne le texte ci-dessous et copie-le.'}};
 watch(el);showSync()}

/* ---------- Navigation : chaque écran a son adresse, le bouton retour d'Android referme la séance ---------- */
let cur='',inApp=false;
function closeTop(){inApp?history.back():location.hash=cur}
function route(){const h=location.hash.slice(1),ex=/^ex-/.test(h)&&byId[h.slice(3)]?h.slice(3):null,play=h==='seance';
 const v=ex||h==='bibliotheque'?'lib':h==='carnet'?'car':'home',same=!$(v).hidden&&$(v).firstChild,was=cur;cur=v==='lib'?'bibliotheque':v==='car'?'carnet':'seances';
 for(const k of ['home','lib','car']){$(k).hidden=k!==v;$('t-'+k).setAttribute('aria-current',String(k===v))}
 const over=ex||play,y=scrollY;
 if(!play&&playS){playS.end();playS=null;$('play').innerHTML=''}if(!ex&&libS){libS.end();libS=null;$('fiche').innerHTML=''}
 $('play').hidden=!play;$('fiche').hidden=!ex;document.body.classList.toggle('lock',!!over);
 for(const k of ['home','lib','car'])$(k).inert=!!over;
 if(homeS)homeS.on=v==='home'&&!over;
 if(v==='home'&&!(play&&same))renderHome();if(v==='lib')renderLib();if(v==='car')renderCar();
 if(homeS)homeS.on=v==='home'&&!over;
 if(play)renderPlay();if(ex)renderFiche(ex);
 const f=play?$('px'):ex?$('fx'):null;if(f)f.focus({focusVisible:false});
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',play||v==='home'?TINT[S[si].id]:ex?TINT[GT[byId[ex].g]]:'#ffffff');
 scrollTo(0,same&&was===cur?y:0)}
addEventListener('hashchange',()=>{inApp=true;route()});
addEventListener('keydown',e=>{if($('play').hidden||/INPUT|TEXTAREA/.test(e.target.tagName)){if(e.key==='Escape'&&!$('fiche').hidden)closeTop();return}if(e.key==='ArrowRight')goTo(pi+1);if(e.key==='ArrowLeft')goTo(pi-1);if(e.key==='Escape')closeTop()});
addEventListener('resize',()=>{const p=$('pager');if(p)p.scrollLeft=pi*p.clientWidth});
ATH.onLost(()=>{TH.clear();setTimeout(()=>{live.forEach(s=>s.dirty=true)},300)});
route();requestAnimationFrame(loop);pullSync(false);
