/* ============================================================
   Séance plein écran : une série à la fois, repos autour de l'avatar.
   Tout est lu et écrit dans le carnet (cm_log, cm_done) ; cm_run ne garde que le repos en cours,
   les réglages pas encore validés et de quoi annuler.
   ============================================================ */
let playS=null,sending=false,guard=0,lastS=null,swT=0;
let run={key:'',rest:null,undo:[],kg:{},reps:{}};
const saveRun=()=>store.set('run',run);
const lc=s=>s.charAt(0).toLowerCase()+s.slice(1);

/* ---------- Résultat d'un exercice ----------
   « 28 kg : 12, 11, 10 », ou « 28 kg : 12, 11 ; 26 kg : 10 » si la charge change en route */
const rawOf=(e,key)=>(store.get('log',{})[key]||{})[e]||'';
function parseSets(v){v=v.trim();const o={sets:[],load:null};if(!v)return o;
 for(const p of v.split(/\s*;\s*/)){const q=parseLog(p,{w:''});if(q.free!=null||!p)return {sets:[],load:null,free:v};o.load=q.load;q.reps.forEach(r=>o.sets.push({l:q.load,r:+r}))}return o}
function joinSets(sets,load){if(!sets.length)return load?load+' : ':'';const g=[];sets.forEach(s=>{const l=g[g.length-1];l&&l.l===s.l?l.r.push(s.r):g.push({l:s.l,r:[s.r]})});return g.map(x=>`${x.l} : ${x.r.join(', ')}`).join(' ; ')}
/* « 2 × 16 kg » -> avant, nombre. Une fourchette « 10-12 kg » démarre au plus léger. */
const numLoad=l=>{const m=l.match(/^(.*?)(\d+(?:[.,]\d+)?)(?:-\d+(?:[.,]\d+)?)?\s*kg$/);return m?{pre:m[1],v:parseFloat(m[2].replace(',','.'))}:null};
const mkLoad=(pre,v)=>`${pre}${String(v).replace('.',',')} kg`;
const planLoad=x=>{const l=preW(x.w),n=numLoad(l);return n?mkLoad(n.pre,n.v):l};
const loadTxt=l=>l==='PDC'?'Poids du corps':l;
function info(x,key=keyOf()){const p=parseSets(rawOf(x.e,key));return {...p,done:!!(store.get('done',{})[key]||{})[x.e],n:Math.max(sets(x),p.sets.length)}}
const loadOf=(x,I)=>run.kg[x.e]??I.sets[I.sets.length-1]?.l??(I.load&&(numLoad(I.load)?planLoad({w:I.load}):I.load))??planLoad(x);
/* Reps proposées : réglage en cours, sinon la série d'avant, sinon la dernière fois, sinon le haut de la fourchette */
function repsOf(x,I){const k=I.sets.length,pv=lastLog(x.e),h=pv?parseSets(pv[1]).sets:[];
 return run.reps[x.e]??I.sets[k-1]?.r??h[Math.min(k,h.length-1)]?.r??(parseInt(x.r.split(' /')[0].split('-').pop())||8)}
/* Record : plus lourd que jamais, ou plus de reps à la charge la plus lourde */
function isRec(x,I,l,r){if(!r)return false;const log=store.get('log',{}),h=[];for(let w=0;w<wk;w++)for(const s of S)for(const k of [baseKey(w,s),altKey(w,s)])h.push(...parseSets((log[k]||{})[x.e]||'').sets);
 if(!h.length)return false;h.push(...I.sets);const n=numLoad(l);if(!n){const q=h.filter(s=>s.l===l);return q.length>0&&r>Math.max(...q.map(s=>s.r))}
 const q=h.map(s=>({v:numLoad(s.l)?.v,r:s.r})).filter(s=>s.v!=null);if(!q.length)return false;const m=Math.max(...q.map(s=>s.v));return n.v>m||n.v===m&&r>Math.max(...q.filter(s=>s.v===m).map(s=>s.r))}

