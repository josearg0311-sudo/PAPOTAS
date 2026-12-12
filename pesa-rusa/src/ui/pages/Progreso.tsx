import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { rachaSemanas, resumenSemanas, volumenPorGrupo, kcalSemana } from '../../core/progreso';
import type { GrupoMuscular, SesionRegistrada } from '../../core/types';
import { ejercicio } from '../../data/ejercicios';
import { db } from '../../db/db';
import { Dialogo, Encabezado, Etiqueta, Icono, Vacio } from '../components/comunes';
import { fecha, fechaHora, minutosTexto, TXT_GRUPO, TXT_OBJETIVO } from '../formato';

const TXT_SENSACION = ['', 'Muy fácil', 'Fácil', 'Justo', 'Duro', 'Al límite'];

export default function Progreso() {
  const sesiones = useLiveQuery(() => db.sesiones.orderBy('fecha').reverse().toArray(), []);
  const [detalle, setDetalle] = useState<SesionRegistrada | null>(null);

  if (sesiones === undefined) return <div className="pagina" />;
  if (sesiones.length === 0) {
    return (
      <div className="pagina">
        <Encabezado titulo="Progreso" />
        <Vacio titulo="Todavía no hay sesiones">
          <p>Cuando termines tu primer entrenamiento, aquí verás tu semana, tu racha y cómo progresas.</p>
          <Link to="/" className="boton boton-primario">Entrenar ahora</Link>
        </Vacio>
      </div>
    );
  }

  const semanas = resumenSemanas(sesiones, 8);
  const racha = rachaSemanas(sesiones);
  const total = sesiones.reduce((s, x) => s + x.segundos, 0);
  const actual = semanas[semanas.length - 1];

  return (
    <div className="pagina">
      <Encabezado titulo="Progreso" sub={`${sesiones.length} sesiones · ${minutosTexto(total)} en total`} />
      <div className="final-stats">
        <div><strong>{actual?.sesiones ?? 0}</strong><small>sesiones esta semana</small></div>
        <div><strong>{actual?.minutos ?? 0}′</strong><small>minutos esta semana</small></div>
        <div><strong>{kcalSemana(sesiones)}</strong><small>kcal esta semana</small></div>
        <div><strong>{racha}</strong><small>semanas seguidas</small></div>
      </div>

      <GraficoSemanas semanas={semanas} />
      <VolumenGrupos sesiones={sesiones} />

      <section>
        <h2 className="seccion-titulo">Historial</h2>
        <ul className="lista-tarjetas">
          {sesiones.map((s) => (
            <li key={s.id}>
              <button type="button" className="tarjeta tarjeta-enlace boton-tarjeta" onClick={() => setDetalle(s)}>
                <span className="fila-entre">
                  <strong>{s.rutinaNombre}</strong>
                  <small className="texto-suave">{fecha(s.fecha)}</small>
                </span>
                <span className="fila-etiquetas">
                  <Etiqueta tono="acento">{minutosTexto(s.segundos)}</Etiqueta>
                  <Etiqueta>{s.repsTotales} reps</Etiqueta>
                  {s.kcal ? <Etiqueta>{s.kcal} kcal</Etiqueta> : null}
                  {s.sensacion && <Etiqueta>{TXT_SENSACION[s.sensacion]}</Etiqueta>}
                  {!s.completada && <Etiqueta tono="aviso">Incompleta</Etiqueta>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Dialogo abierto={detalle !== null} onCerrar={() => setDetalle(null)} titulo={detalle?.rutinaNombre ?? 'Sesión'}>
        {detalle && (
          <>
            <p className="texto-suave">{fechaHora(detalle.fecha)} · {TXT_OBJETIVO[detalle.objetivo]}</p>
            <p>{minutosTexto(detalle.segundos)} · {detalle.repsTotales} reps{detalle.kcal ? ` · ${detalle.kcal} kcal` : ''} · {Math.round(detalle.segundosTension / 60)} min bajo tensión{detalle.sensacion ? ` · ${TXT_SENSACION[detalle.sensacion]}` : ''}</p>
            <ul className="lista-simple">
              {Object.entries(detalle.porEjercicio).map(([id, c]) => {
                const e = ejercicio(id);
                return <li key={id}><span>{e?.nombre ?? id}</span><strong>{c} {e?.modo === 'tiempo' ? 's' : 'reps'}</strong></li>;
              })}
            </ul>
            {detalle.nota && <p className="nota">“{detalle.nota}”</p>}
            <div className="fila-botones">
              <button type="button" className="boton boton-peligro boton-chico" onClick={() => { if (detalle.id !== undefined) void db.sesiones.delete(detalle.id); setDetalle(null); }}>
                <Icono n="basura" tam={16} /> Borrar sesión
              </button>
              <button type="button" className="boton boton-secundario" onClick={() => setDetalle(null)}>Cerrar</button>
            </div>
          </>
        )}
      </Dialogo>
    </div>
  );
}

function GraficoSemanas({ semanas }: { semanas: ReturnType<typeof resumenSemanas> }) {
  const [sel, setSel] = useState(semanas.length - 1);
  const max = Math.max(30, ...semanas.map((s) => s.minutos));
  const elegida = semanas[sel];
  const etiquetaSemana = (t: number) => new Date(t).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
  return (
    <section className="tarjeta">
      <h2 className="tarjeta-titulo">Minutos por semana</h2>
      <p className="grafico-lectura" aria-live="polite">
        {elegida ? <>Semana del {etiquetaSemana(elegida.inicio)}: <strong>{elegida.minutos} min</strong> · {elegida.sesiones} {elegida.sesiones === 1 ? 'sesión' : 'sesiones'}</> : null}
      </p>
      <div className="grafico-barras" role="group" aria-label="Minutos entrenados en las últimas 8 semanas">
        {semanas.map((s, i) => (
          <button key={s.inicio} type="button" className={`grafico-col ${i === sel ? 'activa' : ''}`}
            onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)}
            aria-label={`Semana del ${etiquetaSemana(s.inicio)}: ${s.minutos} minutos, ${s.sesiones} sesiones`}>
            <span className="grafico-barra" style={{ height: `${Math.max(s.minutos > 0 ? 3 : 0, (s.minutos / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="grafico-ejes" aria-hidden="true">
        {semanas.map((s, i) => <span key={s.inicio}>{i === semanas.length - 1 ? 'Esta' : i % 2 === 1 ? etiquetaSemana(s.inicio) : ''}</span>)}
      </div>
    </section>
  );
}

function VolumenGrupos({ sesiones }: { sesiones: SesionRegistrada[] }) {
  const vol = volumenPorGrupo(sesiones, 28);
  const filas = (Object.entries(vol) as [GrupoMuscular, number][])
    .filter(([g]) => g !== 'cardio')
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  if (filas.length === 0) return null;
  const max = filas[0]?.[1] ?? 1;
  return (
    <section className="tarjeta">
      <h2 className="tarjeta-titulo">Volumen por grupo · últimas 4 semanas</h2>
      <p className="texto-suave">Repeticiones equivalentes (grupo principal cuenta 1, secundario 0,5). Útil para ver si el tren superior y el core llevan la delantera.</p>
      <ul className="barras-h">
        {filas.map(([g, v]) => (
          <li key={g}>
            <span className="barras-h-nombre">{TXT_GRUPO[g]}</span>
            <span className="barras-h-pista"><span style={{ width: `${(v / max) * 100}%` }} /></span>
            <span className="barras-h-valor">{Math.round(v)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
