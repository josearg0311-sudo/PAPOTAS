"""Spoilerazo: prepara y descarga un Short de película en estilo cabezones.

  python3 spoilerazo.py prep  peliculas/guiones/specs/P04.json
      → busca en la conversación la última copia de la plantilla (P03) hecha con
        creative_duplicate_flow_nodes, escribe el guion .md, el mapa de nodos y
        el JSON de actualización (scratchpad/<id>_upd.json) para creative_update_flow_nodes.
  python3 spoilerazo.py bajar peliculas/guiones/specs/P04.json
      → busca en la conversación las generaciones de esos nodos, las descarga a
        "En proceso/<id>/" con los nombres que usa fabricar.py y acelera la voz.
"""
import glob, json, os, re, subprocess, sys

TRANS = '/root/.claude/projects/-home-user-PAPOTAS/9ac8c931-b906-5e4c-bd88-a98dddd4a956'
SCRATCH = '/tmp/claude-0/s/684029147059/scratchpad'
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'peliculas'))
# Flujo "Spoilerazo" (xm8ErIaJJZm2VD4DDrT1): un juego FIJO de nodos que se reutiliza en cada película
# (se actualizan los prompts y se vuelven a generar; "bajar" toma la última generación de cada nodo).
FLUJO = 'xm8ErIaJJZm2VD4DDrT1'
PARES = [('EoV00biK51ywtOmjxUeK', '5Qk41Rn5uqnLvCDw40Ql'), ('Ffey2F5bDEvFvdwCeOLf', 'kM9Z9w35jwda1QLmQOLH'),
         ('IoIHrFvRvemjODzGs4pi', 'AuaYCyfT8754eIfBQxCi'), ('h6XyWjc5MJmP1YmmitkL', 'tV6ECOWEi9IH47LamQDs'),
         ('yujXrp98IpHgtvEXmJrF', 'pwFITNid83VHIwCu8Z07'), ('mkhIp070CiU9cOrMJdoa', 'LvbESEXdvUBqlsgDxa61'),
         ('ndBnW7qcqUICAaEoGKon', 'vWbXWxw4LuelM0LRE2ad'), ('Jm5fSzlusnd3zMt7LKVC', 'qIltW3WjkduQSf21Isxd'),
         ('ce0uv6X7lFRMvz22CYCP', '8sITkV98oqRfNWdJNgz0')]
FONDOS = ['0PciDeppNwAgNXRocCDv', 'dR9wD0061lttOL1koxtg', 'jW53XERzYADG4xktNqv8', 'QIMzonkIvJnfuMkTs4hI',
          '9sbCo5MN177bBjV67u6i', 'H1cbipzjDVv1sO0X0WRw', 'StD4yVQ7EjypI4dGPvkK']
COMPLETA, VOZ = 'GbzUWVH2vDCYlcluaIFD', 'hvNNsBehsEvVTGlYOiKG'
PLANTILLA = [n for p in PARES for n in p] + FONDOS + [COMPLETA, VOZ]

ESTILO = (" Funny chibi caricature style: giant head and tiny body, super exaggerated cartoon expression, glossy vibrant "
          "colors, soft 3D-ish shading, playful comedy look, original character design not resembling any real actor or "
          "film character. No text, no letters, no logos.")
PJ = "Character cut-out on a plain flat light grey background, nothing else: {}, full body, centered in the lower two thirds of the frame." + ESTILO
FONDO = ("Empty background plate, no people: {}. Funny chibi caricature cartoon world, glossy vibrant colors, soft 3D-ish "
         "shading, playful comedy look, cinematic composition. No text, no letters, no logos.")
COMP = ("Funny chibi caricature style, characters with giant heads and tiny bodies, super exaggerated cartoon expressions, "
        "glossy vibrant colors, soft 3D-ish shading, playful comedy look. Scene: {}. Original character designs not "
        "resembling any real actor or film character. No text, no letters, no logos.")
MP = {"quality": "medium", "aspect_ratio": "9:16", "resolution": "1K", "background": "auto"}


def transcript():
    fs = [TRANS + '.jsonl'] + sorted(glob.glob(TRANS + '/tool-results/*.txt'), key=os.path.getmtime)
    return ''.join(open(f, errors='ignore').read() for f in fs)


def ultima_copia(t):
    """Último mapa original→copia de la plantilla que no se haya usado ya en otro spec."""
    usados = set()
    for m in glob.glob(os.path.join(RAIZ, 'guiones', 'specs', '*_mapa.json')):
        usados.add(json.load(open(m))['voz'])
    for m in reversed(re.findall(r'\\?"duplicated\\?":(\{[^}]*\})', t)):
        d = json.loads(m.replace('\\"', '"'))
        if VOZ in d and d[VOZ] not in usados and all(n in d for n in PLANTILLA):
            return d
    sys.exit('No encuentro una copia nueva de la plantilla: duplica los nodos de PLANTILLA primero.')