/* ---------- Déroulé : A1, A2, repos, A1, A2, repos… ---------- */
const secs=p=>!p?0:/min/.test(p)?parseInt(p)*60:parseInt(p)||0;
function stepsOf(L){const o=[];blocks(L).forEach((b,g)=>{const rest=secs(restOf(b)),n=Math.max(...b.x.map(sets));for(let k=0;k<n;k++)b.x.filter(x=>k<sets(x)).forEach(x=>o.push({x,k,g,rest}))});return o}
function nextStep(L,key,x,k){const st=stepsOf(L),I=new Map(L.map(y=>[y,info(y,key)])),todo=s=>{const i=I.get(s.x);return !i.done&&(i.free!=null?s.k===0:s.k>=i.sets.length)},at=x?st.findIndex(s=>s.x===x&&s.k===k):-1;
 return st.find((s,i)=>i>at&&todo(s))||st.find(todo)||null}
const sameRound=(a,b)=>a&&b&&a.g===b.g&&a.k===b.k;

/* ---------- Écran, posé une seule fois ; sync() ne change ensuite que les textes et les états ---------- */
function renderPlay(){const s=S[si],L=exsOf(),key=keyOf(),el=$('play');plays=L;pi=Math.max(0,Math.min(pi,L.length));
 const r=store.get('run',null);run=r&&r.key===key?r:{key,rest:null,undo:[],kg:{},reps:{}};lastS=null;if(run.rest&&run.rest.end<Date.now())run.rest=null;
 const nv=`<button class="nv p" data-c="8" data-go="-1" aria-label="Exercice précédent">${ic('next')}</button><button class="nv n" data-c="8" data-go="1" aria-label="Exercice suivant">${ic('next')}</button>`;
 el.innerHTML=`<div class="scr ses"><header><button class="sq" id="px" aria-label="Fermer la séance">${ic('x')}</button><div class="prog" role="group" aria-label="Exercices">${[...L.map(x=>byId[x.e].n),'Retour au coach'].map((n,i)=>`<button data-p="${i}"><i></i><span class="sr">${esc(n)}</span></button>`).join('')}</div><button class="sq" id="info" aria-label="Détails de l'exercice">${ic('info')}</button></header>
 <main class="exo" id="exo"><div class="ow"><div class="orb">${ring(3,0,0)}<div class="disc"></div><div class="stage"><button class="tempo"><b></b><div aria-hidden="true"></div></button></div></div>${nv}</div>
 <div class="ttl"><p class="big" id="line"></p><h1 id="xn"></h1><p class="sub" id="sub"></p><p class="goal" id="goal"></p><p class="lastt" id="lastt"></p></div><div class="nums" id="nums"></div></main>
 <main class="fini" id="fini" hidden><div class="ow"><div class="orb">${ring(L.length||1,-1,0)}<div class="disc"></div><div class="stage"></div></div>${nv}</div>${endHtml(s,key)}</main>
 <div class="foot"><button class="sq" id="undo" data-c="8" aria-label="Annuler la dernière série">${ic('undo')}</button><button class="go halo" id="pdo" data-c="14"><span></span></button></div><p class="sr" role="status" id="say"></p></div>`;
 $('px').onclick=closeTop;$('info').onclick=details;$('undo').onclick=undo;$('pdo').onclick=act;
 $$('[data-p]',el).forEach(b=>b.onclick=()=>goTo(+b.dataset.p));$$('[data-go]',el).forEach(b=>b.onclick=()=>goTo(pi+ +b.dataset.go));
 let x0=null,y0=0;const z=$('exo');z.addEventListener('pointerdown',e=>{x0=e.target.closest('.ttl,.nums')&&!e.target.closest('button')?e.clientX:null;y0=e.clientY});
 z.addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>48&&Math.abs(d)>1.5*Math.abs(e.clientY-y0))goTo(pi+(d<0?1:-1))});
 $('exo').querySelector('.tempo').onclick=()=>{if(!playS)return;playS.paused=!playS.paused;tempoIcon()};
 bindEnd(s,key);if(playS)playS.end();playS=null;sync()}
