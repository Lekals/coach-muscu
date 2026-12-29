# Atalante

Application web (PWA) de musculation à domicile : séances du bloc en cours, athlète 3D animé, carnet de charges et bibliothèque d'exercices.

Installation sur Android : ouvrir le site dans Chrome, menu ⋮ puis « Installer l'application ».
Le carnet est enregistré sur le téléphone (localStorage) et sauvegardé en ligne par code.

## Modifier l'app

`index.html` est généré : ne pas le modifier à la main. Les sources sont dans `src/`.

| Fichier | Contenu |
|---|---|
| `src/programme.js` | Exercices, séances, charges prévues (`w`), semaines, reports (`ADJ`). Le seul fichier à toucher pour ajuster le programme. |
| `src/poses.js` | Mouvement de l'athlète pour chaque exercice, matériel, muscles allumés, angle de vue |
| `src/perso.js` | L'athlète : couleurs, épaisseurs de trait, visage, cheveux |
| `src/corps.js` | Données du corps (générées, silhouette MakeHuman CC0) |
| `src/athlete.js` | Moteur 3D : squelette, matériel, rendu encré WebGL2 |
| `src/seance.js` | Séance plein écran : séries, repos, records, corrections |
| `src/courbes.js` | Courbes de progression du carnet, calculées depuis les séries notées |
| `src/stage.js`, `src/ds.js` | Scène de l'avatar (lignes vers les muscles), icônes, biseaux, anneau |
| `src/app.js` | Accueil, bibliothèque, carnet, envoi au coach, sauvegarde |
| `src/style.css`, `src/page.html` | Design system fond nuit (variables en tête), styles des écrans, structure |

Après une modification :

    python3 build.py                  # index.html + version du cache de sw.js
    python3 build.py apercu out.html  # même page pour l'artefact claude.ai

Un nouvel exercice a besoin d'une ligne dans `LIB` (programme.js) et d'une pose du même identifiant (poses.js).
