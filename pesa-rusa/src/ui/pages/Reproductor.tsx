import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate } from 'react-router-dom';
import { compilarRutina, duracionPasos, duracionRep } from '../../core/compilar';
import { poseEnRep, type FaseRep } from '../../core/poses';
import { Temporizador, type Evento, type Instantanea } from '../../core/temporizador';
import type { Paso, Rutina, SesionRegistrada, Sensacion } from '../../core/types';
import { ejercicio } from '../../data/ejercicios';
import { guardarSesion } from '../../db/acciones';
import { callarVoz, decir, desbloquearAudio, mantenerPantalla, sonidos, vibrar } from '../../servicios/avisos';
import { textoPesas, useAjustes } from '../../store/ajustes';
import { kcalEstimadas, pesaSugerida } from '../../core/progreso';
import { useNiveles } from '../hooks';
import { useSesion } from '../../store/sesion';
import { Dialogo, Icono, Vacio } from '../components/comunes';
import { Figura } from '../components/Figura';
import { minutosTexto, mmss, tempoTexto } from '../formato';

type Fase = 'inicio' | 'entrenando' | 'final';

export default function Reproductor() {
  const rutina = useSesion((s) => s.enCola);
  if (!rutina) {
    return (
      <div className="pagina">
        <Vacio titulo="No hay ninguna rutina cargada">
          <p>Elige o genera una rutina para empezar.</p>
          <Link to="/" className="boton boton-primario">Ir al inicio</Link>
        </Vacio>
      </div>
    );
  }
  return <ReproductorRutina rutina={rutina} />;
}

function textoAnuncio(p: Paso): string {
  switch (p.tipo) {
    case 'preparacion':
      return p.siguiente ? `Prepárate. Empezamos con ${p.siguiente}.` : 'Prepárate.';
    case 'descanso':
      return p.siguiente ? `Descanso. Lo siguiente: ${p.siguiente}.` : 'Descanso.';
    case 'cambio':
      return 'Cambia de lado.';
    case 'trabajo': {
      if (p.amrap) return `A M RAP de ${Math.round(p.duracion / 60000)} minutos. ¡Vamos!`;
      const nombre = p.titulo.split(' · ')[0] ?? p.titulo;
      const dosis = p.reps ? `${p.reps} repeticiones` : `${Math.round(p.duracion / 1000)} segundos`;
      return `${nombre}. ${dosis}${p.lado ? `, lado ${p.lado}` : ''}.`;
    }
  }
}