function goTo(i){i=Math.max(0,Math.min(i,plays.length));if(i===pi)return;pi=i;sync()}
function tempoIcon(){const b=$('exo').querySelector('.tempo'),p=playS.paused;b.setAttribute('aria-label',p?"Relancer l'animation":"Mettre l'animation en pause");b.firstChild.innerHTML=ic(p?'play':'pause')+'<span></span>';playS.last=''}
/* Avatar cadré dans son anneau, même quand la scène est plus large que lui */
function avatar(box,id,o={}){return new Stage(box,id,{max:3,rw:1.4,rim:'#9feaff',...o,pad:{x:.5-.45*Math.min(1,box.parentNode.offsetWidth/(box.offsetWidth||1)),t:.1,b:o.labels===false?.06:.17,min:300,...o.pad}})}
/* Avatar de l'exercice affiché, avec son guide de tempo */
function mountStage(id){const box=$(id==='win'?'fini':'exo').querySelector('.stage'),was=playS?.paused;if(playS)playS.end();
 if(!ATH.init()){playS={id,end(){}};const t=$('exo').querySelector('.tempo');t.disabled=true;t.textContent='Animation indisponible sur cet appareil';return}
 playS=avatar(box,id,id==='win'?{pad:{t:.05,b:.08}}:{});if(was!=null)playS.paused=was;if(id==='win')return;
 const t=box.querySelector('.tempo'),L=PH[id]||PH._,g=byId[id].tp.map((v,i)=>[v,L[i],i]).filter(a=>a[1]&&a[0]>=.5);t.lastChild.innerHTML=g.map(a=>`<i style="flex:${a[0]}"></i>`).join('');tempoIcon();const S0=playS;
 S0.tick=p=>{const c=g.find(a=>a[2]===p.i);if(c){const s=c[1]===L[(p.i+1)%4]?c[1]:`${c[1]} ${String(c[0]).replace('.',',')} s`;if(s!==S0.last){S0.last=s;t.firstChild.lastChild.textContent=s}}[...t.lastChild.children].forEach((e,j)=>e.style.setProperty('--k',g[j][2]<p.i?1:g[j][2]===p.i?p.k:0))}}
function setStage(id){if(playS?.id===id)return;const el=$('exo').querySelector('.stage');clearTimeout(swT);if(!playS||id==='win'||playS.id==='win'){el.classList.remove('sw');mountStage(id);return}
 el.classList.add('sw');swT=setTimeout(()=>{if(!el.isConnected)return;const x=plays[pi];mountStage(x?x.e:'win');requestAnimationFrame(()=>el.classList.remove('sw'))},90)}
const rirTxt=x=>rirOf(x).split(' (')[0];
const repsTxt=x=>{const [r,per]=x.r.split(' /');return (/\d/.test(r)?r+' reps':'séries '+r)+(per?' par '+per:'')};

