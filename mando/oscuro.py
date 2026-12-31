"""Cuatro estilos, todos con fondo oscuro. Escribe pantallas.css a partir de los colores que ya
   usan los archivos; después corre ligera.py."""
import re
from pathlib import Path
from paleta import lch,rgb
A=Path(__file__).parent
tr=lambda x:' '.join(str(int(x[i:i+2],16)) for i in(1,3,5))
# s: tono y fuerza del fondo · a: tono y fuerza de la letra de color · se: acento de letra
E={
'papel':dict(s=(248, 0.062),a=(85,.35),btn='#f6c14b',on='#241700',hero='#00436e',se='#ffd787',nav='#081a33',d='#7fd0ff'),
'cielo':dict(s=(236, 0.05),a=(85,.35),btn='#f6c14b',on='#241700',hero='#124663',se='#ffd787',nav='#05202b',d='#5fe0f2'),
'cobalto':dict(s=(264, 0.085),a=(85,.35),btn='#f6c14b',on='#241700',hero='#11348e',se='#ffd787',nav='#0a1440',d='#97bbff'),
'vino':dict(s=(275, 0.058),a=(85,.35),btn='#f6c14b',on='#241700',hero='#272d5d',se='#ffd787',nav='#14123a',d='#e6d3a3'),
}
F=('nido.css','estilo.css','foco.css','caja.css','credi.css','partes.css','credi/estilo.css','foco/index.html','caja/index.html','credi/index.html')
X=sorted(set(re.findall(r'--[tf]([0-9a-f]{6})\b',''.join((A/f).read_text('utf8') for f in F))))
T=(A/'temas.css').read_text('utf8');H=sorted(set(re.findall(r'--h([0-9a-f]{6}):',T)))
def tono(x,z):
    L,C,h=lch(x)
    if x=='a3a1ff':return tr(z['se'])
    if L<.45:return rgb(max(.135,.172+(L-.15)*1.02),z['s'][1]*(1+max(0,L-.2)*1.2),z['s'][0])
    return rgb(min(.99,L+.115*max(0,min(1,(.93-L)/.25))),C*z['a'][1],z['a'][0])
o='/* Lo escribe oscuro.py: no editar a mano. */\n:root,[data-paleta]{--cs:dark;--so:1;'+''.join(f'--{r}{x}:'+(f'var(--h{x})' if x in H else tr('#'+x))+';' for x in X for r in 'tf')+'}\n'
for k,z in E.items():
    o+=f'[data-paleta={k}]'+'{'+''.join(f'--h{x}:{tono(x,z)};' for x in H)+f"--hero:{z['hero']};--btn:{z['btn']};--on:{z['on']};--l1:#0000;--l2:#0000;--nav-f:{z['nav']};--ac:{z['se']};--d2:{z['d']}"+'}\n'
(A/'pantallas.css').write_text(o,'utf8');print(len(X),len(H))