function ReproductorRutina({ rutina }: { rutina: Rutina }) {
  const ajustes = useAjustes();
  const niveles = useNiveles();
  const navegar = useNavigate();
  const [fase, setFase] = useState<Fase>('inicio');
  const [snap, setSnap] = useState<Instantanea | null>(null);
  const [salir, setSalir] = useState(false);
  const [verClaves, setVerClaves] = useState(false);
  const [amrapSel, setAmrapSel] = useState(0);
  const [completada, setCompletada] = useState(false);
  const tmRef = useRef<Temporizador | null>(null);
  const inicioReal = useRef(0);
  const avisosRef = useRef(ajustes);
  avisosRef.current = ajustes;

  const pasos = useMemo(
    () => compilarRutina(rutina, { preparacion: ajustes.preparacion, cambioLado: 5, repsManual: ajustes.repsManual, descansoExtra: ajustes.descansoExtra }),
    // Las opciones se fijan al empezar; no recompilar a mitad de sesión.
    [rutina],
  );

  // Bloquear la navegación accidental durante el entrenamiento.
  const bloquear = useRef(false);
  bloquear.current = fase === 'entrenando';
  const bloqueador = useBlocker(useCallback(() => bloquear.current, []));
  useEffect(() => {
    if (bloqueador.state === 'blocked') {
      tmRef.current?.pausar();
      setSalir(true);
    }
  }, [bloqueador.state]);
  useEffect(() => {
    if (fase !== 'entrenando') return;
    const antes = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', antes);
    return () => window.removeEventListener('beforeunload', antes);
  }, [fase]);

  // Pantalla encendida mientras se entrena (se re-solicita al volver a la pestaña).
  useEffect(() => {
    if (fase !== 'entrenando') return;
    void mantenerPantalla(true);
    const vis = () => document.visibilityState === 'visible' && void mantenerPantalla(true);
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      void mantenerPantalla(false);
    };
  }, [fase]);

  useEffect(() => () => callarVoz(), []);

  const manejarEvento = useCallback((ev: Evento) => {
    const a = avisosRef.current;
    switch (ev.tipo) {
      case 'inicioPaso': {
        const p = ev.paso;
        if (a.sonido) (p.tipo === 'trabajo' ? sonidos.inicio : sonidos.descanso)();
        if (a.vibracion) vibrar(p.tipo === 'trabajo' ? [120, 60, 120] : 200);
        if (a.voz) decir(textoAnuncio(p));
        break;
      }
      case 'cuenta':
        if (a.sonido) sonidos.cuenta();
        if (a.vibracion) vibrar(40);
        break;
      case 'rep':
        if (a.sonidoRep && a.sonido) sonidos.rep();
        break;
      case 'mitad':
        if (a.voz && ev.paso.tipo === 'trabajo') decir('Mitad.');
        break;
      case 'esperando':
        if (a.voz) decir('Cuando termines, toca Hecho.');
        if (a.vibracion) vibrar([80, 80, 80]);
        break;
      case 'terminado':
        if (a.sonido) sonidos.fin();
        if (a.voz) decir('Sesión terminada. ¡Buen trabajo!');
        if (a.vibracion) vibrar([200, 100, 200, 100, 400]);
        break;
      case 'finPaso':
        break;
    }
  }, []);

  // Bucle de animación: el motor marca el tiempo, la UI solo pinta.
  useEffect(() => {
    if (fase !== 'entrenando') return;
    let raf = 0;
    const bucle = () => {
      const tm = tmRef.current;
      if (!tm) return;
      for (const ev of tm.tick()) manejarEvento(ev);
      setSnap(tm.instantanea());
      if (tm.estado === 'terminado') {
        setFase('final');
        return;
      }
      raf = requestAnimationFrame(bucle);
    };
    raf = requestAnimationFrame(bucle);
    return () => cancelAnimationFrame(raf);
  }, [fase, manejarEvento]);

  const empezar = () => {
    desbloquearAudio();
    const tm = new Temporizador(pasos);
    tmRef.current = tm;
    inicioReal.current = Date.now();
    tm.iniciar();
    setFase('entrenando');
  };

  const accion = (f: (tm: Temporizador) => void) => {
    const tm = tmRef.current;
    if (!tm) return;
    f(tm);
    for (const ev of tm.tick()) manejarEvento(ev);
    setSnap(tm.instantanea());
    if (tm.estado === 'terminado') setFase('final');
  };

  const salirTemprano = useRef(false);
  useEffect(() => {
    const tm = tmRef.current;
    if (fase === 'final' && tm) setCompletada(tm.estado === 'terminado' && !salirTemprano.current);
  }, [fase]);

  const terminarYa = () => {
    salirTemprano.current = true;
    setSalir(false);
    accion((tm) => tm.terminar());
    if (bloqueador.state === 'blocked') bloqueador.reset();
  };
  const descartar = () => {
    setSalir(false);
    callarVoz();
    bloquear.current = false;
    if (bloqueador.state === 'blocked') bloqueador.proceed();
    else navegar('/');
  };
  const seguir = () => {
    setSalir(false);
    if (bloqueador.state === 'blocked') bloqueador.reset();
  };

  if (fase === 'inicio') return <PantallaInicio rutina={rutina} pasos={pasos} onEmpezar={empezar} />;
  if (fase === 'final' && tmRef.current) return <PantallaFinal rutina={rutina} tm={tmRef.current} segundos={(snap?.totalTranscurrido ?? 0) / 1000} completada={completada} />;
  if (!snap) return <div className="reproductor" />;

  const paso = snap.paso;
  const ej = paso?.ejercicioId ? ejercicio(paso.ejercicioId) : undefined;
  const esTrabajo = paso?.tipo === 'trabajo';
  const amrap = paso?.amrap;
  const ejAmrap = amrap ? ejercicio(amrap[Math.min(amrapSel, amrap.length - 1)]?.ejercicioId ?? '') : undefined;
  const ejMostrar = amrap ? ejAmrap : ej;
  const pesaActual = ejMostrar ? pesaSugerida(ejMostrar, ajustes.pesas, niveles[ejMostrar.id] ?? 0) : undefined;
  const sigEj = !esTrabajo ? siguienteEjercicio(pasos, snap.indice) : undefined;
  const tempo = paso?.tempo ?? ejMostrar?.tempo ?? [1, 0, 1, 0];
  const faseRep: FaseRep | null = esTrabajo && ejMostrar && paso?.reps ? poseEnRep(ejMostrar.animacion, snap.msEnRep, tempo, paso.isometrico ?? 0).fase : null;
  const tono = esTrabajo ? 'trabajo' : paso?.tipo === 'preparacion' ? 'preparacion' : 'descanso';
  const pausado = snap.estado === 'pausado';
  const esperando = snap.estado === 'esperando';

  return (
    <div className={`reproductor reproductor-${tono}`}>
      <div className="rep-progreso" role="progressbar" aria-valuenow={Math.round(snap.progresoTotal * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de la sesión">
        <span style={{ width: `${snap.progresoTotal * 100}%` }} />
      </div>
      <header className="rep-cabecera">
        <button type="button" className="boton-icono" onClick={() => { tmRef.current?.pausar(); setSalir(true); }} aria-label="Salir del entrenamiento">
          <Icono n="cerrar" />
        </button>
        <div className="rep-bloque">
          <strong>{paso?.bloque}</strong>
          {paso?.ronda && paso.rondas && paso.rondas > 1 ? <small>Ronda {paso.ronda} de {paso.rondas}</small> : <small>&nbsp;</small>}
        </div>
        <span className="rep-total" aria-label="Tiempo restante de la sesión">{mmss(snap.totalRestante)}</span>
      </header>

      <main className="rep-centro">
        {esTrabajo && ejMostrar ? (
          <>
            <div className="rep-titulos">
              <h1>{amrap ? ejMostrar.nombre : ej?.nombre}</h1>
              <p>
                {ejMostrar.alterno}
                {paso?.lado ? <span className="rep-lado"> · Lado {paso.lado}</span> : null}
                {pesaActual ? <span className="rep-kg"> · {pesaActual} kg</span> : null}
              </p>
            </div>
            <button type="button" className="rep-figura" onClick={() => setVerClaves(true)} aria-label="Ver claves de técnica">
              <Figura animacion={ejMostrar.animacion} tempo={tempo} isometrico={paso?.isometrico ?? 0} ejercicioId={ejMostrar.id} kg={pesaActual}
                ms={amrap ? undefined : snap.msEnRep} espejo={paso?.lado === 'izquierdo'} quieta={pausado} />
              <span className="rep-figura-info"><Icono n="info" tam={18} /></span>
            </button>
            {amrap ? (
              <div className="rep-amrap">
                <ol>
                  {amrap.map((a, i) => {
                    const e = ejercicio(a.ejercicioId);
                    return (
                      <li key={a.ejercicioId}>
                        <button type="button" className={i === amrapSel ? 'activo' : ''} onClick={() => setAmrapSel(i)}>
                          <span>{a.reps}{e?.unilateral ? '/lado' : ''}</span> {e?.nombre}
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <div className="rep-contador-amrap">
                  <button type="button" className="boton-icono" onClick={() => accion((tm) => tm.anotarRondaAmrap(-1))} aria-label="Quitar una ronda"><Icono n="menos" /></button>
                  <div><strong>{tmRef.current?.rondasAmrap ?? 0}</strong><small>rondas</small></div>
                  <button type="button" className="boton boton-primario" onClick={() => accion((tm) => tm.anotarRondaAmrap(1))}><Icono n="mas" /> 1 ronda</button>
                </div>
                <div className="rep-numero rep-numero-medio">{mmss(snap.restante)}</div>
              </div>
            ) : paso?.reps ? (
              <div className="rep-contador">
                <div className="rep-numero" aria-live="off">{esperando ? paso.reps : snap.repActual}<small>/{paso.reps}</small></div>
                <TempoIndicador tempo={tempo} fase={faseRep} isometrico={paso.isometrico ?? 0} />
              </div>
            ) : (
              <div className="rep-contador">
                <div className="rep-numero">{mmss(snap.restante)}</div>
                <Anillo progreso={snap.progreso} />
              </div>
            )}
          </>
        ) : (
          <div className="rep-descanso">
            <p className="rep-etiqueta">{paso?.titulo}</p>
            <div className="rep-reloj">
              <Anillo progreso={snap.progreso} />
              <div className="rep-numero rep-numero-gigante">{mmss(snap.restante)}</div>
            </div>
            {paso?.tipo === 'descanso' && (
              <div className="fila-botones fila-centro">
                <button type="button" className="boton boton-secundario boton-chico" onClick={() => accion((tm) => tm.ajustar(-10))}>−10 s</button>
                <button type="button" className="boton boton-secundario boton-chico" onClick={() => accion((tm) => tm.ajustar(15))}>+15 s</button>
              </div>
            )}
            {sigEj && (
              <div className="rep-siguiente">
                <div className="rep-siguiente-figura">
                  <Figura animacion={sigEj.ej.animacion} tempo={sigEj.paso.tempo ?? sigEj.ej.tempo} ejercicioId={sigEj.ej.id} kg={pesaSugerida(sigEj.ej, ajustes.pesas, niveles[sigEj.ej.id] ?? 0)} tenue espejo={sigEj.paso.lado === 'izquierdo'} />
                </div>
                <div>
                  <small>Siguiente</small>
                  <strong>{sigEj.ej.nombre}{sigEj.paso.lado ? ` · ${sigEj.paso.lado}` : ''}</strong>
                  <span>{sigEj.paso.amrap ? 'AMRAP' : sigEj.paso.reps ? `${sigEj.paso.reps} reps` : `${Math.round(sigEj.paso.duracion / 1000)} s`}
                    {sigEj.paso.reps && sigEj.paso.tempo ? ` · tempo ${tempoTexto(sigEj.paso.tempo)}` : ''}</span>
                </div>
              </div>
            )}
          </div>
        )}
        {esTrabajo && !amrap && paso?.siguiente && <p className="rep-luego">Luego: {paso.siguiente}</p>}
      </main>

      <footer className="rep-controles">
        <button type="button" className="boton-control" onClick={() => accion((tm) => tm.anterior())} aria-label="Anterior"><Icono n="anterior" tam={26} /></button>
        {esperando ? (
          <button type="button" className="boton-control boton-control-principal boton-hecho" onClick={() => accion((tm) => tm.hecho())} aria-label="Hecho">
            <Icono n="check" tam={34} />
          </button>
        ) : (
          <button type="button" className="boton-control boton-control-principal" onClick={() => accion((tm) => tm.alternar())} aria-label={pausado ? 'Reanudar' : 'Pausar'}>
            <Icono n={pausado ? 'play' : 'pausa'} tam={34} />
          </button>
        )}
        <button type="button" className="boton-control" onClick={() => accion((tm) => (esTrabajo && paso?.reps ? tm.hecho() : tm.siguiente()))} aria-label={esTrabajo && paso?.reps ? 'Hecho, siguiente' : 'Siguiente'}>
          <Icono n="siguiente" tam={26} />
        </button>
      </footer>
      {pausado && <div className="rep-pausado" onClick={() => accion((tm) => tm.reanudar())}>En pausa · toca para seguir</div>}

      <Dialogo abierto={verClaves} onCerrar={() => setVerClaves(false)} titulo={ejMostrar?.nombre ?? 'Técnica'}>
        {ejMostrar && (
          <>
            <ul className="lista-claves">{ejMostrar.claves.map((c) => <li key={c}>{c}</li>)}</ul>
            <ul className="lista-errores">{ejMostrar.errores.map((c) => <li key={c}>{c}</li>)}</ul>
          </>
        )}
        <button type="button" className="boton boton-primario boton-ancho" onClick={() => setVerClaves(false)}>Entendido</button>
      </Dialogo>

      <Dialogo abierto={salir} onCerrar={seguir} titulo="¿Terminar el entrenamiento?">
        <p>Puedes guardar lo que llevas hecho o descartarlo.</p>
        <div className="columna-botones">
          <button type="button" className="boton boton-primario" onClick={seguir}>Seguir entrenando</button>
          <button type="button" className="boton boton-secundario" onClick={terminarYa}>Terminar y guardar lo hecho</button>
          <button type="button" className="boton boton-peligro" onClick={descartar}>Descartar</button>
        </div>
      </Dialogo>
    </div>
  );
}

function siguienteEjercicio(pasos: Paso[], desde: number) {
  for (let i = desde + 1; i < pasos.length; i++) {
    const p = pasos[i];
    if (p?.tipo === 'trabajo') {
      const id = p.amrap?.[0]?.ejercicioId ?? p.ejercicioId;
      const ej = id ? ejercicio(id) : undefined;
      return ej ? { ej, paso: p } : undefined;
    }
  }
  return undefined;
}

function Anillo({ progreso }: { progreso: number }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <svg className="anillo" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r={r} className="anillo-fondo" />
      <circle cx="50" cy="50" r={r} className="anillo-valor" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, progreso))} />
    </svg>
  );
}

function TempoIndicador({ tempo, fase, isometrico }: { tempo: readonly number[]; fase: FaseRep | null; isometrico: number }) {
  const partes: { f: FaseRep; t: string; s: number }[] = [
    { f: 'baja', t: 'Baja', s: tempo[0] ?? 0 },
    { f: 'pausa abajo', t: 'Pausa', s: tempo[1] ?? 0 },
    { f: 'sube', t: 'Sube', s: tempo[2] ?? 0 },
    { f: 'pausa arriba', t: 'Arriba', s: tempo[3] ?? 0 },
  ];
  const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ','));
  return (
    <div className="tempo" aria-label="Tempo">
      {partes.filter((p) => p.s > 0 || p.f === fase).map((p) => (
        <span key={p.f} className={`tempo-fase ${p.f === fase ? 'activa' : ''}`}>
          {p.t} <b>{fmt(p.s)}</b>
        </span>
      ))}
      {isometrico > 0 && <span className="tempo-iso">+{isometrico} s pausa</span>}
    </div>
  );
}

