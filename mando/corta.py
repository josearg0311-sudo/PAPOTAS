"""Después de mundos.py: cambia prefijos larguísimos por atributos cortos de <html> con el mismo peso.
   p = hay paleta · n = juego por defecto · m = una de las cuatro paletas por pantalla (los pone nido.js y aparte.js)."""
from pathlib import Path
A=Path(__file__).parent
for f in('estilo.css','partes.css'):
    p=A/f;s=p.read_text('utf8');a=len(s)
    for x,y in((':not([data-juego=b],[data-juego=c],[data-juego=d])','[n]'),(':is([data-paleta=papel],[data-paleta=cielo],[data-paleta=cobalto],[data-paleta=vino])','[m]'),('[data-paleta]','[p]')):s=s.replace(x,y)
    p.write_text(s,'utf8');print(f,a,len(s))
