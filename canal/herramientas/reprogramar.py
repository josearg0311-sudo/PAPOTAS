"""Reprogramación para ponerse al día (14–20 dic 2026): 2 Shorts al día (14:00 y 19:00) y los 2 largos entre semana/sábado.
Crea canal/Entrega2/REPROGRAMACION/<n> - <dia>/ con archivos numerados por orden de subida + '0 - QUE PUBLICAR HOY.txt',
y un zip por día en Entrega2/REPROGRAMACION/zips/. Uso (desde canal/): python3 herramientas/reprogramar.py"""
import glob, os, re, shutil, zipfile

R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VL, TT = os.path.join(R, 'Vídeos listos'), os.path.join(R, 'Vídeos listos', 'TikTok')
OUT = os.path.join(R, 'Entrega2', 'REPROGRAMACION')

PLAN = [  # (carpeta, fecha legible, fecha ISO, [(hora, id)])  — 2ª reprogramación (15 dic)
    ('1 - martes 15 dic', 'MARTES 15 DE DICIEMBRE', '2026-12-15', [('14:00', 'S22'), ('19:00', 'S23')]),
    ('2 - miercoles 16 dic', 'MIÉRCOLES 16 DE DICIEMBRE', '2026-12-16', [('14:00', 'S24'), ('19:00', 'S25')]),
    ('3 - jueves 17 dic', 'JUEVES 17 DE DICIEMBRE', '2026-12-17', [('14:00', 'S26'), ('18:00', 'L03')]),
    ('4 - viernes 18 dic', 'VIERNES 18 DE DICIEMBRE', '2026-12-18', [('14:00', 'S27'), ('19:00', 'S28')]),
    ('5 - sabado 19 dic', 'SÁBADO 19 DE DICIEMBRE', '2026-12-19', [('14:00', 'S29'), ('19:00', 'S30')]),
    ('6 - domingo 20 dic', 'DOMINGO 20 DE DICIEMBRE', '2026-12-20', [('13:00', 'S31'), ('18:00', 'L04')]),
    ('7 - jueves 24 dic (Nochebuena)', 'JUEVES 24 DE DICIEMBRE (NOCHEBUENA)', '2026-12-24', [('14:00', 'S34')]),
]
PARTES = [('PARTE 1 de 4 (calendario, martes 15, miercoles 16 y Nochebuena)', ['00 CALENDARIO NUEVO.txt', '1 - martes 15 dic', '2 - miercoles 16 dic', '7 - jueves 24 dic (Nochebuena)']),
          ('PARTE 2 de 4 (jueves 17)', ['3 - jueves 17 dic']),
          ('PARTE 3 de 4 (viernes 18 y sabado 19)', ['4 - viernes 18 dic', '5 - sabado 19 dic']),
          ('PARTE 4 de 4 (domingo 20)', ['6 - domingo 20 dic'])]
RAIZ = 'REPROGRAMACION 15-24 DIC'


def uno(p):
    fs = sorted(glob.glob(p))
    if not fs: raise SystemExit('FALTA ' + p)
    return fs[0]


def poner(src, car, nom):
    dst = os.path.join(car, nom)
    try: os.link(src, dst)
    except OSError: shutil.copy2(src, dst)


def texto(p, fecha, hora):
    t = open(p, encoding='utf-8').read().strip()
    t = re.sub(r'^PUBLICAR:.*$', f'PUBLICAR: {fecha} a las {hora} (hora de México)', t, count=1, flags=re.M)
    return t.replace(' Sirve también para el AVANCE de las 12:00.', '')


shutil.rmtree(OUT, ignore_errors=True); os.makedirs(os.path.join(OUT, 'zips'))
cal = ['REPROGRAMACION PARA PONERSE AL DIA (15 - 24 dic)', '=' * 48, '',
       'Esta semana se suben 2 videos al dia para recuperar los que faltaron.', 'Cada video se sube en YouTube y en TikTok a la misma hora.', '']
