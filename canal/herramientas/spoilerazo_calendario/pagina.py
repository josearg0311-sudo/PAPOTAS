import re,glob,json,base64,datetime,sys
sys.path.insert(0,'/tmp/claude-0/s/684029147059/scratchpad')
src=open('/tmp/claude-0/s/684029147059/scratchpad/yt.py').read()
D=eval(src[src.index('D={')+2:src.index('\n}\n')+2])
DIAS=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom']
V=[]
D['P01']=('Parte 1: un barco "imposible de hundir", un pobre que gana su boleto en una apuesta y una rica a punto de casarse con quien no quiere.','#Titanic #JackyRose')
D['P02']=('El barco, el iceberg, el collar y la famosa puerta: la historia completa del Titanic, con todo y final.','#Titanic #JackyRose')
FIX={'P01':'2026-12-20 10:00','P03':'2026-12-20 12:00','P02':'2026-12-27 11:00'}
for f in sorted(glob.glob('guiones/P*.md')):
    pid=re.search(r'P\d+',f).group()
    if pid not in D: continue
    t=open(f).read(); tit=t.splitlines()[0][2:].strip()
    if pid=='P03': tit='Titanic en 45 segundos 🚢🧊'
    if pid=='P02': tit='Titanic completa en 50 segundos 🚢🧊'
    m=re.search(r'^publicar:\s*(.+)$',t,re.M)
    pubs=FIX.get(pid) or m.group(1)
    cie=re.search(r'^cierre:\s*(.+?)\s*\|',t,re.M).group(1)
    cie=cie[:1]+cie[1:2].upper()+cie[2:].lower(); cie=cie.replace('navidad','Navidad')
    peli=re.split(r' (?:completa )?en \d+ segundos',tit)[0]; hook,tags=D[pid]
    d=datetime.datetime.strptime(pubs,'%Y-%m-%d %H:%M')
    fecha=f"{DIAS[d.weekday()]} {d.day} {'dic' if d.month==12 else 'ene'}"; hh=d.hour%12 or 12
    hora=f"{hh}:{d.minute:02d} {'AM' if d.hour<12 else 'PM'}"; iso=pubs
    desc=f"🍿 {peli} {'en 40 segundos' if pid=='P01' else ('completa en 50 segundos' if pid=='P02' else 'completa en 45 segundos')}… ¡con todo y final!\n{hook}\n\n💬 {cie} Te leo en los comentarios.\n🔔 Suscríbete: cada día, 2 películas completas.\n⚠️ Aviso: aquí SÍ hay spoilers.\n\n#Spoilerazo {tags} #ResumenDePeliculas #Peliculas #Cine #Spoilers #Shorts"
    if pid=='P01': cie='¿Cómo crees que sigue?'
    if pid=='P01': desc=desc.replace('Titanic en 40 segundos… ¡con todo y final!','Titanic en 40 segundos · Parte 1. ¡El final, en el siguiente vídeo!')
    V.append(dict(id=pid,peli=peli,fecha=fecha,hora=hora,iso=iso,titulo=tit,desc=desc,com=f"{cie} 👇 ¿Qué peli quieres que resuma después?"))
V.sort(key=lambda v:v['iso'])
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
P='/tmp/claude-0/s/684029147059/scratchpad/pag/'
h=open('/tmp/claude-0/s/684029147059/scratchpad/plantilla.html').read()
h=h.replace('__DATA__',json.dumps(V,ensure_ascii=False).replace('</','<\\/')).replace('__LOGO__','data:image/png;base64,'+b64(P+'logo.png')).replace('__BANNER__','data:image/jpeg;base64,'+b64(P+'banner.jpg'))
open('/tmp/claude-0/s/684029147059/scratchpad/calendario_spoilerazo.html','w').write(h)
print(len(V),len(h))
