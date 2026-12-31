"""Paletas de NIDO. Cada color de la app es una ficha (--hXXXXXX) y cada paleta le da su valor.
   Para agregar o cambiar una paleta edita P y vuelve a correr arma.py."""
import re,math
from pathlib import Path
A=Path(__file__).parent
# s: tono y fuerza de fondos y tablas · a: acento claro · z: enlaces · h: tarjeta grande · b: botón · on: letra del botón · g: íconos · l: luces del fondo
P={
'electrico':dict(n='Eléctrico',s=(277,1.5),a=(300,1.1),z=(345,1),h='radial-gradient(75% 85% at 100% 0,#e0219acc,#0000 70%),linear-gradient(150deg,#1d4dff,#5a22e8 52%,#8a14b8)',b='linear-gradient(100deg,#6f2cf5,#d41a86)',on='#fff',g=('#2757ff','#6236f5','#9c27d6','#d41a86'),l=('#d41a8659','#2757ff52')),
'fuego':dict(n='Fuego',s=(330,1.15),a=(12,1.15),z=(50,1.1),h='radial-gradient(75% 85% at 100% 0,#c94a00d9,#0000 70%),linear-gradient(150deg,#7a16c9,#c9124f 55%,#a81a1a)',b='linear-gradient(100deg,#d01252,#c24400)',on='#fff',g=('#8a1fd0','#c4176f','#d4213d','#c24a00'),l=('#e0480a59','#8a1fd04d')),
'oceano':dict(n='Océano',s=(250,1.35),a=(215,1.1),z=(185,1.1),h='radial-gradient(75% 85% at 100% 0,#008577d9,#0000 70%),linear-gradient(150deg,#0a44e6,#0062b8 55%,#06506e)',b='linear-gradient(100deg,#0a5cf0,#007a86)',on='#fff',g=('#1450ee','#0069cc','#00749c','#007d72'),l=('#00a3914d','#0a5cf05c')),
'oro':dict(n='Oro',s=(268,.75),a=(86,1.3),z=(80,1.4),h='radial-gradient(75% 85% at 100% 0,#96690ad9,#0000 70%),linear-gradient(150deg,#6b4a0a,#2b2b45 58%,#14193a)',b='linear-gradient(100deg,#ffd35c,#f0a51c)',on='#1d1403',g=('#ffd76a','#fac745','#f3b52f','#e8a21d'),l=('#e8a21d40','#2f49a833')),
'rosa':dict(n='Rosa',s=(312,1.35),a=(340,1.15),z=(355,1.15),h='radial-gradient(75% 85% at 100% 0,#e0216fcc,#0000 70%),linear-gradient(150deg,#6420dc,#b0189f 55%,#8c1270)',b='linear-gradient(100deg,#a321d4,#d8195f)',on='#fff',g=('#7a2df0','#a626cc','#c71c98','#d81b60'),l=('#e0216f59','#7a2df04d')),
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
        o+=(':root,' if k=='electrico' else '')+f'[data-paleta={k}]'+'{'
        for x in sorted(U):
            L,C,h=lch(x);H,c=t['s'] if L<.45 else t['z'] if x=='a3a1ff' else t['a'];o+=f'--h{x}:{rgb(L,C*c if C>.05 or L<.45 else C,H)};'
        o+=f"--hero:{t['h']};--btn:{t['b']};--on:{t['on']};--l1:{t['l'][0]};--l2:{t['l'][1]};"+''.join(f'--g{i+1}:{g};' for i,g in enumerate(t['g']))+'}\n'
    (A/'temas.css').write_text(o,'utf8');print(len(U),'fichas,',len(P),'paletas')