// ───────── Pantallas de inicio y final ─────────

function PantallaInicio({ rutina, pasos, onEmpezar }: { rutina: Rutina; pasos: Paso[]; onEmpezar: () => void }) {
  const ajustes = useAjustes();
  const navegar = useNavigate();
  const ejercicios = [...new Set(pasos.filter((p) => p.tipo === 'trabajo').flatMap((p) => p.amrap?.map((a) => a.ejercicioId) ?? (p.ejercicioId ? [p.ejercicioId] : [])))];
  const primero = ejercicios[0] ? ejercicio(ejercicios[0]) : undefined;
  return (
    <div className="reproductor reproductor-preparacion rep-portada">
      <header className="rep-cabecera">
        <button type="button" className="boton-icono" onClick={() => navegar(-1)} aria-label="Volver"><Icono n="atras" /></button>
        <div className="rep-bloque"><strong>Listo para entrenar</strong></div>
        <span />
      </header>
      <main className="rep-centro">
        {primero && (
          <div className="rep-figura rep-figura-portada">
            <Figura animacion={primero.animacion} tempo={primero.tempo} ejercicioId={primero.id} kg={pesaSugerida(primero, ajustes.pesas)} />
          </div>
        )}
        <h1 className="rep-portada-titulo">{rutina.nombre}</h1>
        <p className="texto-suave">{minutosTexto(duracionPasos(pasos) / 1000)} · {ejercicios.length} ejercicios · ~{kcalEstimadas(rutina.objetivo, duracionPasos(pasos) / 1000, ajustes.pesoCorporal)} kcal · pesa rusa {textoPesas(ajustes.pesas)}</p>
        <div className="rep-ajustes-rapidos">
          <button type="button" className={`chip ${ajustes.sonido ? 'chip-activo' : ''}`} onClick={() => ajustes.cambiar('sonido', !ajustes.sonido)}>
            <Icono n={ajustes.sonido ? 'sonido' : 'silencio'} tam={18} /> Sonido
          </button>
          <button type="button" className={`chip ${ajustes.voz ? 'chip-activo' : ''}`} onClick={() => ajustes.cambiar('voz', !ajustes.voz)}>Voz</button>
          <button type="button" className={`chip ${ajustes.repsManual ? 'chip-activo' : ''}`} onClick={() => ajustes.cambiar('repsManual', !ajustes.repsManual)} title="Espera a que toques Hecho en cada serie">
            Reps a mi ritmo
          </button>
        </div>
      </main>
      <footer className="rep-controles">
        <button type="button" className="boton boton-primario boton-grande boton-ancho" onClick={onEmpezar}><Icono n="play" /> Empezar</button>
      </footer>
    </div>
  );
}

