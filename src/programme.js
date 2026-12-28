/* ============================================================
   PROGRAMME : le seul fichier à modifier pour ajuster charges, reps, séances et calendrier.
   LIB  : exercices [id, nom, groupe, matériel, muscles, intérêt, consignes, alternative, tempo de l'animation]
   S    : séances (w = charge prévue, pré-remplie dans l'app) · W : semaines · ADJ : reports et remplacements
   alt  : dans une séance de S, séance de rechange que l'on choisit dans l'app (tractions le lundi)
   Remplacer un exercice en cours de bloc : garder l'ancien avec fin:2 (dernière semaine, S2) et par:'rd' (son remplaçant),
   ajouter le nouveau avec deb:3 (première semaine, S3). L'historique du carnet reste ainsi complet.
   Après modification : python3 build.py (voir README.md).
   ============================================================ */
/* ---------- Bibliothèque (programme corrigé v2, 17 déc. 2026) ---------- */
const LIB=[
 ['dc','Développé couché haltères','Pecs','Banc,Haltères','Pectoraux, triceps, épaule avant','Exercice de référence de poussée.','Omoplates serrées, pieds au sol, coudes à ~45° du buste; Descente 3 s jusqu\'à l\'étirement des pecs','Prise neutre (paumes face à face) si gêne à l\'épaule.',[3,1,1,.3]],
 ['di','Développé incliné 30°','Pecs','Banc,Haltères','Haut des pectoraux','Étirement sous charge.','Banc à 30° maximum; Haltères au-dessus du haut de la poitrine','Pompes pieds sur le banc.',[3,.3,1,.3]],
 ['ec','Écarté incliné haltères','Pecs','Banc,Haltères','Pectoraux','Étirement sous charge.','Coudes légèrement fléchis et fixes; Descends jusqu\'à l\'étirement, sans douleur','Écarté à l\'élastique.',[3,1,1,.3]],
 ['pp2','Pompes (lestées à l\'élastique)','Pecs','Tapis,Élastiques,Poids du corps','Pectoraux, triceps, gainage','Charge ajustable.','Corps aligné, mains sous les épaules; Poitrine près du sol; Élastique dans le dos si tu dépasses 20 reps','Mains sur le banc.',[3,1,1,.3]],
 ['dc1','Développé couché un bras','Pecs','Banc,Haltères','Pectoraux, obliques','Progression unilatérale.','Main libre sur le ventre; Bassin stable, ne te laisse pas tirer sur le côté','Développé couché haltères.',[3,1,1,.3]],
 ['ru','Rowing unilatéral appui banc','Dos','Banc,Haltères','Grand dorsal, rhomboïdes','Référence de tirage.','Coude vers la hanche; Buste immobile; Pause 1 s en haut','Rowing élastique assis.',[1,1,2,.4]],
 ['rp','Rowing buste penché 2 haltères','Dos','Haltères','Haut du dos, lombaires','Tirage lourd.','Dos plat à ~45°, genoux souples; Serre les omoplates en haut','Rowing poitrine appuyée.',[1,1,2,.4]],
 ['rpa','Rowing poitrine appuyée','Dos','Banc,Haltères','Haut du dos','Tirage sans fatigue lombaire.','Poitrine collée au banc incliné à 30-45°; Pause 2 s en haut','Rowing unilatéral appui banc.',[1,2,2,.4]],
 ['tv','Tirage vertical élastique à genoux','Dos','Élastiques','Grand dorsal','Remplace la traction.','Élastique ancré en haut de porte; Coudes vers les côtes, poitrine haute','Pull-over haltère.',[1,1,2,.4]],
 ['po','Pull-over haltère','Dos','Banc,Haltères','Grand dorsal, dentelé','Étirement du dos.','Une haltère tenue à deux mains; Bas du dos plaqué, coudes légèrement fléchis','Pull-over à l\'élastique.',[3,1,1,.4]],
 ['re','Rowing élastique assis','Dos','Élastiques,Tapis','Haut du dos','Volume sans charge.','Élastique autour des pieds; Dos droit, ne te penche pas en arrière','Rowing unilatéral appui banc.',[1,1,2,.4]],
 ['dm','Développé militaire assis','Épaules','Banc,Haltères','Épaules, triceps','Référence épaules.','Dossier presque vertical; Pas de cambrure','Développé un bras debout.',[1,.3,3,.4]],
 ['el','Élévations latérales','Épaules','Haltères','Deltoïde moyen','Largeur d\'épaules.','Bras presque tendus, coudes fixes qui ne se plient pas pendant le mouvement; Monte à hauteur d\'épaules, aucun élan','Élévations à l\'élastique.',[1,.3,2,.4]],
 ['fp','Face pull élastique','Épaules','Élastiques','Arrière d\'épaule, coiffe des rotateurs','Santé de l\'épaule.','Tire vers le front en écartant les mains; Coudes hauts','Oiseau buste penché.',[1,1,2,.4]],
 ['ob','Oiseau buste penché','Épaules','Haltères','Arrière d\'épaule','Équilibre poussée et tirage.','Charge légère; Mouvement lent','Face pull élastique.',[1,.6,2,.4]],
 ['ci','Curl incliné','Bras','Banc,Haltères','Biceps (en étirement)','Étirement sous charge.','Bras qui pendent derrière le buste; Coudes immobiles','Curl marteau.',[1,.2,3,1]],
 ['cu','Curl haltères debout','Bras','Haltères','Biceps','Simple et efficace.','Paumes vers le haut; Coudes collés au corps, buste immobile','Curl marteau.',[1,.3,2,.4]],
 ['cm','Curl marteau','Bras','Haltères','Biceps, brachial','Simple et sûr.','Paumes face à face; Coudes collés au corps','Curl à l\'élastique.',[1,.3,2,.4]],
 ['en','Extension nuque une haltère','Bras','Banc,Haltères','Triceps (chef long)','Étirement sous charge.','Coudes pointés vers le plafond; Descente derrière la tête','Extension à l\'élastique.',[3,.4,1,.4]],
 ['bf','Barre au front haltères','Bras','Banc,Haltères','Triceps','Variante.','Coudes fixes; Haltères qui descendent à côté de la tête','Extension nuque une haltère.',[3,.4,1,.4]],
 ['bs','Split squat bulgare','Jambes','Banc,Haltères','Quadriceps, fessiers','Référence jambes, unilatéral lourd.','Pied arrière sur le banc; Descente droite, montée rapide','Fente arrière.',[3,1,.7,.3]],
 ['sru','Soulevé de terre roumain unilatéral','Jambes','Haltères,Kettlebell','Ischios, fessiers','Référence chaîne postérieure, les ischios du coureur.','Jambe arrière et buste d\'un bloc; Hanches parallèles au sol','Roumain sur 2 jambes.',[3,.3,1,.4]],
 ['rd','Soulevé de terre roumain','Jambes','Haltères','Ischios, fessiers, lombaires','Référence chaîne postérieure, stable donc plus lourd.','Hanches loin derrière, genoux souples et fixes; Dos plat, haltères au ras des jambes; Descends jusqu\'à l\'étirement des ischios','Hip thrust sur une jambe.',[3,.3,1,.4]],
 ['fa','Fente arrière haltères','Jambes','Haltères','Quadriceps, fessiers','Unilatéral lourd, freinage utile en descente.','Grand pas en arrière, sans bruit; Descente 3 s, genou arrière près du sol; Pousse dans le talon avant','Split squat bulgare.',[3,.3,1,.4]],
 ['sd','Step-down lent depuis le banc','Jambes','Banc,Poids du corps','Quadriceps en excentrique','Préparation aux descentes, en complément des vraies descentes.','Descente 3 s; Le talon libre effleure le sol','Fente arrière lente.',[3,.2,1,.4]],
 ['st','Step-up sur le banc','Jambes','Banc,Haltères','Quadriceps, fessiers','Montée rapide sans saut (remplace la pliométrie).','Pousse sur le pied posé sur le banc; Pas d\'élan de la jambe d\'appui','Split squat bulgare.',[.8,.4,2.5,.4]],
 ['gs','Goblet squat','Jambes','Kettlebell,Haltères','Quadriceps, fessiers','Montée rapide, échauffement.','Talons au sol; Genoux dans l\'axe des pieds','Squat tempo au poids du corps.',[3,.5,.8,.4]],
 ['ht','Hip thrust sur une jambe','Jambes','Banc,Haltères','Fessiers, ischios','Propulsion.','Haut du dos sur le banc; Serre 1 s en haut','Pont fessier sur une jambe.',[2,.3,1,1]],
 ['pf','Pont fessier sur une jambe','Jambes','Tapis,Poids du corps','Fessiers, ischios','Entretien léger.','Bassin aligné; Pause en haut','Pont fessier sur deux jambes.',[2,.3,1,1]],
 ['mu','Montées sur pointes jambe tendue, sur une marche','Mollets et proprioception','Marche,Haltères','Gastrocnémiens, tendon d\'Achille','Encaisse l\'appui en course.','Descente 3 s sous la marche; Pause en bas','Sur deux pieds.',[3,1,1,.4]],
 ['mg','Montées sur pointes genou fléchi, sur une jambe','Mollets et proprioception','Marche,Haltères','Soléaire (environ 7 fois le poids du corps en course)','Priorité coureur.','Genou fléchi à ~30°, garde l\'angle; Descente 3 s','Sur deux pieds.',[3,1,1,.4]],
 ['eq','Équilibre sur une jambe, yeux fermés','Mollets et proprioception','Tapis','Proprioception','Réduit le risque de récidive d\'entorse.','Genou souple; Plus dur : tourne la tête','Yeux ouverts, au sol.',[2,.6,2,.6]],
 ['se','Atteintes en étoile','Mollets et proprioception','Poids du corps','Contrôle genou et cheville','Proprioception dynamique.','Touche loin devant, sur le côté et derrière; Genou d\'appui dans l\'axe','Équilibre statique.',[2,.4,1.5,.4]],
 ['ev','Éversion contre élastique','Mollets et proprioception','Élastiques,Tapis','Péroniers (stabilité latérale de la cheville)','Pour la cheville droite surtout.','Assis, élastique autour de l\'avant-pied; Tourne la plante vers l\'extérieur, lentement','Équilibre sur une jambe.',[1.5,.5,1.5,.4]],
 ['mw','Monster walk élastique','Hanches et gainage','Élastiques','Moyen fessier','Stabilité du bassin en course.','Élastique au-dessus des genoux; Genoux souples, pas lents','Abduction couché à l\'élastique.',[1,.2,1,.2]],
 ['plat','Planche latérale','Hanches et gainage','Tapis','Obliques, moyen fessier','Bassin stable.','Coude sous l\'épaule; Corps aligné','Genoux au sol.',[1.5,.4,1.5,1.2]],
 ['cop','Copenhagen levier court','Hanches et gainage','Banc,Tapis','Adducteurs','Protection de l\'aine.','Genou du dessus sur le banc; Monte la hanche et tiens','Planche latérale.',[1.5,1,1.5,1]],
 ['pl','Planche','Hanches et gainage','Tapis','Gainage profond','La base.','Fessiers serrés; Respire normalement','Sur les genoux.',[2,1,2,1]],
 ['dbg','Dead bug','Hanches et gainage','Tapis','Anti-extension','Gainage du coureur.','Bas du dos plaqué; Bras et jambe opposés, lentement','Jambes seules.',[2,.6,1.5,.4]],
 ['bd','Bird dog','Hanches et gainage','Tapis','Lombaires, fessiers','Stabilité.','Bassin immobile; Allonge-toi plutôt que monter haut','Bras seul, puis jambe seule.',[1.5,1,1.5,.4]],
 ['pal','Pallof press','Hanches et gainage','Élastiques','Anti-rotation','Stabilité du tronc.','Élastique fixé sur le côté; Pousse devant toi et tiens 2 s','À genoux.',[1,2,1,.4]],
 ['sc','Marche du fermier unilatérale','Hanches et gainage','Haltères','Obliques, grip','Posture.','Épaules horizontales; Marche lentement, sans pencher','Tenue statique 30 s par côté.',[.6,0,.6,0]],
 ['cv','Chat-vache','Mobilité','Tapis','Colonne','Échauffement.','Enroule puis creuse le dos; Synchronise avec la respiration','Version assise.',[1.5,.4,1.5,.4]],
 ['rt','Rotations thoraciques à quatre pattes','Mobilité','Tapis','Haut du dos','Échauffement.','Le regard suit la main; Le bassin ne bouge pas','Livre ouvert, allongé sur le côté.',[1.5,.6,1.5,.4]],
 ['mc','Mobilité cheville genou au mur','Mobilité','Mur','Flexion de cheville','Échauffement, compare les deux chevilles.','Talon au sol; Pousse le genou vers le mur','En fente, sans mur.',[1,.6,1,.4]],
 ['h90','90/90 de hanches','Mobilité','Tapis','Rotation de hanche','Échauffement.','Assis, pieds écartés au sol; Bascule les deux genoux d\'un côté puis de l\'autre','Version mains au sol derrière.',[1.5,.3,1.5,.3]]
];
/* Exercices hors maison (matériel « Barre ») : absents de la bibliothèque */
LIB.push(['tr','Tractions','Dos','Barre','Grand dorsal, biceps','Tirage vertical complet.','Bras tendus en bas, épaules basses; Poitrine vers la barre, descente en 2-3 s','Tirage vertical élastique à genoux.',[1,.6,2.5,.4]],
 ['trl','Tractions larges en prise neutre','Dos','Barre','Grand dorsal, haut du dos','Tirage vertical, prise douce pour les épaules.','Paumes face à face, mains plus larges que les épaules; Bras tendus en bas, descente en 2-3 s','Tractions avec un élastique sous les pieds.',[1,.6,2.5,.4]],
 ['trs','Tractions prise biceps (supination)','Dos','Barre','Grand dorsal, biceps','Tirage vertical, biceps très sollicités.','Paumes vers toi, mains à largeur d\'épaules; Coudes vers les côtes; Bras tendus en bas, sans relâcher les épaules','Prise neutre, paumes face à face.',[1,.6,2.5,.4]],
 ['trp','Tractions larges en pronation','Dos','Barre','Grand dorsal, haut du dos','Tirage vertical, prise large.','Paumes vers l\'avant, mains plus larges que les épaules; Poitrine vers la barre, aucun élan','Tractions avec un élastique sous les pieds.',[1,.6,2.5,.4]]);