function sync(){const el=$('play');if(!$('pdo'))return;const key=keyOf(),L=plays,x=L[pi],R=run.rest,I=L.map(y=>info(y,key)),ok=i=>I[i].done;
 $$('.prog button',el).forEach((b,i)=>{const d=i<L.length?ok(i):!!store.get('sent',{})[key];b.firstChild.className=(d?'dn':'')+(i===pi?' on':'');b.toggleAttribute('aria-current',i===pi);b.lastChild.textContent=(i<L.length?byId[L[i].e].n:'Retour au coach')+(d?i<L.length?', fait':', envoyé':'')});
 $$('[data-go]',el).forEach(b=>{const t=pi+ +b.dataset.go;b.disabled=t<0||t>L.length});
 $('exo').hidden=!x;$('fini').hidden=!!x;$('info').style.visibility=x?'':'hidden';$('undo').disabled=!run.undo.length||sending;
 const go=$('pdo'),lab=(t,i='')=>{const sp=go.querySelector('span');if(sp.dataset.t!==t+i){sp.dataset.t=t+i;sp.textContent=t;go.querySelector('.i')?.remove();if(i)sp.insertAdjacentHTML('beforebegin',ic(i))}};
 go.disabled=!x&&sending;go.classList.toggle('wait',!x&&sending);
 if(!x){const left=I.filter(i=>!i.done).length;$('endt').textContent=left?(left===1?'Il reste 1 exercice':`Il reste ${left} exercices`):'Séance terminée';
  $('fini').querySelector('.segs').innerHTML=L.map((y,i)=>[ok(i),i]).map(([d,i])=>`<path class="${d?'dn':''}" d="${arc(93,i/L.length+.006,(i+1)/L.length-.006)}"/>`).join('');
  lab(sending?'Envoi…':store.get('sent',{})[key]?'Renvoyer mon retour':'Envoyer au coach',sending?'load':'');setStage('win');frames(el);return}
 const c=I[pi],k=c.sets.length,free=c.free!=null,end=c.done||free,b=blocks(L).find(b=>b.x.includes(x)),ser=`${x.tour?'Tour':'Série'} ${Math.min(k+1,c.n)} sur ${c.n}`;
 const orb=$('exo').querySelector('.orb');orb.classList.toggle('rest',!!R);orb.querySelector('.segs').innerHTML=segs(c.n,end?-1:k,c.done?c.n:k);
 const ln=$('line');if(R){if(!$('clk')){ln.className='big clock';ln.setAttribute('role','timer');ln.innerHTML='<small>Repos</small><span id="clk"></span>';lastS=null}}
 else{ln.removeAttribute('role');ln.className='big'+(c.done?' ok':'');ln.innerHTML=c.done?ic('check')+'Exercice fait':free?'Résultat noté':ser}
 const nm=$('xn'),n=byId[x.e].n;if(nm.textContent!==n){nm.textContent=n;nm.className=n.length>27?'lg':''}
 const st=stepsOf(L),me=st.find(s=>s.x===x&&s.k===k),nx=end?null:nextAfter(L,key,x,k),chain=sameRound(me,nx);
 $('sub').innerHTML=c.done?(R?'Exercice fait':''):free?'':R?`Ensuite : <b>${lc(ser)}</b>`:chain?`Enchaîne : ${esc(lc(byId[nx.x.e].n))}`:me&&nx&&me.rest?`Puis repos ${mmss(me.rest)}${me.rest<60?' s':''}`:'';
 $('goal').innerHTML=`<b>${esc(repsTxt(x))}</b>, RIR ${rirTxt(x)}`;
 const pv=lastLog(x.e);$('lastt').textContent=pv?`Dernière fois (${pv[0]}) : ${pv[1]}`:'';$('lastt').hidden=!!R||!pv;
 const N=$('nums');
 if(end){N.dataset.s='';N.className='nums res';N.innerHTML=`<div><b>${esc(free?c.free:c.sets.length?joinSets(c.sets).replace('PDC','Poids du corps'):'Aucune série notée')}</b><p>Pour corriger, ouvre les détails en haut à droite.</p></div>`}
 else{const l=loadOf(x,c),q=numLoad(l),two=q&&/^2\s*×/.test(q.pre),sig=x.e+!!q;
  if(N.dataset.s!==sig){N.dataset.s=sig;N.className='nums';const pm=(a,u)=>`<div class="pm"><button data-${a}="-1" data-c="8" aria-label="Moins ${u}">${ic('minus')}</button><button data-${a}="1" data-c="8" aria-label="Plus ${u}">${ic('plus')}</button></div>`;
   N.innerHTML=(q?`<div class="stp kg"><output><b></b><small></small></output>${pm('kg','1 kg')}</div>`:`<div class="stp fix"><output><b></b></output></div>`)+`<div class="stp rp"><output><b></b><small>reps</small></output>${pm('rp','une répétition')}</div>`;
   $$('[data-kg]',N).forEach(e=>e.onclick=()=>{const y=plays[pi],i=info(y),n=numLoad(loadOf(y,i));run.kg[y.e]=mkLoad(n.pre,Math.max(1,n.v+ +e.dataset.kg));saveRun();if(!i.sets.length)put('log',keyOf(),y.e,run.kg[y.e]+' : ');bump('.kg');sync()});
   $$('[data-rp]',N).forEach(e=>e.onclick=()=>{const y=plays[pi];run.reps[y.e]=Math.max(0,Math.min(999,repsOf(y,info(y))+ +e.dataset.rp));saveRun();bump('.rp');sync()})}
  if(q){const t=String(q.v).replace('.',','),e=N.querySelector('.kg b');e.textContent=t;e.className=t.length>2?'sm':'';N.querySelector('.kg small').textContent=two?'kg × 2':'kg'}else N.querySelector('.fix b').textContent=loadTxt(l);
  const r=repsOf(x,c),e=N.querySelector('.rp b');e.textContent=r;e.className=r>99?'sm':'';N.querySelector('[data-rp="-1"]').disabled=!r}
 lab(c.done?(nextStep(L,key)?'Continuer':'Finir la séance'):free?'Marquer comme fait':'Valider la série');
 setStage(x.e);tickRest();frames(el)}
