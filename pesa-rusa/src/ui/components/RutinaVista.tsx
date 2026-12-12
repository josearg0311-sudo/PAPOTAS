import { Link } from 'react-router-dom';
import { duracionBloque, duracionRutina } from '../../core/compilar';
import type { Rutina } from '../../core/types';
import { ejercicio } from '../../data/ejercicios';
import { cantidadTexto, DESC_FORMATO, minutosTexto, TXT_FORMATO, tempoTexto } from '../formato';
import { Etiqueta, Icono } from './comunes';
import { FiguraPose } from './FiguraPose';
import { pesaSugerida } from '../../core/progreso';
import { useAjustes } from '../../store/ajustes';

interface Props {
  rutina: Rutina;
  /** Si se pasa, cada ejercicio muestra un botón para cambiarlo. */
  onSustituir?: (bloqueId: string, indice: number) => void;
}

export function RutinaVista({ rutina, onSustituir }: Props) {
  const pesas = useAjustes((s) => s.pesas);
  return (
    <div className="rutina-vista">
      <div className="rutina-resumen">
        <Etiqueta tono="acento">{minutosTexto(duracionRutina(rutina))}</Etiqueta>
        <Etiqueta>{rutina.bloques.reduce((s, b) => s + b.ejercicios.length, 0)} ejercicios</Etiqueta>
        {rutina.etiquetas.filter((e) => e !== 'generada').slice(0, 3).map((e) => <Etiqueta key={e}>{e}</Etiqueta>)}
      </div>
      {rutina.descripcion && <p className="rutina-descripcion">{rutina.descripcion}</p>}
      {rutina.bloques.map((b) => (
        <section key={b.id} className={`bloque bloque-${b.tipo}`}>
          <header className="bloque-cabecera">
            <div>
              <h3>{b.titulo}</h3>
              <p>
                {TXT_FORMATO[b.formato]}
                {b.formato === 'amrap' ? ` · ${Math.round((b.ventana ?? 0) / 60)} min` : b.formato === 'emom' ? ` · ${b.rondas * b.ejercicios.length} min` : ` · ${b.rondas} ${b.rondas === 1 ? 'ronda' : b.formato === 'series' ? 'series' : b.formato === 'escalera' ? 'peldaños' : 'rondas'}`}
                {b.descansoRonda > 0 && b.rondas > 1 && b.formato !== 'emom' ? ` · descanso ${b.descansoRonda} s` : ''}
              </p>
            </div>
            <span className="bloque-duracion">{minutosTexto(duracionBloque(b))}</span>
          </header>
          <p className="bloque-ayuda">{DESC_FORMATO[b.formato]}</p>
          <ol className="lista-ejercicios">
            {b.ejercicios.map((p, i) => {
              const e = ejercicio(p.ejercicioId);
              if (!e) return null;
              return (
                <li key={`${p.ejercicioId}-${i}`} className="item-ejercicio">
                  <Link to={`/biblioteca/${e.id}`} className="item-figura" aria-label={`Ver ${e.nombre}`}>
                    <FiguraPose ejercicioId={e.id} />
                  </Link>
                  <div className="item-textos">
                    <strong>{e.nombre}</strong>
                    <small>{e.alterno}</small>
                    <span className="item-dosis">
                      {b.formato === 'escalera' ? `${p.cantidad}, ${p.cantidad * 2}, ${p.cantidad * 3}… reps` : cantidadTexto(p)}
                      {p.modo === 'reps' && ` · tempo ${tempoTexto(p.tempo)}`}
                      {p.isometrico > 0 && ` · pausa ${p.isometrico} s`}
                      {p.descanso > 0 && b.formato !== 'amrap' && ` · desc. ${p.descanso} s`}
                      {pesas.length > 1 && ` · ${pesaSugerida(e, pesas)} kg`}
                    </span>
                    {p.nota && <span className="item-nota">{p.nota}</span>}
                  </div>
                  {onSustituir && (
                    <button type="button" className="boton-icono" onClick={() => onSustituir(b.id, i)} aria-label={`Cambiar ${e.nombre}`} title="Cambiar por otro similar">
                      <Icono n="cambiar" />
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
