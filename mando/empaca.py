# Escribe en sw.js la huella de cada archivo: al actualizar solo se baja lo que cambió.
import re, hashlib
B = ['index.html', 'nido.css', 'color/inicio.css', 'color/foco.css', 'color/caja.css', 'color/credi.css', 'estilo.css', 'orden.css', 'nido.js', 'aparte.js', 'caja.css', 'foco.css', 'credi.css', 'partes.css', 'manifest.webmanifest', 'logo-192.png', 'arte/manana.webp', 'arte/tarde.webp', 'arte/noche.webp', 'arte/manana-v.webp', 'arte/tarde-v.webp', 'arte/noche-v.webp', 'arte/acero.webp', 'arte/papel.webp', 'arte/oro-v.webp', 'arte/oro.webp', 'arte/sube-v.webp', 'arte/sube.webp', 'caja/index.html', 'caja/app.js', 'letra/space-grotesk.woff2', 'caja/textura/metal.webp', 'foco/index.html', 'foco/app.js', 'credi/index.html', 'credi/app.js', 'credi/motor.js', 'credi/nube.js', 'credi/estilo.css']
v = re.search(r"V = '(mando-\d+)'", open('sw.js', encoding='utf8').read()).group(1); q = open('nido.js', encoding='utf8').read(); q, n = re.subn(r"const VER = 'mando-\d+'", f"const VER = '{v}'", q); assert n == 1; open('nido.js', 'w', encoding='utf8').write(q)
s = open('sw.js', encoding='utf8').read()
L = ', '.join(f"'{f}': '{hashlib.sha256(open(f, 'rb').read()).hexdigest()[:12]}'" for f in B)
s, n = re.subn(r'B = \{[^}]*\}', 'B = {' + L + '}', s); assert n == 1
open('sw.js', 'w', encoding='utf8').write(s)
