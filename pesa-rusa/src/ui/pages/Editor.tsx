import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { duracionRutina } from '../../core/compilar';
import { prescribir } from '../../core/progreso';
import type { Bloque, Formato, Objetivo, Prescripcion, Rutina } from '../../core/types';
import { EJERCICIOS, ejercicio } from '../../data/ejercicios';
import { guardarRutina } from '../../db/acciones';
import { db } from '../../db/db';
import { equipoDisponible, useAjustes } from '../../store/ajustes';
import { Dialogo, Encabezado, Icono } from '../components/comunes';
import { minutosTexto, TXT_FORMATO, TXT_OBJETIVO } from '../formato';
import { BotonAtras } from './RutinaDetalle';

const idLocal = () => `e${Math.random().toString(36).slice(2, 9)}`;

function rutinaVacia(): Rutina {
  return {
    id: 'nueva', nombre: 'Mi rutina', descripcion: '', objetivo: 'completo', nivel: 'intermedio', minutos: 20, etiquetas: ['mía'],
    bloques: [{ id: idLocal(), titulo: 'Bloque principal', tipo: 'principal', formato: 'circuito', rondas: 3, descansoRonda: 60, ejercicios: [] }],
  };
}

function Paso({ valor, onCambio, min = 0, max = 999, paso = 1, sufijo, etiqueta }: { valor: number; onCambio: (v: number) => void; min?: number; max?: number; paso?: number; sufijo?: string; etiqueta: string }) {
  return (
    <div className="stepper" aria-label={etiqueta}>
      <button type="button" onClick={() => onCambio(Math.max(min, valor - paso))} aria-label={`Menos ${etiqueta}`}><Icono n="menos" tam={16} /></button>
      <span>{valor}{sufijo}</span>
      <button type="button" onClick={() => onCambio(Math.min(max, valor + paso))} aria-label={`Más ${etiqueta}`}><Icono n="mas" tam={16} /></button>
    </div>
  );
}

