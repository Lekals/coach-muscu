/* ============================================================
   Cockpit (écran d'accueil) : l'athlète, tes mesures COROS et tes séances notées.
   Mesures lues par coros.js et mesures.js, gardées sur ce téléphone seulement (clé cm_mesures).
   ============================================================ */
const Cockpit=(()=>{
Object.assign(ICO,{moon:'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z',wave:'M2.500 12h4l2.500-6 4 12 3-8 1.500 2h4',heart:'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500c0 3-2 6.500-9 11.500z',body:ICO.man,link:'M9 7V3M15 7V3M6 7h12v4a6 6 0 0 1-12 0zM12 17v4',gauge:'M4 17a8.500 8.500 0 1 1 16 0M12 15l4-5',step:'M8 4c2 0 3 2 3 4.500S10 13 8 13s-3-2-3-4.500S6 4 8 4zM6 16h4v3H6zM16 8c2 0 3 2 3 4.500V15h-6v-2.500C13 10 14 8 16 8zM14 18h4v3h-4z'});
const hm=m=>`${Math.floor(m/60)} h ${String(Math.round(m%60)).padStart(2,'0')}`,nb=n=>n.toLocaleString('fr-FR').replace(/\s/g,'\u202f'),plein=l=>l.filter(x=>x!=null),moy=l=>{const p=plein(l);return p.length?p.reduce((a,b)=>a+b,0)/p.length:null},cap=t=>t[0].toUpperCase()+t.slice(1),pl=(n,t)=>`${n} ${t}${n>1?'s':''}`;
const MKEY='cm_mesures',lu=()=>{if(APERCU)return ex.lie?ex.M:null;try{return JSON.parse(localStorage.getItem(MKEY))}catch(e){return null}};
const ex=APERCU?{lie:true,M:EXEMPLE.M()}:null,lie=()=>APERCU?ex.lie:COROS.lie();
let etatL='',LIVE=null,ouvert=false;

/* ---------- Mesures du jour, avec 7 jours de recul ---------- */
const jour=k=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-k);return d},J7=()=>[6,5,4,3,2,1,0].map(k=>MES.iso(jour(k))),court=i=>{const[,m,d]=i.split('-');return`${+d}/${+m}`};
function quand(ts){const d=new Date(ts),h=`${d.getHours()} h ${String(d.getMinutes()).padStart(2,'0')}`,i=MES.iso(d);return i===MES.iso(jour(0))?`Lu à ${h}`:i===MES.iso(jour(1))?`Lu hier à ${h}`:`Lu le ${court(i)}`}
function donnees(){const D={seance:prochaine(),muscles:travail()};
 if(!lie()||etatL==='expire')return{...D,off:1,exp:etatL==='expire',sync:etatL==='expire'?'À reconnecter':'COROS non connecté'};
 const M=lu(),L=J7();D.sync=etatL==='lit'?'Lecture…':M?quand(M.lu):'Pas encore lu';D.ex=APERCU;
 if(!M)return{...D,vide:1,lit:etatL==='lit',err:etatL==='err'};
 /* Le jour J seulement : si la valeur d'aujourd'hui manque, elle est « en attente », jamais remplacée par celle d'hier */
 const ser=(o={},f=x=>x,plus=()=>({}))=>{const h=L.map(i=>o[i]==null?null:f(o[i])??null),v=h[6],b={h,j:L.map(court),date:court(L[6])};
  /* Moyenne des 7 jours précédents, sans aujourd'hui ; il en faut au moins 3 */
  const p=plein([7,6,5,4,3,2,1].map(k=>{const x=o[MES.iso(jour(k))];return x==null?null:f(x)}));b.m=p.length>2?moy(p):null;return v==null?{...b,att:1}:{...b,v,...plus(o[L[6]])}};
 const j=M.jours||{};
 D.slp=ser(j,x=>x.slp,x=>({ph:[x.pro,x.leg,x.par,x.eve].some(y=>y==null)?null:[['Profond',x.pro],['Léger',x.leg],['Paradoxal',x.par],['Éveil',x.eve]]}));
 D.hrv=ser(M.vfc,x=>x.lo==null||x.hi==null?null:x.v,x=>({lo:x.lo,hi:x.hi,ref:x.ref}));D.rhr=ser(j,x=>x.rhr);D.rec=ser(M.recup);
 D.cha=ser(M.charge,x=>x.ct==null||!x.lt?null:x.r,x=>({ct:x.ct,lt:x.lt,r:x.r}));D.fcj=ser(j,x=>x.fc,x=>({min:x.min,max:x.max}));D.str=ser(j,x=>x.str);D.pas=ser(j,x=>x.pas,x=>({cal:x.cal}));
 D.sports=M.sports||null;D.sem=L;
 if(['slp','hrv','rhr','rec','pas'].every(k=>!plein(D[k].h).length))D.vide=1;return D}

/* ---------- Séances notées dans l'app ---------- */
const faite=(w,s)=>{const k=keyOf(w,s),d=store.get('done',{})[k]||{};return!!store.get('sent',{})[k]||exsA(w,s).every(x=>d[x.e])};
/* sets() et rirOf() lisent la semaine affichée : on la fixe le temps du calcul */
function exsA(w,s){const o=wk;wk=w;try{return exsOf(w,s,false).map(x=>({x,n:+String(nSets(x)).match(/\d+/)?.[0]||0}))}finally{wk=o}}
function prochaine(){const l=W.flatMap((_,w)=>S.map((s,i)=>({w,i,s,d:dt(w,sOff(w,s))}))).sort((a,b)=>a.d-b.d),t=new Date();t.setHours(0,0,0,0);const p=l.find(x=>x.d>=t&&!faite(x.w,x.s));if(!p)return null;
 const A=adj(p.w,p.s),k=Math.round((p.d-t)/864e5),D=store.get('done',{})[keyOf(p.w,p.s)]||{},lg=store.get('log',{})[keyOf(p.w,p.s)]||{};
 return{...p,n:sTi(p.w,p.s),dur:(A.dur||p.s.dur).replace('environ ',''),court:hasShort(p.w,p.s),k,q:k===0?"aujourd'hui":k===1?'demain':k<7?p.d.toLocaleDateString('fr-FR',{weekday:'long'}):lfmt(p.d),en:Object.values(D).some(Boolean)||Object.entries(lg).some(([e,v])=>e!=='_fb'&&v&&!/:\s*$/.test(v))}}
