import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import { duracionRutina } from '../../core/compilar';
import { generarRutina } from '../../core/generador';
import { rachaSemanas, resumenSemanas } from '../../core/progreso';
import { recomendar } from '../../core/recomendacion';
import type { DiaGym, Futbol, Objetivo } from '../../core/types';
import { rutinaFija } from '../../data/rutinas';
import { db } from '../../db/db';
import { situacionHoy, useAjustes } from '../../store/ajustes';
import { useSesion } from '../../store/sesion';
import { Chips, Icono } from '../components/comunes';
import { fecha, minutosTexto, TXT_DIA, TXT_OBJETIVO } from '../formato';
import { nuevaSemilla, useEntrenar, useOpcionesBase } from '../hooks';

const OPC_DIA: { valor: DiaGym; texto: string }[] = [
  { valor: 'ninguno', texto: 'Nada' },
  { valor: 'pecho-hombros', texto: 'Pecho y hombros' },
  { valor: 'espalda-biceps', texto: 'Espalda y bíceps' },
  { valor: 'piernas', texto: 'Piernas' },
];
const OPC_FUTBOL: { valor: Futbol; texto: string }[] = [
  { valor: 'no', texto: 'No' },
  { valor: 'hoy-o-ayer', texto: 'Hoy o ayer' },
  { valor: 'manana', texto: 'Mañana' },
];

export default function Inicio() {
  const ajustes = useAjustes();
  const hoy = situacionHoy(ajustes);
  const sesiones = useLiveQuery(() => db.sesiones.orderBy('fecha').reverse().toArray(), []) ?? [];
  const opBase = useOpcionesBase();
  const setGenerada = useSesion((s) => s.setGenerada);
  const navegar = useNavigate();
  const entrenar = useEntrenar();

  const rec = recomendar(hoy.diaGym, hoy.futbol, sesiones);
  const semana = resumenSemanas(sesiones, 1)[0];
  const racha = rachaSemanas(sesiones);
  const ultima = sesiones[0];
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

  const generar = (empezar: boolean, objetivo: Objetivo = ajustes.objetivo, minutos = ajustes.minutos) => {
    const op = { ...opBase, objetivo, minutos, semilla: nuevaSemilla() };
    const r = generarRutina(op);
    setGenerada(r, op);
    if (empezar) entrenar(r);
    else navegar('/generar');
  };

  return (
    <div className="pagina">
      <header className="inicio-cabecera">
        <div>
          <p className="inicio-fecha">{fecha(Date.now())}</p>
          <h1>{saludo}</h1>
        </div>
        <div className="inicio-stats" aria-label="Resumen de la semana">
          <div><strong>{semana?.sesiones ?? 0}</strong><small>esta semana</small></div>
          <div><strong>{racha}</strong><small>{racha === 1 ? 'semana seguida' : 'semanas seguidas'}</small></div>
        </div>
      </header>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">¿Qué hiciste hoy en el gym?</h2>
        <Chips etiqueta="Gym de hoy" opciones={OPC_DIA} valor={hoy.diaGym} onCambio={(v) => ajustes.setHoy({ diaGym: v })} columnas={2} />
        <h2 className="tarjeta-titulo">¿Fútbol?</h2>
        <Chips etiqueta="Fútbol" opciones={OPC_FUTBOL} valor={hoy.futbol} onCambio={(v) => ajustes.setHoy({ futbol: v })} columnas={3} />
      </section>

      <section className="tarjeta tarjeta-acento">
        <p className="sobretitulo">Recomendado para hoy</p>
        <h2 className="recomendacion-titulo">{TXT_OBJETIVO[rec.objetivo]} · {rec.minutos} min</h2>
        <p className="recomendacion-motivo">{rec.motivo}</p>
        <div className="fila-botones">
          <button type="button" className="boton boton-primario boton-grande" onClick={() => generar(true, rec.objetivo, rec.minutos)}>
            <Icono n="play" /> Empezar ya
          </button>
          <button type="button" className="boton boton-secundario" onClick={() => generar(false, rec.objetivo, rec.minutos)}>
            Ver rutina
          </button>
        </div>
      </section>

      <section className="tarjeta">
        <div className="fila-entre">
          <h2 className="tarjeta-titulo">O arma la tuya</h2>
          <Link to="/generar" className="enlace">Opciones</Link>
        </div>
        <p className="texto-suave">
          {TXT_OBJETIVO[ajustes.objetivo]} · {ajustes.minutos} min{hoy.diaGym !== 'ninguno' ? ` · después de ${TXT_DIA[hoy.diaGym].toLowerCase()}` : ''}
        </p>
        <button type="button" className="boton boton-secundario boton-ancho" onClick={() => generar(false)}>
          <Icono n="dado" /> Generar con mis ajustes
        </button>
      </section>

      <section>
        <h2 className="seccion-titulo">Rutinas para hoy</h2>
        <div className="carrusel">
          {rec.rutinasFijas.map((id) => {
            const r = rutinaFija(id);
            if (!r) return null;
            return (
              <Link key={id} to={`/rutinas/${id}`} className="tarjeta tarjeta-mini">
                <strong>{r.nombre}</strong>
                <small>{minutosTexto(duracionRutina(r))} · {TXT_OBJETIVO[r.objetivo]}</small>
              </Link>
            );
          })}
        </div>
      </section>

      {ultima && (
        <section className="tarjeta">
          <p className="sobretitulo">Última sesión</p>
          <div className="fila-entre">
            <div>
              <strong>{ultima.rutinaNombre}</strong>
              <p className="texto-suave">{fecha(ultima.fecha)} · {minutosTexto(ultima.segundos)} · {ultima.repsTotales} reps</p>
            </div>
            <Link to="/progreso" className="enlace">Progreso</Link>
          </div>
        </section>
      )}
    </div>
  );
}