export default function Editor() {
  const { id = 'nueva' } = useParams();
  const navegar = useNavigate();
  const ajustes = useAjustes();
  const [r, setR] = useState<Rutina | null>(id === 'nueva' ? rutinaVacia() : null);
  const [selector, setSelector] = useState<string | null>(null); // id del bloque al que se añade
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    if (id === 'nueva') return;
    void db.rutinas.get(id).then((x) => setR(x ?? rutinaVacia()));
  }, [id]);

  const equipo = equipoDisponible(ajustes);
  const candidatos = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return EJERCICIOS.filter((e) => equipo.includes(e.equipo) && (!q || `${e.nombre} ${e.alterno}`.toLowerCase().includes(q)));
  }, [busqueda, equipo]);

  if (!r) return <div className="pagina" />;

  const setBloque = (bid: string, f: (b: Bloque) => Bloque) => setR({ ...r, bloques: r.bloques.map((b) => (b.id === bid ? f(b) : b)) });
  const setEj = (bid: string, i: number, cambios: Partial<Prescripcion>) =>
    setBloque(bid, (b) => ({ ...b, ejercicios: b.ejercicios.map((p, k) => (k === i ? { ...p, ...cambios } : p)) }));
  const mover = (bid: string, i: number, d: -1 | 1) =>
    setBloque(bid, (b) => {
      const ej = [...b.ejercicios];
      const j = i + d;
      if (j < 0 || j >= ej.length) return b;
      [ej[i], ej[j]] = [ej[j] as Prescripcion, ej[i] as Prescripcion];
      return { ...b, ejercicios: ej };
    });
  const anadir = (bid: string, eid: string) => {
    const e = ejercicio(eid);
    if (!e) return;
    setBloque(bid, (b) => ({ ...b, ejercicios: [...b.ejercicios, prescribir(e, r.objetivo, 0, b.formato === 'series' ? 60 : 15)] }));
    setSelector(null);
    setBusqueda('');
  };
  const vacia = r.bloques.every((b) => b.ejercicios.length === 0);

  const guardar = async () => {
    const limpia: Rutina = { ...r, bloques: r.bloques.filter((b) => b.ejercicios.length > 0) };
    const g = await guardarRutina(limpia, r.nombre.trim() || 'Mi rutina');
    navegar(`/rutinas/${g.id}`, { replace: true });
  };

  return (
    <div className="pagina">
      <Encabezado titulo={id === 'nueva' ? 'Nueva rutina' : 'Editar rutina'} sub={vacia ? 'Añade ejercicios a un bloque' : `Duración estimada: ${minutosTexto(duracionRutina(r))}`} izquierda={<BotonAtras />} />

      <section className="tarjeta">
        <label className="campo"><span>Nombre</span><input value={r.nombre} maxLength={60} onChange={(e) => setR({ ...r, nombre: e.target.value })} /></label>
        <label className="campo"><span>Descripción</span><textarea value={r.descripcion} rows={2} maxLength={300} onChange={(e) => setR({ ...r, descripcion: e.target.value })} /></label>
        <label className="campo">
          <span>Objetivo</span>
          <select value={r.objetivo} onChange={(e) => setR({ ...r, objetivo: e.target.value as Objetivo })}>
            {(Object.keys(TXT_OBJETIVO) as Objetivo[]).map((o) => <option key={o} value={o}>{TXT_OBJETIVO[o]}</option>)}
          </select>
        </label>
      </section>

      {r.bloques.map((b) => (
        <section key={b.id} className="tarjeta editor-bloque">
          <div className="fila-entre">
            <input className="input-titulo" value={b.titulo} onChange={(e) => setBloque(b.id, (x) => ({ ...x, titulo: e.target.value }))} aria-label="Título del bloque" />
            {r.bloques.length > 1 && (
              <button type="button" className="boton-icono" onClick={() => setR({ ...r, bloques: r.bloques.filter((x) => x.id !== b.id) })} aria-label="Eliminar bloque"><Icono n="basura" /></button>
            )}
          </div>
          <div className="editor-grid">
            <label className="campo">
              <span>Tipo</span>
              <select value={b.tipo} onChange={(e) => setBloque(b.id, (x) => ({ ...x, tipo: e.target.value as Bloque['tipo'] }))}>
                <option value="calentamiento">Calentamiento</option>
                <option value="principal">Principal</option>
                <option value="finalizador">Finalizador</option>
                <option value="enfriamiento">Vuelta a la calma</option>
              </select>
            </label>
            <label className="campo">
              <span>Formato</span>
              <select value={b.formato} onChange={(e) => {
                const formato = e.target.value as Formato;
                setBloque(b.id, (x) => ({ ...x, formato, ventana: formato === 'emom' ? 60 : formato === 'amrap' ? 600 : x.ventana }));
              }}>
                {(Object.keys(TXT_FORMATO) as Formato[]).map((f) => <option key={f} value={f}>{TXT_FORMATO[f]}</option>)}
              </select>
            </label>
            {b.formato === 'amrap' ? (
              <div className="campo"><span>Minutos</span><Paso etiqueta="minutos" valor={Math.round((b.ventana ?? 600) / 60)} min={2} max={40} onCambio={(v) => setBloque(b.id, (x) => ({ ...x, ventana: v * 60 }))} /></div>
            ) : (
              <div className="campo"><span>{b.formato === 'series' ? 'Series' : b.formato === 'escalera' ? 'Peldaños' : 'Rondas'}</span><Paso etiqueta="rondas" valor={b.rondas} min={1} max={20} onCambio={(v) => setBloque(b.id, (x) => ({ ...x, rondas: v }))} /></div>
            )}
            {b.formato !== 'amrap' && b.formato !== 'emom' && (
              <div className="campo"><span>{b.formato === 'series' ? 'Descanso al cambiar' : 'Descanso entre rondas'}</span><Paso etiqueta="descanso" valor={b.descansoRonda} paso={15} max={300} sufijo=" s" onCambio={(v) => setBloque(b.id, (x) => ({ ...x, descansoRonda: v }))} /></div>
            )}
          </div>

          <ol className="editor-ejercicios">
            {b.ejercicios.map((p, i) => {
              const e = ejercicio(p.ejercicioId);
              return (
                <li key={`${p.ejercicioId}-${i}`} className="editor-ejercicio">
                  <div className="fila-entre">
                    <strong>{e?.nombre ?? p.ejercicioId}</strong>
                    <span className="editor-mover">
                      <button type="button" className="boton-icono" onClick={() => mover(b.id, i, -1)} aria-label="Subir" disabled={i === 0}><Icono n="subir" tam={18} /></button>
                      <button type="button" className="boton-icono" onClick={() => mover(b.id, i, 1)} aria-label="Bajar" disabled={i === b.ejercicios.length - 1}><Icono n="bajar" tam={18} /></button>
                      <button type="button" className="boton-icono" onClick={() => setBloque(b.id, (x) => ({ ...x, ejercicios: x.ejercicios.filter((_, k) => k !== i) }))} aria-label="Quitar"><Icono n="cerrar" tam={18} /></button>
                    </span>
                  </div>
                  <div className="editor-grid">
                    <div className="campo">
                      <span>{p.modo === 'tiempo' ? 'Segundos' : 'Reps'}{e?.unilateral ? ' por lado' : ''}</span>
                      <Paso etiqueta="cantidad" valor={p.cantidad} min={1} max={p.modo === 'tiempo' ? 600 : 100} paso={p.modo === 'tiempo' ? 5 : 1} onCambio={(v) => setEj(b.id, i, { cantidad: v })} />
                    </div>
                    <label className="campo">
                      <span>Modo</span>
                      <select value={p.modo} onChange={(ev) => setEj(b.id, i, { modo: ev.target.value as 'reps' | 'tiempo', cantidad: ev.target.value === 'tiempo' ? 30 : (e?.base ?? 10) })}>
                        <option value="reps">Repeticiones</option>
                        <option value="tiempo">Tiempo</option>
                      </select>
                    </label>
                    <div className="campo"><span>Descanso después</span><Paso etiqueta="descanso" valor={p.descanso} paso={5} max={300} sufijo=" s" onCambio={(v) => setEj(b.id, i, { descanso: v })} /></div>
                    {p.modo === 'reps' && (
                      <div className="campo"><span>Pausa isométrica</span><Paso etiqueta="pausa" valor={p.isometrico} max={10} sufijo=" s" onCambio={(v) => setEj(b.id, i, { isometrico: v })} /></div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <button type="button" className="boton boton-secundario boton-ancho" onClick={() => setSelector(b.id)}><Icono n="mas" /> Añadir ejercicio</button>
        </section>
      ))}

      <button type="button" className="boton boton-fantasma boton-ancho" onClick={() => setR({ ...r, bloques: [...r.bloques, { id: idLocal(), titulo: `Bloque ${r.bloques.length + 1}`, tipo: 'principal', formato: 'circuito', rondas: 2, descansoRonda: 45, ejercicios: [] }] })}>
        <Icono n="mas" /> Añadir bloque
      </button>

      <div className="barra-acciones">
        <button type="button" className="boton boton-primario boton-flex" disabled={vacia} onClick={() => void guardar()}><Icono n="guardar" /> Guardar rutina</button>
      </div>

      <Dialogo abierto={selector !== null} onCerrar={() => setSelector(null)} titulo="Añadir ejercicio">
        <label className="buscador">
          <Icono n="buscar" tam={18} />
          <input type="search" placeholder="Buscar…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </label>
        <ul className="selector-lista">
          {candidatos.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => selector && anadir(selector, e.id)}>
                <strong>{e.nombre}</strong>
                <small>{e.alterno}</small>
              </button>
            </li>
          ))}
        </ul>
      </Dialogo>
    </div>
  );
}
