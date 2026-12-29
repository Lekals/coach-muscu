/* Aperçu sur claude.ai seulement : mesures inventées, pour voir le Cockpit sans COROS. Jamais dans l'app installée. */
const EXEMPLE=(()=>{const j=k=>{const d=new Date();d.setDate(d.getDate()-k);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`},par=(l,f)=>Object.fromEntries(l.map((x,i)=>[j(l.length-1-i),f(x,i)]));
return{M:()=>({lu:Date.now(),rate:[],
 jours:par([[430,52,9800],[455,51,12100],[410,53,7300],[470,50,15200],[445,52,8800],[480,51,17600],[425,53,6900],[462,51,5400]],([s,r,p])=>({pas:p,cal:760,str:27,fc:63,min:44,max:128,rhr:r,slp:s,pro:Math.round(s*.17),leg:Math.round(s*.57),par:Math.round(s*.21),eve:s-Math.round(s*.17)-Math.round(s*.57)-Math.round(s*.21)})),
 vfc:par([68,74,61,79,70,66,73],v=>({v,lo:58,hi:86,ref:71})),recup:par([82,90,74,88,95,79,92],v=>v),
 charge:par([[70,78],[74,78],[72,79],[78,79],[80,80],[76,80],[73,80]],([ct,lt])=>({ct,lt,r:+(ct/lt).toFixed(2)})),
 sports:[{j:j(6),mu:true,min:58,se:20,fc:94},{j:j(5),co:true,min:52,km:10.4,fc:148},{j:j(4),co:true,min:61,km:12.2,fc:141},{j:j(3),mu:true,min:63,se:21,fc:97},{j:j(2),co:true,min:88,km:17.1,fc:139},{j:j(1),mu:true,min:60,se:19,fc:95}]}),
 faites:[[j(6),[['dc',4],['ru',4],['di',3]]],[j(3),[['bs',4],['rd',3],['rp',3]]],[j(1),[['dm',4],['el',3],['fp',3]]]]}})();