/* Ce qui viendra une fois la série affichée validée */
function nextAfter(L,key,x,k){const st=stepsOf(L),I=new Map(L.map(y=>[y,info(y,key)])),todo=s=>s.x===x?s.k>k:!I.get(s.x).done&&(I.get(s.x).free!=null?s.k===0:s.k>=I.get(s.x).sets.length),at=st.findIndex(s=>s.x===x&&s.k===k);return st.find((s,i)=>i>at&&todo(s))||st.find(todo)||null}
function bump(s){const e=$('nums').querySelector(s);if(!e)return;e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}
const buzz=p=>navigator.vibrate?.(p);

/* ---------- Actions ---------- */
function act(){if(performance.now()<guard)return;const key=keyOf(),L=plays,x=L[pi];if(!x){if(!sending)sendNow(S[si],key,L);return}
 const c=info(x,key);if(c.done){const n=nextStep(L,key);goTo(n?L.indexOf(n.x):L.length);return}
 guard=performance.now()+600;if(c.free!=null)return finish(x);
 const k=c.sets.length,l=loadOf(x,c),r=repsOf(x,c),rec=isRec(x,c,l,r),nx=nextAfter(L,key,x,k),me=stepsOf(L).find(s=>s.x===x&&s.k===k),raw=rawOf(x.e,key),now=joinSets([...c.sets,{l,r}]);
 run.undo.push({e:x.e,raw,now,l,r});if(run.undo.length>60)run.undo.shift();delete run.reps[x.e];delete run.kg[x.e];
 run.rest=nx&&me&&me.rest&&!sameRound(me,nx)?{end:Date.now()+me.rest*1000,dur:me.rest}:null;lastS=null;saveRun();
 put('log',key,x.e,now);if(k+1>=sets(x))put('done',key,x.e,true);
 pi=nx?L.indexOf(nx.x):L.length;sync();flash();buzz(rec?[20,40,60]:18);
 $('say').textContent=`Série ${k+1} validée${run.rest?', repos '+mmss(run.rest.dur):''}`;
 if(rec)toast('star','Record battu',`${r} reps${numLoad(l)?' à '+l:''}`)}