const MNOM={pec:'Pectoraux',dor:'Grand dorsal',hdo:'Haut du dos',lom:'Lombaires',abd:'Abdominaux',obl:'Obliques',dav:'Épaule avant',dmo:'Épaules',dar:"Arrière d'épaule",bic:'Biceps',tri:'Triceps',abr:'Avant-bras',fes:'Fessiers',mfe:'Moyen fessier',qua:'Quadriceps',isc:'Ischios',add:'Adducteurs',mol:'Mollets',per:'Péroniers'},DOS=new Set(['dor','hdo','lom','dar','tri','fes','isc','mol']);
/* Séries par muscle sur 7 jours. Date : celle de l'envoi au coach si elle existe, sinon celle du calendrier. */
function travail(){const deb=MES.iso(jour(6)),fin=MES.iso(jour(0)),log=store.get('log',{}),done=store.get('done',{}),sent=store.get('sent',{});let F=[];
 W.forEach((_,w)=>S.forEach(s=>{const k=keyOf(w,s),L=log[k]||{},D=done[k]||{};let j=sent[k]?MES.iso(new Date(sent[k])):MES.iso(dt(w,sOff(w,s)));if(j>fin)j=fin;if(j<deb)return;
  const l=exsA(w,s).map(({x,n})=>{const v=(L[x.e]||'').trim(),r=v.includes(':')?v.split(';').reduce((a,p)=>a+(p.split(':')[1]?.match(/\d+/g)||[]).length,0):0;return[x.e,r||(D[x.e]||v&&!/:$/.test(v)?n:0)]}).filter(x=>x[1]);if(l.length)F.push([j,l])}));
 if(!F.length&&APERCU)F=EXEMPLE.faites;if(!F.length)return null;
 const o={};for(const[,l]of F)for(const[id,n]of l){const[a,b=[]]=POSES[id]?.m||[[]];a.forEach(m=>(o[m]??=[0,0])[0]+=n);b.forEach(m=>(o[m]??=[0,0])[1]+=n)}
 return{n:F.length,l:Object.entries(o).map(([m,[d,i]])=>({m,n:MNOM[m],d,i})).sort((a,b)=>b.d-a.d||b.i-a.i)}}

/* ---------- Règle du verdict ----------
   4 signaux, chacun comparé à tes propres valeurs. Un seul signal ne suffit jamais pour alléger.
   Sans récupération, sans VFC, ou avec moins de 3 signaux du jour : pas de conclusion. */
const SEUIL={rec:70,rhr:5,slp:.8};
const dispo=(D,k)=>!!D[k]&&D[k].v!=null;
const manque=(D,k)=>D.off?'non relié':D.vide?'à venir':k&&dispo(D,k)?'pas assez de jours':'en attente';
function signaux(D){const o=[],{rec,hrv,rhr,slp}=D;
 o.push(dispo(D,'rec')?{k:'rec',n:'Récupération',t:`${rec.v} %, repère ${SEUIL.rec} %`,ok:rec.v>=SEUIL.rec,d:'basse',g:rec.v>=95?'complète':'bonne'}:{k:'rec',n:'Récupération',na:1});
 o.push(dispo(D,'hrv')?{k:'hrv',n:'VFC de la nuit',t:`${hrv.v} ms, ta plage va de ${hrv.lo} à ${hrv.hi}`,ok:hrv.v>=hrv.lo&&hrv.v<=hrv.hi,d:hrv.v<hrv.lo?'sous ta plage':'au-dessus de ta plage',g:'normale'}:{k:'hrv',n:'VFC de la nuit',na:1});
 if(dispo(D,'rhr')&&rhr.m!=null){const m=Math.round(rhr.m);o.push({k:'rhr',n:'FC de repos',t:`${rhr.v} bpm, ta moyenne est ${m}`,ok:rhr.v-m<=SEUIL.rhr,d:'plus haute que d\'habitude',g:'habituelle'})}else o.push({k:'rhr',n:'FC de repos',na:1});
 if(dispo(D,'slp')&&slp.m!=null)o.push({k:'slp',n:'Nuit',t:`${hm(slp.v)}, ta moyenne est ${hm(slp.m)}`,ok:slp.v>=slp.m*SEUIL.slp,d:'courte',g:'suffisante'});else o.push({k:'slp',n:'Nuit',na:1});
 return o}
