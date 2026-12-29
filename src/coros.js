/* ============================================================
   Lien direct avec COROS : le téléphone parle à COROS, sans intermédiaire.
   Autorisation OAuth 2.0 (PKCE) puis lecture par le serveur MCP officiel.
   Le jeton et les mesures restent dans ce navigateur (clé cm_coros) :
   jamais dans le dépôt, ni dans la sauvegarde du carnet, ni dans les retours.
   ============================================================ */
const COROS=(()=>{
const SRV=['https://mcp.coros.com/mcp','https://mcpeu.coros.com/mcp'],KEY='cm_coros';
/* Lecture seule : aucun autre outil n'est appelé, même si l'autorisation en permet plus */
const LIRE=new Set(['queryDailyHealthData','querySleepHrv','querySleepOverview','queryEvoLab','querySportRecords']);
const get=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}},set=o=>localStorage.setItem(KEY,JSON.stringify(o)),maj=p=>{const o={...get(),...p};set(o);return o};
const err=(code,info)=>Object.assign(new Error(code),{code,info});
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),alea=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
const secu=u=>{try{const x=new URL(u);return x.protocol==='https:'&&/(^|\.)coros\.com$/.test(x.hostname)}catch(e){return false}};
/* fetch échoue sans dire pourquoi : une demande « no-cors » distingue un refus du navigateur d'une panne de réseau */
async function net(u,o){try{return await fetch(u,{cache:'no-store',...o})}catch(e){let vu=false;try{await fetch(u,{mode:'no-cors',cache:'no-store'});vu=true}catch(x){}throw err(vu?'cors':'reseau',new URL(u).host)}}
const js=async r=>{try{return await r.json()}catch(e){return null}};
/* Adresses d'autorisation : décrites par le serveur lui-même */
async function decouvre(log=()=>{}){let last,mur;
 /* Une page absente peut répondre sans autorisation de lecture : on essaie quand même les adresses suivantes */
 const voir=async x=>{try{const r=await net(x),d=r.ok?await js(r):null;log(new URL(x).host+new URL(x).pathname,r.status);return d}catch(e){log(new URL(x).host+new URL(x).pathname,e.code);if(e.code!=='cors')throw e;mur=e}};
 for(const mcp of SRV){const u=new URL(mcp),wk=n=>[`${u.origin}/.well-known/${n}${u.pathname}`,`${u.origin}/.well-known/${n}`];let as=[],rs=mcp;
  try{for(const x of wk('oauth-protected-resource')){const d=await voir(x);if(d?.authorization_servers?.length){as=d.authorization_servers;rs=d.resource||mcp;break}}
   for(const a of as.length?as:[u.origin]){if(!secu(a)){log('serveur inattendu',new URL(a).host);continue}
    const o=new URL(a),p=o.pathname.replace(/\/$/,'');for(const x of [`${o.origin}/.well-known/oauth-authorization-server${p}`,`${o.origin}${p}/.well-known/oauth-authorization-server`,`${o.origin}${p}/.well-known/openid-configuration`]){
     const d=await voir(x);
     if(d?.authorization_endpoint&&d.token_endpoint){if(!secu(d.authorization_endpoint)||!secu(d.token_endpoint)||d.registration_endpoint&&!secu(d.registration_endpoint))throw err('adresse',new URL(d.authorization_endpoint).host);
      return{mcp,rs,auth:d.authorization_endpoint,tok:d.token_endpoint,reg:d.registration_endpoint||'',sc:d.scopes_supported||[],pk:d.code_challenge_methods_supported||[]}}}}
   last=mur||err('decouverte',u.host)}catch(e){last=e;log(u.host,e.code||e.message)}}
 throw last}
