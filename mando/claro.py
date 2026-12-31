"""Un estilo por pantalla. Corre al final de arma.py: convierte cada color en una ficha según
   su papel (--t letra, --f fondo) y escribe pantallas.css. No cambia ninguna función."""
import re,colorsys
from pathlib import Path
from paleta import A,lch,rgb
# p: página · c: tarjeta · k: control · li: línea · i: letra · g: letra suave · ac: acento de letra · hero/btn/on · m: tono de los fondos
E={
'papel':dict(n='Hoy',p='#f4f0e6',c='#fffdf8',k='#e9e2d2',li='#d5ccb8',i='#14130f',g='#5a5342',ac='#8a4b00',btn='#ffb71f',on='#1b1200',hero='#15140f',se='#ffb71f',nav='#fffdf8'),
'cielo':dict(n='Agenda',p='#e6eef6',c='#ffffff',k='#d5e2ef',li='#bfd0e2',i='#0c1a2a',g='#41556b',ac='#0b5794',btn='#ff6a3d',on='#210800',hero='#0d2f52',se='#ff8b66',nav='#ffffff'),
'cobalto':dict(n='Dinero',p='#eceff4',c='#ffffff',k='#dfe5f0',li='#c8d1e0',i='#0e1420',g='#4a5568',ac='#1140d6',btn='#ff7a29',on='#1f0b00',hero='#1140d6',se='#ffb27a',nav='#ffffff'),
}
VINO=dict(s=(12,.62),a=(28,.42),btn='#ff9d8a',on='#2b0610',hero='#6b1429',se='255 157 138')
ISLA=':is(.dayhead,.hero,.tj,.navcard,.vcard,.card3d,.plaq,.toast,.fr-hero)'
tr=lambda x:' '.join(str(int(x[i:i+2],16)) for i in(1,3,5))
mez=lambda a,b,t:' '.join(str(round(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t)) for i in(1,3,5))
def texto(x,z):
    L,C,h=lch(x);az=240<=h<=302
    if L<.45:return mez('#'+x,z['i'],.6)
    if C<.045 or az and C<.075:return tr(z['i']) if L>.92 else mez(z['g'],z['i'],max(0,min(1,(L-.72)/.2))*.75)
    if az:return tr(z['ac'])
    return rgb(.47 if not 60<h<130 else .45,max(C,.1),h)
def fondo(x,z):
    L,C,h=lch(x);az=240<=h<=302 or C<.03
    if L<.45:
        if not az and C>.05:return rgb(.92,.045,h)
        return tr(z['p']) if L<.185 else tr(z['c']) if L<.3 else tr(z['k']) if L<.36 else tr(z['li'])
    if C<.045:return tr('#'+x) if L>.9 else tr(z['li'])
    if az:return tr(z['ac']) if L<.62 or z['n']=='Dinero' else tr(z['se'])
    return tr('#'+x)
TXT=re.compile(r'^(color|fill|stroke|caret-color|-webkit-text-fill-color|text-decoration-color|--(ink|muted|faint|soft|mut|sua|l1|l2|te|tf|dim|text|oro|az|t|marca|acc-t|red|green|verde|rojo|amber|gold|accent|accent-2|accent-hi|blue|pos|neg|in|out|ok|bad|warn))$')
def parte(s):
    o=[];d=0;q='';b=''
    for ch in s:
        if q:
            b+=ch
            if ch==q:q=''
            continue
        if ch in '"\'':q=ch
        elif ch=='(':d+=1
        elif ch==')':d-=1
        if ch==';' and d<=0:o.append(b);b=''
        else:b+=ch
    return o+[b]
U=set();HEX=re.compile(r'(?<![&\w"\'(/-])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])|(?<=[(])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])')
def decl(d):
    m=re.match(r'^((?:\s|/\*.*?\*/)*)([\w-]+)(\s*:)(.*)$',d,re.S)
    if not m or 'url(#' in d:return d
    k,v=m[2],m[4]
    if 'mask' in k or k in('content','filter'):return d
    if k=='color-scheme':return m[1]+k+m[3]+('var(--cs)!important' if 'important' in v else 'var(--cs)')
    r='t' if TXT.match(k) else 'f';som='shadow' in k
    v=re.sub(r'var\(--h([0-9a-f]{6})\b',lambda x:(U.add(x[1]),f'var(--{r}{x[1]}')[1],v)
    def uno(x,a):
        neg=lch(x)[0]<.05 if x!='000000' else True
        if a is not None and neg and r=='f':return f'rgb({tr("#"+x)}/calc({a}*var(--so)))'
        if x=='000000' and r=='f' and som:return 'rgb(0 0 0/var(--so))'
        U.add(x);return f'rgb(var(--{r}{x})'+(f'/{a}' if a is not None else '')+')'
    def hx(q):
        x=(q[1] or q[2]).lower();y=x if len(x)>4 else ''.join(c*2 for c in x);return uno(y[:6],f'{int(y[6:],16)/255:.3g}' if len(y)>6 else None)
    v=HEX.sub(hx,v)
    v=re.sub(r'rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)\s*[/,]\s*([\d.]+)\)',lambda q:uno('%02x%02x%02x'%tuple(int(q[i]) for i in(1,2,3)),q[4]),v)
    v=re.sub(r'rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)\)',lambda q:uno('%02x%02x%02x'%tuple(int(q[i]) for i in(1,2,3)),None),v)
    return m[1]+k+m[3]+v
