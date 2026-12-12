import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generarRutina, sustituirEjercicio } from '../../core/generador';
import type { DiaGym, Futbol, Nivel, Objetivo, OpcionesGenerador } from '../../core/types';
import { guardarRutina } from '../../db/acciones';
import { useAjustes } from '../../store/ajustes';
import { useSesion } from '../../store/sesion';
import { Chips, Dialogo, Encabezado, Icono } from '../components/comunes';
import { RutinaVista } from '../components/RutinaVista';
import { DESC_OBJETIVO, TXT_DIA, TXT_FUTBOL, TXT_NIVEL, TXT_OBJETIVO } from '../formato';
import { nuevaSemilla, useEntrenar, useOpcionesBase } from '../hooks';

const OBJETIVOS: Objetivo[] = ['completo', 'fuerza', 'hipertrofia', 'potencia', 'acondicionamiento', 'core', 'movilidad'];

export default function Generar() {
  const ajustes = useAjustes();
  const opBase = useOpcionesBase();
  const { generada, opcionesGeneradas, setGenerada } = useSesion();
  const entrenar = useEntrenar();
  const navegar = useNavigate();
  const [guardando, setGuardando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [aviso, setAviso] = useState('');

  const regenerar = (cambios: Partial<OpcionesGenerador> = {}, semilla = opcionesGeneradas?.semilla ?? nuevaSemilla()) => {
    const op: OpcionesGenerador = { ...opBase, ...cambios, semilla };
    const r = generarRutina(op);
    setGenerada(r, op);
  };

  const cambiar = <K extends 'objetivo' | 'minutos' | 'nivel'>(k: K, v: OpcionesGenerador[K]) => {
    ajustes.cambiar(k, v as never);
    regenerar({ [k]: v });
  };
  const cambiarHoy = (p: { diaGym?: DiaGym; futbol?: Futbol }) => {
    ajustes.setHoy(p);
    regenerar(p);
  };

  const sustituir = (bloqueId: string, i: number) => {
    if (!generada) return;
    const op = opcionesGeneradas ?? { ...opBase, semilla: nuevaSemilla() };
    const nueva = sustituirEjercicio(generada, bloqueId, i, op);
    if (nueva === generada) setAviso('No hay otra alternativa compatible con tus filtros para este ejercicio.');
    setGenerada(nueva, op);
  };

  const guardar = async () => {
    if (!generada) return;
    const g = await guardarRutina(generada, nombre.trim() || generada.nombre);
    setGuardando(false);
    navegar(`/rutinas/${g.id}`);
  };

  return (
    <div className="pagina">
      <Encabezado titulo="Generar sesión" sub="Ajusta y la rutina se rehace al instante." />

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Objetivo</h2>
        <Chips etiqueta="Objetivo" valor={ajustes.objetivo} onCambio={(v) => cambiar('objetivo', v)} columnas={2}
          opciones={OBJETIVOS.map((o) => ({ valor: o, texto: TXT_OBJETIVO[o], sub: DESC_OBJETIVO[o] }))} />

        <label className="control-rango">
          <span className="fila-entre"><span className="tarjeta-titulo">Duración</span><strong>{ajustes.minutos} min</strong></span>
          <input type="range" min={5} max={60} step={5} value={ajustes.minutos} onChange={(e) => cambiar('minutos', Number(e.target.value))} aria-label="Duración en minutos" />
          <span className="fila-entre texto-suave"><small>5</small><small>60</small></span>
        </label>

        <h2 className="tarjeta-titulo">Gym de hoy</h2>
        <Chips etiqueta="Gym de hoy" valor={opBase.diaGym} onCambio={(v) => cambiarHoy({ diaGym: v })} columnas={2}
          opciones={(Object.keys(TXT_DIA) as DiaGym[]).map((d) => ({ valor: d, texto: TXT_DIA[d] }))} />
        <h2 className="tarjeta-titulo">Fútbol</h2>
        <Chips etiqueta="Fútbol" valor={opBase.futbol} onCambio={(v) => cambiarHoy({ futbol: v })} columnas={3}
          opciones={(Object.keys(TXT_FUTBOL) as Futbol[]).map((f) => ({ valor: f, texto: TXT_FUTBOL[f] }))} />
        <h2 className="tarjeta-titulo">Nivel</h2>
        <Chips etiqueta="Nivel" valor={ajustes.nivel} onCambio={(v) => cambiar('nivel', v)} columnas={3}
          opciones={(Object.keys(TXT_NIVEL) as Nivel[]).map((n) => ({ valor: n, texto: TXT_NIVEL[n] }))} />
      </section>

      {!generada ? (
        <button type="button" className="boton boton-primario boton-grande boton-ancho" onClick={() => regenerar({}, nuevaSemilla())}>
          <Icono n="dado" /> Generar rutina
        </button>
      ) : (
        <>
          <div className="fila-entre">
            <h2 className="seccion-titulo">{generada.nombre}</h2>
          </div>
          <RutinaVista rutina={generada} onSustituir={sustituir} />
          {aviso && <p className="aviso" role="status" onClick={() => setAviso('')}>{aviso}</p>}
          <div className="barra-acciones">
            <button type="button" className="boton boton-secundario" onClick={() => regenerar({}, nuevaSemilla())} title="Otra rutina con las mismas opciones">
              <Icono n="dado" /> Otra
            </button>
            <button type="button" className="boton boton-secundario" onClick={() => { setNombre(generada.nombre); setGuardando(true); }}>
              <Icono n="guardar" /> Guardar
            </button>
            <button type="button" className="boton boton-primario boton-flex" onClick={() => entrenar(generada)}>
              <Icono n="play" /> Empezar
            </button>
          </div>
        </>
      )}

      <Dialogo abierto={guardando} onCerrar={() => setGuardando(false)} titulo="Guardar en Mis rutinas">
        <label className="campo">
          <span>Nombre</span>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} autoFocus />
        </label>
        <div className="fila-botones">
          <button type="button" className="boton boton-secundario" onClick={() => setGuardando(false)}>Cancelar</button>
          <button type="button" className="boton boton-primario" onClick={() => void guardar()}>Guardar</button>
        </div>
      </Dialogo>
    </div>
  );
}