for car, legible, iso, items in PLAN:
    d = os.path.join(OUT, car); os.makedirs(d)
    hoy = [f'QUE PUBLICAR EL {legible}', '=' * 44, '']
    cal.append(legible)
    n = 0
    for hora, vid in items:
        h = hora.replace(':00', 'h')
        if vid.startswith('S'):
            tit = open(uno(os.path.join(VL, f'{vid} - youtube.txt')), encoding='utf-8').read().split('TÍTULO:')[1].strip().splitlines()[0]
            n += 1; poner(uno(os.path.join(VL, f'{vid} - *.mp4')), d, f'{n} - {h} YOUTUBE - video.mp4'); poner(uno(os.path.join(VL, f'{vid} - portada.jpg')), d, f'{n} - {h} YOUTUBE - portada.jpg')
            n += 1; poner(uno(os.path.join(TT, f'{vid} - *.mp4')), d, f'{n} - {h} TIKTOK - video.mp4')
            hoy += [f'{n - 1}) YOUTUBE SHORT · {hora}', '-' * 26, texto(uno(os.path.join(VL, f'{vid} - youtube.txt')), legible.lower(), hora), '',
                    f'{n}) TIKTOK · {hora}', '-' * 18, texto(uno(os.path.join(TT, f'{vid} - tiktok.txt')), legible.lower(), hora).replace(f"'{vid} - portada.jpg'", f"'{n - 1} - {h} YOUTUBE - portada.jpg'"), '']
            cal.append(f'   {hora}  Short (YouTube + TikTok) · {tit}')
        else:
            n += 1; poner(uno(os.path.join(VL, f'{vid} - 7*.mp4')), d, f'{n} - {h} YOUTUBE LARGO - video.mp4')
            poner(uno(os.path.join(VL, f'{vid} - miniatura A.jpg')), d, f'{n} - {h} YOUTUBE LARGO - miniatura A.jpg')
            poner(uno(os.path.join(VL, f'{vid} - miniatura B.jpg')), d, f'{n} - {h} YOUTUBE LARGO - miniatura B.jpg')
            n += 1; poner(uno(os.path.join(TT, f'RECOPILATORIO {vid} - *.mp4')), d, f'{n} - 20h TIKTOK RECOPILATORIO - video.mp4')
            poner(uno(os.path.join(TT, f'RECOPILATORIO {vid} - portada 3x4.jpg')), d, f'{n} - 20h TIKTOK RECOPILATORIO - portada.jpg')
            yt = texto(uno(os.path.join(VL, f'{vid} - youtube.txt')), legible.lower(), hora).replace(f"'{vid} - miniatura A.jpg' o '{vid} - miniatura B.jpg'", "'miniatura A' o 'miniatura B'")
            tk = texto(uno(os.path.join(TT, f'RECOPILATORIO {vid} - tiktok.txt')), legible.lower(), '20:00').replace(f"'RECOPILATORIO {vid} - portada 3x4.jpg'", f"'{n} - 20h TIKTOK RECOPILATORIO - portada.jpg'")
            hoy += [f'{n - 1}) YOUTUBE VIDEO LARGO · {hora}', '-' * 30, yt, '', f'{n}) TIKTOK RECOPILATORIO · 20:00', '-' * 31, tk, '']
            cal += [f'   {hora}  VIDEO LARGO en YouTube · 7 cosas que (seguro) no sabias', '   20:00  Recopilatorio en TikTok']
    cal.append('')
    open(os.path.join(d, '0 - QUE PUBLICAR HOY.txt'), 'w', encoding='utf-8-sig', newline='\r\n').write('\n'.join(hoy) + '\n')
cal += ['Del lunes 21 al 23 y desde el viernes 25: lo normal, 1 Short al dia a las 19:00 (mes 2, en 3D).', 'El jueves 24 hay 2: la Tregua de Navidad a las 14:00 y el Short del mes 2 a las 19:00.']
open(os.path.join(OUT, '00 CALENDARIO NUEVO.txt'), 'w', encoding='utf-8-sig', newline='\r\n').write('\n'.join(cal) + '\n')
LEEME = ('COMO JUNTAR TODO EN UNA SOLA CARPETA\r\n====================================\r\n\r\n'
         'Descarga las 4 partes y descomprimelas TODAS en el mismo sitio (por ejemplo, el Escritorio).\r\n'
         f'Se juntan solas en una unica carpeta: "{RAIZ}", con una subcarpeta por dia.\r\n\r\n'
         'Dentro de cada dia, abre primero "0 - QUE PUBLICAR HOY.txt". Los archivos estan numerados en el orden en que se suben.\r\n')
for nom, items in PARTES:
    z = os.path.join(OUT, 'zips', f'{nom}.zip')
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_STORED) as zf:
        zf.writestr(f'{RAIZ}/00 LEEME - como juntar las 4 partes.txt', '\ufeff' + LEEME)
        for it in items:
            src = os.path.join(OUT, it)
            if os.path.isfile(src): zf.write(src, f'{RAIZ}/{it}')
            else:
                for f in sorted(os.listdir(src)): zf.write(os.path.join(src, f), f'{RAIZ}/{it}/{f}')
    print(f'{nom:62} {os.path.getsize(z) / 2**20:5.0f} MiB')
