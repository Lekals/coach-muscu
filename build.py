#!/usr/bin/env python3
"""Assemble Atalante à partir de src/.
  python3 build.py            -> index.html (app installée, GitHub Pages) et nouvelle version du cache de sw.js
  python3 build.py apercu X   -> X, même page sans les fichiers PWA (artefact claude.ai)"""
import base64,hashlib,pathlib,re,sys
R=pathlib.Path(__file__).parent;S=R/'src';rd=lambda n:(S/n).read_text()
font=lambda f,n,w:"@font-face{font-family:'%s';font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}"%(n,w,base64.b64encode((S/f).read_bytes()).decode())
css=font('sans.woff2','Sofia Sans','400 900')+'\n'+font('tech.woff2','Oxanium','500 700')+'\n'+rd('style.css')+rd('cockpit.css')
js='\n'.join(rd(n) for n in ('programme.js','poses.js','corps.js','perso.js','athlete.js','stage.js','ds.js','seance.js','courbes.js','coros.js','mesures.js','scene.js','cockpit.js','app.js')).replace("if(typeof module!=='undefined')module.exports=POSES;\n",'')
def page(pwa):
    head='''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Atalante</title>
<meta name="claude:search" content="Application de musculation à domicile, en français, pensée pour smartphone. Un athlète 3D animé montre chaque exercice au bon tempo, avec les muscles travaillés allumés en orange. On valide chaque série en plein écran, avec le repos décompté autour de l'athlète, on envoie son ressenti, on consulte un carnet de charges et une bibliothèque d'exercices avec haltères, banc, élastiques et kettlebell.">
<meta name="theme-color" content="#0a1233">
'''
    if pwa: head+='''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Atalante">
'''
    end="\n<script>\nif('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}\n</script>" if pwa else ''
    return head+'<style>\n'+css+'</style>\n</head>\n'+rd('page.html')+'<script>\n{\nconst APERCU='+('false;\n' if pwa else 'true;\n'+rd('exemple.js'))+js+'\n}\n</script>'+end+'\n</body>\n</html>\n'
def essai():
    '''Page d'essai du lien COROS (essai-coros.html), sans aucune mesure dedans'''
    return '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="robots" content="noindex">\n<meta name="referrer" content="no-referrer">\n<title>Essai COROS, Atalante</title>\n<style>\n'+css+'</style>\n</head>\n'+rd('essai.html')+'<script>\n{\n'+'\n'.join(rd(n) for n in ('coros.js','mesures.js','essai.js'))+'\n}\n</script>\n</body>\n</html>\n'
if len(sys.argv)>2 and sys.argv[1]=='apercu': pathlib.Path(sys.argv[2]).write_text(page(False))
else:
    (R/'essai-coros.html').write_text(essai());p=page(True);(R/'index.html').write_text(p);v=hashlib.sha1(p.encode()).hexdigest()[:8]
    w=(R/'sw.js').read_text();(R/'sw.js').write_text(re.sub(r"const CACHE = '[^']*'",f"const CACHE = 'coach-{v}'",w));print('index.html',len(p)//1024,'Ko, cache coach-'+v)
