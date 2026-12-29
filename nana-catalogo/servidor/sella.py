import re as _re, sys as _sys, collections as _co, pathlib as _pa
# Un id repetido puede apagar un formulario entero (pasó con el de entrar): mejor no publicar
for _f in ('index.html', 'editar/index.html'):
    _r = [k for k, n in _co.Counter(_re.findall(r'\bid="([^"]*)"', (_pa.Path(__file__).resolve().parent.parent / _f).read_text())).items() if n > 1]
    if _r: _sys.exit(f'{_f}: ids repetidos {_r}')
# Escribe en sw.js la huella de cada archivo de la app. Correr antes de cada commit que cambie la app.
import hashlib, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
L = {'./': 'index.html', 'editar/': 'editar/index.html', **{x: x for x in ['tipos.js', 'instalar.js', 'catalogo.js', 'logo.webp', 'letra/figtree.woff2', 'letra/playball.woff2', 'editar/estilo.css', 'editar/nube.js', 'editar/hojas.js', 'editar/chat.js', 'editar/app.js']}}
F = {u: hashlib.sha256((R / a).read_bytes()).hexdigest()[:10] for u, a in L.items()}
s = (R / 'sw.js').read_text(); (R / 'sw.js').write_text(re.sub(r'const F = \{.*?\};', 'const F = ' + json.dumps(F) + ';', s, count=1))
# La página pide los productos por adelantado: la dirección debe ser idéntica a la que usa catalogo.js o se pediría dos veces
_q = re.search(r"lee\('(nana_prendas\?[^']+)' \+ n\)", (R / 'catalogo.js').read_text()).group(1) + '0'
if _q not in (R / 'index.html').read_text(): raise SystemExit('index.html pide los productos con otra dirección que catalogo.js')