function verdict(D){const s=signaux(D),bad=s.filter(x=>!x.na&&!x.ok),by=k=>s.find(x=>x.k===k),LB={rec:'récupération',hrv:'VFC',rhr:'FC de repos',slp:'nuit'};
 if(D.off)return{s,l:'na',t:D.exp?'COROS s\'est déconnecté':'COROS n\'est pas connecté',w:'Pas de verdict sans tes mesures.'};
 if(D.lit&&D.vide)return{s,l:'na',t:'Je lis tes mesures',w:'Quelques secondes.'};
 if(D.err&&D.vide)return{s,l:'na',t:'COROS ne répond pas',w:'Réessaie quand tu as du réseau.'};
 if(D.vide)return{s,l:'na',t:'Pas encore de mesures',w:'Porte ta montre cette nuit pour commencer.'};
 if(by('rec').na||by('hrv').na||s.filter(x=>!x.na).length<3)return{s,l:'na',t:'Verdict en attente',w:!dispo(D,'hrv')||!dispo(D,'slp')?'Ta nuit n\'est pas encore arrivée.':by('rec').na?'Ta récupération n\'est pas encore arrivée.':'Il manque quelques jours pour comparer.'};
 if(bad.length>=2)return{s,l:'low',t:'Allège aujourd\'hui',w:cap(bad.slice(0,2).map(x=>`${LB[x.k]} ${x.d}`).join(', '))+'.'};
 if(bad.length)return{s,l:'mid',t:'Séance normale, sans forcer',w:cap(`${LB[bad[0].k]} ${bad[0].d}`)+', le reste est normal.'};
 return{s,l:'ok',t:'Prêt à pousser',w:`Récupération ${by('rec').g}, VFC ${by('hrv').g}.`}}

/* ---------- Indicateurs ---------- */
const IND={
 slp:{n:'Nuit',i:'moon',long:'Nuit',val:d=>hm(d.v),x:d=>`moyenne ${(d.m?hm(d.m):'–').replace(/ /g,'\u00a0')}`,f:v=>hm(v).replace(' h ','h'),hist:'Durée de tes nuits',
  p:d=>[`Le temps entre l'endormissement et le réveil, éveils compris.`,d.ph?`Tu as dormi ${hm(d.v-d.ph[3][1])}, plus ${d.ph[3][1]} min d'éveil.`:'']},
 hrv:{n:'VFC',i:'wave',long:'VFC de la nuit',u:'ms',val:d=>d.v,x:d=>d.v<d.lo?'sous ta plage':d.v>d.hi?'au-dessus':'dans ta plage',f:v=>v,hist:'VFC moyenne par nuit',
  p:d=>['Les petites variations de temps entre deux battements, mesurées pendant ton sommeil.','Le but est de rester dans ta plage, pas de viser le chiffre le plus haut.']},
 rhr:{n:'FC repos',i:'heart',long:'FC de repos',u:'bpm',val:d=>d.v,x:d=>{if(d.m==null)return'test du jour';const e=d.v-Math.round(d.m);return e?`${e>0?'+':'−'}${Math.abs(e)} vs moyenne`:'ta moyenne'},f:v=>v,hist:'FC de repos testée',
  p:d=>['Le rythme de ton cœur au calme, mesuré par le test de ta montre.','Une hausse de plusieurs battements accompagne souvent la fatigue ou une mauvaise nuit.']},
 rec:{n:'Récupération',c:'Récup.',i:'body',long:'Récupération',u:'%',val:d=>d.v,x:d=>d.v>=95?'complète':d.v>=70?'bonne':'basse',f:v=>v,hist:'Récupération par jour',
  p:d=>["L'estimation par COROS de ce que ton corps a récupéré après l'entraînement.",'Le verdict la recoupe toujours avec ta nuit et ton cœur.']},
 cha:{n:'Charge',i:'stack',long:"Charge d'entraînement",val:d=>d.r,x:d=>'ratio court / long',f:v=>v.toFixed(2).replace('.',','),hist:'Ratio court terme sur long terme',p:d=>chargeTxt(d)},
 fcj:{n:'FC du jour',i:'heart',long:'FC moyenne de la journée',u:'bpm',val:d=>d.v,x:d=>`de ${d.min} à ${d.max}`,f:v=>v,hist:'FC moyenne par jour',p:d=>['La moyenne de toute la journée, repos et activité mélangés.','Elle ne se compare pas à la FC de tes séances.']},
 str:{n:'Stress',i:'gauge',long:'Stress moyen',val:d=>d.v,x:d=>`moyenne ${Math.round(moy(d.h))}`,f:v=>v,hist:'Stress moyen par jour',p:d=>['Une estimation faite par ta montre à partir de ton cœur, de 0 à 100.','Un effort physique la fait monter aussi, ce n\'est pas forcément du stress mental.']},
 pas:{n:'Pas',i:'step',long:'Pas du jour',val:d=>nb(d.v),x:d=>'à la dernière lecture',f:v=>v>=1e3?(v/1e3).toFixed(1).replace('.',',')+'k':v,hist:'Pas par jour',p:d=>['Le nombre de pas comptés jusqu\'au dernier envoi de ta montre.','Tes jours de course montent forcément beaucoup plus haut.']}};
function chargeTxt(d){const r=d.ct/d.lt;return[`Tes 7 derniers jours pèsent ${d.ct}, ton habitude des dernières semaines ${d.lt}.`,r<.8?"Tu t'es moins entraîné que d'habitude ces jours-ci. Ce n'est pas une note à faire monter.":r>1.2?"Tu t'es plus entraîné que d'habitude ces jours-ci. Ce n'est pas une note à faire monter.":"C'est proche de ton habitude. Ce n'est pas une note à faire monter."]}