async function inscrit(s,retour){if(!s.reg)throw err('inscription','aucune adresse');
 const r=await net(s.reg,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({client_name:'Atalante',redirect_uris:[retour],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none'})}),d=await js(r);
 if(!r.ok||!d?.client_id)throw err('inscription',`HTTP ${r.status} ${d?.error||''}`);return{id:d.client_id,sec:d.client_secret||''}}
/* Demande seulement les droits de lecture quand COROS les distingue */
const droits=l=>l.filter(x=>!/write|create|update|delete|manage|admin/i.test(x)).join(' ');
async function connecte(retour,log){const s=await decouvre(log),c=await inscrit(s,retour);log?.('inscription','ok');
 const v=alea(48),st=alea(18),ch=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),sc=droits(s.sc);
 maj({s,c,v,st,retour,tk:null});const u=new URL(s.auth);
 for(const[k,x]of Object.entries({response_type:'code',client_id:c.id,redirect_uri:retour,code_challenge:ch,code_challenge_method:'S256',state:st,resource:s.rs,...(sc?{scope:sc}:{})}))u.searchParams.set(k,x);
 return u.href}
async function jeton(p){const{s,c}=get(),b=new URLSearchParams({client_id:c.id,resource:s.rs,...p});if(c.sec)b.set('client_secret',c.sec);
 const r=await net(s.tok,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',accept:'application/json'},body:b}),d=await js(r);
 if(!r.ok||!d?.access_token)throw err('jeton',`HTTP ${r.status} ${d?.error||''}`);
 const old=get().tk||{};return maj({tk:{a:d.access_token,r:d.refresh_token||old.r||'',fin:d.expires_in?Date.now()+d.expires_in*1e3:0,dur:d.expires_in||0,sc:d.scope||'',ne:old.ne||Date.now()},v:'',st:''}).tk}
/* Retour de la page COROS : ?code=…&state=… */
async function retour(q){const o=get();if(q.get('error'))throw err('refus',q.get('error'));if(!o.st||q.get('state')!==o.st)throw err('etat');
 return jeton({grant_type:'authorization_code',code:q.get('code'),redirect_uri:o.retour,code_verifier:o.v})}
let ren=null;const renouvelle=()=>ren??=jeton({grant_type:'refresh_token',refresh_token:get().tk?.r}).finally(()=>ren=null);
let sess='',no=0;
async function appel(method,params,notif,re){let{s,tk}=get();if(!tk)throw err('absent');if(tk.fin&&tk.fin<Date.now()+6e4&&tk.r)tk=await renouvelle();
 const r=await net(s.mcp,{method:'POST',headers:{'content-type':'application/json',accept:'application/json, text/event-stream',authorization:'Bearer '+tk.a,...(method==='initialize'?{}:{'mcp-protocol-version':'2025-06-18'}),...(sess?{'mcp-session-id':sess}:{})},body:JSON.stringify({jsonrpc:'2.0',method,...(params?{params}:{}),...(notif?{}:{id:++no})})});
 if(r.status===401&&tk.r&&!re){await renouvelle();return appel(method,params,notif,1)}
 if(r.status===401)throw err('expire');if(!r.ok)throw err('serveur',`HTTP ${r.status}`);
 sess=r.headers.get('mcp-session-id')||sess;if(notif)return;
 const t=await r.text();let d;
 if(/event-stream/.test(r.headers.get('content-type')||''))for(const b of t.split(/\r?\n\r?\n/)){const x=b.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5)).join('\n');try{const j=JSON.parse(x);if(j.id!=null)d=j}catch(e){}}
 else try{d=JSON.parse(t)}catch(e){}
 if(!d)throw err('reponse');if(d.error)throw err('serveur',String(d.error.code??''));return d.result}
let pret=null;
const ouvre=()=>pret??=(async()=>{const i=await appel('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'Atalante',version:'1'}});await appel('notifications/initialized',null,true);return i})().catch(e=>{pret=null;throw e});
async function outil(name,args={}){if(!LIRE.has(name))throw err('interdit',name);await ouvre();const r=await appel('tools/call',{name,arguments:args});if(r?.isError)throw err('outil',name);
 let t=(r?.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('\n');if(/^\s*"/.test(t))try{t=JSON.parse(t)}catch(e){}return t}
const outils=async()=>{await ouvre();return((await appel('tools/list',{}))?.tools||[]).map(t=>t.name)};
return{connecte,retour,outil,outils,renouvelle,lie:()=>!!get().tk,infos:()=>{const{s,tk}=get();return{s,tk:tk&&{dur:tk.dur,r:!!tk.r,sc:tk.sc,ne:tk.ne}}},oublie:()=>{localStorage.removeItem(KEY);sess='';pret=null}}
})();
