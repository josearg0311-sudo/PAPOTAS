"""Cuatro estilos, todos con fondo oscuro. Escribe pantallas.css a partir de los colores que ya
   usan los archivos; después corre ligera.py."""
import re
from pathlib import Path
from paleta import lch,rgb
A=Path(__file__).parent
tr=lambda x:' '.join(str(int(x[i:i+2],16)) for i in(1,3,5))
# s: tono y fuerza del fondo · a: tono y fuerza de la letra de color · se: acento de letra
# juego '' = Originales, d = Ejecutivo, b = Glaciar, c = Medianoche · w: fondo (3), panel, panel alto, letra suave, elegido (2)
E={
('papel',''):dict(s=(262,0.046),a=(84,.16),btn='#e7be6e',on='#1f1503',hero='#1b2e52',se='#f9ddaa',nav='#03091b',d='#e7be6e',w={'w1': '#1d3562', 'w2': '#071430', 'w3': '#03091b', 'wp': '#1b2e52', 'wq': '#2e4775', 'wt': '#ced8eb', 'wa': '#e7be6e', 'wb': '#385281'}),
('cielo',''):dict(s=(238,0.053),a=(236,.16),btn='#64b0e5',on='#03192a',hero='#00334d',se='#badaf2',nav='#000c17',d='#64b0e5',w={'w1': '#013b58', 'w2': '#001827', 'w3': '#000c17', 'wp': '#00334d', 'wq': '#064d70', 'wt': '#c5dbeb', 'wa': '#64b0e5', 'wb': '#005982'}),
('cobalto',''):dict(s=(162,0.038),a=(162,.16),btn='#54c493',on='#04231a',hero='#0b3826',se='#abe5c7',nav='#000e06',d='#54c493',w={'w1': '#03422b', 'w2': '#001c0f', 'w3': '#000e06', 'wp': '#0b3826', 'wq': '#1c533c', 'wt': '#cbddd3', 'wa': '#54c493', 'wb': '#285f46'}),
('vino',''):dict(s=(303,0.053),a=(303,.16),btn='#b998eb',on='#1d0b36',hero='#382350',se='#dbcff2',nav='#0e051a',d='#b998eb',w={'w1': '#412760', 'w2': '#1d0b2f', 'w3': '#0e051a', 'wp': '#382350', 'wq': '#533873', 'wt': '#dcd3ea', 'wa': '#b998eb', 'wb': '#5e437f'}),
('papel','d'):dict(s=(275,0.034),a=(85,.26),btn='#e8c37c',on='#1d1503',hero='#1d2136',se='#f7e1b2',nav='#070915',d='#e8c37c',w={'w1': '#292d44', 'w2': '#121627', 'w3': '#070915', 'wp': '#1d2136', 'wq': '#2a2e47', 'wt': '#e0e2eb', 'wa': '#e8c37c', 'wb': '#50587e'}),
('cielo','d'):dict(s=(252,0.034),a=(85,.26),btn='#e8c37c',on='#1d1503',hero='#142436',se='#f7e1b2',nav='#040b14',d='#e8c37c',w={'w1': '#1f3044', 'w2': '#0a1827', 'w3': '#040b14', 'wp': '#142436', 'wq': '#1f3246', 'wt': '#dde4eb', 'wa': '#e8c37c', 'wb': '#405d7d'}),
('cobalto','d'):dict(s=(162,0.034),a=(85,.26),btn='#e8c37c',on='#1d1503',hero='#0e291d',se='#f7e1b2',nav='#020d07',d='#e8c37c',w={'w1': '#1a3629', 'w2': '#061c12', 'w3': '#020d07', 'wp': '#0e291d', 'wq': '#1a3729', 'wt': '#dce6e0', 'wa': '#e8c37c', 'wb': '#386650'}),
('vino','d'):dict(s=(205,0.034),a=(85,.26),btn='#e8c37c',on='#1d1503',hero='#04282c',se='#f7e1b2',nav='#000d0f',d='#e8c37c',w={'w1': '#103539', 'w2': '#001c1f', 'w3': '#000d0f', 'wp': '#04282c', 'wq': '#0f373b', 'wt': '#dae5e7', 'wa': '#e8c37c', 'wb': '#28656c'}),
('papel','b'):dict(s=(255,0.037),a=(85,.26),btn='#9ccdf0',on='#04182a',hero='#142337',se='#d0e8fa',nav='#040a15',d='#9ccdf0',w={'w1': '#1f3046', 'w2': '#0a1829', 'w3': '#040a15', 'wp': '#142337', 'wq': '#1f3148', 'wt': '#dee3eb', 'wa': '#9ccdf0', 'wb': '#405c81'}),
('cielo','b'):dict(s=(240,0.037),a=(85,.26),btn='#9ccdf0',on='#04182a',hero='#0c2536',se='#d0e8fa',nav='#010b14',d='#9ccdf0',w={'w1': '#173244', 'w2': '#041927', 'w3': '#010b14', 'wp': '#0c2536', 'wq': '#173346', 'wt': '#dce4ea', 'wa': '#9ccdf0', 'wb': '#34607e'}),
('cobalto','b'):dict(s=(215,0.037),a=(85,.26),btn='#9ccdf0',on='#04182a',hero='#022830',se='#d0e8fa',nav='#000d11',d='#9ccdf0',w={'w1': '#0d353d', 'w2': '#011b21', 'w3': '#000d11', 'wp': '#022830', 'wq': '#0b3640', 'wt': '#dae5e8', 'wa': '#9ccdf0', 'wb': '#226573'}),
('vino','b'):dict(s=(278,0.037),a=(85,.26),btn='#9ccdf0',on='#04182a',hero='#1e2038',se='#d0e8fa',nav='#080915',d='#9ccdf0',w={'w1': '#2a2d46', 'w2': '#131529', 'w3': '#080915', 'wp': '#1e2038', 'wq': '#2b2e49', 'wt': '#e1e2eb', 'wa': '#9ccdf0', 'wb': '#525781'}),
('papel','c'):dict(s=(265,0.014),a=(85,.26),btn='#d8c296',on='#1b1404',hero='#1f232b',se='#efe0bf',nav='#080a0f',d='#d8c296',w={'w1': '#2b2f38', 'w2': '#14171e', 'w3': '#080a0f', 'wp': '#1f232b', 'wq': '#2c303a', 'wt': '#dfe3eb', 'wa': '#d8c296', 'wb': '#535b6a'}),
('cielo','c'):dict(s=(252,0.014),a=(85,.26),btn='#d8c296',on='#1b1404',hero='#1d232b',se='#efe0bf',nav='#070a0f',d='#d8c296',w={'w1': '#293038', 'w2': '#12181e', 'w3': '#070a0f', 'wp': '#1d232b', 'wq': '#2a313a', 'wt': '#dde4eb', 'wa': '#d8c296', 'wb': '#505c6a'}),
('cobalto','c'):dict(s=(165,0.014),a=(85,.26),btn='#d8c296',on='#1b1404',hero='#1b2621',se='#efe0bf',nav='#060c09',d='#d8c296',w={'w1': '#27322d', 'w2': '#111915', 'w3': '#060c09', 'wp': '#1b2621', 'wq': '#28332e', 'wt': '#dce6e1', 'wa': '#d8c296', 'wb': '#4d6057'}),
('vino','c'):dict(s=(205,0.014),a=(85,.26),btn='#d8c296',on='#1b1404',hero='#192527',se='#efe0bf',nav='#050b0c',d='#d8c296',w={'w1': '#253233', 'w2': '#0f191a', 'w3': '#050b0c', 'wp': '#192527', 'wq': '#253335', 'wt': '#dae5e7', 'wa': '#d8c296', 'wb': '#495f62'}),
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
U={'marino': ('#1d2f4b #09172c #030a18 #12233c #1d314d #dee3eb #e8c37c #3d5b89', '#e8c37c', '#1d1503', '#f7e1b2'), 'titanio': ('#2a3036 #14171d #080a0e #1f2329 #2b3138 #dee3eb #9ccdf0 #535c67', '#9ccdf0', '#04182a', '#d0e8fa'), 'oro': ('#2e2f32 #16171a #090a0c #212326 #2f3034 #dfe3eb #e8c37c #585b60', '#e8c37c', '#1a1204', '#f7e1b2'), 'petroleo': ('#103539 #001c1f #000d0f #04282c #0f373b #dae5e7 #e8c37c #28656c', '#e8c37c', '#1d1503', '#f7e1b2'), 'burdeos': ('#44242a #270e13 #140508 #36181e #47242b #ebe0e1 #e6cda0 #7f4853', '#e6cda0', '#1d1305', '#f6e7c9')}
for k,(w,b,on,se) in U.items():
    w=w.split();o+=f'[data-paleta={k}]'+'{'+f'--hero:{w[3]};--btn:{b};--on:{on};--ac:{se};--d2:{b};--nav-f:{w[2]};--l1:#0000;--l2:#0000;'+';'.join(f'--mu{n}:{x}' for n,x in zip('123pqtab',w))+'}\n'
(A/'pantallas.css').write_text(o,'utf8');print(len(X),len(H))