/* ---------- Morceaux ---------- */
function plage(k,d){if(k!=='hrv')return'';const a=d.lo-22,b=d.hi+22,p=v=>Math.max(2,Math.min(98,(v-a)/(b-a)*100));return`<span class="pl" aria-hidden="true"><i style="left:${p(d.lo)}%;right:${100-p(d.hi)}%"></i><b style="left:${p(d.v)}%"></b></span>`}
function ind(D,k){const I=IND[k],ok=dispo(D,k),d=D[k];return`<button class="ind i-${k}${ok?'':' no'}" data-k="${k}" aria-label="${I.long} : ${ok?`${I.val(d)} ${I.u||''}, ${I.x(d)}`:manque(D,k)}. Voir le détail"><span class="k">${ic(I.i)}${I.n}</span><span class="v">${ok?`${I.val(d)}${I.u?`<small>${I.u}</small>`:''}`:'–'}</span>${ok?plage(k,d):''}<span class="x">${ok?I.x(d):manque(D)}</span></button>`}
/* Courbe sur 7 jours : ligne et losanges de l'onglet Carnet */
function courbe7(k,d){const n=7,X=i=>(i+.5)/n*100,h=d.h,q=plein(h),z=k==='hrv'&&d.lo!=null?[d.lo,d.hi]:null,m=d.m??moy(h),lo0=Math.min(...q,...(z||[m])),hi0=Math.max(...q,...(z||[m])),p=(hi0-lo0)*.16||1,lo=lo0-p,hi=hi0+p,Y=v=>(1-(v-lo)/(hi-lo))*100,f=IND[k].f;
 return`<div class="c7"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${z?`<rect x="0" width="100" y="${Y(z[1])}" height="${Y(z[0])-Y(z[1])}"/>`:`<path class="mo" d="M0 ${Y(m)}H100"/>`}<path class="li" d="${h.map((v,i)=>v==null?'':`${i&&h[i-1]!=null?'L':'M'}${X(i)} ${Y(v).toFixed(1)}`).join('')}"/></svg>${h.map((v,i)=>v==null?'':`<i class="${i===6?'on':''}" style="left:${X(i)}%;top:${Y(v).toFixed(1)}%"></i>`).join('')}</div><ol class="x7">${h.map((v,i)=>`<li class="${i===6?'on':''}"><b>${v==null?'–':f(v)}</b><span>${d.j[i]}</span></li>`).join('')}</ol>`}
function detail(D,k){const I=IND[k],d=D[k],ok=dispo(D,k);
 if(!ok)return`<h2>${I.long}</h2><p class="lead">${D.off?'COROS n\'est pas connecté, je n\'ai donc aucune mesure.':D.vide?'Aucune mesure reçue pour le moment.':'Pas encore de mesure pour aujourd\'hui.'}</p>${d&&plein(d.h).length>1?`<p class="cap">${I.hist}</p>${courbe7(k,d)}`:''}<p>${D.off?'Connecte COROS pour voir ta courbe et ta plage habituelle.':D.vide?'Porte ta montre la nuit. Ta moyenne aura besoin de plusieurs jours avant de vouloir dire quelque chose.':'Ouvre l\'app COROS près de ta montre pour envoyer la nuit, puis touche l\'heure de lecture en haut pour relire. Je n\'affiche pas la valeur d\'hier à la place.'}</p>`;
 const f=I.f,u=I.u?` ${I.u}`:'',q=plein(d.h),z=k==='hrv'?[d.lo,d.hi]:[Math.min(...q),Math.max(...q)];
 return`<h2>${I.long}</h2><p class="lead"><b>${I.val(d)}${I.u?`<small>${I.u}</small>`:''}</b><span>${I.x(d)}</span></p><p class="cap">${I.hist}</p>${courbe7(k,d)}
 <p class="zn"><i class="${k==='hrv'?'bz':'mz'}"></i>${k==='hrv'?`Ta plage normale : ${z[0]} à ${z[1]} ms, référence ${d.ref??'inconnue'}`:k==='cha'?`Court terme ${d.ct}, long terme ${d.lt}`:`Sur 7 jours : de ${k==='slp'?hm(z[0]):f(z[0])} à ${k==='slp'?hm(z[1]):f(z[1])}${u}${d.m==null?'':`. Moyenne des 7 jours d'avant : ${k==='slp'?hm(d.m):f(Math.round(d.m))}${u}`}`}</p>
 ${k==='slp'&&d.ph?`<div class="ph" role="img" aria-label="${d.ph.map(([n,m])=>`${n} ${hm(m)}`).join(', ')}">${d.ph.map(([n,m],i)=>`<i class="p${i}" style="flex:${m}"></i>`).join('')}</div><ul class="phl">${d.ph.map(([n,m],i)=>`<li><i class="p${i}"></i>${n}<b>${m<60?m+' min':hm(m)}</b></li>`).join('')}</ul>`:''}
 <p>${I.p(d).join(' ')}</p><p class="dat">${k==='slp'||k==='hrv'?'Réveil du':'Mesure du'} ${d.date}. ${k==='rhr'?'Valeur testée, source COROS':'Source COROS'}${D.ex?', mesure d\'exemple':''}.</p>`}
function regle(D){const v=verdict(D),n=v.s.filter(x=>!x.na&&!x.ok).length,t=[['ok','0 signal à surveiller','Prêt à pousser'],['mid','1 signal','Séance normale, sans forcer'],['low','2 signaux ou plus','Allège']];
 return`<h2>D'où vient ce verdict</h2><ul class="sig">${v.s.map(x=>`<li class="${x.na?'na':x.ok?'ok':'ko'}">${ic(x.na?'time':x.ok?'check':'low')}<span><b>${x.n}</b>${x.na?manque(D,x.k):x.t}</span><em>${x.na?'manque':x.ok?'normal':'à surveiller'}</em></li>`).join('')}</ul>
 <ul class="rg">${t.map(([l,a,b])=>`<li class="${v.l===l?'on':''}"><span>${a}</span><b>${b}</b></li>`).join('')}<li class="${v.l==='na'?'on':''}"><span>VFC ou récupération absente</span><b>Pas de verdict</b></li></ul>
 <p>À surveiller veut dire : récupération sous ${SEUIL.rec} %, VFC hors de ta plage, FC de repos à plus de ${SEUIL.rhr} bpm au-dessus de ta moyenne, nuit de plus de 20 % sous ta moyenne. Tes moyennes portent sur les 7 jours d'avant.</p><p class="dat">Un repère d'entraînement, pas un avis médical.</p>`}