def prep(spec):
    s = json.load(open(spec)); vid = s['id']; d = {n: n for n in PLANTILLA}
    fondos = list(s['fondos']); assert len(fondos) <= 7 and len([e for e in s['escenas'] if e.get('pj')]) <= 9
    U, mapa = [], {'voz': d[VOZ], 'escenas': {}, 'fondos': {}}
    for i, k in enumerate(fondos):
        U.append({"node_id": d[FONDOS[i]], "prompt": FONDO.format(s['fondos'][k]), "model_parameters": MP, "label": f"{vid}_fondo_{k}"})
        mapa['fondos'][k] = d[FONDOS[i]]
    p = 0
    for n, e in enumerate(s['escenas'], 1):
        if e.get('pj'):
            pj, rec = PARES[p]; p += 1
            U.append({"node_id": d[pj], "prompt": PJ.format(e['pj']), "model_parameters": MP, "label": f"{vid}_e{n:02d}_pj"})
            mapa['escenas'][n] = {'pj': d[pj], 'rec': d[rec], 'fondo': e['fondo']}
        else:
            U.append({"node_id": d[COMPLETA], "prompt": COMP.format(e['completa']), "model_parameters": MP, "label": f"{vid}_e{n:02d}_completa"})
            mapa['escenas'][n] = {'completa': d[COMPLETA]}
    U.append({"node_id": d[VOZ], "prompt": s['narracion'], "label": f"{vid}_voz"})
    json.dump(U, open(f'{SCRATCH}/{vid}_upd.json', 'w'), ensure_ascii=False)
    json.dump(mapa, open(spec.replace('.json', '_mapa.json'), 'w'), indent=1)
    filas = '\n'.join(f"| {n} | {e['desde']} | {'capas' if e.get('pj') else 'completa'} | {e.get('mov', 'in')} | {e.get('efecto', '')} | | |"
                      for n, e in enumerate(s['escenas'], 1))
    md = f"""# {s['titulo']}
id: {vid}
estilo: vivo
formato: short ~45 s, estilo cabezones, presentación del canal, historia completa con humor
marca: neutra
color: #E8201A
logo: marca/Spoilerazo - logo redondo.png
cierre: {s['cierre']}
publicar: {s.get('publicar', '')}

## Narración
{s['narracion']}

## Escenas
| # | Desde la frase | Diseño | Movimiento | Efecto | Imagen | Notas |
|---|---|---|---|---|---|---|
{filas}
"""
    open(os.path.join(RAIZ, 'guiones', f"{vid}_{s['slug']}.md"), 'w').write(md)
    imgs = [u['node_id'] for u in U]
    recs = [v['rec'] for v in mapa['escenas'].values() if 'rec' in v]
    print('IMAGENES+VOZ', json.dumps(imgs)); print('RECORTES', json.dumps(recs))


def url(t, gen):
    ms = re.findall(r'https://elevenlabsusercontent\.com/[^"\\ ]*?/' + gen + r'/content\.(?:png|mp4|mp3)\?[^"\\ ]*?Signature=[A-Za-z0-9_\-=%]+', t)
    return max(ms, key=len) if ms else None


def bajar(spec):
    s = json.load(open(spec)); vid = s['id']; mapa = json.load(open(spec.replace('.json', '_mapa.json')))
    t = transcript(); gens = {}
    for g, n in re.findall(r'\\?"credit_costs\\?":\{\\?"(\w+)\\?":[\d.]+\},\\?"node_id\\?":\\?"(\w+)', t): gens[n] = g
    D = os.path.join(RAIZ, 'En proceso', vid); os.makedirs(D, exist_ok=True); falta = []

    def get(node, dest):
        if os.path.exists(dest) and os.path.getsize(dest) > 10000: return True
        u = url(t, gens.get(node, '-'))
        if not u: falta.append(os.path.basename(dest)); return False
        subprocess.run(['curl', '-s', '-o', dest, u], check=True)
        if os.path.getsize(dest) < 10000: os.remove(dest); falta.append(os.path.basename(dest)); return False
        return True
    tmp = {}
    for k, node in mapa['fondos'].items():
        f = os.path.join(D, f'_fondo_{k}.png'); tmp[k] = get(node, f) and f
    for n, e in mapa['escenas'].items():
        n = int(n)
        if 'completa' in e:
            f = os.path.join(D, f'_completa.png')
            if get(e['completa'], f): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-q:v', '2', os.path.join(D, f'escena_{n:02d}.jpg')], check=True)
        else:
            pj = os.path.join(D, f'_pj_{n:02d}.png'); dest = os.path.join(D, f'escena_{n:02d}_personaje.png')
            if get(e['pj'], pj) and not os.path.exists(dest):
                subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'recorte_local.py'), pj, dest], check=True)
            if tmp.get(e['fondo']):
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp[e['fondo']], '-q:v', '2', os.path.join(D, f'escena_{n:02d}_fondo.jpg')], check=True)
    vo = os.path.join(D, 'voz_original.mp3')
    if get(mapa['voz'], vo):
        dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vo]))
        tempo = min(1.2, max(1.05, dur / 42.0))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vo, '-filter:a', f'atempo={tempo:.3f}', '-b:a', '192k', os.path.join(D, 'voz.mp3')], check=True)
        print(f'voz {dur:.1f}s → x{tempo:.2f} = {dur / tempo:.1f}s')
    print('FALTAN:', falta if falta else 'nada')


if __name__ == '__main__':
    {'prep': prep, 'bajar': bajar}[sys.argv[1]](sys.argv[2])
