# Arma "Spoilerazo - Para subir/Semana N/NN · fecha hora · PXX peli/" con vídeo, portada y textos
import os,re,glob,datetime,shutil,sys
os.chdir('/home/user/PAPOTAS/peliculas')
src=open('/tmp/claude-0/s/684029147059/scratchpad/pagina.py').read()
exec(src[:src.index('V.sort')])
V.sort(key=lambda v:v['iso'])
OUT=sys.argv[1]; shutil.rmtree(OUT,ignore_errors=True)
SEM=[('2026-12-20','2026-12-26','Semana 1 (20-26 dic)'),('2026-12-27','2027-01-02','Semana 2 (27 dic-2 ene)'),('2027-01-03','2027-01-09','Semana 3 (3-9 ene)'),('2027-01-10','2027-01-17','Semana 4 (10-17 ene)')]
VID={'P02':'P02 - Titanic completa en 50 segundos*'}
falt=[]
for i,v in enumerate(V,1):
    pid=v['id']; dia=v['iso'][:10]
    sem=next(s[2] for s in SEM if s[0]<=dia<=s[1])
    vids=sorted(glob.glob(f"Vídeos listos/{VID.get(pid,pid+' - *')}.mp4"))
    port=f"Portadas/{pid} - portada.jpg"
    if not vids or not os.path.exists(port): falt.append(pid); continue
    peli=re.sub(r'[\\/:*?"<>|]','',v['peli'])[:40].strip()
    d=os.path.join(OUT,sem,f"{i:02d} · {v['fecha']} {v['hora'].replace(':','.')} · {pid} {peli}")
    os.makedirs(d)
    os.link(vids[0],os.path.join(d,f"{pid} - {peli} (VÍDEO).mp4"))
    os.link(port,os.path.join(d,f"{pid} - {peli} (MINIATURA).jpg"))
    open(os.path.join(d,f"{pid} - TEXTOS PARA COPIAR.txt"),'w').write(
f"""{pid} · {v['peli']}
PUBLICAR: {v['fecha']} a las {v['hora']} (hora de México)
LISTA DE REPRODUCCIÓN: Películas en 45 segundos

===== TÍTULO =====
{v['titulo']}

===== DESCRIPCIÓN =====
{v['desc']}

===== COMENTARIO FIJADO =====
{v['com']}

===== PASOS =====
1. Sube el vídeo (VÍDEO.mp4) como Short.
2. Pega título y descripción.
3. Miniatura: sube MINIATURA.jpg (en Shorts: desde la app, "Editar portada").
4. Lista: Películas en 45 segundos · "No, no es para niños".
5. Programa la fecha y hora de arriba.
6. Cuando se publique, pega y fija el comentario.
""")
print(len(V)-len(falt),'listos; faltan:',falt)
