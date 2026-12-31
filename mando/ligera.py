"""Último paso: cada parte carga solo los colores que usa (color/<parte>.css), en vez de todos."""
import re
from pathlib import Path
A=Path(__file__).parent;V=re.compile(r'--[tfh][0-9a-f]{6}\b')
base=(A/'temas.css').read_text('utf8'),(A/'pantallas.css').read_text('utf8')
def reglas(s):return [(m[1].strip(),[d for d in m[2].split(';') if d.strip()]) for m in re.finditer(r'([^{}]+)\{([^{}]*)\}',re.sub(r'/\*.*?\*/','',s,flags=re.S))]
R=[reglas(s) for s in base];G={}
for L in R:
    for _,D in L:
        for d in D:
            k,v=d.split(':',1);G.setdefault(k.strip(),set()).update(V.findall(v))
P={'inicio':('nido.css','estilo.css','index.html','nido.js'),'foco':('foco/index.html','foco/app.js','foco.css','partes.css'),'caja':('caja/index.html','caja/app.js','caja.css','partes.css'),'credi':('credi/index.html','credi.css','partes.css','credi/estilo.css','credi/app.js','credi/motor.js')}
(A/'color').mkdir(exist_ok=True)
for n,F in P.items():
    U=set(V.findall(''.join((A/f).read_text('utf8') for f in F)))|{'--h070a16','--ha3a1ff'}
    for k in G:
        if not V.fullmatch(k):U|=G[k]
    while True:
        N=U|{x for k in U for x in G.get(k,())}
        if N==U:break
        U=N
    o='/* Lo escribe ligera.py: no editar a mano. */\n'
    for L in R:
        for sel,D in L:
            q=[d.strip() for d in D if not V.fullmatch(d.split(':',1)[0].strip()) or d.split(':',1)[0].strip() in U]
            if q:o+=sel+'{'+';'.join(q)+'}\n'
    (A/'color'/f'{n}.css').write_text(o,'utf8');print(n,len(U),len(o))
    p=A/('index.html' if n=='inicio' else f'{n}/index.html');s=p.read_text('utf8');z='' if n=='inicio' else '../'
    s=s.replace(f'<link rel="stylesheet" href="{z}temas.css"><link rel="stylesheet" href="{z}pantallas.css">',f'<link rel="stylesheet" href="{z}color/{n}.css">')
    assert f'{z}color/{n}.css' in s;p.write_text(s,'utf8')
