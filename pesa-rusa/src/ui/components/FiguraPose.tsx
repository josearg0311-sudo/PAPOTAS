import { definicion } from '../../core/poses';
import { ejercicio } from '../../data/ejercicios';
import { Figura } from './Figura';

/** Figura fija en la pose más característica del ejercicio (sin animación: barata para listas). */
export function FiguraPose({ ejercicioId, className }: { ejercicioId: string; className?: string }) {
  const e = ejercicio(ejercicioId);
  if (!e) return null;
  const def = definicion(e.animacion);
  const ms = (def.excentricaPrimero ? e.tempo[0] : e.tempo[2]) * 1000 * 0.999;
  return <Figura animacion={e.animacion} tempo={e.tempo} ejercicioId={e.id} equipo={e.equipo} ms={ms} className={className} etiqueta={e.nombre} />;
}