def hoja(css):
    al=[]
    def bl(m):
        sel,c=m[1],m[2]
        if '@font-face' in sel or re.search(r'%\s*$|\b(from|to)\s*$',sel) and '{' in sel:return m[0]
        D=parte(c);n=';'.join(decl(x) for x in D);s=re.sub(r'/\*.*?\*/','',sel,flags=re.S).strip()
        # los alias de la raíz se repiten en cada isla y en cada pieza con paleta propia
        if re.fullmatch(r'(:root(\[data-theme="agenda"\])?|:is\([#_]+(,html|, ?html)\)|html)',re.sub(r'#_','#_',s).replace(' ','')) or s==':root' or s.endswith(',html)') and '--' in c:
            v=[x for x in parte(n) if re.match(r'\s*--[\w-]+\s*:',x) and re.search(r'var\(--[tf][0-9a-f]{6}|var\(--(ink|raise|surface)',x)]
            if v:al.append(';'.join(v))
        return f'{sel}{{{n}}}'
    css=re.sub(r'([^{}]*)\{([^{}]*)\}',bl,css)
    return css,al
def todo():
    al={}
    for p in('nido.css','foco.css','caja.css','credi.css','credi/estilo.css','foco/index.html','caja/index.html','credi/index.html'):
        f=A/p;s=f.read_text('utf8');a=[]
        if p.endswith('.html'):
            def st(m):
                c,x=hoja(m[2]);a.extend(x);return m[1]+c+m[3]
            s=re.sub(r'(<style[^>]*>)(.*?)(</style>)',st,s,flags=re.S)
            s=s.replace('<link rel="stylesheet" href="../temas.css">','<link rel="stylesheet" href="../temas.css"><link rel="stylesheet" href="../pantallas.css">')
        else:s,a=hoja(s)
        f.write_text(s,'utf8');al[p]=a
    H=set(re.findall(r'--h([0-9a-f]{6}):',(A/'temas.css').read_text('utf8')))
    for p in('nido.js','foco/index.html','caja/index.html'):H|=set(re.findall(r'--h([0-9a-f]{6})\b',(A/p).read_text('utf8')))
    X=sorted(U);osc=''.join(f'--{r}{x}:'+(f'var(--h{x})' if x in H else tr('#'+x))+';' for x in X for r in 'tf')
    o='/* Lo escribe claro.py: no editar a mano. */\n:root,[data-paleta]{--cs:dark;--so:1;'+osc+'}\n'
    marino=re.search(r'\[data-paleta=marino\]\{([^}]*)\}',(A/'temas.css').read_text('utf8'))[1]
    for k,z in E.items():
        b=f'[data-paleta={k}]';o+=b+'{--cs:light;--so:.28;'+''.join(f'--t{x}:{texto(x,z)};--f{x}:{fondo(x,z)};' for x in X)
        o+=''.join(f'--h{x}:{texto(x,z) if lch(x)[0]>.45 else fondo(x,z)};' for x in sorted(H))
        o+=f"--ha3a1ff:{tr(z['se'])};--hero:{z['hero']};--btn:{z['btn']};--on:{z['on']};--l1:#0000;--l2:#0000;--nav-f:{z['nav']};--ac:{z['ac']}"+'}\n'
        # dentro de las piezas de color fuerte la letra vuelve a ser clara
    isl=','.join(f'[data-paleta={k}] {ISLA}' for k in E);mh=re.sub(r'--(hero|btn|on|l1|l2|ha3a1ff):[^;]*;?','',marino)
    o+=isl+'{--cs:dark;--so:1;'+mh+osc+'color:#fff}\n'
    v=VINO;o+='[data-paleta=vino]{'
    for x in sorted(H):
        L,C,h=lch(x);hh,c=v['s'] if L<.45 else v['a'];o+=f'--h{x}:'+(v['se'] if x=='a3a1ff' else rgb(L+(.055 if L<.45 else 0),max(C*c,.05) if L<.45 else C*c,hh))+';'
    o+=f"--hero:{v['hero']};--btn:{v['btn']};--on:{v['on']};--l1:#0000;--l2:#0000;--nav-f:#37101c;--ac:#ffb3a4"+'}\n'
    (A/'pantallas.css').write_text(o,'utf8')
    S=':root,[data-paleta],'+isl
    for p,a in al.items():
        if not a or p.endswith('credi.css') or 'credi' in p:continue
        f=A/p;s=f.read_text('utf8');r=','.join(f'[data-paleta={k}] {ISLA}' for k in E)
        r='/*alias*/'+''.join(f"{r}{{{x}}}" for x in a)
        s=s.replace('</style>',r+'</style>',1) if p.endswith('.html') and s.count('</style>')==1 else (lambda i:s[:i]+r+s[i:])(s.rindex('</style>')) if p.endswith('.html') else s+'\n'+r
        f.write_text(s,'utf8')
    print(len(U),'fichas por papel',{p:len(a) for p,a in al.items()},len(o))
if __name__=='__main__':todo()
