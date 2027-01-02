# colores con cuerpo: zafiro en Hoy, petroleo en Agenda, esmeralda en Dinero y oro de verdad
import re,colorsys,json,os
YA=set(json.load(open('viva.json'))) if os.path.exists('viva.json') else set()
MAPA=dict(x.split(':') for x in "c99f4a:d8a02c 2c8a5b:0b8252 2f849c:0a7f9f e8c37c:f2c65c d8c296:e2c279 f7e1b2:ffe39a ecc673:f5c84f a9782a:b07a14 d0a24a:d8a02c bf9132:c08a17 c08f3a:c48d1a d9aa48:e2ae35 efc574:f6c957 74e0b0:5ee6ae 85d6a0:63dea0 eca0af:ff9c9c d48e9c:ee8790 efb9c3:ffb4b4".split())
OTRO=re.compile(r'data-juego|data-paleta="?(?:marino|titanio|oro|petroleo|burdeos|noche|acero)')
def tono(r,g,b):
    h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255);d=h*360
    if 28<d<58 and .38<l<.76 and .38<s<.9: return tuple(round(x*255) for x in colorsys.hls_to_rgb((d+(42-d)*.7)/360,l,min(.84,s*1.18)))
    if s<.13 or l>.5: return None
    if 90<d<168: t,k=156,.75
    elif 168<=d<202: t,k=191,.6
    elif 202<=d<250: t,k=220,.75
    else: return None
    d+=(t-d)*k;az=t==220;s=min(.68 if az and l>.16 else .84,s*1.55+.06);l*=(.88 if az else .95) if l>.1 else 1
    return tuple(round(x*255) for x in colorsys.hls_to_rgb(d/360,l,s))
HX=re.compile(r'#([0-9a-fA-F]{6})(?=[0-9a-fA-F]{2}(?![0-9a-fA-F])|(?![0-9a-fA-F]))')
def hx(m):
    k=m.group(1).lower()
    if k in YA:return m.group(0)
    if k in MAPA:return '#'+MAPA[k]
    v=tono(*[int(k[i:i+2],16) for i in(0,2,4)])
    if not v:return m.group(0)
    n='%02x%02x%02x'%v;YA.add(n);return '#'+n
solo=lambda s:HX.sub(lambda m:'#'+MAPA.get(m.group(1).lower(),m.group(1)),s)
TR=re.compile(r'(?<=:)(\d{1,3}) (\d{1,3}) (\d{1,3})(?=[;}])')
def tr(m):
    v=tono(*map(int,m.groups()));return '%d %d %d'%v if v else m.group(0)
for f in('estilo.css','partes.css'):
    s=open(f).read();open(f,'w').write(re.sub(r'([^{}]*)\{([^{}]*)\}',lambda m:m.group(0) if OTRO.search(m.group(1)) else m.group(1)+'{'+HX.sub(hx,m.group(2))+'}',s))
for f in('inicio','credi','caja','foco'):
    p=f'color/{f}.css';L=open(p).read().split('\n')
    L=[TR.sub(tr,HX.sub(hx,x)) if re.match(r'\[data-paleta="?(papel|cielo|cobalto|vino)"?\]\{',x) else x for x in L];open(p,'w').write('\n'.join(L))
for f in('orden.css','nido.js','credi.css','foco.css','caja.css'):
    s=open(f).read();n=solo(s)
    if n!=s:open(f,'w').write(n)
json.dump(sorted(YA),open('viva.json','w'))