function muscles(D,sel,dos){if(!D.muscles)return`<h2>Muscles travaillés</h2><p>Aucune séance notée dans l'app sur les 7 derniers jours. Après ta première séance, les muscles s'allumeront ici.</p>`;
 const M=D.muscles.l,mx=M[0].d||1,ap=M.filter(m=>!m.d);return`<h2>Muscles, 7 derniers jours</h2><div class="seg" role="group" aria-label="Côté affiché"><button data-dos="0" aria-pressed="${!dos}">De face</button><button data-dos="1" aria-pressed="${dos}">De dos</button></div>
 <div class="ml">${M.filter(m=>m.d).map(m=>`<button data-m="${m.m}" aria-pressed="${sel===m.m}"><span>${m.n}</span><i><u style="width:${m.d/mx*100}%"></u></i><b>${pl(m.d,'série')}</b></button>`).join('')}</div><p class="dat">Séries où le muscle est ciblé, comptées dans ${D.muscles.n>1?`tes ${D.muscles.n} dernières séances notées`:'ta dernière séance notée'}.${ap.length?` En appui seulement : ${ap.map(m=>m.n.toLowerCase()).join(', ')}.`:''}</p>`}

/* ---------- Plus bas dans l'écran ---------- */
function niveau2(D){const na=t=>`<p class="vid">${t}</p>`,mq=D.off?'Connecte COROS pour voir cette partie.':D.vide?'Rien à afficher pour le moment.':'Pas encore reçu aujourd\'hui.',o=[],c=D.cha,Sp=D.sports;
 if(dispo(D,'cha')){const x=100/Math.max(c.ct,c.lt)*.9;o.push(['Charge d\'entraînement',`<button class="ch2" data-k="cha" aria-label="Voir le détail de la charge"><span class="br"><span>Court terme</span><i><u style="width:${c.ct*x}%"></u></i><b>${c.ct}</b></span><span class="br lt"><span>Long terme</span><i><u style="width:${c.lt*x}%"></u></i><b>${c.lt}</b></span><span class="br rt"><span>Ratio</span><b>${IND.cha.f(c.r)}</b></span></button><p>${chargeTxt(c)[1]}</p><p class="dat">Mesure du ${c.date}</p>`])}else o.push(['Charge d\'entraînement',na(mq)]);
 if(Sp&&!D.vide){const J=D.sem.map(i=>{const l=Sp.filter(x=>x.j===i),t=(q,f)=>l.filter(x=>x[q]).reduce((a,x)=>a+(x[f]||0),0);return{i,mu:t('mu','min'),km:t('co','km')}}),s=Sp.filter(x=>x.j>=D.sem[0]),mu=s.filter(x=>x.mu),co=s.filter(x=>x.co),mn=mu.reduce((a,x)=>a+x.min,0),se=mu.reduce((a,x)=>a+(x.se||0),0),km=co.reduce((a,x)=>a+(x.km||0),0),mm=Math.max(60,...J.map(x=>x.mu)),mk=Math.max(10,...J.map(x=>x.km)),fr=n=>n.toFixed(1).replace('.',',');
  o.push(['Mes 7 derniers jours',`<div class="s3"><p><b>${mu.length}</b>${mu.length>1?'séances':'séance'} de muscu</p><p><b>${se}</b>${se>1?'séries':'série'}</p><p><b>${mn<60?mn+' min':hm(mn)}</b>de muscu</p></div><div class="wk">${J.map(x=>`<div><span class="j">${x.mu?`<i class="mu1" style="height:${x.mu/mm*100}%"></i>`:''}${x.km?`<i class="co1" style="height:${x.km/mk*100}%"></i>`:''}</span><b>${new Date(x.i+'T12:00').toLocaleDateString('fr-FR',{weekday:'narrow'})}</b><span>${x.km?fr(x.km)+' km':x.mu?x.mu+' min':'·'}</span></div>`).join('')}</div><p class="lg"><span><i class="mu1"></i>Muscu</span><span><i class="co1"></i>Course : ${pl(co.length,'sortie')}, ${fr(km)} km</span></p><p class="dat">Séances et séries comptées par COROS.</p>`])}
 else o.push(['Mes 7 derniers jours',na(D.off?'Tes séances notées dans l\'app restent dans le Carnet.':mq)]);
 const mf=Sp?.filter(x=>x.mu&&x.fc).sort((a,b)=>b.j.localeCompare(a.j))[0];
 o.push(['Fréquence cardiaque moyenne',D.off||D.vide?na(mq):`<dl><div><dt>${ic('dumb')}<span><b>Pendant ta dernière muscu</b>${mf?`le ${court(mf.j)}, ${hm(mf.min)}`:'aucune depuis 14 jours'}</span></dt><dd>${mf?mf.fc+'<small>bpm</small>':'–'}</dd></div><div><dt>${ic('heart')}<span><b>Depuis ce matin</b>${dispo(D,'fcj')?`de ${D.fcj.min} à ${D.fcj.max} bpm`:'en attente'}</span></dt><dd>${dispo(D,'fcj')?D.fcj.v+'<small>bpm</small>':'–'}</dd></div></dl>`]);
 o.push(['Ta journée',dispo(D,'pas')||dispo(D,'str')?`<div class="s3 bt"><button data-k="str"><b>${D.str.v??'–'}</b>stress moyen</button><button data-k="pas"><b>${D.pas.v!=null?nb(D.pas.v):'–'}</b>pas</button><p><b>${D.pas.cal!=null?nb(D.pas.cal):'–'}</b>calories</p></div><p class="dat">Aujourd'hui, à la dernière lecture</p>`:na(mq)]);
 return o.map(([t,h])=>`<section class="l2 panel" data-c="14"><h2>${t}</h2>${h}</section>`).join('')+(D.off?'':`<button class="chip dcx" data-c="8" data-dcx>${ic('link')}Déconnecter COROS</button>`)}

