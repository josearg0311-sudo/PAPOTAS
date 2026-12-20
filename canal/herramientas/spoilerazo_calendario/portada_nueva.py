import json,glob,re,sys,subprocess
S='/tmp/claude-0/s/684029147059/scratchpad/'; R='/home/user/PAPOTAS/peliculas/'
out=[]
for arg in sys.argv[1:]:
    pid,_,esc=arg.partition(':')
    t=open(glob.glob(R+f'guiones/{pid}_*.md')[0]).read().splitlines()[0][2:]
    peli=re.split(r' (?:completa )?en \d+ segundos',t)[0]
    c=[f for f in glob.glob(R+f'En proceso/{pid}/escena_*.jpg') if re.search(r'escena_\d+\.jpg$',f)]
    it={'id':pid,'titulo':peli,'p1':'EN 45 SEGUNDOS','p2':'¡CON FINAL!','fs':170,'bg':c[0] if c else None}
    if esc: it.update(bg=R+f'En proceso/{pid}/escena_{esc}_fondo.jpg',pj=R+f'En proceso/{pid}/escena_{esc}_personaje.png',sh=300,sc=1.05)
    out.append(it)
json.dump(out,open(S+'portadas.json','w'),ensure_ascii=False)
subprocess.run(['node',S+'portadas.js'],cwd=S,check=True)
