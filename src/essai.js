/* Page d'essai : une étape par ligne, puis un rapport à copier. Le rapport ne contient ni mesure ni jeton. */
const $=i=>document.getElementById(i),ICI=location.origin+location.pathname,RAP=[],lit=[];
const MSG={cors:'COROS répond, mais refuse les demandes venant d\'une page web. Le lien direct est impossible : il faudra passer par une autre solution du plan.',reseau:'Je n\'arrive pas à joindre COROS. Vérifie ton réseau, puis réessaie.',inscription:'COROS n\'accepte pas qu\'Atalante s\'inscrive toute seule.',refus:'L\'autorisation n\'a pas été donnée.',etat:'Le retour de COROS ne correspond pas à cette demande. Recommence.',jeton:'COROS n\'a pas confirmé l\'autorisation.',expire:'L\'autorisation a expiré.',decouverte:'COROS n\'indique pas comment se connecter.',adresse:'COROS renvoie vers une adresse inattendue. Je m\'arrête là par prudence.'};
const note=(n,ok,t)=>{const l=$('l'),e=document.createElement('li'),b=document.createElement('b');e.className=ok?'ok':'ko';e.append(n,b);b.textContent=t||(ok?'Réussi':'Bloqué');l.append(e);RAP.push(`${ok?'OK' :'KO'} ${n}${t?' : '+t:''}`)};
const tech=(a,b)=>RAP.push(`   ${a} -> ${b}`);
const btn=(t,f,c='')=>{const b=document.createElement('button');b.className='b '+c;b.textContent=t;b.onclick=()=>f(b);return b};
const dire=t=>{const p=document.createElement('p');p.className='msg';p.textContent=t;$('m').prepend(p)};
const sauve=()=>{try{sessionStorage.setItem('essai_rap',JSON.stringify(RAP))}catch(e){}};
function fin(){const o=COROS.infos(),x=o.tk;if(x){tech('durée du jeton',x.dur?Math.round(x.dur/60)+' min':'non dite');tech('renouvelable',x.r?'oui':'non');tech('droits',x.sc||'non dits');tech('autorisé il y a',Math.round((Date.now()-x.ne)/36e5)+' h')}if(o.s)tech('droits proposés',(o.s.sc||[]).join(' ')||'aucun détail');
 const z=$('r');z.replaceChildren(btn('Copier le rapport pour Claude',async b=>{const t='Essai COROS\n'+RAP.join('\n');try{await navigator.clipboard.writeText(t);b.textContent='Rapport copié, colle-le dans le fil'}catch(e){const a=document.createElement('textarea');a.readOnly=true;a.value=t;z.append(a);a.select()}}));
 if(COROS.lie())z.append(btn('Effacer la connexion',b=>{COROS.oublie();b.textContent='Connexion effacée';b.disabled=true;$('m').replaceChildren()},'s'));
 const p=document.createElement('p');p.className='p';p.textContent='Le rapport ne contient aucune mesure de santé ni aucun code d\'accès.';z.append(p)}
const rate=(n,e)=>{note(n,false);tech('raison',`${e.code||e.message} ${e.info||''}`);dire(MSG[e.code]||'L\'essai s\'est arrêté à cette étape. Envoie-moi le rapport.');fin()};
async function lire(){$('b').replaceChildren();$('m').replaceChildren();
 try{const l=await COROS.outils();note('Accès aux données',true);tech('outils',l.length)}catch(e){if(['expire','jeton'].includes(e.code)){rate('Accès aux données',e);$('b').replaceChildren(btn('Me reconnecter',aller));return}return rate('Accès aux données',e)}
 let D;try{D=await MES.lis(COROS)}catch(e){return rate('Lecture des mesures',e)}
 const N={jours:'Santé du jour',vfc:'VFC de la nuit',recup:'Récupération',charge:'Charge',sports:'Séances'};for(const k in N){const n=D[k]?Object.keys(D[k]).length:0;note(N[k],n>0,n?'Lu':D.rate.includes(k)?'Bloqué':'Format non reconnu')}
 const j=MES.iso(new Date()),d=D.jours?.[j]||{},v=D.vfc?.[j]||{},hm=m=>`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`,q=document.createElement('dl');
 for(const[a,b]of[['Nuit',d.slp!=null?hm(d.slp):null],['VFC de la nuit',v.v!=null?v.v+' ms':null],['FC de repos testée',d.rhr!=null?d.rhr+' bpm':null],['Récupération',D.recup?.[j]!=null?D.recup[j]+' %':null]]){const t=document.createElement('dt'),e=document.createElement('dd');t.textContent=a;e.textContent=b??'pas encore reçue';q.append(t,e)}$('m').append(q);
 if(COROS.infos().tk.r)try{await COROS.renouvelle();note('Renouvellement de l\'accès',true)}catch(e){note('Renouvellement de l\'accès',false);tech('raison',`${e.code} ${e.info||''}`)}
 dire('Ça marche. Compare ces valeurs avec ton app COROS, puis envoie-moi le rapport.');fin()}
async function aller(b){b.disabled=true;b.textContent='Je contacte COROS…';$('l').replaceChildren();$('m').replaceChildren();RAP.length=0;
 try{const u=await COROS.connecte(ICI,tech);note('COROS joignable',true);sauve();location.href=u}catch(e){rate('COROS joignable',e);b.disabled=false;b.textContent='Réessayer'}}
(async()=>{const q=new URLSearchParams(location.search);if(q.has('code')||q.has('error')){history.replaceState(null,'',ICI);
  try{for(const x of JSON.parse(sessionStorage.getItem('essai_rap')||'[]'))RAP.push(x)}catch(e){}
  try{await COROS.retour(q);note('Autorisation donnée',true)}catch(e){rate('Autorisation donnée',e);$('b').replaceChildren(btn('Réessayer',aller));return}return lire()}
 if(COROS.lie())return lire();$('b').replaceChildren(btn('Me connecter à COROS',aller))})();
