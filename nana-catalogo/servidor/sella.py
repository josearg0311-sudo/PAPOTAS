# Escribe en sw.js la huella de cada archivo de la app. Correr antes de cada commit que cambie la app.
import hashlib, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
L = {'./': 'index.html', 'editar/': 'editar/index.html', **{x: x for x in ['tipos.js', 'instalar.js', 'catalogo.js', 'logo.webp', 'letra/figtree.woff2', 'letra/playball.woff2', 'editar/estilo.css', 'editar/nube.js', 'editar/hojas.js', 'editar/app.js']}}
F = {u: hashlib.sha256((R / a).read_bytes()).hexdigest()[:10] for u, a in L.items()}
s = (R / 'sw.js').read_text(); (R / 'sw.js').write_text(re.sub(r'const F = \{.*?\};', 'const F = ' + json.dumps(F) + ';', s, count=1))
