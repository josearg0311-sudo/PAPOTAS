import re,glob,json,base64,datetime,sys
sys.path.insert(0,'/tmp/claude-0/s/684029147059/scratchpad')
src=open('/tmp/claude-0/s/684029147059/scratchpad/yt.py').read()
D=eval(src[src.index('D={')+2:src.index('\n}\n')+2])
DIAS=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom']
V=[{'id':'P01','peli':'Titanic (Parte 1)','skip':True},{'id':'P02','peli':'Titanic (versión de 40 y 50 s)','skip':True}]
for f in sorted(glob.glob('guiones/P*.md')):
    pid=re.search(r'P\d+',f).group()
    if pid not in D: continue
    t=open(f).read(); tit=t.splitlines()[0][2:].strip()
    if pid=='P03': tit='Titanic en 45 segundos 🚢🧊'
    m=re.search(r'^publicar:\s*(.+)$',t,re.M)
    cie=re.search(r'^cierre:\s*(.+?)\s*\|',t,re.M).group(1)
    cie=cie[:1]+cie[1:2].upper()+cie[2:].lower(); cie=cie.replace('navidad','Navidad')
    peli=tit.split(' en 45 segundos')[0]; hook,tags=D[pid]
    if m:
        d=datetime.datetime.strptime(m.group(1),'%Y-%m-%d %H:%M')
        fecha=f"{DIAS[d.weekday()]} {d.day} {'dic' if d.month==12 else 'ene'}"; hora='2:00 PM' if d.hour==14 else '8:00 PM'; iso=m.group(1)
    else: fecha='Dom 20 dic'; hora='antes de las 2:00 PM'; iso='2026-12-20 12:00'
    desc=f"🍿 {peli} completa en 45 segundos… ¡con todo y final!\n{hook}\n\n💬 {cie} Te leo en los comentarios.\n🔔 Suscríbete: cada día, 2 películas completas.\n⚠️ Aviso: aquí SÍ hay spoilers.\n\n#Spoilerazo {tags} #ResumenDePeliculas #Peliculas #Cine #Spoilers #Shorts"
    V.append(dict(id=pid,peli=peli,fecha=fecha,hora=hora,iso=iso,titulo=tit,desc=desc,com=f"{cie} 👇 ¿Qué peli quieres que resuma después?"))
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
P='/tmp/claude-0/s/684029147059/scratchpad/pag/'
h=open('/tmp/claude-0/s/684029147059/scratchpad/plantilla.html').read()
h=h.replace('__DATA__',json.dumps(V,ensure_ascii=False).replace('</','<\\/')).replace('__LOGO__','data:image/png;base64,'+b64(P+'logo.png')).replace('__BANNER__','data:image/jpeg;base64,'+b64(P+'banner.jpg'))
open('/tmp/claude-0/s/684029147059/scratchpad/calendario_spoilerazo.html','w').write(h)
print(len(V),len(h))
