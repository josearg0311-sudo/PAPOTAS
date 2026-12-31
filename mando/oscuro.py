"""Cuatro estilos, todos con fondo oscuro. Escribe pantallas.css a partir de los colores que ya
   usan los archivos; después corre ligera.py."""
import re
from pathlib import Path
from paleta import lch,rgb
A=Path(__file__).parent
tr=lambda x:' '.join(str(int(x[i:i+2],16)) for i in(1,3,5))
# s: tono y fuerza del fondo · a: tono y fuerza de la letra de color · se: acento de letra
# juego '' = Originales, d = Joyas, b = Neón, c = Medianoche · w: fondo (3), panel, panel alto, letra suave, elegido (2)
E={
('papel',''):dict(s=(265,.012),a=(88,.24),btn='#f2c35b',on='#1d1503',hero='#12141d',se='#ffd98a',nav='#06070b',d='#f2c35b',w={'w1': '#1a1d29', 'w2': '#0c0e15', 'w3': '#06070b', 'wp': '#13151e', 'wq': '#1d202c', 'wt': '#d3d6e0', 'wa': '#f2c35b', 'wb': '#8a6a1f'}),
('papel','d'):dict(s=(272,.030),a=(85,.35),btn='#f2c35b',on='#241700',hero='#141a30',se='#ffdc93',nav='#070a15',d='#f2c35b',w={'w1': '#1a2342', 'w2': '#0d1224', 'w3': '#080b17', 'wp': '#171e36', 'wq': '#212a48', 'wt': '#e2e7f3', 'wa': '#f2c35b', 'wb': '#b98526'}),
('cielo',''):dict(s=(253,.075),a=(250,.30),btn='#7eb6f5',on='#061527',hero='#164277',se='#bfe0ff',nav='#081a33',d='#7eb6f5',w={'w1': '#1f5596', 'w2': '#12386a', 'w3': '#0a2347', 'wp': '#174376', 'wq': '#205390', 'wt': '#d3e4f8', 'wa': '#7eb6f5', 'wb': '#2b6cb8'}),
('cielo','d'):dict(s=(261,.078),a=(252,.30),btn='#f2c35b',on='#241700',hero='#17356f',se='#ffdc93',nav='#081531',d='#a3c5fa',w={'w1': '#1f4384', 'w2': '#112a5a', 'w3': '#091734', 'wp': '#193769', 'wq': '#21447f', 'wt': '#dbe5f8', 'wa': '#5b92ec', 'wb': '#2f62c0'}),
('cobalto',''):dict(s=(162,.030),a=(92,.24),btn='#e2c480',on='#1d1503',hero='#0d281b',se='#f0dba8',nav='#05140c',d='#e2c480',w={'w1': '#0c2619', 'w2': '#081d13', 'w3': '#071a11', 'wp': '#0d281b', 'wq': '#163426', 'wt': '#d2ddd5', 'wa': '#2fa377', 'wb': '#1f7a58'}),
('cobalto','d'):dict(s=(165,.038),a=(92,.24),btn='#e2c480',on='#1d1503',hero='#0f3324',se='#f0dba8',nav='#05130c',d='#e2c480',w={'w1': '#13492f', 'w2': '#0a2a1c', 'w3': '#071a11', 'wp': '#113425', 'wq': '#184432', 'wt': '#dfeae1', 'wa': '#2fa377', 'wb': '#1f7a58'}),
('vino',''):dict(s=(205,.032),a=(200,.28),btn='#e8b04f',on='#241700',hero='#0d2f33',se='#f2c877',nav='#071c1f',d='#9ccbd0',w={'w1': '#103438', 'w2': '#0a272a', 'w3': '#081f22', 'wp': '#16383b', 'wq': '#1e484c', 'wt': '#d3e2e3', 'wa': '#4f9aa3', 'wb': '#1d5f68'}),
('vino','d'):dict(s=(18,.050),a=(60,.22),btn='#f2c35b',on='#241700',hero='#641421',se='#ffdc93',nav='#190508',d='#f0b8a8',w={'w1': '#8c1a30', 'w2': '#4c0e1c', 'w3': '#22070c', 'wp': '#350f18', 'wq': '#4a1722', 'wt': '#f8e3dd', 'wa': '#e05a68', 'wb': '#a32a3c'}),
('papel','b'):dict(s=(285, 0.008),a=(85, 0.35),btn='#f0bd4c',on='#241700',hero='#121216',se='#ffd787',nav='#09090b',d='#f3cf83',w={'w1': '#2b2b33', 'w2': '#121216', 'w3': '#0b0b0d', 'wp': '#1f1f25', 'wq': '#2b2b33', 'wt': '#e8e6e0', 'wa': '#f0bd4c', 'wb': '#b98526'}),
('cielo','b'):dict(s=(308, 0.095),a=(308, 0.35),btn='#9a4fe0',on='#ffffff',hero='#3d1a63',se='#e6ccff',nav='#160826',d='#cf9dff',w={'w1': '#4a1f78', 'w2': '#280f45', 'w3': '#160826', 'wp': '#3d1a63', 'wq': '#4c2578', 'wt': '#e9d8fb', 'wa': '#b064f5', 'wb': '#7f33c9'}),
('cobalto','b'):dict(s=(260, 0.1),a=(250, 0.35),btn='#ffffff',on='#062a66',hero='#0b3d8f',se='#a9d6ff',nav='#04183d',d='#6cbcff',w={'w1': '#1256bd', 'w2': '#0a3680', 'w3': '#06245c', 'wp': '#0d428f', 'wq': '#1650a8', 'wt': '#d3e4f9', 'wa': '#4b95f5', 'wb': '#1f66cf'}),
('vino','b'):dict(s=(203, 0.055),a=(200, 0.35),btn='#6fdcea',on='#02262c',hero='#0a4752',se='#a5edf5',nav='#041f25',d='#6fdcea',w={'w1': '#0c6472', 'w2': '#07363f', 'w3': '#042329', 'wp': '#0c5160', 'wq': '#136878', 'wt': '#dcefed', 'wa': '#35a9bb', 'wb': '#147c8c'}),
('papel','c'):dict(s=(275, 0.012),a=(85, 0.35),btn='#f0bd4c',on='#241700',hero='#0e1016',se='#ffd787',nav='#050609',d='#f3cf83',w={'w1': '#181b25', 'w2': '#0a0c12', 'w3': '#050609', 'wp': '#151822', 'wq': '#1d212d', 'wt': '#e3e5ea', 'wa': '#f0bd4c', 'wb': '#b98526'}),
('cielo','c'):dict(s=(262, 0.05),a=(252, 0.35),btn='#a9d0ff',on='#06203f',hero='#13233f',se='#c3deff',nav='#060c18',d='#8fbcff',w={'w1': '#1b3157', 'w2': '#0b1629', 'w3': '#060c18', 'wp': '#14243f', 'wq': '#1c3052', 'wt': '#d5e1f2', 'wa': '#4f80bf', 'wb': '#2c558c'}),
('cobalto','c'):dict(s=(205, 0.034),a=(195, 0.35),btn='#5fd3cf',on='#01282b',hero='#0b2e34',se='#a6efec',nav='#030f12',d='#5fd3cf',w={'w1': '#0f4147', 'w2': '#071d21', 'w3': '#030f12', 'wp': '#0d3035', 'wq': '#144047', 'wt': '#d2e8e7', 'wa': '#2f9d9d', 'wb': '#176a6d'}),
('vino','c'):dict(s=(10, 0.045),a=(60, 0.3),btn='#efd0a0',on='#3a0b1f',hero='#351020',se='#f8e0bb',nav='#12040a',d='#e6bb84',w={'w1': '#4d172d', 'w2': '#220a14', 'w3': '#12040a', 'wp': '#381423', 'wq': '#481c2f', 'wt': '#efdce0', 'wa': '#a8456a', 'wb': '#742745'}),
}
F=('nido.css','estilo.css','foco.css','caja.css','credi.css','partes.css','credi/estilo.css','foco/index.html','caja/index.html','credi/index.html')
X=sorted(set(re.findall(r'--[tf]([0-9a-f]{6})\b',''.join((A/f).read_text('utf8') for f in F))))
T=(A/'temas.css').read_text('utf8');H=sorted(set(re.findall(r'--h([0-9a-f]{6}):',T)))
def tono(x,z):
    L,C,h=lch(x)
    if x=='a3a1ff':return tr(z['se'])
    if L<.45:return rgb(max(.135,.172+(L-.15)*1.02),z['s'][1]*(1+max(0,L-.2)*1.2),z['s'][0])
    return rgb(min(.99,L+.115*max(0,min(1,(.93-L)/.25))),C*z['a'][1],z['a'][0])
o='/* Lo escribe oscuro.py: no editar a mano. */\n:root,[data-paleta]{--cs:dark;--so:1;--mu1:var(--hero);--mu2:rgb(var(--h070a16));--mu3:rgb(var(--h070a16));--mup:var(--hero);--muq:var(--hero);--mut:#e3e8f2;--mua:var(--btn);--mub:var(--hero);'+''.join(f'--{r}{x}:'+(f'var(--h{x})' if x in H else tr('#'+x))+';' for x in X for r in 'tf')+'}\n'
for (k,g),z in E.items():
    o+=f'[data-paleta={k}]'+(f'[data-juego={g}]' if g else '')+'{'+''.join(f'--h{x}:{tono(x,z)};' for x in H)+f"--hero:{z['hero']};--btn:{z['btn']};--on:{z['on']};--l1:#0000;--l2:#0000;--nav-f:{z['nav']};--ac:{z['se']};--d2:{z['d']};"+';'.join(f'--mu{a[1]}:{b}' for a,b in z['w'].items())+'}\n'
(A/'pantallas.css').write_text(o,'utf8');print(len(X),len(H))