/* ---------- Montage ---------- */
/* Rien n'est redessiné si rien n'a changé */
const sig=()=>JSON.stringify(donnees());
class Vue{
 constructor(root){Object.assign(this,{root,d:null,on:true,y:0});this.rendu('long')}
 q(s){return this.root.querySelector(s)}
 rendu(open){this.sig=sig();const D=this.D=donnees(),{root}=this,v=verdict(D),P=D.seance,low=v.l==='low'&&P?.k===0&&P.court,tard=this.q('.scroll')?.scrollTop||0;
  const vd=`<button class="vd l-${v.l}" data-regle><span class="vt"><span>${v.t}</span></span><span class="vw">${v.w} <u>Voir pourquoi</u></span></button>`;
  const inds=['slp','rhr','hrv','rec'].map(k=>ind(D,k)).join(''),sol='<svg class="sol" viewBox="0 0 300 74" aria-hidden="true"><ellipse class="a" cx="150" cy="37" rx="146" ry="33"/><ellipse class="b" cx="150" cy="37" rx="112" ry="24"/><ellipse class="r" cx="150" cy="37" rx="146" ry="33" pathLength="100"/></svg>';
  const gb=!P?['Voir mes séances','Bloc terminé']:low?['Version courte',`${P.n}, 25 min`]:P.k?['Voir ma prochaine séance',`${P.n}, ${P.q}`]:[P.en?'Reprendre la séance':'Lancer la séance',`${P.n}, ${P.dur}`];
  root.innerHTML=`<div class="ck" data-o="pre"><div class="scroll"><div class="s1"><div class="fond">${sol}</div><button class="corps" aria-label="Voir les muscles travaillés ces 7 derniers jours"></button><svg class="fils" aria-hidden="true"></svg>
  <header><div class="logo">${LOGO}Atalante</div>${D.off?`<span class="sy">${ic('link')}${D.sync}</span>`:`<button class="sy${etatL==='lit'?' lit':''}" data-lire aria-label="${D.sync}. Relire COROS">${ic('cloud')}${D.sync}</button>`}</header>
  ${vd}<div class="stg">${inds}</div>
  ${D.off?`<button class="chip cnx" data-c="8" data-cnx>${ic('link')}${D.exp?'Reconnecter':'Connecter'} COROS</button>`:''}</div>
  <div class="n2"><div class="g2">${niveau2(D)}</div></div></div>
  <div class="bot${low?' deux':''}"><button class="go" data-c="14" data-go="${low?'s':''}"><span>${gb[0]}<small>${gb[1]}</small></span></button>${low?'<button class="go alt" data-c="14" data-go="c"><span>Complète</span></button>':''}</div>
  <div class="tir" role="dialog" aria-modal="false" tabindex="-1" hidden></div><div class="toast" role="status" hidden></div></div>`;
  this.d=null;this.dos=false;this.prev=null;this.y=0;
  this.ck=this.q('.ck');this.s1=this.q('.s1');frames(root);
  POSES.debout.m=POSES.las.m=[[],[]];
  const old=this.sc;if(old)old.off=1;const sc=this.sc=new Scene(this.q('.fond'),{rec:dispo(D,'rec')?D.rec.v:null,pose:v.l==='low'?'las':'debout',resized:()=>this.cadre(1)});
  if(this.q('.sol .r'))this.q('.sol .r').style.strokeDasharray=`${sc.rec??0} 100`;
  this.ck.classList.toggle('eteint',sc.rec==null);
  this.cadre(1);document.fonts.ready.then(()=>this.ck.isConnected&&this.cadre(1));
  /* L'ouverture part à la première image dessinée ; texte, bouton et zones tactiles sont là avant */
  let ouv=0;const part=()=>{this.ck.dataset.o=open;clearTimeout(this.to);this.to=setTimeout(()=>this.ck.dataset.o='',open==='long'?1250:450)};
  this.ev();if(tard){this.q('.scroll').scrollTop=tard;this.y=tard}let last=0,n=0;cancelAnimationFrame(this.raf);
  const lp=ms=>{this.raf=requestAnimationFrame(lp);const d=ms-last;if(d<30||!this.on)return;last=ms;if(this.y>this.s1.clientHeight)return;sc.step(ms,Math.min(d,60));if(!ouv){ouv=1;last=performance.now();part();return}if(d>52&&d<400&&sc.q>1.1){if(++n>24){n=0;sc.q=Math.max(1.1,sc.q-.35)}}else n=Math.max(0,n-1)};this.raf=requestAnimationFrame(lp)}
 vis(on){this.on=on;if(on&&this.sc){this.sc.dirty=1;this.cadre(1)}}
 /* Nouvelles mesures : on attend la fermeture d'un détail ouvert pour redessiner */
 maj(){if(!this.on)return;if(sig()===this.sig){this.q('.sy').classList.remove('lit');return}if(this.d)this.aMaj=1;else this.rendu('court')}
 r(e){const a=e.getBoundingClientRect(),b=this.s1.getBoundingClientRect();return{l:a.left-b.left,r:a.right-b.left,t:a.top-b.top,b:a.bottom-b.top,w:a.width,h:a.height}}
 /* Cadrage du corps selon la maquette et le détail ouvert */
 cadre(now){const{sc,d}=this,W=this.s1.clientWidth,H=this.s1.clientHeight;if(!W)return;sc.size();let c;this.ck.style.setProperty('--msk',(this.r(this.q('.vd')).b-14)+'px');
  const Z={slp:[118,163],rhr:[88,163],hrv:[88,163],rec:[-3,163],mus:[-3,163],reg:[-3,163]},s=this.r(this.q('.stg'));
  if(d){const top=s.t+6,bot=Math.max(top+130,this.root.clientHeight-this.q('.tir').offsetHeight-14),z=(bot-top)<200&&Z[d]?(d==='mus'?[30,163]:[Math.max(80,Z[d][0]),163]):Z[d]||Z.rec;c=sc.place(z[0],z[1],top,bot,.5,d==='mus'&&this.dos?-104:76)}
  else{const o=this.D.off?52:0,h=Math.min(s.h-26-o,W*1.25),t=s.t+(s.h-20-o-h)/2;c=sc.place(-3,160,t,t+h);const g=this.q('.sol');g.style.top=t+h-W*.085-8+'px';this.ck.style.setProperty('--sol',t+h-W*.03+'px')}
  sc.to(c,now);this.fils()}
 /* Lignes : partent de l'indicateur, finissent sur le corps. Jamais sur le visage ni sur un texte. */
 fils(){const{sc,d,D}=this,W=this.s1.clientWidth,H=this.s1.clientHeight,f=this.q('.fils');f.setAttribute('viewBox',`0 0 ${W} ${H}`);let o='';const pt=(k,s)=>sc.point(k,s,sc.goal),los=(x,y)=>`<path class="pt" d="M${x} ${y-6}l6 6-6 6-6-6z"/>`;
  if(['slp','hrv','rhr'].includes(d))o=los(...pt(d,d==='slp'?-1:1));
  else if(!d)for(const e of this.root.querySelectorAll('.s1 .ind')){const k=e.dataset.k,no=dispo(D,k)?'':' no',kr=this.r(e.querySelector('.v')),lk=this.r(e.querySelector('.k')),rg=k==='rhr'||k==='rec',s=rg?1:-1,x0=rg?Math.min(kr.l,no?lk.l:kr.l)-8:Math.max(kr.r,no?lk.r:0)+8,y0=(kr.t+kr.b)/2,[x,y]=pt(k,s),dx=x-x0,run=Math.sign(dx)*Math.max(8,Math.min(Math.abs(dx)*.4,Math.abs(dx)-Math.abs(y-y0)));
   o+=`<path class="fl${no}" data-f="${k}" pathLength="1" d="M${x0} ${y0}h${run.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}"/>`+(no?'':los(x,y))}
  f.innerHTML=o}
 ouvre(d){const{D}=this,t=this.q('.tir');this.d=d;this.sel=null;const h=d==='mus'?muscles(D,null,this.dos):d==='reg'?regle(D):detail(D,d);
  this.q('.scroll').scrollTo({top:0,behavior:reduce.matches?'auto':'smooth'});this.ck.classList.add('ouv');if(!this.prev)this.prev=document.activeElement;
  t.hidden=false;t.innerHTML=`<div class="win" data-c="22"><div class="dt">${FER}${h}</div></div>`;t.classList.remove('va');void t.offsetWidth;t.classList.add('va');t.setAttribute('aria-label',t.querySelector('h2').textContent);t.focus({preventScroll:true});
  this.mus();frames(this.root);this.cadre()}
 ferme(){if(!this.d)return;this.d=null;this.dos=false;if(this.aMaj){this.aMaj=0;return this.rendu('court')}this.ck.classList.remove('ouv');this.q('.tir').hidden=true;this.mus();this.cadre();this.prev?.isConnected&&this.prev.focus({preventScroll:true});this.prev=null}
 mus(){const on=this.d==='mus'&&this.D.muscles,l=on?(this.sel?[this.sel]:on.l.filter(x=>x.d).map(x=>x.m)):[];POSES.debout.m=POSES.las.m=[l,[]];this.sc.dirty=1}
 dit(t){const e=this.q('.toast');e.hidden=false;e.innerHTML=`<div class="panel up msg" data-c="14">${ic('info')}<p>${t}</p></div>`;frames(e);clearTimeout(this.tt);this.tt=setTimeout(()=>e.hidden=true,3200)}
 /* Écouteurs posés une seule fois : ils lisent toujours la scène du moment */
 ev(){if(this.evd)return;this.evd=1;const R=this.root;
  R.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(this.d&&!e.target.closest('.tir'))this.ferme();return}const s=b.dataset;
   if('fer'in s)return this.ferme();if('regle'in s)return this.ouvre('reg');if('lire'in s)return lire(true);if('cnx'in s)return relier(b);if('dcx'in s)return delier();
   if('go'in s)return lance(this.D.seance,s.go);
   if('dos'in s){this.dos=s.dos==='1';this.ouvreMus();return}
   if('m'in s){this.sel=this.sel===s.m?null:s.m;if(this.sel)this.dos=DOS.has(s.m);this.ouvreMus();return}
   if(b.classList.contains('corps')){if(this.gliss){this.gliss=0;return}return this.d?this.ferme():this.ouvre('mus')}
   if(s.k)this.d===s.k?this.ferme():this.ouvre(s.k)});
  addEventListener('keydown',e=>e.key==='Escape'&&this.on&&this.ferme());addEventListener('resize',()=>{if(this.on){this.sc.size();this.cadre(1)}});
  /* Profondeur : décor, personnage et panneaux à trois vitesses */
  R.addEventListener('scroll',e=>{if(!e.target.classList?.contains('scroll'))return;const y=this.y=e.target.scrollTop,H=this.s1.clientHeight;if(reduce.matches)return;const st=this.ck.style;st.setProperty('--py',(y*.42).toFixed(1)+'px');R.style.setProperty('--ps',(-y*.12).toFixed(1)+'px');st.setProperty('--ff',Math.max(0,1-y/90).toFixed(2));st.setProperty('--fo',Math.max(0,1-y/H*1.5).toFixed(3))},{capture:true,passive:true});
  let x0=null,y0;R.addEventListener('pointerdown',e=>{if(e.target.closest('.corps')){x0=e.clientX;y0=this.sc.yaw;this.gliss=0}});R.addEventListener('pointermove',e=>{if(x0==null)return;const dx=e.clientX-x0;if(Math.abs(dx)>8)this.gliss=1;if(this.gliss){this.sc.yaw=y0-dx*.55;this.sc.dirty=1;this.fils()}});for(const n of['pointerup','pointercancel'])R.addEventListener(n,()=>{if(x0==null)return;x0=null;if(this.gliss&&!this.d){const a=this.sc.yaw,t0=performance.now(),bk=t=>{const k=reduce.matches?1:Math.min(1,(t-t0)/500);if(this.sc.off)return;this.sc.yaw=a*(1-k)**3;this.sc.dirty=1;this.fils();k<1&&requestAnimationFrame(bk)};setTimeout(()=>requestAnimationFrame(bk),900)}})}
 ouvreMus(){const y=this.q('.tir .dt').scrollTop;this.q('.tir .dt').innerHTML=FER+muscles(this.D,this.sel,this.dos);this.q('.tir .dt').scrollTop=y;this.sc.yaw=0;this.mus();this.cadre()}
}
const FER=`<button class="sq fer" data-fer aria-label="Fermer">${ic('x')}</button>`;