/* « Fait » sans détailler les séries : la charge est notée, comme avant */
function finish(x){const key=keyOf(),c=info(x,key);if(c.free==null&&!c.sets.length)put('log',key,x.e,loadOf(x,c)+' : ');put('done',key,x.e,true);buzz(14);dropUndo(x.e);run.rest=null;saveRun();const n=nextStep(plays,key);pi=n?plays.indexOf(n.x):plays.length;sync();flash()}
function dropUndo(e){run.undo=run.undo.filter(u=>u.e!==e);delete run.reps[e];delete run.kg[e]}
function undo(){const u=run.undo.pop();if(!u)return;const key=keyOf(),i=plays.findIndex(x=>x.e===u.e);run.rest=null;$('play').querySelector('.toast')?.remove();
 if(i<0||rawOf(u.e,key)!==u.now){saveRun();sync();return}
 run.kg[u.e]=u.l;run.reps[u.e]=u.r;saveRun();put('log',key,u.e,u.raw);put('done',key,u.e,false);pi=i;guard=0;sync();$('say').textContent='Dernière série annulée'}
function flash(c){const o=$('play').querySelector('main:not([hidden]) .orb');if(!o)return;const p=document.createElement('div');p.className='pulse';if(c)p.style.setProperty('--pc',c);o.append(p);setTimeout(()=>p.remove(),520)}
function toast(i,a,b){const w=$('play');w.querySelector('.toast')?.remove();const e=document.createElement('div');e.className='rec toast';e.setAttribute('role','status');e.dataset.c=14;e.innerHTML=`${ic(i)}<span>${a}<b>${esc(b)}</b></span>`;w.append(e);frames(w);setTimeout(()=>e.remove(),3300)}

/* ---------- Repos : l'heure de fin est gardée, le décompte reste juste même si l'app a été quittée ---------- */
function tickRest(){const R=run.rest;if(!R)return;const l=(R.end-Date.now())/1000,s=Math.ceil(l);
 if(l<=0){run.rest=null;saveRun();if(l>-3)buzz([60,60,120]);if($('pdo')){sync();flash('var(--cy)');$('say').textContent='Repos terminé'}return}
 if(!$('clk')||s===lastS)return;lastS=s;$('clk').innerHTML=dig(mmss(s));$('line').classList.toggle('soon',s<=5);const n=l/R.dur*60;$$('.ticks path',$('exo')).forEach((p,i)=>p.classList.toggle('off',i>=n))}
setInterval(tickRest,200);

/* ---------- Détails : technique, correction des séries, saisie libre, retrait ---------- */
function details(){const x=plays[pi];if(!x)return;const e=byId[x.e],key=keyOf(),k=kgOf(x),pv=lastLog(x.e),d=document.createElement('dialog'),w=$('play'),rir=rirOf(x);d.className='win open';d.dataset.c=22;d.setAttribute('aria-label',e.n);
 const lo=rirTxt(x).split('-');
 d.innerHTML=`<div class="wh"><h2>${e.n}</h2><button class="sq" data-x aria-label="Fermer">${ic('x')}</button></div><div class="wb"><p class="plan"><b>${nSets(x)} ${x.tour?'tours':'séries'}, ${esc(repsTxt(x))}</b>, ${esc(loadTxt(k.m))}${k.n?', '+esc(k.n):''}</p>
 <p class="plan"><b>RIR ${esc(rir)}</b> : arrête la série quand il te reste ${lo.join(' à ')} répétition${+lo[lo.length-1]>1?'s':''} possible${+lo[lo.length-1]>1?'s':''}.</p>
 ${pv?`<p class="plan">Dernière fois (${pv[0]}) : <b>${esc(pv[1])}</b></p>`:''}
 <h3>Technique</h3><ul>${e.c.map(c=>`<li>${c}</li>`).join('')}</ul><p>Tempo ${x.t}</p><p>Muscles : ${lc(e.m)}</p><p>Si ça gêne : ${lc(e.alt)}</p>
 <div id="ed"></div><div class="acts"><button class="go alt" data-c="14" id="fait"><span></span></button>${adj(wk,S[si]).sub?'':`<button class="lnk" id="rm">Retirer de la séance</button>`}</div></div>`;
 w.append(d);d.showModal();const shut=()=>d.open&&d.close();d.addEventListener('close',()=>{d.remove();sync()});d.onclick=ev=>{if(ev.target===d)shut()};d.querySelector('[data-x]').onclick=shut;
 const wrote=()=>{dropUndo(x.e);saveRun();lab()},lab=()=>{$('fait').lastElementChild.textContent=info(x,key).done?'Annuler « Fait »':'Marquer comme fait'};
 $('fait').onclick=()=>{if(info(x,key).done){put('done',key,x.e,false);dropUndo(x.e);saveRun();shut()}else{finish(x);shut()}};
 if($('rm'))$('rm').onclick=()=>{const a=store.get('hidden',{}),s=S[si];a[s.id]=[...new Set([...(a[s.id]||[]),x.e])];store.set('hidden',a);dropUndo(x.e);saveRun();shut();renderPlay();toast('check','Exercice retiré',"À remettre depuis l'accueil")};
 editor($('ed'),x,key,wrote);lab();frames(w)}
