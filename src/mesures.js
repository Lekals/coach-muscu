/* ============================================================
   Mesures COROS : lit les réponses (du texte) et en tire les valeurs du Cockpit.
   Une valeur introuvable reste absente : jamais de zéro ni de valeur de remplacement.
   ============================================================ */
const MES=(()=>{
const num=(t,r)=>{const m=t.match(r);return m?+m[1].replace(/[,\s\u202f]/g,''):null};
const minu=s=>{if(!s)return null;const h=s.match(/(\d+)\s*h/),m=s.match(/(\d+)\s*m/);return h||m?(h?+h[1]*60:0)+(m?+m[1]:0):null},dur=(t,l)=>minu((t.match(new RegExp(l+':\\s*((?:\\d+\\s*h)?\\s*(?:\\d+\\s*m(?:in)?)?)'))||[])[1]);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
/* Découpe un texte en blocs datés : {'2026-01-31': 'texte du jour'} */
const blocs=(t,re)=>{const o={},p=[...t.matchAll(re)];p.forEach((m,i)=>o[m[1].replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3')]=t.slice(m.index+m[0].length,p[i+1]?.index));return o};
const jours=t=>Object.fromEntries(Object.entries(blocs(t,/^-+\s*(\d{8})\s*-+\s*$/gm)).map(([d,b])=>{const s=b.split(/^Sleep Summary:/m)[1]||'';return[d,{
 pas:num(b,/^Steps:\s*([\d,]+)/m),cal:num(b,/Calories:\s*([\d,]+)\s*kcal/),str:num(b,/^Average Stress:\s*(\d+)/m),fc:num(b,/^Heart Rate:\s*Avg\s*(\d+)/m),min:num(b,/^Heart Rate:.*?Min\s*(\d+)/m),max:num(b,/^Heart Rate:.*?Max\s*(\d+)/m),
 /* Seule la FC de repos TESTÉE compte. « Resting HR (current) » en tête de réponse est ignorée. */
 rhr:num(b,/^Test RHR:\s*(\d+)/m),slp:dur(s,'Total'),pro:dur(s,'Deep'),leg:dur(s,'Light'),par:dur(s,'REM'),eve:dur(s,'Awake')}]}));
/* VFC : l'analyse nocturne officielle seulement, pas la série brute ni « HRV Baseline » de la synthèse */
const vfc=t=>Object.fromEntries(Object.entries(blocs(t.split(/^Sleep HRV Time Series/m)[0],/^(\d{4}-\d\d-\d\d):\s*$/gm)).map(([d,b])=>{const r=b.match(/Normal Range:\s*(\d+)\s*-\s*(\d+)/);return[d,{v:num(b,/HRV Avg:\s*(\d+)/),lo:r?+r[1]:null,hi:r?+r[2]:null,ref:num(b,/Baseline:\s*(\d+)/)}]}));
const recup=t=>Object.fromEntries([...t.matchAll(/^(\d{4}-\d\d-\d\d):\s*(\d+)\s*%/gm)].map(m=>[m[1],+m[2]]));
const charge=t=>Object.fromEntries(Object.entries(blocs(t,/^(\d{4}-\d\d-\d\d)\s*$/gm)).map(([d,b])=>[d,{ct:num(b,/Short-Term Load:\s*(\d+)/),lt:num(b,/Long-Term Load:\s*(\d+)/),r:num(b,/Load Ratio:\s*([\d.]+)/)}]));
const sports=t=>t.split(/^(?=\d+\. )/m).slice(1).map(b=>{const m=b.match(/^\d+\.\s*(.+?)\s*—\s*(\d{4}-\d\d-\d\d)/),d=(b.match(/Duration:\s*([\d:]+)/)||[])[1],s=num(b,/SportType:\s*(\d+)/);if(!m||!d)return null;
 const p=d.split(':').map(Number);return{j:m[2],mu:s===402,co:s>=100&&s<=103,min:Math.round(p.reduce((a,x)=>a*60+x,0)/60),km:num(b,/Distance:\s*([\d.]+)\s*km/),se:num(b,/Sets:\s*(\d+)/),fc:num(b,/Avg HR:\s*(\d+)/)}}).filter(Boolean);
const TXT={jours,vfc,recup,charge,sports};
/* Lit tout ce qu'il faut au Cockpit. Une lecture ratée n'empêche pas les autres. */
async function lis(C){const f=d=>iso(d).replace(/-/g,''),a=new Date(),b=new Date();b.setDate(b.getDate()-13);const lots=[['jours','queryDailyHealthData',{days:8}],['vfc','querySleepHrv',{days:7}],['recup','queryEvoLab',{section:'recovery',days:7}],['charge','queryEvoLab',{section:'trainingLoad',days:7}],['sports','querySportRecords',{startDate:f(b),endDate:f(a),limit:40}]];
 const o={lu:Date.now(),rate:[]};let e1=null;for(const[k,n,p]of lots)try{o[k]=TXT[k](await C.outil(n,p))}catch(e){if(['expire','absent','jeton','cors','reseau'].includes(e.code))throw e;e1=e;o.rate.push(k)}
 if(o.rate.length===lots.length)throw e1;return o}
return{...TXT,lis,iso}})();