/* ---------- Actions ---------- */
/* « s » : version courte, « c » : complète, vide : la durée déjà choisie */
function lance(P,m){if(!P){location.hash='seances';return}wk=P.w;si=P.i;if(m)short=m==='s';if(!hasShort(wk,S[si]))short=false;if(P.k){location.hash='seances';return}
 const L=exsOf(),st=nextStep(L,keyOf());openPlay(st?L.indexOf(st.x):0)}
const ICI=location.origin+location.pathname,DIT={cors:'COROS refuse les demandes venant de l\'app.',reseau:'Je n\'arrive pas à joindre COROS. Vérifie ton réseau.',refus:'L\'autorisation n\'a pas été donnée.'};
async function relier(b){if(APERCU){ex.lie=true;etatL='';LIVE.maj();LIVE.dit('Aperçu : voici des mesures d\'exemple.');return}
 b.disabled=true;LIVE.dit('Je contacte COROS…');try{location.href=await COROS.connecte(ICI)}catch(e){b.disabled=false;LIVE.dit(DIT[e.code]||'La connexion à COROS n\'a pas marché. Réessaie plus tard.')}}
function delier(){if(APERCU)ex.lie=false;else{COROS.oublie();localStorage.removeItem(MKEY)}etatL='';LIVE.rendu('court');LIVE.q('.scroll').scrollTop=0;LIVE.dit('COROS est déconnecté. Tes mesures sont effacées de ce téléphone.')}
/* Lit COROS à l'ouverture, au retour dans l'app, puis au plus toutes les 10 minutes */
let enCours=null;
function lire(force){if(APERCU){if(force)LIVE.dit('Aperçu : ce sont des mesures d\'exemple.');return}if(!lie()||enCours)return;const M=lu();if(!force&&M&&Date.now()-M.lu<6e5&&MES.iso(new Date(M.lu))===MES.iso(new Date()))return;
 etatL='lit';if(LIVE&&!M)LIVE.maj();else{const s=LIVE?.q('.sy');if(s){s.classList.add('lit');s.lastChild.data='Lecture…'}}
 enCours=MES.lis(COROS).then(o=>{if(!lie())return;/* une partie illisible garde sa dernière lecture, à ses propres dates */for(const k of o.rate)if(M?.[k])o[k]=M[k];localStorage.setItem(MKEY,JSON.stringify(o));etatL=''}).catch(e=>{etatL=['expire','absent','jeton'].includes(e.code)?'expire':'err'}).finally(()=>{enCours=null;const rate=etatL==='err';LIVE?.maj();if(force&&rate&&lu()&&LIVE?.on)LIVE.dit('COROS ne répond pas. Je garde la dernière lecture.')})}
async function demarre(){const q=new URLSearchParams(location.search);
 if(!APERCU&&q.has('state')&&(q.has('code')||q.has('error'))){history.replaceState(null,'',ICI+'#cockpit');try{await COROS.retour(q);etatL='';LIVE?.maj()}catch(e){LIVE?.dit(DIT[e.code]||'La connexion à COROS n\'a pas abouti. Réessaie.')}}
 lire();let etait=lie(),j=MES.iso(new Date());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const n=MES.iso(new Date());if(lie()!==etait||n!==j){etait=lie();j=n;if(etait)etatL='';LIVE?.maj()}lire()})}
return{montre(){if(!LIVE){if(!ATH.init())$('coc').classList.add('sans3d');LIVE=new Vue($('coc'))}else{const v=LIVE.on;LIVE.vis(true);if(!v)LIVE.ferme();LIVE.maj();lire()}},cache(){LIVE?.vis(false)},redessine(){if(LIVE?.sc)LIVE.sc.dirty=1},demarre}
})();