const EX=LIB.map(([id,n,g,eq,m,why,c,alt,tp])=>({id,n,g,eq:eq.split(','),m,why,c:c.split('; '),alt,tp}));
const byId=Object.fromEntries(EX.map(e=>[e.id,e]));

/* ---------- Programme ---------- */
const RIRT={poly:['2-3','2','1-2','1','3-4'],iso:['2','1','1 (0 dernière série)','0-1','3-4'],leg:['2','2','1-2','1','3-4']};
const S=[
 {id:'ven',sh:'Haut A',off:0,n:'Séance 1',day:'Vendredi',ti:'Haut du corps A',dur:'environ 50 min',
  warm:'Rotations thoraciques 8 par côté, 2 × 15 écartés d\'élastique, 10 passages d\'épaules à l\'élastique, cercles de chevilles, équilibre sur une jambe yeux fermés 2 × 30 s par jambe, monster walk 15 pas par côté, puis 1 série légère de développé couché.',
  ex:[{e:'dc',s:4,r:'8-12',w:'28 kg',t:'3-1-1-0',p:'—',k:'poly',ref:1,ss:'A1'},
      {e:'ru',s:4,r:'8-12 /côté',w:'30 kg',t:'2-0-1-1',p:'90 s',k:'poly',ref:1,ss:'A2'},
      {e:'di',s:3,r:'8-12',w:'26 kg',t:'3-0-1-0',p:'—',k:'poly',ss:'B1'},
      {e:'tv',s:3,r:'12-20',w:'Élastique moyen',t:'2-0-1-1',p:'75 s',k:'poly',ss:'B2'},
      {e:'el',s:3,r:'12-20',w:'10-12 kg, bras presque tendus',t:'2-0-1-0',p:'—',k:'iso',ss:'C1'},
      {e:'ci',s:3,r:'10-15',w:'12 kg',t:'3-1-1-0',p:'60 s',k:'iso',ss:'C2'}],
  short:[['dc','ru','A1 + A2, 3 tours'],['di','tv','B1 + B2, 2 tours']],
  mot:'Le meilleur carnet de charges, c\'est celui qu\'on commence aujourd\'hui.'},
 {id:'dim',sh:'Jambes',off:2,n:'Séance 2',day:'Dimanche',ti:'Jambes force et dos',dur:'environ 60-65 min',
  warm:'Mobilité cheville genou au mur 10 par côté, 90/90 de hanches 5 par côté, 10 ponts fessiers, 10 goblet squats légers, équilibre sur une jambe yeux fermés 2 × 30 s par jambe, éversion contre élastique 15 par pied (pied droit en priorité).',
  ex:[{e:'bs',s:3,r:'6-10 /jambe',w:'2 × 16 kg',t:'3-1-X-0 (montée rapide)',p:'2 min',k:'leg',ref:1,ss:'A'},
      {e:'sru',s:3,r:'8-12 /jambe',w:'26 kg, 1 haltère main opposée',t:'3-0-1-0',p:'90 s',k:'leg',ref:1,ss:'B',fin:2,par:'rd'},
      {e:'rd',s:3,r:'8-12',w:'2 × 24 kg',t:'3-0-1-0',p:'90 s',k:'leg',ref:1,ss:'B',deb:3},
      {e:'rp',s:3,r:'8-12',w:'2 × 26 kg',t:'2-0-1-1',p:'—',k:'poly',ss:'C1'},
      {e:'sd',s:3,r:'8-12 /jambe',w:'2 × 8 kg',t:'3-0-1-0',p:'90 s',k:'leg',ss:'C2',fin:2,par:'fa'},
      {e:'fa',s:3,r:'8-12 /jambe',w:'2 × 18 kg',t:'3-0-1-0',p:'90 s',k:'leg',ss:'C2',deb:3},
      {e:'po',s:3,r:'10-15',w:'26 kg',t:'3-1-1-0',p:'—',k:'iso',ss:'D1'},
      {e:'mg',s:3,r:'12-20 /jambe',w:'26 kg',t:'1-1-3-0',p:'60 s',k:'leg',ref:1,ss:'D2'}],
  short:[['bs','rp','Bulgare + rowing penché, 3 tours'],['rd','mg','Roumain + mollets genou fléchi, 2 tours']],
  mot:'Chaque descente contrôlée ici, c\'est une descente de trail mieux encaissée.'},
 {id:'lun',sh:'Haut B',off:3,n:'Séance 3',day:'Lundi',ti:'Haut du corps B',dur:'environ 60 min',
  warm:'Chat-vache × 8, rotations thoraciques, 2 × 15 face pulls légers, 8 pompes lentes, pont fessier sur une jambe 12 par jambe, équilibre sur une jambe yeux fermés 2 × 30 s par jambe, puis 1 série légère de développé militaire.',
  ex:[{e:'dm',s:3,r:'8-12',w:'24 kg',t:'3-0-1-0',p:'—',k:'poly',ref:1,ss:'A1'},
      {e:'rpa',s:4,r:'8-12',w:'2 × 26 kg',t:'2-0-1-2',p:'90 s',k:'poly',ss:'A2'},
      {e:'pp2',s:3,r:'10-20',w:'Élastique léger',t:'3-1-1-0',p:'—',k:'poly',ss:'B1',rir1:'2'},
      {e:'re',s:3,r:'12-20',w:'Élastique moyen',t:'2-0-1-1',p:'75 s',k:'poly',ss:'B2',rir1:'2'},
      {e:'ec',s:3,r:'12-20',w:'14 kg',t:'3-1-1-0',p:'—',k:'iso',ss:'C1'},
      {e:'fp',s:3,r:'15-20',w:'Élastique léger',t:'2-0-1-1',p:'60 s',k:'iso',ss:'C2'},
      {e:'en',s:3,r:'10-15',w:'22 kg',t:'3-0-1-0',p:'—',k:'iso',ss:'D1'},
      {e:'cm',s:2,r:'10-15',w:'16 kg',t:'2-0-1-0',p:'60 s',k:'iso',ss:'D2'},
      {e:'mu',s:2,r:'12-15 /jambe',w:'1 haltère 8 kg',t:'1-1-3-0',p:'60 s',k:'leg',ss:'D3',rir1:'3'}],
  short:[['dm','rpa','A1 + A2, 3 tours'],['pp2','re','B1 + B2, 2 tours']],
  mot:'Le volume du haut du corps, c\'est ici qu\'il se gagne.',
  /* Séance au choix le lundi : Karim bascule dans l'app, chaque semaine garde son choix et ses notes */
  alt:{ti:'Tractions et biceps',sh:'Tractions',go:'Passer aux tractions',back:'Revenir au haut du corps',dur:'environ 50 min',
   warm:'Cercles d\'épaules et de bras 10 par sens, 10 tractions des omoplates bras tendus, puis 2 séries faciles de 4 tractions.',
   ex:[{e:'trl',s:3,r:'8-10',w:'PDC',wx:'poids du corps',t:'2-0-1-0',p:'2 min',k:'poly',ss:''},
       {e:'trs',s:3,r:'8-10',w:'PDC',wx:'poids du corps',t:'2-0-1-0',p:'2 min',k:'poly',ss:''},
       {e:'trp',s:3,r:'8-10',w:'PDC',wx:'poids du corps',t:'2-0-1-0',p:'2 min',k:'poly',ss:''},
       {e:'cu',s:4,r:'10',w:'12 kg',t:'2-0-1-0',p:'75 s',k:'iso',ss:''},
       {e:'cm',s:4,r:'10',w:'14 kg',t:'2-0-1-0',p:'75 s',k:'iso',ss:''}],
   short:[['trp','cm','A1 + A2, 3 tours'],['trs','cu','B1 + B2, 2 tours']]}}
];
const W=[
 {n:'S1',txt:'Prise de repères · RIR 2-3'},
 {n:'S2',txt:'Un cran au-dessus · RIR 2'},
 {n:'S3',txt:'Semaine dure · RIR 1-2, +1 série sur ★'},
 {n:'S4',txt:'Pic du bloc · RIR 1'},
 {n:'S5',txt:'Semaine allégée · moins de séries, RIR 3-4'}
];
const start=new Date(2026,11,18);
/* Ajustements réels du calendrier (semaine index 0 = S1) */
const ADJ={0:{dim:{off:5,day:'Mercredi',note:'Reportée du dimanche 20 au mercredi soir.'},
 lun:{sub:1,ti:'Tractions',dur:'environ 45-60 min',note:'Remplace « Haut du corps B » cette semaine.',
  warm:'Épaules à l\'élastique, puis 2 séries faciles de 5 tractions.',
  ex:[{e:'tr',s:6,sx:'6 à 8',r:'dures',w:'PDC',wx:'puis lesté',t:'2-0-1-0',p:'2-3 min',rir:'1-2',ss:''}]}}};
