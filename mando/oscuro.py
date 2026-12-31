"""Cuatro estilos, todos con fondo oscuro. Escribe pantallas.css a partir de los colores que ya
   usan los archivos; después corre ligera.py."""
import re
from pathlib import Path
from paleta import lch,rgb
A=Path(__file__).parent
tr=lambda x:' '.join(str(int(x[i:i+2],16)) for i in(1,3,5))
# s: tono y fuerza del fondo · a: tono y fuerza de la letra de color · se: acento de letra
E={
'papel':dict(s=(60,.003),a=(230,.5),btn='#6fd6ff',on='#00202e',hero='#b93c0a',se='#8fe0ff',nav='#161617'),
'cielo':dict(s=(215,.007),a=(205,.5),btn='#ff8a5c',on='#260a00',hero='#0b6b80',se='#7fe3f5',nav='#131819'),
'cobalto':dict(s=(268,.007),a=(262,.55),btn='#ffd21f',on='#1c1500',hero='#1746e0',se='#a9c1ff',nav='#15161a'),
'vino':dict(s=(18,.007),a=(60,.3),btn='#ffe0b8',on='#2a1400',hero='#ab142e',se='#ffd9ad',nav='#191515'),
}
F=('nido.css','estilo.css','foco.css','caja.css','credi.css','partes.css','credi/estilo.css','foco/index.html','caja/index.html','credi/index.html')
X=sorted(set(re.findall(r'--[tf]([0-9a-f]{6})\b',''.join((A/f).read_text('utf8') for f in F))))
T=(A/'temas.css').read_text('utf8');H=sorted(set(re.findall(r'--h([0-9a-f]{6}):',T)))
def tono(x,z):
    L,C,h=lch(x)
    if x=='a3a1ff':return tr(z['se'])
    if L<.45:return rgb(max(.145,.155+(L-.16)*1.45),z['s'][1]*(1+max(0,L-.2)),z['s'][0])
    return rgb(L if L>.6 else L+.08,C*z['a'][1],z['a'][0])
o='/* Lo escribe oscuro.py: no editar a mano. */\n:root,[data-paleta]{--cs:dark;--so:1;'+''.join(f'--{r}{x}:'+(f'var(--h{x})' if x in H else tr('#'+x))+';' for x in X for r in 'tf')+'}\n'
for k,z in E.items():
    o+=f'[data-paleta={k}]'+'{'+''.join(f'--h{x}:{tono(x,z)};' for x in H)+f"--hero:{z['hero']};--btn:{z['btn']};--on:{z['on']};--l1:#0000;--l2:#0000;--nav-f:{z['nav']};--ac:{z['se']}"+'}\n'
(A/'pantallas.css').write_text(o,'utf8');print(len(X),len(H))
