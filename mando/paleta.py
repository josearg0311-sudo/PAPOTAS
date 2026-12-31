"""Paletas de NIDO. Cada color de la app es una ficha (--hXXXXXX) y cada paleta le da su valor.
   Para agregar o cambiar una paleta edita P y vuelve a correr arma.py."""
import re,math
from pathlib import Path
A=Path(__file__).parent
# s: tono y fuerza de fondos y tablas · a: acento claro · z: enlaces · h: tarjeta grande · b: botón · on: letra del botón · l: luces del fondo
P={
'marino':dict(n='Marino',s=(262, 0.85),a=(252, 0.6),z=(72,1.25),h='linear-gradient(112deg,#0000 34%,#ffffff17 47%,#ffffff05 56%,#0000 66%),linear-gradient(155deg,#1d4f9e,#123469 48%,#0a1a36)',b='linear-gradient(180deg,#ffb84a,#ee9420)',on='#1c1204',l=('#2a67d82e', '#1232661f')),
'titanio':dict(n='Titanio',s=(258, 0.22),a=(255, 0.16),z=(250,1.1),h='linear-gradient(112deg,#0000 34%,#ffffff17 47%,#ffffff05 56%,#0000 66%),linear-gradient(155deg,#505966,#2d333c 50%,#15181d)',b='linear-gradient(180deg,#2f6fdd,#1f53b6)',on='#fff',l=('#8b97a826', '#5b667514')),
'oro':dict(n='Oro',s=(262,.42),a=(248,.6),z=(82,1.15),h='linear-gradient(112deg,#0000 34%,#ffffff17 47%,#ffffff05 56%,#0000 66%),linear-gradient(155deg,#5a4517,#23242b 55%,#10131b)',b='linear-gradient(180deg,#e9c266,#bf9132)',on='#1a1204',l=('#bf913224', '#6b521f14')),
'petroleo':dict(n='Petróleo',s=(218, 0.55),a=(205, 0.5),z=(52,1.15),h='linear-gradient(112deg,#0000 34%,#ffffff17 47%,#ffffff05 56%,#0000 66%),linear-gradient(155deg,#116072,#0c3f4d 50%,#07212a)',b='linear-gradient(180deg,#f59a5e,#d97436)',on='#1d0f05',l=('#147f942b', '#0c3f4d1f')),
'burdeos':dict(n='Burdeos',s=(12, 0.32),a=(25, 0.4),z=(82,1.0),h='linear-gradient(112deg,#0000 34%,#ffffff17 47%,#ffffff05 56%,#0000 66%),linear-gradient(155deg,#7c2233,#4b1722 50%,#1e0d12)',b='linear-gradient(180deg,#ecc987,#cda052)',on='#1d1305',l=('#b030452b', '#4b17221f')),
}
def lin(v):v/=255;return v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4
def lch(x):
    r,g,b=(lin(int(x[i:i+2],16)) for i in(0,2,4))
    l,m,s=(k**(1/3) for k in(.4122214708*r+.5363325363*g+.0514459929*b,.2119034982*r+.6806995451*g+.1073969566*b,.0883024619*r+.2817188376*g+.6299787005*b))
    a=1.9779984951*l-2.428592205*m+.4505937099*s;b=.0259040371*l+.7827717662*m-.808675766*s
    return .2104542553*l+.793617785*m-.0040720468*s,math.hypot(a,b),math.degrees(math.atan2(b,a))%360
def rgb(L,C,h):
    while 1:
        a,b=C*math.cos(math.radians(h)),C*math.sin(math.radians(h));l,m,s=(L+.3963377774*a+.2158037573*b)**3,(L-.1055613458*a-.0638541728*b)**3,(L-.0894841775*a-1.291485548*b)**3
        v=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]
        if C<=0 or all(-.0005<=x<=1.0005 for x in v):break
        C=max(0,C-.004)
    return ' '.join(str(round(255*max(0,min(1,12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055)))) for x in v)
def toca(x):L,C,h=lch(x);return C>.012 and 240<=h<=302
def vivo(t):
    """El segundo color: el mismo del botón, o su versión clara si el botón es oscuro."""
    x=re.search(r'#(\w{6})',t['b'])[1];L,C,h=lch(x);return rgb(max(L,.74),C,h)
def ficha(css):
    css=re.sub(r'linear-gradient\(150deg,#6d69f5,#524ddb\)','var(--btn)',css)
    css=re.sub(r'background:#5d59ea(!important)?;color:#fff(!important)?(;-webkit-text-fill-color:#fff!important)?',lambda m:f"background:var(--btn){m[1] or ''};color:var(--on){m[2] or ''}"+(';-webkit-text-fill-color:var(--on)!important' if m[3] else ''),css)
    css=re.sub(r'linear-gradient\(155deg,#5b56e6,#3f3bb8 48%,#25245f\)','var(--hero)',css)
    def hx(m):
        x=m[1].lower();y=x if len(x)>4 else ''.join(c*2 for c in x)
        if not toca(y[:6]):return m[0]
        return f'rgb(var(--h{y[:6]})'+(f'/{int(y[6:],16)/255:.3g}' if len(y)>6 else '')+')'
    css=re.sub(r'(?<![&\w"\'])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])',hx,css)
    def rg(m):
        x='%02x%02x%02x'%(int(m[1]),int(m[2]),int(m[3]));return f'rgb(var(--h{x})/{m[4]})' if toca(x) else m[0]
    return re.sub(r'rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)\s*[/,]\s*([\d.]+%?)\)',rg,css)
def html(s):
    s=re.sub(r'<style[^>]*>.*?</style>',lambda m:ficha(m[0]),s,flags=re.S)
    return re.sub(r'\b(fill|stroke|stop-color)=(["\'])#([0-9a-f]{6})\2',lambda m:f'{m[1]}={m[2]}rgb(var(--h{m[3]})){m[2]}' if toca(m[3]) else m[0],s)
def todo():
    U=set()
    for p in('nido.css','foco.css','caja.css','credi.css','credi/estilo.css','foco/index.html','caja/index.html','credi/index.html','nido.js'):
        f=A/p;s=f.read_text('utf8')
        if p.endswith('.js'):pass
        else:s=html(s) if p.endswith('html') else ficha(s);f.write_text(s,'utf8')
        U|=set(re.findall(r'--h([0-9a-f]{6})\b',s))
    o='/* Lo escribe paleta.py: no editar a mano. */\n'
    for k,t in P.items():
        o+=(':root,' if k=='marino' else '')+f'[data-paleta={k}]'+'{'
        for x in sorted(U):
            L,C,h=lch(x);H,c=t['s'] if L<.45 else t['z'] if x=='a3a1ff' else t['a'];o+=f'--h{x}:{vivo(t) if x=="a3a1ff" else rgb(L,C*c if C>.05 or L<.45 else C,H)};'
        o+=f"--hero:{t['h']};--btn:{t['b']};--on:{t['on']};--l1:{t['l'][0]};--l2:{t['l'][1]};"+'}\n'
    (A/'temas.css').write_text(o,'utf8');print(len(U),'fichas,',len(P),'paletas')