function editor(box,x,key,wrote){let free=info(x,key).free!=null;
 const draw=()=>{const c=info(x,key);
  if(free){box.innerHTML=`<div class="sh"><h3><label for="fr1">Mon résultat</label></h3><button class="lnk">Saisie rapide</button></div><input class="fr1" id="fr1" autocomplete="off" value="${esc(rawOf(x.e,key))}" placeholder="28 kg : 12, 11, 10">`;
   box.querySelector('input').oninput=e=>{put('log',key,x.e,e.target.value);wrote()};
   box.querySelector('.lnk').onclick=()=>{const v=rawOf(x.e,key),p=parseSets(v);if(p.free!=null){const r=(v.split(':')[1]||'').match(/\d+/g)||[];put('log',key,x.e,joinSets(r.map(r=>({l:planLoad(x),r:+r}))));wrote()}free=false;draw()};return}
  const l0=loadOf(x,c),q=numLoad(l0),pre=q?.pre||'';
  box.innerHTML=`<div class="sh"><h3>Mes séries</h3><button class="lnk">Écrire librement</button></div><div class="sets">${Array.from({length:c.n},(_,i)=>{const s=c.sets[i],v=s&&numLoad(s.l);return `<div class="${q?'':'un'}"><span>${x.tour?'Tour':'Série'} ${i+1}</span>${q?`<label><input data-k inputmode="decimal" maxlength="5" autocomplete="off" aria-label="Charge, série ${i+1}" value="${v?String(v.v).replace('.',','):''}" placeholder="${String(q.v).replace('.',',')}"><small>${/^2\s*×/.test(pre)?'kg × 2':'kg'}</small></label>`:''}<label><input data-r inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Répétitions, série ${i+1}" value="${s?s.r:''}" placeholder="–"><small>reps</small></label></div>`}).join('')}</div>`;
  const F=$$('input',box),save=()=>{const full=info(x,key).sets.length>=sets(x),K=$$('[data-k]',box),out=[];let l=l0;$$('[data-r]',box).forEach((f,i)=>{const kv=K[i]&&parseFloat(K[i].value.replace(',','.'));if(kv>0)l=mkLoad(pre,kv);if(f.value!=='')out.push({l,r:+f.value})});
   if(out.length||rawOf(x.e,key))put('log',key,x.e,joinSets(out,l));const now=out.length>=sets(x);if(now!==full)put('done',key,x.e,now);wrote()};
  F.forEach((f,i)=>{f.oninput=()=>{f.value=f.value.replace('k'in f.dataset?/[^\d.,]/g:/\D/g,'');save()};f.onfocus=()=>f.select();f.enterKeyHint=i<F.length-1?'next':'done';f.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();F[i+1]?F[i+1].focus():f.blur()}}});
  box.querySelector('.lnk').onclick=()=>{free=true;draw();box.querySelector('input').focus()}};
 draw()}
