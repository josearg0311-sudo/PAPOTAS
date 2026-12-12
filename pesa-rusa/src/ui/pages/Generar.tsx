import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generarRutina, sustituirEjercicio } from '../../core/generador';
import type { Enfoque, Nivel, OpcionesGenerador } from '../../core/types';
import { guardarRutina } from '../../db/acciones';
import { useAjustes } from '../../store/ajustes';
import { useSesion } from '../../store/sesion';
import { Chips, Dialogo, Encabezado, Icono, Interruptor } from '../components/comunes';
import { RutinaVista } from '../components/RutinaVista';
import { DESC_OBJETIVO, ENFOQUES, OBJETIVOS, TXT_ENFOQUE, TXT_NIVEL, TXT_OBJETIVO } from '../formato';
import { nuevaSemilla, useEntrenar, useOpcionesBase } from '../hooks';

export default function Generar() {
  const ajustes = useAjustes();
  const opBase = useOpcionesBase();
  const { generada, opcionesGeneradas, setGenerada } = useSesion();
  const entrenar = useEntrenar();
  const navegar = useNavigate();
  const [guardando, setGuardando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [aviso, setAviso] = useState('');
  const [opciones, setOpciones] = useState(!generada);

  const regenerar = (cambios: Partial<OpcionesGenerador> = {}, semilla = opcionesGeneradas?.semilla ?? nuevaSemilla()) => {
    const op: OpcionesGenerador = { ...opBase, ...cambios, semilla };
    const r = generarRutina(op);
    setGenerada(r, op);
  };

  const cambiar = <K extends 'objetivo' | 'minutos' | 'nivel' | 'enfoque' | 'sinSaltos'>(k: K, v: OpcionesGenerador[K]) => {
    ajustes.cambiar(k, v as never);
    regenerar({ [k]: v });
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

  const esPlan = !!generada?.planId;

  return (
    <div className="pagina">
      <Encabezado titulo={esPlan ? 'Sesión del plan' : 'Tu entrenamiento'} sub={esPlan ? 'Generada para este día del plan.' : 'Elige zona, tipo y duración: la rutina se rehace al instante.'} />

      {!esPlan && (
        <section className="tarjeta">
          <button type="button" className="fila-entre boton-plano" aria-expanded={opciones} onClick={() => setOpciones(!opciones)}>
            <span className="tarjeta-titulo">
              {TXT_OBJETIVO[ajustes.objetivo]} · {TXT_ENFOQUE[ajustes.enfoque]} · {ajustes.minutos} min
            </span>
            <span className="enlace">{opciones ? 'Ocultar' : 'Cambiar'}</span>
          </button>
          {opciones && (
            <>
              <h2 className="tarjeta-titulo">Zona</h2>
              <Chips etiqueta="Zona" valor={ajustes.enfoque} onCambio={(v: Enfoque) => cambiar('enfoque', v)} columnas={2}
                opciones={ENFOQUES.map((z) => ({ valor: z, texto: TXT_ENFOQUE[z] }))} />

              <h2 className="tarjeta-titulo">Tipo de entrenamiento</h2>
              <Chips etiqueta="Tipo de entrenamiento" valor={ajustes.objetivo} onCambio={(v) => cambiar('objetivo', v)} columnas={2}
                opciones={OBJETIVOS.map((o) => ({ valor: o, texto: TXT_OBJETIVO[o], sub: DESC_OBJETIVO[o] }))} />

              <label className="control-rango">
                <span className="fila-entre"><span className="tarjeta-titulo">Duración</span><strong>{ajustes.minutos} min</strong></span>
                <input type="range" min={5} max={60} step={5} value={ajustes.minutos} onChange={(e) => cambiar('minutos', Number(e.target.value))} aria-label="Duración en minutos" />
                <span className="fila-entre texto-suave"><small>5</small><small>60</small></span>
              </label>

              <h2 className="tarjeta-titulo">Nivel</h2>
              <Chips etiqueta="Nivel" valor={ajustes.nivel} onCambio={(v) => cambiar('nivel', v)} columnas={3}
                opciones={(Object.keys(TXT_NIVEL) as Nivel[]).map((n) => ({ valor: n, texto: TXT_NIVEL[n] }))} />

              <Interruptor activo={ajustes.sinSaltos} onCambio={(v) => cambiar('sinSaltos', v)} texto="Sin saltos" sub="Para departamento o para cuidar las rodillas." />
            </>
          )}
        </section>
      )}

      {!generada ? (
        <button type="button" className="boton boton-primario boton-grande boton-ancho" onClick={() => regenerar({}, nuevaSemilla())}>
          <Icono n="dado" /> Generar rutina
        </button>
      ) : (
        <>
          <h2 className="seccion-titulo">{generada.nombre}</h2>
          <RutinaVista rutina={generada} onSustituir={sustituir} />
          {aviso && <p className="aviso" role="status" onClick={() => setAviso('')}>{aviso}</p>}
          <div className="barra-acciones">
            {!esPlan && (
              <button type="button" className="boton boton-secundario" onClick={() => regenerar({}, nuevaSemilla())} title="Otra rutina con las mismas opciones">
                <Icono n="dado" /> Otra
              </button>
            )}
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
