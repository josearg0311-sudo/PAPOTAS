# el rojo de Deudas: granate profundo, sin rosado lavado
import re
T=dict(x.split(':') for x in """bb4250:a81230 ae4b65:95102e 5a2c2f:3a0c18 953b45:860e28 772d35:56091a 84282f:86102a a44d50:86102a 7c3444:5a0b1f 3f1521:30060f 6a3040:520c20 2b121b:25060f 1d0c13:16040a 6b4650:4c1726 3c222a:2a0a13 c34d5e:b5122f 8a2638:6b0a1e 682b31:560b1c 69282f:560b1c 5a262b:480a17 843337:6e0c1f 5f2023:4a0815 6a2b32:520b1b 4b1d22:3a0812 341317:23060d 3a0d18:2c0710 a63a49:a11029 c8445a:b5122f a32a3c:97102a 8f2134:820e26 55252a:4c0a18 482225:3c0913 36181e:2c0811 cb707c:c03a50 ab5159:95102e 752c30:4f0a1a 4b1722:3c0913 69373a:560b1c 754145:5f1022 7f4853:6a1428 47242b:360a14""".split())
R=re.compile('#('+'|'.join(T)+')(?=[0-9a-fA-F]{2}(?![0-9a-fA-F])|(?![0-9a-fA-F]))')
for f in('estilo.css','partes.css','orden.css','color/credi.css','color/inicio.css','color/caja.css','color/foco.css','nido.js'):
    s=open(f).read();n=R.sub(lambda m:'#'+T[m.group(1)],s)
    if n!=s:open(f,'w').write(n)
# los tonos de apoyo de vino, tambien mas vivos
import colorsys
def viv(m):
    r,g,b=[int(x) for x in m.group(2).split()];h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255)
    if not(r>g and r>b and l<.32 and .08<s<.62):return m.group(0)
    return m.group(1)+' '.join(str(round(x*255)) for x in colorsys.hls_to_rgb(.965,l*.86,min(.72,s*2.2)))
for f in('inicio','credi','caja','foco'):
    p=f'color/{f}.css';L=open(p).read().split('\n')
    L=[re.sub(r'(--[a-z][0-9a-f]{6}:)(\d+ \d+ \d+)',viv,x) if x.startswith('[data-paleta=vino]{') else x for x in L]
    open(p,'w').write('\n'.join(L))
