/* ============================================================
   Courbes de progression (onglet Carnet). Rien n'est enregistré ici : tout est relu dans cm_log.
   Un point par semaine : la meilleure série. Avec des kilos, sa hauteur combine charge et reps
   (formule d'Epley : charge × (1 + reps / 30)) ; au poids du corps ou à l'élastique, ce sont les reps.
   ============================================================ */
const DELOAD=W.length-1;
const kgLoad=l=>{const n=numLoad(l);return n&&!/PDC|poids du corps/i.test(n.pre)?n.v:null};
/* r = une ligne de carRows : l contient [semaine, note] */
function serie(r){const all=[];r.l.forEach(([n,v])=>{const w=W.findIndex(x=>x.n===n);parseSets(v).sets.filter(s=>s.r>0).forEach(s=>all.push({w,l:s.l,r:s.r,kg:kgLoad(s.l)}))});
 const kg=all.length>0&&all.every(p=>p.kg!=null),val=p=>kg?p.kg*(1+p.r/30):p.r,by=new Map();
 all.forEach(p=>{p.y=val(p);const b=by.get(p.w);if(!b||p.y>b.y)by.set(p.w,p)});
 return {kg,val,pts:[...by.values()].sort((a,b)=>a.w-b.w)}}
/* Prochain objectif, à la charge prévue : le plus petit nombre de reps de la fourchette qui dépasse la meilleure
   série précédente (une rep de plus à charge égale). Absent si la fourchette ne le permet pas. */
function cible(r,s,D){const z=D.pts[D.pts.length-1];if(!z)return null;
 for(let w=z.w+1;w<DELOAD;w++){if(dt(w,sOff(w,s))<today)continue;const x=exsOf(w,s,false).find(x=>x.e===r.x.e);if(!x)continue;
  const [a,b=a]=x.r.split(' /')[0].split('-').map(Number),t={w,l:planLoad(x)};t.kg=kgLoad(t.l);if(!b||D.kg!==(t.kg!=null)||!D.kg&&t.l!==z.l)return null;
  for(t.r=a;t.r<=b;t.r++){t.y=D.val(t);if(t.y>z.y+1e-9)return t}return null}
 return null}
/* Bilan entre le premier et le dernier point comparables, hors semaine allégée. Une rep de moins reste « stable ». */
function bilan(D){const P=D.pts.filter(p=>p.w!==DELOAD),b=P[P.length-1],a=P.find(p=>D.kg||p.l===b.l);if(!b||a===b)return null;
 const q=b.y/a.y-1,d=b.r-a.r,rp=n=>`${n} rep${n>1?'s':''}`,s=q>.015?'up':q<-.04?'down':'flat';
 const dk=D.kg?Math.round((b.kg-a.kg)*10)/10:0,sg=n=>(n>0?'+':'−')+String(Math.abs(n)).replace('.',',');
 const t=dk?`${sg(dk)} kg${d?` et ${sg(d)} rep${Math.abs(d)>1?'s':''}`:', mêmes reps'}`:d?`${d>0?'+':'−'}${rp(Math.abs(d))}, même charge`:'Même charge, mêmes reps';
 return {s,t:`${t} depuis ${W[a.w].n}`,b:s==='flat'?'Stable':D.kg?`${sg(Math.round(q*100))} %`:`${sg(d)} rep${Math.abs(d)>1?'s':''}`}}
function courbe(D,T){const n=W.length,X=w=>(w+.5)/n*500,all=T?[...D.pts,T]:D.pts,ys=all.map(p=>p.y),lo0=Math.min(...ys),hi0=Math.max(...ys);
 /* Échelle : au moins 20 % d'amplitude, pour qu'une rep de plus ne ressemble pas à un exploit */
 const pad=Math.max(0,(hi0*.2-(hi0-lo0))/2),lo=lo0-pad,hi=hi0+pad,Y=y=>84-(y-lo)/(hi-lo||1)*66,at=p=>`${X(p.w)} ${Y(p.y).toFixed(1)}`;
 /* Un autre élastique ou un lest : les reps ne se comparent plus, la ligne s'interrompt */
 const G=[];D.pts.forEach(p=>{const g=G[G.length-1];g&&(D.kg||g[0].l===p.l)?g.push(p):G.push([p])});
 const z=D.pts[D.pts.length-1],col=w=>{const p=D.pts.find(p=>p.w===w),t=!p&&T&&T.w===w?T:null,c=p||t;
  return `<li class="${p?p===z?'on':'':t?'ob':'no'}"><b>${W[w].n}</b>${c?`<span>${esc(c.kg!=null?c.l.replace(/ kg$/,'\u00a0kg'):c.l==='PDC'?'corps':c.l.replace(/^élastique\s*/i,''))}</span><em>${c.r} reps</em>${t?'<small>objectif</small>':''}`:`<span class="sr">rien de noté</span><i aria-hidden="true">–</i>`}${w===DELOAD?'<small>allégée</small>':''}</li>`};
 return `<div class="cbg"><svg viewBox="0 0 500 100" preserveAspectRatio="none" aria-hidden="true">${W.map((_,w)=>`<path class="gr" d="M${X(w)} 6V100"/>`).join('')}${G.filter(g=>g.length>1).map(g=>`<path class="ar" d="M${g.map(at).join('L')}V100H${X(g[0].w)}Z"/><path class="li" d="M${g.map(at).join('L')}"/>`).join('')}${T?`<path class="fu" d="M${at(z)}L${at(T)}"/>`:''}</svg>${all.map(p=>`<i class="${p===T?'ob':p===z?'on':''}" style="left:${X(p.w)/5}%;top:${Y(p.y).toFixed(1)}%"></i>`).join('')}</div><ol class="cbx">${W.map((_,w)=>col(w)).join('')}</ol>`}
function courbesHtml(s,rows){const R=rows.map(r=>({r,D:serie(r)})),ok=R.filter(o=>o.D.pts.length).sort((a,b)=>(b.r.x.ref?1:0)-(a.r.x.ref?1:0)),no=R.filter(o=>!o.D.pts.length);
 if(!ok.length)return `<div class="empty">${ic('up')}<b>Pas encore de courbe</b><p>Valide tes séries pendant la séance : le premier point apparaîtra ici.</p></div>`;
 ok.forEach(o=>o.B=bilan(o.D));const n=k=>ok.filter(o=>o.B&&o.B.s===k).length,sum=[[n('up'),'en hausse'],[n('flat'),'stable'],[n('down'),'en baisse']].filter(x=>x[0]);
 return `${sum.length?`<p class="cbs">${sum.map(([k,t])=>`<b>${k}</b> ${t}${t==='stable'&&k>1?'s':''}`).join(', ')}</p>`:''}
 <p class="cbi">Ta meilleure série de chaque semaine. La courbe monte quand tu prends plus lourd ou que tu fais plus de reps.</p>
 ${ok.map(({r,D,B})=>`<section class="cb"><header><div><h2>${esc(r.n)}</h2><p>${r.x.ref?'<span class="rf">Référence</span>':''}${r.x.fin&&r.x.par?`Remplacé par ${esc(lc(byId[r.x.par].n))}`:B?B.t:D.pts.length>1?'Nouveau départ avec cette charge':'Premier point, la suite à la prochaine séance'}</p></div>${B?`<b class="bd ${B.s}">${ic(B.s==='down'?'low':B.s)}${B.b}</b>`:''}</header>${courbe(D,cible(r,s,D))}</section>`).join('')}
 ${no.length?`<p class="cbn">Pas encore de reps notées : ${no.map(o=>esc(lc(o.r.n))).join(', ')}.</p>`:''}`}
