/* ============================================================
   Mouvements de l'athlète, un par identifiant d'exercice (voir programme.js).
   Croquis de profil : x vers l'avant, y vers le bas, sol à y = 160.
     p bassin · t angle du tronc (-90 debout, 180 couché) · f / ff cheville droite / gauche · fa / ffa angle du pied
     h / fh main droite / gauche · hz écartement des mains · fz écartement des pieds · g direction du pouce · ep direction du coude
     k : étapes, de la position 0 à la position 1 · pr matériel · w charge · m : [muscles principaux, secondaires]
     one : un seul côté travaille (le droit)
     yaw : angle de vue (0 = profil, positif = vers l'avant, négatif = vers le dos)
   ============================================================ */
const POSES=(()=>{
const IN=[0,0,-1],FW=[1,0,0],OUT=[0,0,1],UP=[0,1,0];
const lie={p:[140,119],t:180,f:[172,154],fz:14,fy:10};
const flat=[{b:'bench',x1:56,x2:158,y:129}];
const inc30={p:[134,120],t:210,f:[172,154],fz:14,fy:10},pInc30=[{b:'inc',h:[131,128.5],a:150,l:62,s:26,sa:6}];
const sit={p:[104,120],t:-94,f:[138,154],fz:13,fy:12},pSit=l=>[{b:'inc',h:[93,130],a:94,l,s:36}];
const quad={p:[100,119],t:-17,f:[64,153.5],ff:[64,153.5],fa:180,ffa:180,fz:9,flat:1,h:[141,157],hz:15,pd:FW,g:IN,ep:[-1,.2,.4]};
const mat=[{b:'mat'}];
const palmUp={flat:1,g:FW,hz:8,wd:[0,-1,0]};
const step=[{b:'box',x1:116,x2:148,y:136,d:46},{b:'wall',x:151,d:80}];
const wallHand={fh:[147.5,46],fhz:15,flatL:1,pdL:UP,gL:OUT,epL:[-.4,-1,-.3]};
const side={roll:-90,fd:[0,0,1],fdL:[0,0,1],fu:[1,.3,0],fuL:[1,.3,0],kp:OUT,kpL:OUT,fhz:-26,gL:UP,epL:[0,-1,-.3]};
return {
/* ---- Pectoraux ---- */
dc:{b:{...lie,g:IN,ep:[.55,-1,.95]},k:[{h:[98,61],hz:16.5},{h:[104,85],hz:27},{h:[107,104],hz:34}],pr:flat,w:'nf',yaw:56,pitch:25,m:[['pec'],['tri','dav']]},
di:{b:{...inc30,g:IN,ep:[.6,-1,.95]},k:[{h:[99,42],hz:16.5},{h:[106,66],hz:27},{h:[109,86],hz:34}],pr:pInc30,w:'nf',yaw:60,pitch:14,m:[['pec','dav'],['tri']]},
ec:{b:{...inc30,g:[-1,0,0],ep:[.25,-1,.25]},k:[{h:[100,45],hz:9},{h:[101,60],hz:42},{h:[102,92],hz:62}],pr:pInc30,w:'nf',yaw:52,pitch:12,m:[['pec'],['dav']]},
pp2:{b:{f:[62,145.5],ff:[62,145.5],fa:70,ffa:70,fz:7,fy:0,h:[164,157],hz:21,flat:1,pd:FW,g:IN,ep:[-1,.1,.75],hd:-12},k:[{p:[129.6,116],t:-20.4},{p:[134.6,139],t:-3}],pr:mat,band:{to:'back'},yaw:34,pitch:13,m:[['pec'],['tri','dav','abd']]},
dc1:{one:1,b:{...lie,g:IN,ep:[.55,-1,.95],fh:[126,106],fhz:2,flatL:1,pdL:[-.2,0,1],gL:[-1,0,0],epL:[-.2,.2,-1]},k:[{h:[98,61],hz:15},{h:[104,85],hz:27},{h:[107,104],hz:34}],pr:flat,w:'n',yaw:52,pitch:26,m:[['pec'],['tri','obl']]},
/* ---- Dos ---- */
ru:{one:1,b:{p:[95,82],t:-9,f:[103,154],ff:[60,119],ffa:176,fz:17,ffz:9,fh:[139,121],fhz:15,flatL:1,pdL:FW,gL:OUT,epL:[-1,0,-.5],g:FW,ep:[-1,.75,.3],hd:-14},k:[{h:[139,131],hz:17},{h:[113,93],hz:23}],pr:[{b:'bench',x1:46,x2:152,y:125,z:-11}],w:'n',yaw:18,pitch:14,m:[['dor','hdo'],['bic','dar']]},
rp:{b:{p:[98,87],t:-38,f:[120,154],fz:10,g:FW,ep:[-1,1,.4],hd:-14},k:[{h:[134,114],hz:19},{h:[112,92],hz:25}],w:'nf',yaw:-38,pitch:18,m:[['hdo','dor'],['lom','bic','dar']]},
rpa:{b:{p:[100,113],t:-35,f:[46,145.5],ff:[46,145.5],fa:68,ffa:68,fz:13,g:FW,ep:[-1,1,.6],hd:-16},k:[{h:[137,141],hz:18},{h:[116,110],hz:24}],pr:[{b:'inc',h:[104,124],a:35,l:50}],w:'nf',yaw:-34,pitch:20,m:[['hdo'],['dor','dar','bic']]},
tv:{b:{p:[112,119],t:-98,f:[76,153.5],ff:[76,153.5],fa:182,ffa:182,g:IN,hd:-12,ep:[-.5,-1,.7]},k:[{h:[133,27],hz:18},{h:[121,76],hz:27}],band:{to:'hands',at:[164,-22]},pr:[...mat,{b:'door',x:164,y:-22}],yaw:-34,pitch:9,m:[['dor'],['bic','hdo']]},
po:{b:{...lie,...palmUp,ep:[.7,.6,.6]},k:[{h:[99,68],pd:[0,.5,-1]},{h:[64,82],pd:[-.45,.4,-1]},{h:[50,112],pd:[-.8,.25,-.9]}],pr:flat,w:'two',yaw:-24,pitch:13,m:[['dor'],['pec','tri']]},
re:{b:{p:[80,148.5],t:-92,f:[152,152],ff:[152,152],fa:-78,ffa:-78,fz:7,g:UP,ep:[-1,-.1,.35]},k:[{h:[134,114],hz:12},{h:[98,123],hz:20}],band:{to:'feet'},pr:mat,yaw:-32,pitch:16,m:[['hdo','dor'],['bic','dar']]},
tr:{b:{h:[122,-20],hz:25,g:IN,ep:[.1,-1,.8],fz:5,fa:40,ffa:40,hd:-10},k:[{p:[118,81],t:-88,f:[92,143],ff:[90,145]},{p:[114,51],t:-98,f:[84,112],ff:[82,114]}],pr:[{b:'bar',x:122,y:-20}],yaw:-150,pitch:4,m:[['dor'],['bic','hdo']]},
trl:{b:{h:[122,-20],hz:34,g:[-1,0,0],ep:[.1,-1,.8],fz:5,fa:40,ffa:40,hd:-10},k:[{p:[118,81],t:-88,f:[92,143],ff:[90,145]},{p:[114,51],t:-98,f:[84,112],ff:[82,114]}],pr:[{b:'bar',x:122,y:-20,hz:34}],yaw:-118,pitch:6,m:[['dor'],['bic','hdo']]},
trs:{b:{h:[122,-20],hz:15,g:OUT,ep:[.7,-1,.25],fz:5,fa:40,ffa:40,hd:-10},k:[{p:[118,81],t:-88,f:[92,143],ff:[90,145]},{p:[114,51],t:-98,f:[84,112],ff:[82,114]}],pr:[{b:'bar',x:122,y:-20}],yaw:-118,pitch:6,m:[['dor','bic'],['hdo']]},
trp:{b:{h:[122,-20],hz:34,g:IN,ep:[.1,-1,.8],fz:5,fa:40,ffa:40,hd:-10},k:[{p:[118,81],t:-88,f:[92,143],ff:[90,145]},{p:[114,51],t:-98,f:[84,112],ff:[82,114]}],pr:[{b:'bar',x:122,y:-20}],yaw:-118,pitch:6,m:[['dor'],['bic','hdo']]},
/* ---- Épaules ---- */
dm:{b:{...sit,g:IN,ep:[.4,-1,.7]},k:[{h:[107,68],hz:29},{h:[103,43],hz:25},{h:[101,23],hz:16.5}],pr:pSit(50),w:'nf',yaw:62,pitch:8,m:[['dav','dmo'],['tri']]},
el:{b:{g:FW,fz:9,fl:14,La:55,epb:[-1,-.2,0]},k:[{ab:9},{ab:88}],w:'nf',yaw:62,pitch:7,m:[['dmo'],['hdo']]},
fp:{b:{f:[126,154],ff:[108,154],fz:9},k:[{h:[170,42],hz:7,g:IN,ep:[-.3,-.2,1]},{h:[133,24],hz:27,g:[-.7,.3,-.8],ep:[-.5,-.05,1]}],band:{to:'hands',at:[208,36]},pr:[{b:'door',x:208,y:36}],yaw:-36,pitch:14,m:[['dar','hdo'],['dmo']]},
ob:{b:{p:[100,87],t:-24,f:[120,154],fz:10,ab:88,La:53,g:FW,epb:[-1,0,.35],hd:-12},k:[{fl:80},{fl:-4}],w:'nf',yaw:-50,pitch:20,m:[['dar'],['hdo']]},
/* ---- Bras ---- */
ci:{b:{p:[136,121],t:230,f:[172,154],fz:13,fy:10,g:OUT,ep:[-1,-.4,.12]},k:[{h:[107,142],hz:19},{h:[134,117],hz:19},{h:[121,91],hz:18}],pr:[{b:'inc',h:[129.5,129],a:130,l:62,s:28,sa:4}],w:'nf',yaw:36,pitch:9,m:[['bic'],['abr']]},
cu:{b:{g:OUT,ep:[-1,-.4,.1],fz:9},k:[{h:[123,94],hz:18},{h:[147,68],hz:18},{h:[136,44],hz:17}],w:'nf',yaw:42,pitch:8,m:[['bic'],['abr']]},
cm:{b:{g:'n',ep:[-1,-.4,.1],fz:9},k:[{h:[123,94],hz:18},{h:[147,68],hz:18},{h:[136,44],hz:17}],w:'nf',yaw:42,pitch:8,m:[['bic','abr'],[]]},
en:{b:{...sit,...palmUp,ep:[1,.7,.55]},k:[{h:[103,30],pd:[0,.5,-1]},{h:[82,56],pd:[-.5,.3,-1]}],pr:pSit(36),w:'two',yaw:-28,pitch:8,m:[['tri'],[]]},
bf:{b:{...lie,g:'n',ep:[.9,.5,.12]},k:[{h:[97,62],hz:14},{h:[74,74],hz:14},{h:[68,97],hz:14}],pr:flat,w:'nf',yaw:-26,pitch:14,m:[['tri'],[]]},
/* ---- Jambes ---- */
bs:{one:1,b:{t:-80,f:[150,154],ff:[67,117],ffa:164,fz:8,g:FW,hr:[1,-54,4]},k:[{p:[125,86]},{p:[119,119]}],pr:[{b:'bench',x1:22,x2:74,y:124}],w:'nf',yaw:32,pitch:10,m:[['qua','fes'],['isc','add']]},
sru:{one:1,b:{f:[121,154],g:FW,fz:4,ffz:6,hr:[0,-54]},k:[{p:[120,80],t:-90,ff:[110,148],ffa:20,fhr:[4,-53,1]},{p:[109,84],t:-6,ff:[36,88],ffa:88,fhr:[2,-54,0],hd:-10}],w:'f',yaw:-24,pitch:13,m:[['isc','fes'],['lom']]},
rd:{b:{f:[120,154],fz:9,g:IN,ep:[-.6,-.2,1]},k:[{p:[120,80.5],t:-90,hr:[11,-50,-3]},{p:[99,87],t:-14,hr:[-13,-51,-3],hd:-10}],w:'nf',yaw:-32,pitch:13,m:[['isc','fes'],['lom']]},
fa:{one:1,b:{f:[132,154],g:FW,fz:8,ffz:8,hr:[1,-53,8]},k:[{p:[130,80.5],t:-90,ff:[128,154],ffa:0},{p:[116,95],t:-85,ff:[92,143],ffa:30},{p:[101,117],t:-80,ff:[57,146.5],ffa:70}],w:'nf',yaw:32,pitch:10,m:[['qua','fes'],['isc','add']]},
sd:{one:1,b:{f:[118,130],g:FW,fz:8,ffz:10,hr:[1,-54,4]},k:[{p:[117,56],t:-88,ff:[139,121],ffa:4},{p:[107,92],t:-72,ff:[146,152],ffa:-14}],pr:[{b:'box',x1:82,x2:136,y:136,z:12,d:28}],floors:[24],w:'nf',yaw:34,pitch:11,m:[['qua'],['fes','mfe']]},
st:{one:1,b:{f:[146,118],g:FW,fz:8,hr:[1,-54,4]},k:[{p:[112,88],t:-76,ff:[104,154],ffa:0},{p:[142,45],t:-88,ff:[128,108],ffa:26}],pr:[{b:'bench',x1:118,x2:196,y:124}],w:'nf',yaw:-30,pitch:10,m:[['qua','fes'],['isc']]},
gs:{b:{f:[120,154],fz:14,fy:18,kp:[1,0,.42],hb:[17,-6],hz:4,g:UP,ep:[-.25,-1,.22]},k:[{p:[118.5,80.5],t:-89,hd:2},{p:[98,124],t:-64,hd:-24,hb:[17,-3]}],w:'kb',yaw:42,pitch:9,m:[['qua','fes'],['add']]},
ht:{one:1,b:{f:[150,154],fz:7,ffz:8,g:IN,hz:16,ep:[-.6,-.2,1]},k:[{p:[110,117],t:180,ff:[176,94],ffa:-30,h:[107,102],lap:[110,100],hd:14},{p:[104,144],t:216,ff:[164,108],ffa:-20,h:[106,125],lap:[110,124],hd:0}],pr:[{b:'bench',x1:24,x2:76,y:128}],w:'lap',yaw:34,pitch:14,m:[['fes'],['isc']]},
pf:{one:1,b:{f:[142,154],h:[122,157],hz:26,flat:1,pd:FW,g:IN,ep:[-.6,-.2,1],fz:7},k:[{p:[109,125],t:149,ff:[170,88],ffa:-40,hd:26},{p:[115,149],t:180,ff:[176,112],ffa:-40,hd:0}],pr:mat,yaw:30,pitch:14,m:[['fes'],['isc']]},
/* ---- Mollets et proprioception ---- */
mu:{one:1,b:{t:-90,...wallHand,g:FW,hr:[0,-54,3],fz:6,ffz:7},k:[{p:[116,50],f:[116,124],fa:36,ff:[103,112],ffa:40},{p:[109,61.5],f:[109,135],fa:-24,ff:[97,122],ffa:40}],pr:step,floors:[24],w:'n',yaw:-36,pitch:9,m:[['mol'],[]]},
mg:{one:1,b:{t:-86,...wallHand,g:FW,hr:[0,-54,3],fz:6,ffz:7},k:[{p:[108,62],f:[116,124],fa:36,ff:[96,113],ffa:40},{p:[103,73.5],f:[109,135],fa:-24,ff:[92,124],ffa:40}],pr:step,floors:[24],w:'n',yaw:-36,pitch:9,m:[['mol'],[]]},
eq:{one:1,eyes:1,b:{f:[122,144],fz:3,flat:1,hr:[10,-46,14],fhr:[4,-46,16],ffz:8},k:[{p:[121,70],t:-90,ff:[136,112],ffa:22},{p:[123,71],t:-86,ff:[138,110],ffa:22,hr:[8,-42,22],hy:26}],pr:[{b:'pad',x:128,y:150}],floors:[10],yaw:34,pitch:8,m:[['per','mfe'],['mol']]},
se:{one:1,b:{f:[121,154],fz:4,flat:1,hr:[18,-38,16]},k:[{p:[120,80],t:-90,ff:[124,144],ffz:9,ffa:10},{p:[106,97],t:-66,ff:[168,150],ffz:10,ffa:0}],yaw:36,pitch:12,m:[['qua','mfe'],['per','fes']]},
ev:{one:1,b:{p:[76,149],t:-108,f:[150,152],ff:[150,152],ffa:-80,fz:12,h:[54,157],hz:24,flat:1,pd:[-1,0,.2],g:OUT,ep:[-1,.2,.5]},k:[{fd:[.17,.98,-.1],fu:[-1,.17,0]},{fd:[.3,.8,.62],fu:[-.95,.3,.2]}],band:{to:'footR',at:[152,146],z:-14},pr:mat,yaw:58,pitch:17,m:[['per'],[]]},
/* ---- Hanches et gainage ---- */
mw:{b:{p:[112,87],t:-76,f:[118,154],flat:1,hb:[20,-14],hz:3,pd:[.3,.6,-1],g:[.2,1,.3],ep:[-.2,-1,.5],kp:[1,0,.2]},k:[{pz:-6,fz:9,ffz:21},{pz:3,fz:22,ffz:21,f:[118,150]},{pz:7,fz:35,ffz:21,f:[118,154]}],band:{to:'knees'},yaw:60,pitch:9,m:[['mfe'],['fes','qua']]},
plat:{b:{...side,f:[56,146],ff:[54,153.5],fz:0,ffz:0,fh:[163,157],h:[161,48],hz:0,flat:1,flatL:0,pd:UP,g:[1,0,0],ep:[-1,0,0]},k:[{p:[123,127],t:-20},{p:[122,140],t:-32}],pr:mat,yaw:10,pitch:11,m:[['obl','mfe'],['abd']]},
cop:{one:1,b:{...side,f:[88,120],fz:-32,fd:[-1,0,-.2],fu:[0,0,1],kp:[-1,0,.8],ff:[72,152],ffz:-14,fh:[165,157],h:[134,112],hz:9,flat:1,flatL:0,pd:[-.5,-.4,.5],g:[-.6,.5,0],ep:[.2,1,-.2]},k:[{p:[126,126],t:-20},{p:[125,140],t:-33}],pr:[...mat,{b:'bench',x1:34,x2:102,y:126,z:-16}],yaw:10,pitch:13,m:[['add'],['obl']]},
pl:{b:{f:[61,145.5],ff:[61,145.5],fa:70,ffa:70,fz:7,fy:0,h:[199,155.5],hz:12,g:UP,ep:[-.2,-1,.25],hd:-10},k:[{p:[131.8,130.5],t:-8},{p:[131.8,129],t:-9.5}],pr:mat,yaw:30,pitch:12,m:[['abd'],['obl','fes','qua']]},
dbg:{b:{p:[132,149],t:180,flat:1,g:[-1,0,0],ep:[.4,0,1],h:[91,99],hz:15,fh:[91,99],f:[168,113],ff:[168,113],fa:-90,ffa:-90,kp:[-1,1,.05]},k:[{},{h:[46,142],ff:[203,143],ffa:-75,kpL:[-.2,1,0]}],pr:mat,yaw:26,pitch:18,m:[['abd'],['obl']]},
bd:{b:{...quad,hd:-6,fh:[141,157]},k:[{},{h:[190,96],hz:15,g:[0,.8,-.6],ff:[29,113],ffa:100}],pr:mat,yaw:30,pitch:14,m:[['lom','fes'],['abd','dav']]},
pal:{b:{p:[118,82],t:-88,fz:11,fy:8,g:UP,hz:2.6,ep:[-.5,-.6,1]},k:[{h:[139,62]},{h:[166,60]}],band:{to:'both',at:[126,60],z:-66},pr:[{b:'post',x:126,y:60,z:-66}],yaw:50,pitch:12,m:[['obl','abd'],[]]},
sc:{one:1,b:{p:[120,81],t:-90,g:FW,hr:[1,-54,4]},k:[{f:[134,154],fa:-6,ff:[104,150],ffa:28,fhr:[14,-50,2]},{p:[120,80.2],f:[118,154],fa:0,ff:[118,148],ffa:12,fhr:[2,-53,2]},{f:[104,150],fa:28,ff:[134,154],ffa:-6,fhr:[-12,-50,2]}],w:'n',yaw:36,pitch:7,m:[['obl','abr'],['mfe']]},
/* ---- Fin de séance ---- */
win:{b:{fz:10,fy:12,La:52,epb:[-.2,-.3,1],hy:0,g:[-1,0,0]},k:[{p:[120,81],ab:148,hd:-6},{p:[120,79.6],ab:160,hd:-10}],yaw:62,pitch:4,m:[[],[]]},
/* ---- Mobilité ---- */
cv:{b:{...quad},k:[{cb:9,hd:46},{cb:-6,hd:-30,p:[100,121]}],pr:mat,yaw:22,pitch:12,m:[['lom','abd'],[]]},
rt:{b:{...quad,fh:[141,157],fhz:15,flatL:1,pdL:FW,gL:OUT,epL:[-1,.2,-.4]},k:[{h:[126,140],hz:-8,tw:-14,pd:[-.2,-.2,-1],g:[1,0,0],ep:[0,.4,1]},{h:[131,139],hz:36,tw:4,pd:[-.2,-1,.3],g:[1,0,0],ep:[-1,.3,.6]},{h:[139,86],hz:60,tw:22,pd:[0,.5,1],g:[1,0,0],ep:[-1,0,0]},{h:[140,46],hz:34,tw:36,pd:[0,1,.35],g:[1,0,0],ep:[-1,0,0]}],pr:mat,yaw:26,pitch:15,m:[['hdo','obl'],[]]},
mc:{one:1,b:{f:[142,154],ff:[46,153.5],ffa:182,fz:8,t:-88,h:[124,108],hz:11,flat:1,pd:[1,-.35,-.2],g:IN,ep:[-1,-.2,.7]},k:[{p:[86,118]},{p:[101,118.5],h:[138,107],t:-80}],pr:[{b:'wall',x:172,d:64},{b:'mat'}],yaw:20,pitch:11,m:[['mol'],[]]},
h90:{b:{p:[98,149.5],t:-106,h:[74,157],hz:25,flat:1,pd:[-1,0,.2],g:OUT,ep:[-1,.2,.5],f:[146,153],ff:[146,153],fz:21,fy:14},k:[{kp:[.1,.45,1],kpL:[.1,.45,1]},{kp:[.1,.45,-1],kpL:[.1,.45,-1]}],pr:mat,yaw:58,pitch:17,m:[['mfe','add'],[]]}
}})();
if(typeof module!=='undefined')module.exports=POSES;
