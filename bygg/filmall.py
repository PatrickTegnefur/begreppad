"""Bygger js/filmall.js: mallen för html-filen som läraren ger till eleverna.

Kör när js/kort.js, kort.css eller den gemensamma designen har ändrats:
    python3 bygg/filmall.py MAPPEN-BRAND

MAPPEN-BRAND är brand/ i repot PatrickTegnefur.github.io. Allt bäddas in i filen, så att den fungerar utan nät.
"""
import base64
import json
import re
import sys
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent
BRAND = Path(sys.argv[1])
TYP = {'.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png'}


def las(fil):
    return fil.read_text(encoding='utf-8')


def som_data(fil):
    """Gör om ett typsnitt eller en bild till text som får plats i filen."""
    return f'data:{TYP[fil.suffix]};base64,' + base64.b64encode(fil.read_bytes()).decode()


# Typsnitt och loggor i pt.css pekar på filer. Byt adresserna mot innehållet.
pt_css = re.sub(r'url\("((?:fonts|logos)/[^"]+)"\)', lambda m: f'url("{som_data(BRAND / m[1])}")', las(BRAND / 'pt.css'))

mall = f'''<!DOCTYPE html>
<html lang="sv" data-profil="ad" data-stil="platt">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<script>try{{var d=document.documentElement,s=localStorage;d.dataset.theme=s.getItem('pt-tema')||'light';d.dataset.storlek=s.getItem('pt-storlek')||'normal'}}catch(e){{}}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Flashcards</title>
<style>{pt_css}</style>
<style>{las(ROT / 'kort.css')}</style>
</head>
<body class="pt">
<header class="pt-banner">
<span class="pt-banner__logo"><span class="pt-logga" aria-hidden="true"></span></span>
<span class="pt-banner__avdelare" aria-hidden="true"></span>
<h1 class="pt-banner__titel">Flashcards</h1>
<div class="pt-banner__knappar"><button class="pt-ikonknapp" type="button" data-pt-storlek></button><button class="pt-ikonknapp" type="button" data-pt-tema></button></div>
</header>
<main class="pt-main" id="app"></main>
<footer class="pt-sidfot"><span>© Patrick Tegnefur</span></footer>
<script>{las(ROT / 'js/kort.js')}</script>
<script>
const PAKET = "KORTLEKARNA";
document.title = PAKET.namn;
addEventListener('popstate', KORT.elevsida(document.getElementById('app'), PAKET, KORT.minne(true)));
</script>
<script>{las(BRAND / 'pt.js')}</script>
</body>
</html>
'''
assert mall.count('"KORTLEKARNA"') == 1

ut = ROT / 'js/filmall.js'
ut.write_text('/* Byggs av bygg/filmall.py. Ändra inte här. */\nwindow.FILMALL = ' + json.dumps(mall, ensure_ascii=False) + ';\n', encoding='utf-8')
print(f'{ut.name}: {ut.stat().st_size // 1024} kB')