const SENSACIONES: { v: Sensacion; t: string; d: string }[] = [
  { v: 1, t: 'Muy fácil', d: 'Podía mucho más' },
  { v: 2, t: 'Fácil', d: 'Sobraban reps' },
  { v: 3, t: 'Justo', d: 'Exigente, bien' },
  { v: 4, t: 'Duro', d: 'Al borde' },
  { v: 5, t: 'Al límite', d: 'Demasiado' },
];

function PantallaFinal({ rutina, tm, segundos, completada }: { rutina: Rutina; tm: Temporizador; segundos: number; completada: boolean }) {
  const navegar = useNavigate();
  const ajustes = useAjustes();
  const limpiar = useSesion((s) => s.limpiarCola);
  const [sensacion, setSensacion] = useState<Sensacion | undefined>();
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);

  const porEjercicio: Record<string, number> = {};
  let reps = 0;
  let tension = 0;
  for (const r of tm.registro) {
    // Todo se guarda en la unidad propia del ejercicio (p. ej. swing por tiempo → reps equivalentes).
    const e = ejercicio(r.ejercicioId);
    const unidad = e?.modo ?? r.modo;
    const repS = e ? duracionRep(e.tempo) : 2;
    const cantidad = unidad === r.modo ? r.cantidad : unidad === 'reps' ? Math.round(r.cantidad / repS) : Math.round(r.cantidad * repS);
    if (cantidad <= 0) continue;
    porEjercicio[r.ejercicioId] = (porEjercicio[r.ejercicioId] ?? 0) + cantidad;
    if (unidad === 'reps') reps += cantidad;
    tension += r.segundos;
  }
  const hayTrabajo = Object.keys(porEjercicio).length > 0;
  const kcal = kcalEstimadas(rutina.objetivo, segundos, ajustes.pesoCorporal);

  const guardar = async () => {
    setGuardando(true);
    const s: SesionRegistrada = {
      fecha: Date.now(),
      rutinaId: rutina.id,
      rutinaNombre: rutina.nombre,
      objetivo: rutina.objetivo,
      segundos: Math.round(segundos),
      completada,
      repsTotales: reps,
      segundosTension: Math.round(tension),
      porEjercicio,
      sensacion,
      nota: nota.trim() || undefined,
      enfoque: rutina.enfoque,
      kcal,
      planId: rutina.planId,
      planSesion: rutina.planSesion,
    };
    await guardarSesion(s);
    limpiar();
    navegar('/progreso', { replace: true });
  };

  return (
    <div className="pagina pagina-final">
      <div className="final-cabecera">
        <p className="sobretitulo">{completada ? 'Sesión completada' : 'Sesión terminada antes'}</p>
        <h1>{completada ? '¡Buen trabajo!' : 'Algo es mucho mejor que nada'}</h1>
        <p className="texto-suave">{rutina.nombre}</p>
      </div>
      <div className="final-stats">
        <div><strong>{mmss(segundos * 1000)}</strong><small>tiempo</small></div>
        <div><strong>{reps}</strong><small>repeticiones</small></div>
        <div><strong>{kcal}</strong><small>kcal aprox.</small></div>
      </div>
      {hayTrabajo && (
        <section className="tarjeta">
          <h2 className="tarjeta-titulo">Lo que hiciste</h2>
          <ul className="lista-simple">
            {Object.entries(porEjercicio).map(([id, c]) => {
              const e = ejercicio(id);
              return <li key={id}><span>{e?.nombre ?? id}</span><strong>{c} {e?.modo === 'tiempo' ? 's' : 'reps'}</strong></li>;
            })}
          </ul>
        </section>
      )}
      <section className="tarjeta">
        <h2 className="tarjeta-titulo">¿Cómo se sintió?</h2>
        <p className="texto-suave">Con esto la app ajusta la dificultad de la próxima vez (reps, tempo, pausas y descansos).</p>
        <div className="sensaciones" role="radiogroup" aria-label="Sensación">
          {SENSACIONES.map((s) => (
            <button key={s.v} type="button" role="radio" aria-checked={sensacion === s.v} className={`sensacion sensacion-${s.v} ${sensacion === s.v ? 'activa' : ''}`} onClick={() => setSensacion(s.v)}>
              <strong>{s.t}</strong>
              <small>{s.d}</small>
            </button>
          ))}
        </div>
        <label className="campo">
          <span>Nota (opcional)</span>
          <textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: molestia en el hombro izquierdo, buen día…" maxLength={300} />
        </label>
      </section>
      <div className="columna-botones">
        <button type="button" className="boton boton-primario boton-grande" disabled={guardando || !hayTrabajo} onClick={() => void guardar()}>
          <Icono n="guardar" /> Guardar sesión
        </button>
        <button type="button" className="boton boton-fantasma" onClick={() => { limpiar(); navegar('/', { replace: true }); }}>Salir sin guardar</button>
      </div>
    </div>
  );
}
